'use strict';
const {randomBytes,randomUUID,createHash,createHmac}=require('node:crypto');
const random=()=>randomBytes(32).toString('base64url');
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const digest=x=>createHash('sha256').update(x).digest('base64url');
const uuidPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const MINUTE=60000, DAY=1440*MINUTE;
function createFamilyService({store,identityKey,allowIdentity=()=>false,now=Date.now}){
 if(!Buffer.isBuffer(identityKey)||identityKey.length<32)throw Error('a permanent family identity key is required');
 const profileView=x=>({id:x.id,alias:x.alias});
 async function issue(scope,familyId,childId=null){
  const token=random();
  await store.createSession(digest(token),{scope,familyId,childId,expiresAt:now()+(scope==='parent'?14:30)*DAY});
  return token;
 }
 async function session(token){
  if(typeof token!=='string'||!tokenPattern.test(token))return null;
  const row=await store.readSession(digest(token));
  return row&&row.expiresAt>now()?row:null;
 }
 async function parent(token){
  const s=await session(token);
  if(s?.scope!=='parent')throw Error('parent required');
  return s;
 }
 async function signIn(identity){
  // This input must come from complete() of the server-side OAuth service, never from an HTTP body.
  if(!identity||typeof identity.issuer!=='string'||typeof identity.subject!=='string'||!await allowIdentity(identity))throw Error('sign-in not enabled');
  const id='f-'+createHmac('sha256',identityKey).update(JSON.stringify([identity.issuer,identity.subject])).digest('hex').slice(0,48);
  await store.ensureFamily({id,joinedAt:now(),provider:identity.provider});
  return issue('parent',id);
 }
 async function children(token){
  const {familyId}=await parent(token);
  return (await store.listChildren(familyId)).map(profileView);
 }
 async function addChild(token,alias){
  const {familyId}=await parent(token);
  if(typeof alias!=='string')throw Error('invalid alias');
  alias=alias.trim();
  if(!alias||[...alias].length>24||/[\u0000-\u001f\u007f]/.test(alias))throw Error('invalid alias');
  const child={id:randomUUID(),alias};
  await store.addChild(familyId,child);
  return profileView(child);
 }
 async function childLink(token,childId){
  const {familyId}=await parent(token);
  if(typeof childId!=='string'||!uuidPattern.test(childId)||!await store.readChild(familyId,childId))throw Error('child not found');
  const invite=random();
  await store.createInvite(digest(invite),{familyId,childId,expiresAt:now()+10*MINUTE});
  return invite;
 }
 async function enterChild(invite){
  if(typeof invite!=='string'||!tokenPattern.test(invite))throw Error('invalid invite');
  // takeInvite must check expiry and delete the invite atomically.
  const link=await store.takeInvite(digest(invite),now());
  if(!link||!await store.readChild(link.familyId,link.childId))throw Error('invalid invite');
  return issue('child',link.familyId,link.childId);
 }
 async function resolveProgressAccess(token){
  const s=await session(token);
  if(!s)return null;
  if(s.scope==='child'){
   return await store.readChild(s.familyId,s.childId)?{id:s.familyId,childIds:[s.childId]}:null;
  }
  if(s.scope==='parent')return {id:s.familyId,childIds:(await store.listChildren(s.familyId)).map(x=>x.id)};
  return null;
 }
 async function logout(token){
  if(typeof token==='string'&&tokenPattern.test(token))await store.deleteSession(digest(token));
 }
 return {signIn,children,addChild,childLink,enterChild,session,resolveProgressAccess,logout,
  issueChildSession:(familyId,childId)=>issue('child',familyId,childId)};
}
module.exports={createFamilyService};

