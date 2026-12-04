'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {handler}=require('../cloud/index.js');
const js=readFileSync(require.resolve('../cloud/family-ui.js'),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
function launch({firstHash='',fetchReply}) {
 const els={};
 for(const key of ['child-heading-text','child-sign-in','child-login','child-retry','family-status'])els[key]={
  hidden:['child-sign-in','child-retry'].includes(key),events:{},addEventListener(k,f){this.events[k]=f;}
 };
 const redirects=[];
 const context={document:{body:{dataset:{familyPage:'child'}},querySelector:()=>null,getElementById:k=>els[k]},
  navigator:{},location:{hash:firstHash,replace:x=>redirects.push(x)},history:{replaceState(){}},fetch:fetchReply,
  URLSearchParams,AbortSignal,setTimeout:(f)=>setImmediate(f)};
 const job=vm.runInNewContext(js,context);
 return {els,redirects,job};
}
const reply=(status,body={})=>({status,ok:status===200,json:async()=>body});

test('HTML starts with a loading heading and hides the credential form',async()=>{
 const res=await handler({httpMethod:'GET',path:'/child'});
 assert.equal(res.statusCode,200);
 assert.match(res.body,/<span id="child-heading-text">Открываем игру…<\/span>/);
 assert.match(res.body,/<section id="child-sign-in" hidden>/);
 assert.match(res.body,/family-ui\.js\?v=4/);
});
test('saved session never reveals the form, even while verification is pending',async()=>{
 let finish;
 const f=launch({fetchReply:()=>new Promise(resolve=>{finish=resolve})});
 assert(f.els['child-sign-in'].hidden);
 await tick();
 assert(f.els['child-sign-in'].hidden);
 finish(reply(200));await f.job;
 assert(f.els['child-sign-in'].hidden);assert.deepEqual(f.redirects,['/study']);
});
test('signed-out view gets credentials only on 401',async()=>{
 const f=launch({fetchReply:async()=>reply(401)});await f.job;
 assert.equal(f.els['child-sign-in'].hidden,false);assert.deepEqual(f.redirects,[]);
});
test('unavailable service keeps form hidden and provides a retry',async()=>{
 let calls=0;
 const f=launch({fetchReply:async()=>reply(++calls===1?503:200)});await f.job;
 assert(f.els['child-sign-in'].hidden);assert.equal(f.els['child-retry'].hidden,false);
 await f.els['child-retry'].events.click();assert.deepEqual(f.redirects,['/study']);
});
test('spent invitation does not interrupt an existing saved session',async()=>{
 const requested=[];
 const f=launch({firstHash:'#invite=old',fetchReply:async p=>{requested.push(p);return reply(p.endsWith('enter')?404:200);}});
 await f.job;assert.deepEqual(requested,['/api/child/enter','/api/child/session']);
 assert(f.els['child-sign-in'].hidden);assert.deepEqual(f.redirects,['/study']);
});
