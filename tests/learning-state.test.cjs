'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {merge,normalize}=require('../cloud/progress.cjs');
const day='2026-12-04';
const lesson=(best)=>({best,attempts:1,last:day});
const record=(completed={},learning)=>({version:1,completed,days:{},hatched:0,...(learning?{learning}:{})});
test('pre-release record remains valid and installed client retains old lessons',()=>{
 const prior=record({'english-1':lesson(6),'math-8':lesson(3)});
 assert.deepEqual(Object.keys(normalize(prior).completed),['english-1','math-8']);
 const updated=merge(prior,record({'world-11':lesson(3)},{daily:{[day]:1}}));
 assert.equal(updated.completed['english-1'].best,6);
 assert.equal(updated.completed['math-8'].best,3);
 assert.equal(updated.completed['world-11'].best,3);
 assert.equal(updated.learning.daily[day],1);
});
test('stale versions and two devices cannot erase completed work, compass count, or redeemed crystal',()=>{
 const prior=record({'expedition-lighthouse':lesson(4)},{daily:{[day]:2},rewardOpened:true,rewardUsed:true,reward:2,rewardAt:2});
 const other=record({'expedition-lighthouse':lesson(3),'english-1':lesson(6)},{daily:{[day]:1},reward:1,rewardAt:1});
 const fresh=merge(prior,other);
 const merged=merge(fresh,record({'math-8':lesson(3)}));
 assert.equal(merged.learning.daily[day],2);
 assert.equal(merged.learning.reward,2);
 assert.equal(merged.learning.rewardOpened,true);
 assert.equal(merged.learning.rewardUsed,true);
 assert.equal(merged.completed['expedition-lighthouse'].best,4);
 assert.equal(merged.completed['english-1'].best,6);
 assert.equal(merged.completed['math-8'].best,3);
});
test('learning payload allows only known fields, caps daily draws, and reward needs threshold',()=>{
 const saved=normalize(record({'expedition-lighthouse':lesson(3)},{daily:{[day]:73,bogus:1},rewardOpened:true,rewardUsed:true,reward:100,secret:'drop'}));
 assert.deepEqual(saved.learning.daily,{[day]:2});
 assert.equal(saved.learning.reward,null);
 assert.equal(saved.learning.rewardOpened,false);
 assert.equal(saved.learning.rewardUsed,false);
 assert.equal(Object.hasOwn(saved.learning,'secret'),false);
});
test('latest reward choice may be cleared on second device without losing achievement',()=>{
 const win={'expedition-lighthouse':lesson(5)};
 const old=record(win,{reward:4,rewardAt:4,rewardOpened:true}), edit=record(win,{reward:null,rewardAt:5,rewardOpened:false});
 const next=merge(old,edit);assert.equal(next.learning.reward,null);assert.equal(next.learning.rewardOpened,true);
});
