'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {createHttpHandler}=require('../cloud/http.cjs');
const p='p'.repeat(43),child='c'.repeat(43),inv='i'.repeat(43);
const origin='https://pilot.example.org';
function fixture(){
 let used;
 const handler=createHttpHandler({origin,identity:{start:async(_p,b)=>'https://accounts.google.com/example?binding-length='+b.length,complete:async(p,args)=>{assert.equal(p,'google');assert.equal(args.browserBinding.length,43);return {provider:p,subject:'a'}}},
 family:{signIn:async()=>p,children:async(token)=>{if(token!==p)throw Error('parent required');return [{alias:'Лисичка'}];},
  childLink:async(token,id)=>{assert.equal(token,p);assert.equal(id,'child-1');return inv;},enterChild:async x=>{assert.equal(x,inv);return child;},
  session:async token=>token===child?{scope:'child',childId:'child-1'}:null},
 progress:{read:async()=>({revision:0}),save:async(token,id,data)=>{used={token,id,data};return {revision:1}}}});
 return {handler,used:()=>used};
}
const post=(path,body,headers={})=>({path,httpMethod:'POST',body:JSON.stringify(body),headers:{Origin:origin,'Content-Type':'application/json',...headers}});
test('parent sign-in uses a separate HttpOnly cookie on callback',async()=>{
 const {handler}=fixture(),start=await handler({path:'/auth/start/google',httpMethod:'GET'});
 const binding=start.headers['Set-Cookie'].split(';')[0];
 assert.match(binding,/^__Host-islands-oauth=[a-zA-Z0-9_-]{43}$/);
 const result=await handler({path:'/auth/callback/google',httpMethod:'GET',headers:{cookie:binding},queryStringParameters:{code:'test',state:'test'}});
 assert.equal(result.headers.Location,'/family');
 assert.match(result.headers['Set-Cookie'],/^__Host-islands-parent=.*Secure; HttpOnly; SameSite=Lax/);
});
test('child uses a separate session and moving progress is scoped to the child',async()=>{
 const {handler,used}=fixture(),parentCookie={cookie:'__Host-islands-parent='+p},childCookie={cookie:'__Host-islands-child='+child};
 const result=await handler(post('/api/family/child-link',{childId:'child-1'},parentCookie));
 assert.equal(JSON.parse(result.body).path,'/child#invite='+inv);
 const enter=await handler(post('/api/child/enter',{invite:inv}));
 assert.match(enter.headers['Set-Cookie'],/^__Host-islands-child=/);
 assert.equal((await handler({path:'/api/family/children',httpMethod:'GET',headers:childCookie})).statusCode,401);
 const send=await handler(post('/api/child/progress',{version:1,childId:'not-allowed'},childCookie));
 assert.equal(send.statusCode,200);
 assert.equal(used().id,'child-1');
 assert.equal(used().token,child);
});
test('cross-origin mutations and disabled providers are rejected',async()=>{
 const {handler}=fixture();
 assert.equal((await handler(post('/api/child/enter',{invite:inv},{Origin:'https://other.example.org'}))).statusCode,403);
 assert.equal((await handler({path:'/auth/start/yandex',httpMethod:'GET'})).statusCode,404);
});
