'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const src=readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8');
const lesson=(best,attempts,last,wrong=[])=>({best,attempts,last,wrong});
const date='2026-12-02';
const a=lesson(1,2,'2026-12-01',[0]);
const b=lesson(2,1,date,[1]);
const event={lesson:'one',index:0,type:'answer',at:'2026-12-01T10:00:00Z',choice:'1'};
const backup=(completed={},extra={})=>({version:1,completed,...extra});
function fixture(local,{confirmed=true,failWrite=false}={}){
 const handlers={}; let data=JSON.stringify(local); const status={classList:{add(){},remove(){}}};
 const context=vm.createContext({
  LESSONS:['one','two','three','four'].map(id=>({id,questions:[{},{}]})),
  window:{addEventListener(){}},navigator:{},
  document:{addEventListener(type,fn){handlers[type]=fn},querySelector(){return {addEventListener(){}}}},
  localStorage:{getItem(){return data},setItem(k,value){if(failWrite)throw Error('write failed');data=value}},
  confirm:()=>confirmed
 });
 // Keep the production storage and event paths; stub presentation only.
 vm.runInContext(src.replace(/\nrender\(\);if\(!storageOK\)[^\n]+/,''),context);
 vm.runInContext('render=()=>{}',context);
 context.testToast=status;
 vm.runInContext('toast=msg=>{testToast.message=msg}',context);
 return {read:()=>JSON.parse(data),message:()=>status.message,async import(value){
  const raw=typeof value==='string'?value:JSON.stringify(value);
  const target={id:'import-file',value:'chosen',files:[{size:raw.length,text:async()=>raw}]};
  await handlers.change({target});
  assert.equal(target.value,'');
 }};
}
test('opens and merges two different browser backups, keeping both sets of lessons and union of dates',async()=>{
 const app=fixture(backup({one:a},{days:{[date]:['one']},history:[event]}));
 await app.import(backup({one:b,two:b},{days:{[date]:['two']},history:[event]}));
 const state=app.read();
 assert.deepEqual(state.completed,{one:lesson(2,2,date,[1]),two:b});
 assert.deepEqual(state.days[date],['one','two']);
 assert.equal(state.history.length,1);
 assert.equal(app.message(),'Прогресс объединён');
 const snapshot=app.read();
 await app.import(backup({one:b,two:b},{days:{[date]:['two']},history:[event]}));
 assert.deepEqual(app.read(),snapshot);
});
test('does not let an older file replace the last mistakes, local profile, or current lesson',async()=>{
 const active={id:'three',index:0,score:0,wrong:[],answered:false,choice:null};
 const app=fixture(backup({one:b},{name:'Local',active,school:'Math'}));
 await app.import(backup({one:lesson(2,4,'2026-11-01',[0])},{name:'Copy',school:'Other',active:{...active,id:'four'}}));
 assert.deepEqual(app.read().completed.one,lesson(2,4,date,[1]));
 assert.deepEqual(app.read().active,active);
 assert.equal(app.read().name,'Local');
 assert.equal(app.read().school,'Math');
});
test('preserves existing progress on malformed, cancelled, and unwritable imports',async()=>{
 const local=backup({one:a});
 for(const [options,incoming] of [[{},'{bad'],[{confirmed:false},backup({two:b})],[{failWrite:true},backup({two:b})]]){
  const app=fixture(local,options);
  await app.import(incoming);
  assert.deepEqual(app.read(),local);
 }
});
test('carries over the unlocked pet and active lesson into an empty browser',async()=>{
 const app=fixture(backup());
 const active={id:'four',index:0,score:0,wrong:[],answered:false,choice:null};
 await app.import(backup({one:a,two:b,three:b},{name:'Ученик',hatched:1,selected:0,active}));
 const merged=app.read();
 assert.equal(merged.name,'Ученик');
 assert.equal(merged.hatched,1);
 assert.equal(merged.selected,0);
 assert.deepEqual(merged.active,active);
});
