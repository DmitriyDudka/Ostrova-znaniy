'use strict';
const {randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto');
const {promisify}=require('node:util');
const {domainToASCII}=require('node:url');
const derive=promisify(scrypt);
const dummy=Buffer.from('f8a53ac264f643ff9475d2505e3d9234','hex');
const hashed=x=>createHash('sha256').update(x).digest('base64url');
const loginName=x=>{
 if(typeof x!=='string'||x.length>254)throw Error('invalid login');
 const v=x.trim().normalize('NFKC').toLowerCase();
 if(v.includes('@')){
  const parts=v.split('@');
  if(parts.length!==2)throw Error('invalid login');
  const [local,domain]=parts;
  // Accept ordinary email spellings and internationalized domains, not display-name syntax.
  if(!local||Buffer.byteLength(local)>64||!/[\p{L}\p{N}]/u.test(local)||!(/^[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+$/u.test(local))||local.startsWith('.')||local.endsWith('.')||local.includes('..'))throw Error('invalid login');
  if(!/^[\p{L}\p{N}.\-]+$/u.test(domain))throw Error('invalid login');
  const ascii=domainToASCII(domain);
  const segments=ascii.split('.');
  if(segments.length<2||!segments.every(s=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))||Buffer.byteLength(local+'@'+ascii)>254)throw Error('invalid login');
  return local+'@'+ascii;
 }
 if(!/^[\p{L}\p{N}][\p{L}\p{N}._-]{2,63}$/u.test(v)||Buffer.byteLength(v)>128)throw Error('invalid login');
 return v;
};
function passwordValue(x){
 if(typeof x!=='string'||[...x].length<12||Buffer.byteLength(x)>256)throw Error('invalid password');
 return x;
}
const kdf=(password,salt)=>derive(password,salt,32,{N:16384,r:8,p:3,maxmem:32*1024*1024});
function normalizeProfile(input){
 if(!input||typeof input.name!=='string'||typeof input.school!=='string')throw Error('invalid profile');
 const name=input.name.trim(),school=input.school.trim();
 if(!name||name.length>30||school.length>300||/[\x00-\x1f\x7f]/.test(name+school))throw Error('invalid profile');
 return {name,school};
}
function createAccounts({store,family,now=Date.now,deriveKey=kdf}){
 async function child(token){
  const s=await family.session(token);
  if(s?.scope!=='child'||!await store.readChild(s.familyId,s.childId))throw Error('child required');
  return s;
 }
 async function enroll(token,input){
  const s=await child(token);
  const login=loginName(input.login),password=passwordValue(input.password);
  const salt=randomBytes(16);
  if(await store.hasAccount(s.familyId,s.childId))throw Error('account configured');
  if(!await store.countAttempt('enroll',hashed(s.familyId+':'+s.childId),now(),5))throw Error('rate limited');
  const key=await deriveKey(password,salt);
  await store.bindAccount({familyId:s.familyId,childId:s.childId,login,salt:salt.toString('base64url'),key:key.toString('base64url')});
 }
 async function signIn(input,ip){
  const login=loginName(input.login),password=passwordValue(input.password);
  const source=typeof ip==='string'&&/^[0-9a-f:.]{1,64}$/i.test(ip)?ip:'unknown';
  if(!await store.countAttempt('source',hashed(source),now(),source==='unknown'?40:25)||
     !await store.countAttempt('login',hashed(login),now(),8))throw Error('rate limited');
  const row=await store.readAccount(login);
  const secret=await deriveKey(password,row?Buffer.from(row.salt,'base64url'):dummy);
  const matched=timingSafeEqual(secret,row?Buffer.from(row.key,'base64url'):Buffer.alloc(32));
  if(!row||!matched||!await store.readChild(row.familyId,row.childId))throw Error('bad credentials');
  return family.issueChildSession(row.familyId,row.childId);
 }
 async function info(token){
  const s=await child(token);
  return {configured:await store.hasAccount(s.familyId,s.childId)};
 }
 async function getProfile(token){
  const s=await child(token);
  return {profile:await store.readProfile(s.familyId,s.childId)};
 }
 async function putProfile(token,input){
  const s=await child(token),profile=normalizeProfile(input);
  return {profile:await store.writeProfile(s.familyId,s.childId,profile,input.initialize===true)};
 }
 return {enroll,signIn,info,getProfile,putProfile};
}
module.exports={createAccounts,normalizeProfile};
