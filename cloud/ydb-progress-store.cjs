'use strict';
// Accepts the configured @ydbjs/query tag. It binds every input as a parameter.
function createYdbProgressStore(sql){
 async function fetchRow(query,{familyId,childId,appId}){
  const [[row]=[]]=await query`SELECT revision, CAST(progress AS Utf8) AS payload
   FROM family_progress
   WHERE family_id = ${familyId} AND child_id = ${childId} AND app_id = ${appId}`;
  if(!row)return null;
  const revision=Number(row.revision);
  if(!Number.isSafeInteger(revision)||revision<1||typeof row.payload!=='string')throw Error('invalid stored progress');
  return {revision,progress:JSON.parse(row.payload)};
 }
 return {
  read:id=>fetchRow(sql,id),
  transact:({familyId,childId,appId},update)=>sql.transaction(async tx=>{
   const current=await fetchRow(tx,{familyId,childId,appId});
   const next=update(current),payload=JSON.stringify(next.progress);
   if(!Number.isSafeInteger(next.revision)||next.revision<1||Buffer.byteLength(payload)>128*1024)throw Error('progress too large');
   const revision=BigInt(next.revision);
   await tx`UPSERT INTO family_progress (family_id, child_id, app_id, revision, progress, updated_at)
    VALUES (${familyId}, ${childId}, ${appId}, CAST(${revision} AS Uint64), CAST(${payload} AS JsonDocument), CurrentUtcTimestamp())`;
   return next;
  })
 };
}
module.exports={createYdbProgressStore};
