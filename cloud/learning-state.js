'use strict';
(function(){
 const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const day=/^20\d{2}-\d{2}-\d{2}$/;
 const cleanDays=x=>{
  const out=Object.create(null);
  if(plain(x))for(const [k,v] of Object.entries(x).slice(0,200))if(day.test(k)&&Number.isInteger(v)&&v>0)out[k]=Math.min(2,v);
  return Object.fromEntries(Object.keys(out).sort().slice(-45).map(k=>[k,out[k]]));
 };
 function normalize(x){
  if(!plain(x))return null;
  const daily=cleanDays(x.daily),rewardOpened=x.rewardOpened===true,rewardUsed=rewardOpened&&x.rewardUsed===true;
  const reward=Number.isInteger(x.reward)&&x.reward>=0&&x.reward<6?x.reward:null;
  const rewardAt=Number.isSafeInteger(x.rewardAt)&&x.rewardAt>0&&x.rewardAt<=4102444800000?x.rewardAt:0;
  return {daily,rewardOpened,rewardUsed,reward,rewardAt};
 }
 function merge(a,b){
  const x=normalize(a),y=normalize(b);
  if(!x||!y)return x??y;
  const daily={...x.daily};
  for(const [k,v] of Object.entries(y.daily))daily[k]=Math.max(daily[k]??0,v);
  const newer=x.rewardAt===y.rewardAt?((x.reward??-1)>=(y.reward??-1)?x:y):x.rewardAt>y.rewardAt?x:y;
  return normalize({daily,rewardOpened:x.rewardOpened||y.rewardOpened,rewardUsed:x.rewardUsed||y.rewardUsed,reward:newer.reward,rewardAt:newer.rewardAt});
 }
 function boundToProgress(s,completed){
  if(!s)return null;
  if((completed?.['expedition-lighthouse']?.best??0)<4)return {...s,rewardOpened:false,rewardUsed:false};
  return s;
 }
 const api={normalize,merge,boundToProgress};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else window.islandsLearningState=api;
})();
