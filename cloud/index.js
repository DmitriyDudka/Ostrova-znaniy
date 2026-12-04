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
const {createHttpHandler}=require('./http.cjs');
const security={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
const hash=x=>createHash('sha256').update(x).digest();
const files=new Map([['/appearance.js','text/javascript'],['/app.js','text/javascript'],['/content.js','text/javascript'],['/olympiads.js','text/javascript'],['/family-ui.js','text/javascript'],['/style.css','text/css'],['/icon.svg','image/svg+xml'],['/manifest.webmanifest','application/manifest+json'],['/pilot-sw.js','text/javascript']]);
const file=name=>fs.readFileSync(path.join(__dirname,'public',name),'utf8');
const pic=name=>fs.readFileSync(path.join(__dirname,'public',name));
const body=(statusCode,text,type='text/html')=>({statusCode,headers:{...security,'Content-Type':type+'; charset=utf-8'},body:text});
const html=(title,mode,content)=>`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Острова знаний</title><link rel="stylesheet" href="/style.css?v=7"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><meta name="theme-color" content="#7151cc"><script src="/appearance.js?v=7"></script></head><body data-family-page="${mode}"><main class="panel"><h1${mode==='child'?' id="child-heading" class="island-launch"':''}>${mode==='child'?'<span class="launch-scene" aria-hidden="true"><i></i><i></i><i></i><span class="launch-island">🏝️</span></span><span id="child-heading-text">Открываем игру…</span>':title}</h1>${content}<p id="family-status" role="status"></p></main><script defer src="/family-ui.js?v=7"></script></body></html>`;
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
 return createHttpHandler({origin:process.env.APP_ORIGIN,identity,family,progress,accounts:createAccounts({store,family}),providerNames:googleEnabled?['google']:[]});
}
exports.handler=async event=>{
 try{
  const method=event.httpMethod??event.requestContext?.http?.method;
  const route=new URL(event.url??event.path??'/', 'https://placeholder.invalid').pathname;
  if(method==='GET'){
   if(route==='/')return body(200,html('Семейная версия','home','<p>Тестовый доступ по приглашению.</p><p><a class="primary" href="/family">Вход для родителя</a> <a class="secondary" href="/child">Вход для ребёнка</a></p>'));
   if(route==='/family')return body(200,html('Вход для родителя','parent',process.env.GOOGLE_CLIENT_ID?parent:'<p>Вход через Google в семейном тесте пока отключён. Детский профиль открывается по приглашению.</p><a href="/child">Вход для ребёнка</a>'));
   if(route==='/child')return body(200,html('Вход для ребёнка','child',`<section id="child-sign-in" hidden>
    <p>Войди с логином и паролем или открой одноразовое приглашение, если вход ещё не настроен.</p>
    <form id="child-login" class="credentials-form" novalidate>
     <label class="credential-field"><span>Логин или почта</span><input name="login" required minlength="3" maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Логин или email"></label>
     <label class="credential-field"><span>Пароль</span><input name="password" type="password" required autocomplete="current-password" placeholder="Введи пароль"></label>
     <button type="submit" class="primary credential-submit">Войти в игру</button>
    </form>
    <p><a class="credential-back" href="/">← На главную</a></p>
   </section><button id="child-retry" type="button" class="secondary" hidden>Попробовать снова</button><noscript><p>Включи JavaScript, чтобы открыть игру.</p></noscript>`));
   if(route==='/study')return body(200,file('study.html'));
   if(['/icon-192.png','/icon-512.png'].includes(route))return {statusCode:200,headers:{...security,'Content-Type':'image/png'},isBase64Encoded:true,body:pic(route.slice(1)).toString('base64')};
   if(files.has(route))return body(200,file(route.slice(1)),files.get(route));
  }
  if(!route.startsWith('/api/')&&!route.startsWith('/auth/'))return body(404,'Страница не найдена','text/plain');
  if(!apiPromise)apiPromise=setup().catch(error=>{apiPromise=undefined;throw error;});
  const headers={...event.headers};
  if(!Object.keys(headers).some(k=>k.toLowerCase()==='cookie')&&Array.isArray(event.cookies))headers.cookie=event.cookies.join('; ');
  return (await apiPromise)({...event,headers});
 }catch{return body(503,'Семейный сервис ещё не настроен или временно недоступен.','text/plain');}
};

