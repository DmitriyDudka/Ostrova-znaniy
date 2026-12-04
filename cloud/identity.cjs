'use strict';
const {createHash,randomBytes}=require('node:crypto');
const providers=Object.freeze({
 google:{issuer:'https://accounts.google.com',authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',userInfo:'https://openidconnect.googleapis.com/v1/userinfo',scope:'openid email',header:'Bearer'},
 yandex:{issuer:'https://login.yandex.ru',authorize:'https://oauth.yandex.ru/authorize',token:'https://oauth.yandex.ru/token',userInfo:'https://login.yandex.ru/info?format=json',scope:'login:info',header:'OAuth'}
});
const random=()=>randomBytes(32).toString('base64url');
const hash=value=>createHash('sha256').update(value).digest('base64url');
const validRandom=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
const MAX_AGE=600000;

function createIdentityService({baseUrl,clients,pending,fetcher=globalThis.fetch,now=Date.now}){
 const origin=new URL(baseUrl);
 if(origin.protocol!=='https:'||origin.username||origin.password||origin.href!==origin.origin+'/')throw Error('Expected a fixed HTTPS origin');
 function options(name){
  if(!Object.hasOwn(providers,name)||!Object.hasOwn(clients,name)||!clients[name]?.id||
   (name==='google'&&!clients[name].secret))throw Error('Provider unavailable');
  return {...providers[name],...{clientId:clients[name].id,secret:clients[name].secret},
   redirectUri:origin.origin+'/auth/callback/'+name};
 }
 async function start(name,browserBinding){
  const p=options(name);
  if(!validRandom(browserBinding))throw Error('Missing browser binding');
  const state=random(),verifier=random();
  await pending.create(hash(state),{provider:name,binding:hash(browserBinding),verifier,expiresAt:now()+MAX_AGE});
  const url=new URL(p.authorize);
  url.search=new URLSearchParams({response_type:'code',client_id:p.clientId,redirect_uri:p.redirectUri,
   scope:p.scope,state,code_challenge:hash(verifier),code_challenge_method:'S256'}).toString();
  return url.toString();
 }
 async function fetchJson(url,init){
  const response=await fetcher(url,{...init,redirect:'error',signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('Identity provider request failed');
  return response.json();
 }
 async function complete(name,{state,code,browserBinding}){
  const p=options(name);
  if(!validRandom(state)||!validRandom(browserBinding)||typeof code!=='string'||!code||code.length>2048)throw Error('Invalid callback');
  // Storage must compare provider, binding, and expiry, then delete in one atomic operation.
  const entry=await pending.take(hash(state),{provider:name,binding:hash(browserBinding),now:now()});
  if(!entry)throw Error('Invalid or expired sign-in');
  const form=new URLSearchParams({grant_type:'authorization_code',client_id:p.clientId,
   redirect_uri:p.redirectUri,code,code_verifier:entry.verifier});
  if(p.secret)form.set('client_secret',p.secret);
  const token=await fetchJson(p.token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form});
  if(typeof token?.access_token!=='string'||!token.access_token||/[^\x21-\x7e]/.test(token.access_token))throw Error('Missing provider token');
  // Use the trusted provider's UserInfo response after server-side code exchange.
  // No client-supplied JWT, user id or email is accepted as proof of identity.
  const user=await fetchJson(p.userInfo,{headers:{Authorization:p.header+' '+token.access_token}});
  const subject=name==='google'?user?.sub:user?.id;
  if(typeof subject!=='string'||!subject||subject.length>255||
   (name==='yandex'&&user.client_id!==p.clientId))throw Error('Invalid provider identity');
  const identity={provider:name,issuer:p.issuer,subject};
  if(name==='google'&&user.email_verified===true&&typeof user.email==='string')identity.verifiedEmail=user.email;
  return identity;
 }
 return {start,complete};
}
module.exports={createIdentityService,newBrowserBinding:random};
