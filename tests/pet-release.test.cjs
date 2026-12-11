'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const build=path.join(process.env.ISLANDS_FAMILY_BUILD,'../..');
const {handler}=require(path.join(build,'index.js'));
const fetchAsset=url=>handler({httpMethod:'GET',url});
test('release serves and links the family room and isolates test room',async()=>{
 const study=await fetchAsset('/study');
 assert.equal(study.statusCode,200);
 const app=await fetchAsset("/learning-v9/app.js?v=22");
 assert.match(app.body,/plusha-home-shortcut" href="\/pet-room\//);
 assert.match(app.body,/<strong>Домик Плюши<\/strong>/);
 assert.match(study.body,/src="\/learning-v9\/sound\.js\?v=22"/);
 for(const prefix of ['', '/preview']){
  const room=await fetchAsset(prefix+'/pet-room/');
  assert.equal(room.statusCode,200);
  assert.match(room.body,prefix?/data-room-mode="preview"/:/data-room-mode="family"/);
  assert.match(room.body,/Открываем дверцу/);
  assert.doesNotMatch(room.body,/src="pet-model-three/);
  assert.match(room.body,prefix?/href="\/preview\/#home"/:/href="\/study#home"/);
  assert.equal((await fetchAsset(prefix+'/pet-room/pet-model-three.js?v=2')).statusCode,200);
  assert.match((await fetchAsset(prefix+'/pet-room/pet-model-lite.js?v=25')).body,/IslandsPetLite/);
  assert.equal((await fetchAsset(prefix+'/pet-room/room.css')).statusCode,200);
  assert.match(room.body,/food-missions\.js/);
  assert.equal((await fetchAsset(prefix+'/pet-room/food-missions.js?v=28')).statusCode,200);
 }
 assert.equal((await fetchAsset('/pet-room')).headers.Location,'/pet-room/');
 assert.equal((await fetchAsset('/learning-v9/sound.js?v=16')).statusCode,200);
 assert.equal((await fetchAsset('/preview/sound.js?v=16')).statusCode,200);
});
async function openRoom(signedIn){
 const live={html:''};const received=[],keys=[];
 const id='aed11111-2222-4333-8444-555555555555';
 const node={get innerHTML(){return live.html;},set innerHTML(s){live.html=s;},setAttribute(){},focus(){}};
 const doc={body:{dataset:{roomMode:'family',studyUrl:'/study'}},documentElement:{dataset:{}},addEventListener(){},querySelector:x=>x==='#petCanvas'?null:node};
 const ctx={window:{},document:doc,localStorage:{getItem:k=>{keys.push(k);return null;}},fetch:async(url,options)=>{
  received.push({url,options});
  return {ok:signedIn,status:signedIn?200:401,json:async()=>({childId:id,progress:{completed:Object.fromEntries(Array.from({length:6},(_,i)=>['math-'+(i+1),{}]))}})};
 }};
 for(const JS of ['missions.js','food-missions.js','room.js'])vm.runInNewContext(fs.readFileSync(path.join(build,'public/pet-room',JS),'utf8'),ctx);
 await new Promise(resolve=>setImmediate(resolve));
 return {live,received,keys,id};
}
test('family room unlocks on cloud progress using only scoped GETs; guests cannot open profiles',async()=>{
 const user=await openRoom(true);assert.deepEqual(user.received.map(x=>x.url),['/api/child/progress']);
 assert(user.received.every(x=>x.options.method===undefined));assert.match(user.live.html,/petCanvas/);
 assert(user.keys.every(k=>k.endsWith(user.id)));
 const guest=await openRoom(false);assert.equal(guest.received.length,1);assert.equal(guest.keys.length,0);assert.match(guest.live.html,/Сначала войди/);
});

test('combined child-progress read obtains the identifier from the session, not the request',async()=>{
 const {createHttpHandler}=require(path.join(build,'http.cjs'));
 const expected='aed11111-2222-4333-8444-555555555555';
 const token='c'.repeat(43),calls=[];
 const handler=createHttpHandler({
  origin:'https://islands.local',
  family:{session:async value=>value===token?{scope:'child',childId:expected}:null},
  progress:{read:async(...all)=>{calls.push(all);return {revision:1,progress:{completed:{}}};}}
 });
 const route='/api/child/progress';
 const req={httpMethod:'GET',path:route,queryStringParameters:{childId:'another-child'}};
 assert.equal((await handler(req)).statusCode,401);
 const actual=await handler({...req,headers:{cookie:'__Host-islands-child='+token}});
 assert.equal(actual.statusCode,200);
 assert.equal(JSON.parse(actual.body).childId,expected);
 assert.deepEqual(calls,[[token,expected]]);
});

test('pet sound recordings are served as binary WAV on both deployable room paths',async()=>{
 for(const prefix of ['/preview','/learning-v9'])for(const sound of ['bite','giggle']){
  const r=await fetchAsset(prefix+'/audio/plusha-'+sound+'.wav');
  assert.equal(r.statusCode,200);
  assert.equal(r.headers['Content-Type'],'audio/wav');
  assert.equal(r.isBase64Encoded,true);
  const b=Buffer.from(r.body,'base64');
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.toString('ascii',8,12),'WAVE');
  assert.equal(b.readUInt16LE(22),1);
  assert.equal(b.readUInt32LE(24),24000);
  assert(b.length<50000);
 }
 assert.match((await fetchAsset('/learning-v9/audio/CREDITS.txt')).body,/Creative Commons Zero/);
});
