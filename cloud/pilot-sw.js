'use strict';
const cacheName='ostrova-pilot-assets-v28';
const allowed=new Set(['/app.js','/family-ui.js','/reminders-ui.js','/appearance.js','/content.js','/olympiads.js','/style.css','/icon.svg','/icon-192.png','/icon-512.png','/island-launch-192.png','/island-launch-512.png']);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('ostrova-pilot-assets-')&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
// Never cache cookies, invitations, sign-in callbacks, or personal progress.
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 const releaseAsset=u.search==='?v=8'&&['/family-ui.js','/style.css','/app.js','/appearance.js'].includes(u.pathname);
 const v28=u.search==='?v=28'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/ui.js','/family-ui.js','/style.css'].includes(u.pathname);
 const v27=u.search==='?v=27'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/ui.js','/family-ui.js'].includes(u.pathname);
 const v26=u.search==='?v=26'&&['/learning-v9/app.js','/learning-v9/style.css','/family-ui.js'].includes(u.pathname);
 const v24=u.search==='?v=24'&&['/learning-v9/app.js','/learning-v9/extra-content.js','/family-ui.js'].includes(u.pathname);
 const v22=u.search==='?v=22'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/sound.js','/appearance.js','/family-ui.js'].includes(u.pathname);
 const v21=u.search==='?v=21'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/sound.js','/appearance.js','/family-ui.js'].includes(u.pathname);
 const v20=u.search==='?v=20'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/sound.js','/appearance.js','/family-ui.js'].includes(u.pathname);
 const v19=u.search==='?v=19'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/sound.js','/appearance.js','/family-ui.js'].includes(u.pathname);
 const v18=u.search==='?v=18'&&['/learning-v9/app.js','/learning-v9/style.css','/appearance.js','/family-ui.js'].includes(u.pathname);
 const v16=u.search==='?v=16'&&['/learning-v9/app.js','/learning-v9/style.css','/learning-v9/sound.js'].includes(u.pathname);
 const currentAsset=u.search==='?v=12'&&['/learning-v9/style.css','/learning-v9/app.js','/family-ui.js'].includes(u.pathname);
 const pushFix=u.pathname==='/reminders-ui.js'&&['?v=14','?v=15'].includes(u.search);
 const pushRelease=u.search==='?v=13'&&['/learning-v9/app.js','/family-ui.js'].includes(u.pathname);
 const mobileLayout=u.pathname==='/learning-v9/style.css'&&u.search==='?v=10';
 const compassDeck=u.pathname==='/learning-v9/learning.js'&&u.search==='?v=11';
 if(req.method!=='GET'||u.origin!==self.location.origin||(u.search&&!v28&&!v27&&!v26&&!v24&&!v22&&!v21&&!v20&&!v19&&!v18&&!v16&&!currentAsset&&!pushFix&&!pushRelease&&!mobileLayout&&!compassDeck&&!releaseAsset&&!(u.pathname==='/family-ui.js'&&u.search==='?v=9'))||(!allowed.has(u.pathname)&&!/^\/learning-v9\/(?:app|learning|ui|extra-content|learning-state|daily-quest|sound)\.js$|^\/learning-v9\/style\.css$/.test(u.pathname)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{const r=await fetch(req,{cache:'no-cache'});if(r.ok)await cache.put(req,r.clone());return r;}
  catch(e){return await cache.match(req)??Response.error();}
 })());
});


self.addEventListener('push',e=>{
 let data;
 try{data=e.data?.json();}catch{return;}
 if(!['test','daily'].includes(data?.type))return;
 e.waitUntil(self.registration.showNotification(data.type==='test'?'Острова знаний · тест':'Острова знаний',{
  body:'🧭 Пора в новое приключение! Загляни на острова и выбери одно короткое задание.',
  tag:data.type==='test'?'ostrova-test':'ostrova-study',icon:'/icon-192.png',
 }));
});
self.addEventListener('notificationclick',e=>{
 if(!['ostrova-test','ostrova-study'].includes(e.notification.tag))return;
 e.notification.close();
 e.waitUntil((async()=>{
  const origin=self.location.origin;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const app=windows.find(w=>{const u=new URL(w.url);return u.origin===origin&&['/study','/child'].includes(u.pathname);});
  if(app)await app.focus();else await self.clients.openWindow(origin+'/study');
 })());
});
