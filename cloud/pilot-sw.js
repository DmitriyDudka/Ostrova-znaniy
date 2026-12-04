'use strict';
const cacheName='ostrova-pilot-assets-v12';
const allowed=new Set(['/app.js','/family-ui.js','/appearance.js','/content.js','/olympiads.js','/style.css','/icon.svg','/icon-192.png','/icon-512.png','/island-launch-192.png','/island-launch-512.png']);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('ostrova-pilot-assets-')&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
// Never cache cookies, invitations, sign-in callbacks, or personal progress.
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 const releaseAsset=u.search==='?v=8'&&['/family-ui.js','/style.css','/app.js','/appearance.js'].includes(u.pathname);
 const currentAsset=u.search==='?v=12'&&['/learning-v9/style.css','/learning-v9/app.js','/family-ui.js'].includes(u.pathname);
 const mobileLayout=u.pathname==='/learning-v9/style.css'&&u.search==='?v=10';
 const compassDeck=u.pathname==='/learning-v9/learning.js'&&u.search==='?v=11';
 if(req.method!=='GET'||u.origin!==self.location.origin||(u.search&&!currentAsset&&!mobileLayout&&!compassDeck&&!releaseAsset&&!(u.pathname==='/family-ui.js'&&u.search==='?v=9'))||(!allowed.has(u.pathname)&&!/^\/learning-v9\/(?:app|learning|ui|extra-content|learning-state)\.js$|^\/learning-v9\/style\.css$/.test(u.pathname)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{const r=await fetch(req,{cache:'no-cache'});if(r.ok)await cache.put(req,r.clone());return r;}
  catch(e){return await cache.match(req)??Response.error();}
 })());
});

