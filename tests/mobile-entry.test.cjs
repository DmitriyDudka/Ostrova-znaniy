'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {readFileSync}=fs;
const vm=require('node:vm');
const {handler}=require('../cloud/index.js');
const js=readFileSync(require.resolve('../cloud/family-ui.js'),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const CHILD='12345678-1234-1234-1234-123456789abc';
function launch({firstHash='',firstPath='/child',fetchReply}) {
 const els={},scripts=[],nav=[];
 for(const key of ['study-launch','game-shell','study-launch-text','launch-message','child-sign-in','child-login','study-retry','family-status','child-enroll','child-logout','account-status','account-feedback']){
  els[key]={hidden:['child-sign-in','study-retry'].includes(key),inert:key==='game-shell',events:{},classList:{add(){},remove(){}},addEventListener(k,f){this.events[k]=f;}};
 }
 const location={hash:firstHash,pathname:firstPath,reload:()=>nav.push('reload')};
 const window={islandsReadProgress:()=>({name:'Исследовательница',completed:{},days:{}}),islandsApplyCloudProgress(){},islandsApplyCloudProfile(){}};
 const runFetch=async(path,options)=>{
  if(path==='/api/child/account')return reply(200,{configured:false});
  if(path==='/api/child/progress')return reply(200,{progress:{}});
  if(path==='/api/child/profile')return reply(200,{profile:null});
  return fetchReply(path,options);
 };
 const context={document:{body:{dataset:{familyPage:'study'}},querySelector:()=>null,getElementById:k=>els[k],createElement:()=>({}),head:{append:x=>scripts.push(x)}},
  window,navigator:{},location,history:{replaceState(a,b,path){nav.push(path);location.pathname=path.split('#')[0];location.hash=path.includes('#')?'#'+path.split('#')[1]:'';}},fetch:runFetch,
  URLSearchParams,AbortSignal,setTimeout:(f)=>setImmediate(f),addEventListener(){}};
 const job=vm.runInNewContext(js,context);
 return {els,nav,job,scripts};
}
const reply=(status,body={})=>({status,ok:status===200,json:async()=>body});
const signed=()=>reply(200,{childId:CHILD});
test('old and new entry points serve the same document and one splash',async()=>{
 let old,next;
 const fixture=readFileSync(require.resolve('../cloud/study.html'),'utf8');
 fs.readFileSync=(path,...opts)=>String(path).endsWith('/public/study.html')?fixture:readFileSync(path,...opts);
 try{
  old=await handler({httpMethod:'GET',path:'/child'});next=await handler({httpMethod:'GET',path:'/study'});
 }finally{fs.readFileSync=readFileSync;}
 assert.equal(old.statusCode,200);assert.equal(old.body,next.body);
 assert.equal((old.body.match(/id="study-launch"/g)||[]).length,1);
 assert.match(old.body,/<h1 id="study-launch-text">Открываем игру…<\/h1>/);
 assert.match(old.body,/<section id="child-sign-in" hidden>/);
 assert.match(old.body,/family-ui\.js\?v=8/);
});
test('saved session never reveals form or reloads: same splash until game is ready',async()=>{
 let finish;
 const f=launch({fetchReply:()=>new Promise(resolve=>{finish=resolve})});
 assert(f.els['child-sign-in'].hidden);
 await tick();assert(f.els['child-sign-in'].hidden);
 finish(signed());await f.job;
 assert.equal(f.scripts.length,1);assert.equal(f.els['study-launch'].hidden,false);assert(f.els['game-shell'].inert);
 await f.scripts[0].onload();
 assert(f.els['study-launch'].hidden);assert(!f.els['game-shell'].inert);
 assert(f.els['child-sign-in'].hidden);assert.deepEqual(f.nav,['/study']);
});
test('signed-out view gets credentials only on 401 without navigation',async()=>{
 const f=launch({firstPath:'/study',fetchReply:async()=>reply(401)});await f.job;
 assert.equal(f.els['child-sign-in'].hidden,false);assert.deepEqual(f.nav,[]);
});
test('unavailable service keeps form hidden and provides a retry',async()=>{
 let calls=0;
 const f=launch({fetchReply:async()=>++calls===1?reply(503):signed()});await f.job;
 assert(f.els['child-sign-in'].hidden);assert.equal(f.els['study-retry'].hidden,false);
 await f.els['study-retry'].events.click();assert.deepEqual(f.nav,['/study']);
});
test('spent invitation does not interrupt an existing saved session',async()=>{
 const requested=[];
 const f=launch({firstHash:'#invite=old',fetchReply:async p=>{requested.push(p);return p.endsWith('enter')?reply(404):signed();}});
 await f.job;assert.deepEqual(requested,['/api/child/enter','/api/child/session']);
 assert(f.els['child-sign-in'].hidden);assert.deepEqual(f.nav,['/child','/study']);
});
test('installed launches keep their app ID and open the single study document',()=>{
 const manifest=JSON.parse(readFileSync(require.resolve('../cloud/manifest.webmanifest'),'utf8'));
 assert.equal(manifest.id,'/child');assert.equal(manifest.start_url,'/study');
 assert.equal(manifest.background_color,'#f5f6fb');assert(manifest.icons.every(x=>x.src.includes('island-launch')));
});
