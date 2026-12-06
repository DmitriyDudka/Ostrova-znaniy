'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const Q=require('../cloud/daily-quest.js'),{createProgressService}=require('../cloud/progress.cjs'),{createHttpHandler}=require('../cloud/http.cjs');
const NOW=new Date('2026-12-06T21:30:00Z'),day=Q.day(NOW),origin='https://example.test';
const idMath=Q.id('math',day),idRus=Q.id('russian',day);
const state=ids=>({version:1,completed:Object.fromEntries(ids.map(id=>[id,{best:1,attempts:1,last:day}])),days:{[day]:ids}});
function fixture(){
 const rows=new Map(),gifts=new Map(),id='ch-a',adult='p'.repeat(43),kid='c'.repeat(43),stranger='z'.repeat(43);
 const sessions={[adult]:{scope:'parent',familyId:'fa-a'},[kid]:{scope:'child',familyId:'fa-a',childId:id},[stranger]:{scope:'parent',familyId:'fa-b'}};
 const resolveFamily=async key=>sessions[key]&&{id:sessions[key].familyId,childIds:key===stranger?[]:[id]};
 const progress=createProgressService({resolveFamily,store:{
  async read(id){return rows.get(JSON.stringify(id))},
  async transact(id,write){const k=JSON.stringify(id),value=write(rows.get(k));rows.set(k,value);return value;}
 }});
 const questOffers={
  async readQuestOffer(family,child){return gifts.get(family+child)??null},
  async updateQuestOffer(family,child,fn){const k=family+child,result=fn(gifts.get(k)??null);gifts.set(k,result);return result;}
 };
 const api=createHttpHandler({origin,progress,questOffers,now:()=>NOW,family:{session:async token=>sessions[token],resolveProgressAccess:resolveFamily}});
 async function req(path,{method='GET',data,who=kid}={}){
  const r=await api({httpMethod:method,path,headers:{origin,'content-type':'application/json',cookie:(who===kid?'__Host-islands-child':'__Host-islands-parent')+'='+who},body:JSON.stringify(data??{})});
  return [r.statusCode,JSON.parse(r.body)];
 }
 return {req,progress,adult,kid,stranger,id};
}
test('Moscow midnight and no duplication; yesterday or ordinary work cannot unlock today',()=>{
 a.equal(Q.day(new Date('2026-12-06T20:59:59Z')),'2026-12-06');
 a.equal(day,'2026-12-07');
 a.deepEqual(Q.counts([idMath,idMath,'russian-3',Q.id('russian','2026-12-06')],day),{math:3,russian:0});
 a.equal(Q.complete([idMath,idRus],day),true);
});
test('Distinct devices merge the two quest halves; reward persists and an incoming flag cannot grant it',async()=>{
 const f=fixture();
 await f.progress.save(f.kid,f.id,{...state([idMath]),questEarned:true});
 a.equal((await f.progress.read(f.kid,f.id)).progress.questEarned,undefined);
 const result=await f.progress.save(f.kid,f.id,state([idRus]));
 a.equal(result.progress.questEarned,true);
 a.equal(Q.complete(result.progress.days[day],day),true);
 a.equal((await f.progress.save(f.kid,f.id,state([]))).progress.questEarned,true);
});
test('Only an authenticated parent can set child-specific envelope; reward hidden before completion and opening',async()=>{
 const f=fixture(),{req,adult,stranger,id}=f,parent='/api/family/daily-quest',child='/api/child/daily-quest',p='/api/child/progress';
 a.equal((await req(parent,{method:'POST',data:{childId:id,gift:'treat'}}))[0],401);
 a.equal((await req(parent,{method:'POST',who:stranger,data:{childId:id,gift:'treat'}}))[0],404);
 a.equal((await req(parent,{method:'POST',who:adult,data:{childId:id,gift:'treat'}}))[0],200);
 a.deepEqual((await req(p))[1].questEnvelope,{day,available:true});
 a.equal((await req(child,{method:'POST'}))[0],409);
 await req(p,{method:'POST',data:state([idMath,idRus])});
 a.deepEqual((await req(child,{method:'POST'}))[1],{day,available:true,gift:'Вкусняшка от родителей'});
 a.equal((await req(p))[1].questEnvelope.gift,'Вкусняшка от родителей');
 a.equal((await req(parent+'?childId='+id,{who:adult}))[1].opened,true);
 a.equal((await req(parent,{method:'POST',who:adult,data:{childId:id,gift:null}}))[1].gift,'treat');
});
