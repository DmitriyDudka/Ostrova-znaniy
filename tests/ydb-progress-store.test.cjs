'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createYdbProgressStore}=require('../cloud/ydb-progress-store.cjs');
test('loads and writes a scoped row using bound parameters in one transaction',async()=>{
 const calls=[];
 const tags=async (parts,...values)=>{
  calls.push({text:parts.join('?'),values});
  return calls.length===1?[[{revision:3n,payload:'{"completed":{"lesson":1}}'}]]:[];
 };
 let active=false;
 const sql=Object.assign(async()=>assert.fail('write must take place in a transaction'),{async transaction(fn){active=true;return fn(tags)}});
 const store=createYdbProgressStore(sql);
 const id={familyId:'family-a',childId:'child-b',appId:'ostrova-znaniy'};
 const result=await store.transact(id,current=>{assert.equal(active,true);assert.equal(current.revision,3);return {...current,revision:4}});
 assert.equal(result.revision,4);
 assert.deepEqual(calls[0].values,['family-a','child-b','ostrova-znaniy']);
 assert.match(calls[0].text,/WHERE family_id = \? AND child_id = \? AND app_id = \?/);
 assert.deepEqual(calls[1].values,['family-a','child-b','ostrova-znaniy',4n,'{"completed":{"lesson":1}}']);
});
test('empty SELECT becomes a missing record',async()=>{
 assert.equal(await createYdbProgressStore(async()=>[[]]).read({}),null);
});
