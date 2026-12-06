'use strict';
function createYdbFamilyStore(sql){
 async function read(q,bucket,key){
  const [[row]=[]]=await q`SELECT CAST(payload AS Utf8) AS value FROM family_records WHERE bucket=${bucket} AND record_key=${key}`;
  return row?JSON.parse(row.value):null;
 }
 async function put(q,bucket,key,value){
  const json=JSON.stringify(value);
  const expires=BigInt(value.expiresAt??0);
  await q`UPSERT INTO family_records (bucket, record_key, payload, expires_ms)
   VALUES (${bucket}, ${key}, CAST(${json} AS JsonDocument), CAST(${expires} AS Uint64))`;
 }
 async function take(bucket,key,accept){
  return sql.transaction(async tx=>{
   const row=await read(tx,bucket,key);
   if(!row||!accept(row))return null;
   await tx`DELETE FROM family_records WHERE bucket=${bucket} AND record_key=${key}`;
   return row;
  });
 }
 const childrenBucket=id=>'children-'+id;
 const binding=(family,child)=>family+':'+child;
 return {
  readQuestOffer:(family,child)=>read(sql,'daily-quest-offer',binding(family,child)),
  updateQuestOffer:(family,child,edit)=>sql.transaction(async tx=>{
   const key=binding(family,child),row=await read(tx,'daily-quest-offer',key);
   const next=edit(row);
   if(next!==row)await put(tx,'daily-quest-offer',key,next);
   return next;
  }),
  pending:{create:(key,row)=>put(sql,'oauth',key,row),take:(key,e)=>take('oauth',key,r=>r.provider===e.provider&&r.binding===e.binding&&r.expiresAt>e.now)},
  ensureFamily:row=>sql.transaction(async tx=>{if(!await read(tx,'families',row.id))await put(tx,'families',row.id,row);}),
  createSession:(k,row)=>put(sql,'sessions',k,row),readSession:k=>read(sql,'sessions',k),
  async listChildren(id){
   const bucket=childrenBucket(id);
   const [rows=[]]=await sql`SELECT CAST(payload AS Utf8) AS value FROM family_records WHERE bucket=${bucket} LIMIT 10`;
   return rows.map(row=>JSON.parse(row.value));
  },
  readChild:(id,k)=>read(sql,childrenBucket(id),k),
  addChild:(id,child)=>sql.transaction(async tx=>{
   const bucket=childrenBucket(id);
   const [[row]]=await tx`SELECT COUNT(*) AS count FROM family_records WHERE bucket=${bucket}`;
   if(Number(row.count)>=10)throw Error('invalid profile limit');
   await put(tx,bucket,child.id,child);
  }),
  deleteSession:k=>sql`DELETE FROM family_records WHERE bucket='sessions'u AND record_key=${k}`,
  hasAccount:async (family,child)=>Boolean(await read(sql,'credential-bindings',binding(family,child))),
  readAccount:login=>read(sql,'credentials',login),
  bindAccount:row=>sql.transaction(async tx=>{
   const bound=binding(row.familyId,row.childId);
   if(await read(tx,'credential-bindings',bound))throw Error('account configured');
   if(await read(tx,'credentials',row.login))throw Error('login taken');
   await put(tx,'credentials',row.login,row);
   await put(tx,'credential-bindings',bound,{login:row.login});
  }),
  countAttempt:(scope,key,now,max)=>sql.transaction(async tx=>{
   const bucket='rate-'+scope;
   const old=await read(tx,bucket,key);
   const expires=old?.expiresAt>now?old.expiresAt:now+15*60000;
   const count=old?.expiresAt>now?old.count:0;
   if(count>=max)return false;
   await put(tx,bucket,key,{count:count+1,expiresAt:expires});
   return true;
  }),
  readProfile:(family,child)=>read(sql,'learner-profiles',binding(family,child)),
  updateProfile:(family,child,update)=>sql.transaction(async tx=>{
   const key=binding(family,child);
   const previous=await read(tx,'learner-profiles',key);
   const result=update(previous);
   if(JSON.stringify(previous)!==JSON.stringify(result.profile))await put(tx,'learner-profiles',key,result.profile);
   return result;
  }),
  createInvite:(k,row)=>put(sql,'invites',k,row),takeInvite:(k,now)=>take('invites',k,r=>r.expiresAt>now)
 };
}
module.exports={createYdbFamilyStore};

