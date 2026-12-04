'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createProgressService,normalize}=require('../cloud/progress.cjs');
function fixture(){
 const rows=new Map(),family={one:{id:'family-a',childIds:['child-a','child-b']},two:{id:'family-b',childIds:['child-a']}};
 return createProgressService({resolveFamily:async k=>family[k],store:{
  async read(id){return rows.get(JSON.stringify(id))},
  async transact(id,write){const k=JSON.stringify(id),row=write(rows.get(k));rows.set(k,row);return row;}
 }});
}
const backup=(id,best)=>({version:1,completed:{[id]:{best,attempts:1,last:'2026-12-04',wrong:[1]}},days:{'2026-12-04':[id]},name:'never stored',school:'never stored',history:['never stored']});
test('keeps two sets of completed lessons for the same child, and excludes raw history, school and name',async()=>{
 const s=fixture();
 await s.save('one','child-a',backup('lesson-one',2));
 await s.save('one','child-a',backup('lesson-two',3));
 const r=await s.read('one','child-a');
 assert.equal(r.revision,2);
 assert.deepEqual(Object.keys(r.progress.completed).sort(),['lesson-one','lesson-two']);
 assert.deepEqual(r.progress.days['2026-12-04'],['lesson-one','lesson-two']);
 assert.equal(JSON.stringify(r).includes('never stored'),false);
 assert.equal(JSON.stringify(r).includes('wrong'),false);
});
test('isolates families and children and rejects unauthorized profiles',async()=>{
 const s=fixture();
 await s.save('one','child-a',backup('lesson-one',2));
 assert.equal((await s.read('two','child-a')).revision,0);
 assert.equal((await s.read('one','child-b')).revision,0);
 await assert.rejects(s.save('two','child-b',backup('lesson-one',2)),/not found/);
 await assert.rejects(s.read(null,'child-a'),/not found/);
});
test('reimport cannot lower best score or inflate legacy attempt count',async()=>{
 const s=fixture();
 await s.save('one','child-a',backup('lesson-one',3));
 await s.save('one','child-a',backup('lesson-one',1));
 const p=(await s.read('one','child-a')).progress;
 assert.equal(p.completed['lesson-one'].best,3);
 assert.equal(p.completed['lesson-one'].attempts,1);
});
test('rejects malformed requests before writing',()=>{
 assert.throws(()=>normalize({version:1,completed:{},days:{'2026-12-04':['lesson-one']}}),/invalid study day/);
});
