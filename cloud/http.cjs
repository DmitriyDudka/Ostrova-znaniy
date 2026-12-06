'use strict';
const dailyQuest=require('./daily-quest.js');
const {newBrowserBinding}=require('./identity.cjs');
const names={oauth:'__Host-islands-oauth',parent:'__Host-islands-parent',child:'__Host-islands-child'};
const COOKIE_PATTERN=/^[A-Za-z0-9_-]{43}$/;
const cookie=(key,value,seconds)=>`${key}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;
const std={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'};
function response(statusCode,data,extra={}){
 return {statusCode,headers:{...std,'Content-Type':'application/json; charset=utf-8',...extra},body:JSON.stringify(data)};
}
function redirect(location,set){return {statusCode:303,headers:{...std,Location:location,...(set?{'Set-Cookie':set}:{})},body:''};}
function cookieValue(headers,key){
 const entries=(headers.cookie??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(key+'='));
 if(entries.length!==1)return null;
 const value=entries[0].slice(key.length+1);
 return COOKIE_PATTERN.test(value)?value:null;
}
function unpack(event){
 const method=event.httpMethod??event.requestContext?.http?.method;
 const uri=new URL(event.url??event.path??'/', 'https://local.invalid');
 const headers=Object.fromEntries(Object.entries(event.headers??{}).filter(([,v])=>typeof v==='string').map(([k,v])=>[k.toLowerCase(),v]));
 const query=event.queryStringParameters??Object.fromEntries(uri.searchParams);
 return {method,path:uri.pathname,headers,query};
}
function data(event){
 let body=event.body??'';
 if(typeof body!=='string'||Buffer.byteLength(body)>180*1024)throw Error('invalid request');
 if(event.isBase64Encoded) body=Buffer.from(body,'base64').toString('utf8');
 const parsed=JSON.parse(body);
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('invalid request');
 return parsed;
}
function createHttpHandler({origin,identity,family,progress,accounts,reminders,questOffers,now=()=>new Date(),providerNames=['google']}){
 const site=new URL(origin);
 if(site.protocol!=='https:'||site.href!==site.origin+'/')throw Error('invalid origin');
 return async event=>{
  const {method,path,headers,query}=unpack(event);
  if(!['GET','POST'].includes(method))return response(405,{error:'invalid method'});
  if(method==='POST'&&(headers.origin!==site.origin||!/^application\/json(?:\s*;|$)/i.test(headers['content-type']??'')))return response(403,{error:'forbidden'});
  const parent=cookieValue(headers,names.parent), child=cookieValue(headers,names.child);
  try{
   const auth=path.match(/^\/auth\/(start|callback)\/(google|yandex)$/);
   if(auth&&method==='GET'){
    const [,action,provider]=auth;
    if(!providerNames.includes(provider))return response(404,{error:'unavailable'});
    if(action==='start'){
     const binding=newBrowserBinding();
     return redirect(await identity.start(provider,binding),cookie(names.oauth,binding,600));
    }
    try{
     const verified=await identity.complete(provider,{state:query.state,code:query.code,browserBinding:cookieValue(headers,names.oauth)});
     const token=await family.signIn(verified);
     return redirect('/family',cookie(names.parent,token,14*86400));
    }catch(error){return redirect('/family?error=sign-in',cookie(names.oauth,'',0));}
   }
   if(path==='/api/family/children'){
    if(method==='GET')return response(200,{children:await family.children(parent)});
    return response(201,{child:await family.addChild(parent,data(event).alias)});
   }
   if(path==='/api/family/child-link'&&method==='POST'){
    const invite=await family.childLink(parent,data(event).childId);
    return response(201,{path:'/child#invite='+invite});
   }
   if(path==='/api/child/enter'&&method==='POST'){
    const token=await family.enterChild(data(event).invite);
    return response(200,{ready:true},{'Set-Cookie':cookie(names.child,token,30*86400)});
   }
   if(accounts&&path==='/api/child/account'){
    if(method==='GET')return response(200,await accounts.info(child));
    await accounts.enroll(child,data(event));
    return response(201,{ready:true});
   }
   if(accounts&&path==='/api/child/login'&&method==='POST'){
    const token=await accounts.signIn(data(event),event.requestContext?.identity?.sourceIp??event.requestContext?.http?.sourceIp);
    return response(200,{ready:true},{'Set-Cookie':cookie(names.child,token,30*86400)});
   }
   if(accounts&&path==='/api/child/logout'&&method==='POST'){
    await family.logout(child);
    return response(200,{ready:true},{'Set-Cookie':cookie(names.child,'',0)});
   }
   if(accounts&&path==='/api/child/profile'){
    if(method==='GET')return response(200,await accounts.getProfile(child));
    return response(200,await accounts.putProfile(child,data(event)));
   }
   if(path==='/api/child/session'&&method==='GET'){
    const s=await family.session(child);
    if(!s||s.scope!=='child'||!await family.resolveProgressAccess(child))return response(401,{error:'child sign-in required'});
    return response(200,{childId:s.childId});
   }
   if(reminders&&path.startsWith('/api/child/reminders/')){
    const session=await family.session(child);
    if(session?.scope!=='child'||!await family.resolveProgressAccess(child))return response(401,{error:'child sign-in required'});
    const action=path.slice('/api/child/reminders/'.length);
    if(method==='GET'&&action==='key')return response(200,await reminders.publicKey());
    if(method==='POST'&&['info','enable','disable','sendTest'].includes(action))return response(200,await reminders[action](session,data(event)));
   }
   if(questOffers&&path==='/api/family/daily-quest'){
    const s=await family.session(parent);
    if(s?.scope!=='parent')throw Error('parent required');
    const input=method==='GET'?query:data(event);
    if(typeof input.childId!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(input.childId))throw Error('invalid profile');
    const ids=await family.resolveProgressAccess(parent);
    if(!ids?.childIds.includes(input.childId))throw Error('child not found');
    const day=dailyQuest.day(now());
    if(method==='GET'){
     const offer=await questOffers.readQuestOffer(s.familyId,input.childId);
     const saved=await progress.read(parent,input.childId);
     return response(200,{day,gift:offer?.day===day?offer.gift:null,opened:offer?.day===day&&offer.opened,today:dailyQuest.counts(saved.progress.days[day],day)});
    }
    if(input.gift!==null&&!Object.hasOwn(dailyQuest.gifts,input.gift))throw Error('invalid gift');
    const offer=await questOffers.updateQuestOffer(s.familyId,input.childId,old=>{
     if(old?.day===day&&old.opened)return old;
     return {day,gift:input.gift,opened:false};
    });
    return response(200,offer);
   }
   if(questOffers&&path==='/api/child/daily-quest'&&method==='POST'){
    const s=await family.session(child);
    if(s?.scope!=='child')return response(401,{error:'child sign-in required'});
    const day=dailyQuest.day(now());
    const saved=await progress.read(child,s.childId);
    if(!dailyQuest.complete(saved.progress.days[day],day))return response(409,{error:'quest incomplete'});
    const offer=await questOffers.updateQuestOffer(s.familyId,s.childId,old=>{
     if(old?.day!==day||!Object.hasOwn(dailyQuest.gifts,old.gift)||old.opened)return old;
     return {...old,opened:true};
    });
    if(!offer?.opened||offer.day!==day)return response(404,{error:'not found'});
    return response(200,{day,available:true,gift:dailyQuest.gifts[offer.gift]});
   }
   if(path==='/api/child/progress'){
    const s=await family.session(child);
    if(!s||s.scope!=='child')return response(401,{error:'child sign-in required'});
    const result=method==='GET'?{...await progress.read(child,s.childId),childId:s.childId}:await progress.save(child,s.childId,data(event));
    if(!questOffers)return response(200,result);
    const day=dailyQuest.day(now());
    const offer=await questOffers.readQuestOffer(s.familyId,s.childId);
    const available=offer?.day===day&&Object.hasOwn(dailyQuest.gifts,offer.gift);
    return response(200,{...result,questEnvelope:{day,available,...(available&&offer.opened?{gift:dailyQuest.gifts[offer.gift]}:{})}});
   }
   return response(404,{error:'not found'});
  }catch(error){
   const msg=error?.message??'';
   if(msg==='child required'||msg==='bad credentials')return response(401,{error:'sign-in required'});
   if(msg==='account configured')return response(409,{error:'account configured'});
   if(msg==='login taken'||msg==='account conflict')return response(409,{error:'login taken'});
   if(path==='/api/child/account'&&['invalid login','invalid password'].includes(msg))return response(400,{error:msg});
   if(msg==='reminder device already selected')return response(409,{error:'reminder already set on another device'});
   if(msg==='reminder not registered on this device')return response(409,{error:'reminder not registered on this device'});
   if(msg==='reminder test limited')return response(429,{error:'test limited'},{'Retry-After':'60'});
   if(msg==='rate limited')return response(429,{error:'try later'},{'Retry-After':'900'});
   if(msg==='parent required')return response(401,{error:'parent sign-in required'});
   if(msg==='invalid invite'||msg==='child not found'||msg==='not found')return response(404,{error:'not found'});
   if(error instanceof SyntaxError||msg.startsWith('invalid ')||msg==='progress too large')return response(400,{error:'invalid data'});
   return response(503,{error:'temporarily unavailable'});
  }
 };
}
module.exports={createHttpHandler};

