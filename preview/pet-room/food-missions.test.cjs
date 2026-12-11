'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('./food-missions.js');
const {foods,today,lesson,clean,earn,canEarn,spend}=rules;
const days=Array.from({length:366},(_,i)=>today(Date.UTC(2028,0,1+i)));

test('all eight foods have 3 unambiguous, explained questions per day; adjacent days vary',()=>{
 assert.equal(new Set(Object.values(foods).map(x=>x.subject)).size,8);
 for(const id of Object.keys(foods)){
  let previous;
  for(const day of days){
   const m=lesson(id,day);
   assert.equal(m.questions.length,3);
   assert.equal(m.threshold,id==='cake'?3:2);
   const prompts=m.questions.map(q=>q.prompt);
   assert.equal(new Set(prompts).size,3);
   if(previous&&id!=='cake'&&id!=='apple')assert.ok(prompts.every(p=>!previous.includes(p)));
   previous=prompts;
   for(const q of m.questions){
    assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);
    assert.ok(q.options.includes(q.answer));
    assert.ok(q.hint.length>10&&q.explanation.length>20);
   }
  }
 }
});

test('daily rotation resets at midnight Moscow without draining past rewards',()=>{
 assert.equal(today(Date.UTC(2026,11,10,20,59,59)),'2026-12-10');
 assert.equal(today(Date.UTC(2026,11,10,21)),'2026-12-11');
 let s=earn({},'apple','2026-12-10',{score:2,size:3});assert.equal(s.stock.apple,1);
 assert.equal(earn(s,'apple','2026-12-10',{score:3,size:3}),null);
 assert.equal(earn(s,'apple','2026-12-09',{score:3,size:3}),null);
 assert.equal(earn(s,'cake','2026-12-10',{score:2,size:3}),null);
 s=earn(s,'cheese','2026-12-10',{score:2,size:3});assert.equal(s.stock.cheese,1);
 s=earn(s,'apple','2026-12-11',{score:3,size:3});assert.equal(s.stock.apple,2);
 s=spend(s,'apple');assert.equal(s.stock.apple,1);assert.equal(s.claimed.apple,'2026-12-11');
 s=spend(s,'apple');assert.equal(s.stock.apple,undefined);assert.equal(spend(s,'apple'),null);
 assert.equal(canEarn(s,'apple','2026-12-11'),false);
 assert.equal(s.stock.cheese,1);
});

test('bad persisted data, invalid dates and unknown items cannot award or spend',()=>{
 assert.deepEqual(clean({stock:{apple:-1,pear:1.5,meat:2,rice:99},claimed:{meat:'2026-12-31',apple:'2026-02-30'}}),{stock:{meat:2},claimed:{meat:'2026-12-31'}});
 assert.equal(lesson('cake','2026-02-30'),null);
 assert.equal(lesson('__proto__','2026-02-28'),null);
 assert.equal(earn({},'cheese','2026-12-11',{score:4,size:3}),null);
 assert.equal(earn({},'cheese','2026-12-11',{score:2,size:2}),null);
 assert.equal(spend({stock:{rice:1}},'rice'),null);
});
