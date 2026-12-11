'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {timingSafeEqual,createHash,randomBytes}=require('node:crypto');
const {createIdentityService}=require('./identity.cjs');
const {createFamilyService}=require('./family.cjs');
const {createYdbFamilyStore}=require('./ydb-family-store.cjs');
const {createProgressService}=require('./progress.cjs');
const {createYdbProgressStore}=require('./ydb-progress-store.cjs');
const {createAccounts}=require('./accounts.cjs');
const {createReminders,reminderStore}=require('./reminders.cjs');
const {createHttpHandler}=require('./http.cjs');
const security={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
const hash=x=>createHash('sha256').update(x).digest();
const files=new Map([['/appearance.js','text/javascript'],['/app.js','text/javascript'],['/content.js','text/javascript'],['/olympiads.js','text/javascript'],['/family-ui.js','text/javascript'],['/reminders-ui.js','text/javascript'],['/style.css','text/css'],['/icon.svg','image/svg+xml'],['/manifest.webmanifest','application/manifest+json'],['/pilot-sw.js','text/javascript']]);
const file=name=>fs.readFileSync(path.join(__dirname,'public',name),'utf8');
const pic=name=>fs.readFileSync(path.join(__dirname,'public',name));
const body=(statusCode,text,type='text/html')=>({statusCode,headers:{...security,'Content-Type':type+'; charset=utf-8'},body:text});
const previewBody=(type,text)=>{
 const response=body(200,text,type);
 response.headers['Content-Security-Policy']=security['Content-Security-Policy']+"; connect-src 'none'";
 return response;
};
const html=(title,mode,content)=>`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Острова знаний</title><link rel="stylesheet" href="/style.css?v=28"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><meta name="theme-color" content="#7151cc"><script src="/appearance.js?v=8"></script></head><body data-family-page="${mode}"><main class="panel"><h1${mode==='child'?' id="child-heading" class="island-launch"':''}>${mode==='child'?'<span class="launch-scene" aria-hidden="true"><i></i><i></i><i></i><span class="launch-island">🏝️</span></span><span id="child-heading-text">Открываем игру…</span>':title}</h1>${content}<p id="family-status" role="status"></p></main><script defer src="/family-ui.js?v=28"></script></body></html>`;
const parent=`<nav><a href="/">На главную</a></nav><p>Войдите как взрослый и создайте учебный профиль.</p><p id="parent-signin"><a class="primary" href="/auth/start/google">Войти через Google</a></p><section id="parent-controls" hidden><h2>Профили детей</h2><form id="add-child"><label>Псевдоним <input name="alias" maxlength="24" required></label> <button type="submit">Добавить</button></form><ul id="children"></ul><input id="child-link" aria-label="Одноразовая ссылка ребёнка" readonly hidden></section>`;
let apiPromise;
async function setup(){
 const [{Driver},{query},{MetadataCredentialsProvider}]=await Promise.all([import('@ydbjs/core'),import('@ydbjs/query'),import('@ydbjs/auth/metadata')]);
 const driver=new Driver(process.env.YDB_CONNECTION_STRING,{credentialsProvider:new MetadataCredentialsProvider({})});
 await driver.ready(AbortSignal.timeout(5000));
 const sql=query(driver,{poolOptions:{maxSize:3}}),store=createYdbFamilyStore(sql);
 const expected=(process.env.GOOGLE_TEST_EMAIL??'').trim().toLowerCase();
 const googleEnabled=Boolean(expected&&process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);
 const family=createFamilyService({store,identityKey:googleEnabled?Buffer.from(process.env.FAMILY_ID_KEY??'','base64url'):randomBytes(32),
  allowIdentity(i){return Boolean(expected&&i.provider==='google'&&i.verifiedEmail&&timingSafeEqual(hash(expected),hash(i.verifiedEmail.trim().toLowerCase())));}});
 const identity=createIdentityService({baseUrl:process.env.APP_ORIGIN,clients:{google:{id:process.env.GOOGLE_CLIENT_ID,secret:process.env.GOOGLE_CLIENT_SECRET}},pending:store.pending});
 const progress=createProgressService({store:createYdbProgressStore(sql),resolveFamily:family.resolveProgressAccess});
 const reminders=createReminders({store:reminderStore(sql),push:require('web-push'),origin:process.env.APP_ORIGIN});
 return {reminders,http:createHttpHandler({origin:process.env.APP_ORIGIN,identity,family,progress,reminders,questOffers:store,accounts:createAccounts({store,family}),providerNames:googleEnabled?['google']:[]})};
}
exports.handler=async event=>{
 try{
  const method=event.httpMethod??event.requestContext?.http?.method;
  const timer=!method&&!event.body&&!event.requestContext?.http&&event.messages?.length===1?event.messages[0]:null;
  if(timer?.event_metadata?.event_type==='yandex.cloud.events.serverless.triggers.TimerMessage'&&timer?.details?.payload==='ostrova-study-v1'){
   if(!apiPromise)apiPromise=setup().catch(e=>{apiPromise=undefined;throw e;});
   return (await apiPromise).reminders.run(timer.event_metadata.created_at);
  }
  const route=new URL(event.url??event.path??'/', 'https://placeholder.invalid').pathname;
  if(method==='GET'){
   const petRoute=route.match(/^(\/preview)?\/pet-room(?:\/(room\.css|room\.js|room-theme\.js|(?:food-)?missions\.js|daily-quest\.js|pet-model-(?:three|lite)\.js|three-LICENSE\.txt))?\/?$/);
   if(petRoute){
    const name=petRoute[2]??'index.html';
    const prefix=petRoute[1]?'/preview':'';
    if(!petRoute[2]&&!route.endsWith('/'))return {...body(308,''),headers:{...security,Location:prefix+'/pet-room/'}};
    const types={html:'text/html',css:'text/css',js:'text/javascript',txt:'text/plain'};
    const type=types[name.split('.').at(-1)];
    const asset=file(prefix.slice(1)+(prefix?'/':'')+'pet-room/'+name);
    const response=prefix?previewBody(type,asset):body(200,asset,type);
    if(prefix&&name==='index.html')response.headers['Content-Security-Policy']=security['Content-Security-Policy']+"; connect-src 'self'";
    return response;
   }
   if(/^\/(?:preview|learning-v9)\/audio\/plusha-(?:bite|giggle)\.wav$/.test(route))return {statusCode:200,headers:{...security,'Content-Type':'audio/wav','Cache-Control':'public, max-age=86400'},isBase64Encoded:true,body:pic(route.slice(1)).toString('base64')};
   if(/^\/(?:preview|learning-v9)\/audio\/CREDITS\.txt$/.test(route))return body(200,file(route.slice(1)),'text/plain');
   if(route==='/preview'||route==='/preview/')return previewBody('text/html',file('preview/index.html'));
   if(/^\/preview\/(?:app|learning|ui|extra-content|content|olympiads|appearance|daily-quest|sound)\.js$/.test(route))return previewBody('text/javascript',file(route.slice(1)));
   if(route==='/preview/style.css')return previewBody('text/css',file('preview/style.css'));
   if(/^\/learning-v9\/(?:app|learning|ui|extra-content|learning-state|daily-quest|sound)\.js$/.test(route))return body(200,file(route.slice(1)),'text/javascript');
   if(route==='/learning-v9/style.css')return body(200,file('learning-v9/style.css'),'text/css');
   if(route==='/preview/icon.svg')return previewBody('image/svg+xml',file('preview/icon.svg'));
   if(route==='/')return body(200,html('Семейная версия','home','<p>Тестовый доступ по приглашению.</p><p><a class="primary" href="/family">Вход для родителя</a> <a class="secondary" href="/child">Вход для ребёнка</a></p>'));
   if(route==='/family')return body(200,html('Вход для родителя','parent',process.env.GOOGLE_CLIENT_ID?parent:'<p>Вход через Google в семейном тесте пока отключён. Детский профиль открывается по приглашению.</p><a href="/child">Вход для ребёнка</a>'));
   if(route==='/child'||route==='/study')return body(200,file('study.html'));
   if(['/icon-192.png','/icon-512.png','/island-launch-192.png','/island-launch-512.png'].includes(route))return {statusCode:200,headers:{...security,'Content-Type':'image/png'},isBase64Encoded:true,body:pic(route.slice(1)).toString('base64')};
   if(files.has(route))return body(200,file(route.slice(1)),files.get(route));
  }
  if(!route.startsWith('/api/')&&!route.startsWith('/auth/'))return body(404,'Страница не найдена','text/plain');
  if(!apiPromise)apiPromise=setup().catch(error=>{apiPromise=undefined;throw error;});
  const headers={...event.headers};
  if(!Object.keys(headers).some(k=>k.toLowerCase()==='cookie')&&Array.isArray(event.cookies))headers.cookie=event.cookies.join('; ');
  return (await apiPromise).http({...event,headers});
 }catch{return body(503,'Семейный сервис ещё не настроен или временно недоступен.','text/plain');}
};

