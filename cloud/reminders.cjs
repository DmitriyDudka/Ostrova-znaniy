'use strict';
const {createHash}=require('node:crypto');
const MIN=60000, DAY=1440*MIN, OFFSET=180*MIN;
const BUCKET='study-reminders';
const from64=s=>typeof s==='string'&&/^[\w-]+$/.test(s)?Buffer.from(s,'base64url'):Buffer.alloc(0);
function pushSubscription(input){
 const {endpoint,keys}=input??{};
 if(typeof endpoint!=='string'||endpoint.length>2048||!/^https:\/\/fcm\.googleapis\.com\/(?:wp|fcm\/send)\/[\w:-]+$/.test(endpoint))throw Error('invalid Chrome push subscription');
 if(from64(keys?.p256dh).length!==65||from64(keys?.auth).length!==16)throw Error('invalid Chrome push keys');
 return {endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth}};
}
function scheduleTime(time){
 if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5][05]$/.test(time))throw Error('invalid reminder time');
 const [h,m]=time.split(':').map(Number);
 return h*60+m;
}
function when(now){return {day:Math.floor((now+OFFSET)/DAY),minute:Math.floor(((now+OFFSET)%DAY)/MIN)};}
const key=s=>s.familyId+':'+s.childId;
const marker=endpoint=>createHash('sha256').update(endpoint).digest('base64url');
function createReminders({store,push,origin,now=Date.now}){
 let keysPromise;
 const keys=()=>keysPromise??=(store.getKeys(push.generateVAPIDKeys).catch(e=>{keysPromise=undefined;throw e;}));
 async function send(row,type){
  const vapid=await keys();
  await push.sendNotification(row.subscription,JSON.stringify({type}),{TTL:type==='test'?180:3600,timeout:3500,vapidDetails:{subject:origin,publicKey:vapid.publicKey,privateKey:vapid.privateKey}});
 }
 async function publicKey(){return {publicKey:(await keys()).publicKey};}
 async function enable(s,request){
  const subscription=pushSubscription(request?.subscription),hour=scheduleTime(request?.time),n=now(),d=when(n).day;
  const id=key(s),device=marker(subscription.endpoint);
  let shouldTest=false;
  const row=await store.edit(id,current=>{
   // One device per learner. Never reveal or test an existing device from another device.
   if(current&&current.device!==device)throw Error('reminder device already selected');
   shouldTest=!current?.lastTest||n-current.lastTest>=DAY;
   return {device,subscription,time:request.time,hour,lastDay:current?.lastDay??d,lastTest:shouldTest?n:current.lastTest};
  });
  if(!shouldTest)return {enabled:true,time:row.time,test:'unchanged'};
  try{await send(row,'test');return {enabled:true,time:row.time,test:'accepted'};}
  catch(e){await store.edit(id,current=>current?.device===device?{...current,lastTest:0}:current);return {enabled:true,time:row.time,test:'failed'};}
 }
 async function sendTest(s,request){
  const endpoint=request?.endpoint;
  if(typeof endpoint!=='string'||endpoint.length>2048)throw Error('invalid Chrome push subscription');
  const id=key(s),device=marker(endpoint),n=now();
  const row=await store.edit(id,current=>{
   if(!current||current.device!==device)throw Error('reminder not registered on this device');
   if(current.lastTest&&n-current.lastTest<MIN)throw Error('reminder test limited');
   return {...current,lastTest:n};
  });
  try{await send(row,'test');return {test:'accepted'};}
  catch(e){
   if(e.statusCode===404||e.statusCode===410){
    await store.edit(id,current=>current?.device===device&&current.lastTest===n?null:current);
    return {test:'expired'};
   }
   return {test:'failed'};
  }
 }
 async function info(s,request){
  const row=await store.read(key(s)),endpoint=request?.endpoint;
  const matched=row&&typeof endpoint==='string'&&endpoint.length<=2048&&row.device===marker(endpoint);
  return {enabled:Boolean(matched),time:matched?row.time:'15:00',otherDevice:Boolean(row&&!matched)};
 }
 async function disable(s,request){
  const id=key(s),endpoint=request?.endpoint;
  if(typeof endpoint!=='string'||endpoint.length>2048)throw Error('invalid Chrome push subscription');
  const device=marker(endpoint);
  await store.edit(id,row=>row?.device===device?null:row);
  return {enabled:false};
 }
 async function run(timestamp){
  const n=now(),stamp=Date.parse(timestamp),clock=when(stamp);
  if(!Number.isFinite(stamp)||n-stamp>10*MIN||stamp-n>MIN)return {sent:0};
  const due=(await store.list()).filter(({row})=>row.lastDay<clock.day&&row.hour<=clock.minute&&clock.minute-row.hour<5).slice(0,30);
  const results=await Promise.all(due.map(async({id,row})=>{
   let claimed=false;
   const claim=await store.edit(id,current=>{
    claimed=Boolean(current&&current.device===row.device&&current.lastDay<clock.day&&current.hour===row.hour);
    return claimed?{...current,lastDay:clock.day}:current;
   });
   if(!claimed)return false;
   try{await send(claim,'daily');return true;}
   catch(e){
    if(e.statusCode===404||e.statusCode===410)
     await store.edit(id,current=>current?.device===row.device&&current.lastDay===clock.day?null:current);
    return false;
   }
  }));
  return {sent:results.filter(Boolean).length};
 }
 return {publicKey,info,enable,disable,sendTest,run};
}
function reminderStore(sql){
 function readWith(q,bucket,id){return q`SELECT CAST(payload AS Utf8) AS value FROM family_records WHERE bucket=${bucket} AND record_key=${id}`.then(([[r]=[]])=>r?JSON.parse(r.value):null);}
 async function put(q,bucket,id,row){
  const json=JSON.stringify(row);
  await q`UPSERT INTO family_records (bucket,record_key,payload,expires_ms) VALUES (${bucket},${id},CAST(${json} AS JsonDocument),0ul)`;
 }
 return {
  getKeys:generate=>sql.transaction(async tx=>{
   const current=await readWith(tx,'study-push-config','vapid');
   if(current)return current;
   const pair=generate();await put(tx,'study-push-config','vapid',pair);return pair;
  }),
  read:id=>readWith(sql,BUCKET,id),
  edit:(id,update)=>sql.transaction(async tx=>{
   const old=await readWith(tx,BUCKET,id),next=update(old);
   if(next&&JSON.stringify(next)!==JSON.stringify(old))await put(tx,BUCKET,id,next);
   if(old&&!next)await tx`DELETE FROM family_records WHERE bucket=${BUCKET} AND record_key=${id}`;
   return next;
  }),
  list:async()=>{const [rows=[]]=await sql`SELECT record_key AS id, CAST(payload AS Utf8) AS value FROM family_records WHERE bucket=${BUCKET} LIMIT 100`;return rows.map(r=>({id:r.id,row:JSON.parse(r.value)}));}
 };
}
module.exports={createReminders,reminderStore,when,scheduleTime,pushSubscription};
