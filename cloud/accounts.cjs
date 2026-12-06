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
const profileLimits={name:30,school:300,surname:60,schoolName:100,hobbies:300,photo:120000};
function safeAvatar(bytes){
 if(bytes.length<32||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return false;
 let sizeSeen=false,i=2;
 while(i+4<bytes.length&&bytes[i]===255){
  while(bytes[i]===255)i++;
  const marker=bytes[i++];
  if(marker===0xda)return sizeSeen;
  if(i+1>=bytes.length)return false;
  const length=bytes.readUInt16BE(i);
  if(length<2||i+length>bytes.length-2)return false;
  if(marker===0xc0||marker===0xc1||marker===0xc2){
   if(sizeSeen||length<8||bytes[i+2]!==8)return false;
   const h=bytes.readUInt16BE(i+3),w=bytes.readUInt16BE(i+5);
   if(!w||!h||w>512||h>512)return false;
   sizeSeen=true;
  }
  i+=length;
 }
 return false;
}
function profileFields(input,{migration=false}={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('invalid profile');
 const patch={};
 for(const [field,limit] of Object.entries(profileLimits)){
  if(!Object.hasOwn(input,field))continue;
  const raw=input[field];
  if(typeof raw!=='string'||raw.length>limit||/[\x00-\x1f\x7f]/.test(raw))throw Error('invalid profile');
  const value=raw.trim();
  if(field==='name'&&!value)throw Error('invalid profile');
  if(field==='photo'&&value){
   const image=value.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/);
   const bytes=image&&Buffer.from(image[1],'base64');
   if(!bytes||bytes.toString('base64')!==image[1]||!safeAvatar(bytes))throw Error('invalid profile photo');
  }
  if(!migration||value)patch[field]=value;
 }
 if(!Object.keys(patch).length)throw Error('invalid profile');
 return patch;
}
const profileStamp=(p,field)=>typeof p?.[field]==='string'?hashed(p[field]):null;
const profileVersions=p=>Object.fromEntries(Object.keys(profileLimits).map(field=>[field,profileStamp(p,field)]));
function mergeLearnerProfile(previous,patch,{migration=false,base=null}={}){
 const profile={...(previous??{})},conflicts=[];
 for(const [field,value] of Object.entries(patch)){
  if(migration&&Object.hasOwn(profile,field))continue;
  if(base&&Object.hasOwn(base,field)&&profileStamp(profile,field)!==base[field]&&profile[field]!==value){conflicts.push(field);continue;}
  profile[field]=value;
 }
 if(!profile.name)profile.name='Исследовательница';
 if(typeof profile.school!=='string')profile.school='';
 return {profile,conflicts};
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
  const profile=await store.readProfile(s.familyId,s.childId);
  return {profile,versions:profileVersions(profile)};
 }
 async function putProfile(token,input){
  const s=await child(token);
  if(input.patch){
   const migration=input.migration===true,patch=profileFields(input.patch,{migration});
   let base=null;
   if(!migration&&input.base!==undefined){
    if(!input.base||typeof input.base!=='object'||Array.isArray(input.base))throw Error('invalid profile');
    base={};
    for(const field of Object.keys(patch))if(Object.hasOwn(input.base,field)){
     const value=input.base[field];
     if(value!==null&&(typeof value!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(value)))throw Error('invalid profile version');
     base[field]=value;
    }
   }
   const result=await store.updateProfile(s.familyId,s.childId,previous=>mergeLearnerProfile(previous,patch,{migration,base}));
   return {...result,versions:profileVersions(result.profile)};
  }
  const patch=normalizeProfile(input);
  const updated=await store.updateProfile(s.familyId,s.childId,previous=>input.initialize===true&&previous?{profile:previous}:{profile:mergeLearnerProfile(previous,patch).profile});
  return {profile:updated.profile};
 }
 return {enroll,signIn,info,getProfile,putProfile};
}
module.exports={createAccounts,normalizeProfile,profileFields,mergeLearnerProfile};
