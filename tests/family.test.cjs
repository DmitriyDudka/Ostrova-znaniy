'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {createFamilyService}=require('../cloud/family.cjs');
const g={issuer:'https://accounts.google.com',subject:'test-parent',provider:'google'};
function fixture(){
 const families=new Map(),kids=new Map(),sessions=new Map(),invites=new Map();let clock=0;
 const service=createFamilyService({identityKey:Buffer.alloc(32,2),now:()=>clock,allowIdentity:i=>i.subject==='test-parent',store:{
  ensureFamily:async f=>{if(!families.has(f.id))families.set(f.id,f)},
  readSession:async k=>sessions.get(k),createSession:async(k,s)=>sessions.set(k,s),
  listChildren:async f=>[...(kids.get(f)?.values()??[])],
  readChild:async(f,i)=>kids.get(f)?.get(i),
  addChild:async(f,c)=>{if(!kids.has(f))kids.set(f,new Map());kids.get(f).set(c.id,c)},
  createInvite:async(k,v)=>invites.set(k,v),
  takeInvite:async(k,t)=>{const x=invites.get(k);invites.delete(k);return x?.expiresAt>t?x:null;}
 }});
 return {service,families,advance:m=>{clock+=m*60000}};
}
test('a returning verified Google parent sees the same child profile, without storing email',async()=>{
 const {service,families}=fixture(),first=await service.signIn({...g,email:'notstored@example.org'});
 const child=await service.addChild(first,'Лисёнок');
 const second=await service.signIn(g);
 assert.notEqual(first,second);
 assert.deepEqual(await service.children(second),[child]);
 assert.equal(families.size,1);
 assert.equal(JSON.stringify([...families.values()]).includes('@'),false);
 await assert.rejects(service.signIn({...g,subject:'other'}),/not enabled/);
});
test('one-time child links issue a scoped session with no access to the parent area or siblings',async()=>{
 const {service}=fixture(),p=await service.signIn(g);
 const one=await service.addChild(p,'Первый'),two=await service.addChild(p,'Второй');
 const invite=await service.childLink(p,one.id),token=await service.enterChild(invite);
 assert.deepEqual((await service.resolveProgressAccess(token)).childIds,[one.id]);
 assert.deepEqual((await service.resolveProgressAccess(p)).childIds,[one.id,two.id]);
 await assert.rejects(service.children(token),/parent required/);
 await assert.rejects(service.childLink(token,two.id),/parent required/);
 await assert.rejects(service.enterChild(invite),/invalid invite/);
});
test('expired invite and invalid sessions do not grant access',async()=>{
 const {service,advance}=fixture(),p=await service.signIn(g),c=await service.addChild(p,'Сова');
 const invite=await service.childLink(p,c.id);advance(11);
 await assert.rejects(service.enterChild(invite),/invalid invite/);
 assert.equal(await service.resolveProgressAccess('unknown'),null);
});
