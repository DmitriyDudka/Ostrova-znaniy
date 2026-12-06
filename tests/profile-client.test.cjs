'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {createAccounts}=require('../cloud/accounts.cjs');
const js=fs.readFileSync(require.resolve('../cloud/family-ui.js'),'utf8');
const id='11111111-2222-4333-8444-555555555555';
const child={scope:'child',familyId:'test',childId:id};
const family={session:async t=>t==='token'?child:null};
const progress={name:'Исследовательница',school:'',completed:{},days:{}};
const tick=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));};
function store(existing={name:'Облачное имя',school:'Математика'}){
 let profile=existing;const db={readChild:async()=>true,readProfile:async()=>profile,
  async updateProfile(f,c,apply){assert.equal(f,'test');assert.equal(c,id);const result=apply(profile);profile=result.profile;return result;}};
 return {accounts:createAccounts({family,store:db}),value:()=>profile};
}
async function browser(cloud,{local={},disk=new Map(),session=true,failPost=false}={}){
 let state={...local};const elements={},scripts=[],events={},calls=[];
 for(const key of ['study-launch','game-shell','study-launch-text','launch-message','child-sign-in','child-login','study-retry','family-status','child-enroll','child-logout','account-status','account-feedback']){
  elements[key]={hidden:true,inert:true,textContent:'',classList:{add(){},remove(){}},addEventListener(){}};
 }
 const reply=(status,data={})=>({status,ok:status===200,json:async()=>data});
 const window={islandsReadProgress:()=>({...progress,...state}),islandsReadProfile:()=>({...state}),islandsApplyCloudProgress(){},islandsApplyCloudProfile(update){state={...state,...update};}};
 await vm.runInNewContext(js,{window,navigator:{},AbortSignal,URLSearchParams,location:{pathname:'/study',hash:'#profile'},
  document:{querySelector:()=>null,getElementById:k=>elements[k],createElement:()=>({}),head:{append:x=>scripts.push(x)},body:{dataset:{familyPage:'study'}}},
  addEventListener:(k,fn)=>{events[k]=fn;},setTimeout:setImmediate,clearTimeout:clearImmediate,
  localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)},
  fetch:async(path,options)=>{
   if(path==='/api/child/session')return session?reply(200,{childId:id}):reply(401);
   if(path==='/api/child/account')return reply(200,{configured:true});
   if(path==='/api/child/progress')return reply(200,{progress:{version:1,completed:{},days:{}}});
   assert.equal(path,'/api/child/profile');
   if(options.body){
    const body=JSON.parse(options.body);calls.push(body);
    if(failPost)return reply(503);
    return reply(200,await cloud.accounts.putProfile('token',body));
   }
   calls.push('get');return reply(200,await cloud.accounts.getProfile('token'));
  }});
 if(session)await scripts[0].onload();
 await tick();
 return {window,events,calls,disk,els:elements,local:()=>state,
  async save(patch){state={...state,...patch};window.islandsProfileChanged(patch);await tick();},
  async focus(){await events.focus();await tick();}};
}
test('installed legacy profile is imported once, then edits sync through two isolated devices',async()=>{
 const cloud=store();
 const phone=await browser(cloud,{local:{name:'Старое локальное имя',school:'Старая памятка',schoolName:'Школа',surname:'Старая фамилия'}});
 assert.deepEqual(phone.calls,['get',{patch:{surname:'Старая фамилия',schoolName:'Школа'},migration:true}]);
 assert.equal(phone.local().name,'Облачное имя');
 const tablet=await browser(cloud);
 assert.deepEqual(tablet.calls,['get']);
 assert.equal(tablet.local().surname,'Старая фамилия');
 await tablet.save({hobbies:'Керамика',surname:''});
 await phone.focus();
 assert.equal(phone.local().hobbies,'Керамика');
 assert.equal(phone.local().surname,'');
 const stalePhone=await browser(cloud,{local:{surname:'Старая фамилия'}});
 assert.deepEqual(stalePhone.calls,['get']);
 assert.equal(stalePhone.local().surname,'');
});
test('failed save preserves a per-child queue and replay detects remote same-field edits',async()=>{
 const cloud=store({name:'Первый',school:''});
 const offline=await browser(cloud,{local:{name:'Первый'},failPost:true});
 await offline.save({name:'Моё изменение'});
 assert.match(offline.els['family-status'].textContent,/Локальная копия/);
 assert.equal(offline.local().name,'Моё изменение');
 assert(offline.disk.get('islands-profile-pending-'+id).includes('Моё изменение'));
 const tablet=await browser(cloud);
 await tablet.save({name:'Уже на планшете'});
 const restart=await browser(cloud,{disk:offline.disk,local:offline.local()});
 assert.equal(restart.local().name,'Уже на планшете');
 assert.match(restart.els['family-status'].textContent,/на другом устройстве/);
 assert.equal(restart.disk.has('islands-profile-pending-'+id),false);
});
test('sign-in is required before reading or migrating a local child profile',async()=>{
 const cloud=store();
 const signedOut=await browser(cloud,{local:{surname:'Локальная'},session:false});
 assert.deepEqual(signedOut.calls,[]);
 assert.equal(cloud.value().surname,undefined);
});
