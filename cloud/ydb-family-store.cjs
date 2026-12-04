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
 return {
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
  createInvite:(k,row)=>put(sql,'invites',k,row),takeInvite:(k,now)=>take('invites',k,r=>r.expiresAt>now)
 };
}
module.exports={createYdbFamilyStore};
