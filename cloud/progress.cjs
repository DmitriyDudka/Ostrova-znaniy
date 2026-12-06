'use strict';
const learningState=require('./learning-state.js');
const dailyQuest=require('./daily-quest.js');
const MAX_LESSONS=256, MAX_DAYS=730;
const key=/^[a-z0-9][a-z0-9-]{0,63}$/;
const day=/^\d{4}-\d{2}-\d{2}$/;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function normalize(input){
 if(!object(input)||input.version!==1||!object(input.completed)||!object(input.days))throw Error('invalid progress');
 const completed=Object.create(null),days=Object.create(null);
 const records=Object.entries(input.completed),dates=Object.entries(input.days);
 if(records.length>MAX_LESSONS||dates.length>MAX_DAYS)throw Error('progress too large');
 for(const [id,v] of records){
  if(!key.test(id)||!object(v)||!Number.isInteger(v.best)||v.best<0||v.best>100||
   !Number.isInteger(v.attempts)||v.attempts<1||v.attempts>100000||typeof v.last!=='string'||!day.test(v.last))throw Error('invalid lesson');
  completed[id]={best:v.best,attempts:v.attempts,last:v.last};
 }
 for(const [date,ids] of dates){
  if(!day.test(date)||!Array.isArray(ids)||ids.length>MAX_LESSONS||ids.some(id=>typeof id!=='string'||!Object.hasOwn(completed,id)))throw Error('invalid study day');
  days[date]=[...new Set(ids)].sort();
 }
 const hatched=Number.isInteger(input.hatched)?Math.max(0,Math.min(8,input.hatched,Math.floor(records.length/3))):0;
 const learning=learningState.boundToProgress(learningState.normalize(input.learning),completed);
 return {version:1,completed,days,hatched,...(learning?{learning}:{}),...(input.questEarned===true?{questEarned:true}:{})};
}
function merge(previous,incoming){
 const a=normalize(previous),b=normalize(incoming),merged={...a,hatched:Math.max(a.hatched,b.hatched)};
 for(const [id,v] of Object.entries(b.completed)){
  const old=a.completed[id];
  merged.completed[id]=old?{best:Math.max(old.best,v.best),attempts:Math.max(old.attempts,v.attempts),last:old.last>v.last?old.last:v.last}:v;
 }
 for(const [date,ids] of Object.entries(b.days))merged.days[date]=[...new Set([...(a.days[date]??[]),...ids])].sort();
 // Old study days are expendable after the declared retention window; best scores remain.
 for(const date of Object.keys(merged.days).sort().slice(0,-MAX_DAYS))delete merged.days[date];
 const learning=learningState.merge(a.learning,b.learning);
 if(learning)merged.learning=learning;
 if(dailyQuest.earned(merged))merged.questEarned=true;
 return normalize(merged);
}
function newProgress(){return {version:1,completed:{},days:{},hatched:0};}
// The resolver is a server-only session lookup; the family id is never read from client input.
// The store's transact must commit the read/check/merge/write together, retrying transaction conflicts.
function createProgressService({store,resolveFamily,appId='ostrova-znaniy'}){
 if(!key.test(appId))throw Error('invalid app id');
 async function access(session,childId){
  const family=await resolveFamily(session);
  if(!family||!key.test(family.id)||typeof childId!=='string'||!key.test(childId)||!family.childIds.includes(childId))throw Error('not found');
  return {familyId:family.id,childId,appId};
 }
 async function read(session,childId){
  const id=await access(session,childId);
  return await store.read(id)??{revision:0,progress:newProgress()};
 }
 async function save(session,childId,data){
  const id=await access(session,childId),incoming=normalize(data);
  delete incoming.questEarned; // Only the server awards this from the merged study history.
  return store.transact(id,old=>({revision:(old?.revision??0)+1,progress:merge(old?.progress??newProgress(),incoming)}));
 }
 return {read,save};
}
module.exports={normalize,merge,createProgressService};
