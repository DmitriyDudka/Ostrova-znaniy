'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {createIdentityService,newBrowserBinding}=require('../cloud/identity.cjs');
function fixture(provider,wrongClient=false){
 const entries=new Map(),requests=[];
 let now=0;
 const pending={async create(key,value){entries.set(key,value)},async take(key,expect){
  const x=entries.get(key);
  if(!x||x.binding!==expect.binding||x.provider!==expect.provider||x.expiresAt<=expect.now)return;
  entries.delete(key);return x;
 }};
 const service=createIdentityService({baseUrl:'https://app.example.org',clients:{google:{id:'g',secret:'server-only'},yandex:{id:'y'}},pending,now:()=>now,
  fetcher:async(url,init)=>{
   requests.push({url,init});
   return {ok:true,json:async()=>requests.length===1?{access_token:'provider-only'}:provider==='google'?
    {sub:'123',email:'do-not-store@example.org'}:{id:'123',client_id:wrongClient?'other':'y',default_email:'do-not-store@example.org'}};
  }});
 return {service,requests,advance:ms=>{now+=ms}};
}
for(const provider of ['google','yandex'])test(provider+' binds the callback, uses PKCE, returns only identity, rejects reuse',async()=>{
 const {service,requests}=fixture(provider),browserBinding=newBrowserBinding();
 const url=new URL(await service.start(provider,browserBinding));
 const args={state:url.searchParams.get('state'),code:'code',browserBinding};
 await assert.rejects(service.complete(provider,{...args,browserBinding:newBrowserBinding()}),/Invalid or expired/);
 await assert.rejects(service.complete(provider==='google'?'yandex':'google',args),/Invalid or expired/);
 assert.equal(requests.length,0);
 const identity=await service.complete(provider,args);
 assert.equal(requests.length,2);
 assert.equal(requests[0].init.body.get('redirect_uri'),'https://app.example.org/auth/callback/'+provider);
 assert.equal(requests[0].init.redirect,'error');
 assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 assert.equal(url.searchParams.get('code_challenge'),createHash('sha256').update(requests[0].init.body.get('code_verifier')).digest('base64url'));
 assert.equal(url.searchParams.has('client_secret'),false);
 assert.equal(requests[1].init.headers.Authorization,provider==='google'?'Bearer provider-only':'OAuth provider-only');
 assert.deepEqual(Object.keys(identity),['provider','issuer','subject']);
 assert.equal(identity.subject,'123');
 await assert.rejects(service.complete(provider,args),/Invalid or expired/);
});
test('rejects expired login without contacting provider and leaves Apple unavailable',async()=>{
 const {service,advance,requests}=fixture('google'),browserBinding=newBrowserBinding();
 const url=new URL(await service.start('google',browserBinding));
 advance(600001);
 await assert.rejects(service.complete('google',{state:url.searchParams.get('state'),code:'x',browserBinding}),/Invalid or expired/);
 await assert.rejects(service.start('apple',browserBinding),/Provider unavailable/);
 assert.equal(requests.length,0);
});
test('rejects a Yandex identity issued for a different client',async()=>{
 const {service}=fixture('yandex',true),browserBinding=newBrowserBinding();
 const url=new URL(await service.start('yandex',browserBinding));
 await assert.rejects(service.complete('yandex',{state:url.searchParams.get('state'),code:'x',browserBinding}),/Invalid provider identity/);
});
