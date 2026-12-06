'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createAccounts}=require('../cloud/accounts.cjs');
const {createHttpHandler}=require('../cloud/http.cjs');
const {createProgressService}=require('../cloud/progress.cjs');
const user={scope:'child',familyId:'family-a',childId:'child-a'};
const a='a'.repeat(43),b='b'.repeat(43),parent='p'.repeat(43),other='o'.repeat(43);
const pw='synthetic-test-only-DoNotReuse';
function fixture(){
 const otherUser={scope:'child',familyId:user.familyId,childId:'child-other'};
 let sessions=new Map([[a,user],[other,otherUser],[parent,{scope:'parent',familyId:user.familyId}]]);
 const credentials=new Map(),bindings=new Set(),profiles=new Map(),counts=new Map();
 let row=null;
 const child=(f,c)=>f===user.familyId&&[user.childId,otherUser.childId].includes(c);
 const store={
  readChild:async(f,c)=>child(f,c),
  hasAccount:async(f,c)=>bindings.has(f+':'+c),
  readAccount:async login=>credentials.get(login),
  async bindAccount(row){const id=row.familyId+':'+row.childId;
   if(credentials.has(row.login)||bindings.has(id))throw Error('account conflict');
   credentials.set(row.login,row);bindings.add(id);
  },
  async countAttempt(group,key,_,max){const k=group+':'+key,n=counts.get(k)||0;if(n>=max)return false;counts.set(k,n+1);return true;},
  async readProfile(f,c){return profiles.get(f+':'+c)??null;},
  async updateProfile(f,c,update){const k=f+':'+c,result=update(profiles.get(k)??null);profiles.set(k,result.profile);return result;}
 };
 const family={
  session:async t=>sessions.get(t),
  async resolveProgressAccess(t){return sessions.get(t)?.scope==='child'?{id:user.familyId,childIds:[user.childId]}:null;},
  async issueChildSession(f,c){assert(child(f,c));sessions.set(b,user);return b;},
  async logout(t){sessions.delete(t);}
 };
 const accounts=createAccounts({store,family});
 const progress=createProgressService({store:{read:async()=>row,async transact(_,run){return row=run(row);}},resolveFamily:family.resolveProgressAccess});
 const handle=createHttpHandler({origin:'https://example.com',identity:{},family,accounts,progress,providerNames:[]});
 const request=(path,body,token,origin='https://example.com')=>handle({path,httpMethod:body===undefined?'GET':'POST',body:JSON.stringify(body),headers:{origin,'content-type':'application/json',cookie:token?'__Host-islands-child='+token:''}});
 return {request,credentials,accounts};
}
test('login from a fresh session reads the same profile and older progress',async()=>{
 const {request:r,credentials}=fixture();
 const profile={name:'Тест',school:'Учебная памятка'};
 const progress={version:1,completed:{'english-1':{best:6,attempts:1,last:'2026-12-04'}},days:{'2026-12-04':['english-1']}};
 assert.equal((await r('/api/child/progress',progress,a)).statusCode,200);
 assert.equal((await r('/api/child/profile',profile,a)).statusCode,200);
 const enrolled=await r('/api/child/account',{login:'Demo',password:pw},a);
 assert.equal(enrolled.statusCode,201);
 assert(!JSON.stringify(credentials.get('demo')).includes(pw));
 assert.equal((await r('/api/child/account',{login:'alternate',password:pw},a)).statusCode,409);
 const login=await r('/api/child/login',{login:'demo',password:pw});
 assert.equal(login.statusCode,200);
 assert.match(login.headers['Set-Cookie'],/Secure; HttpOnly; SameSite=Lax/);
 assert.deepEqual(JSON.parse((await r('/api/child/profile',undefined,b)).body).profile,profile);
 assert.equal(JSON.parse((await r('/api/child/progress',undefined,b)).body).progress.completed['english-1'].best,6);
 assert.equal((await r('/api/child/logout',{},b)).statusCode,200);
 assert.equal((await r('/api/child/profile',undefined,b)).statusCode,401);
 assert.equal((await r('/api/child/profile',undefined,a)).statusCode,200);
});
test('no unauthenticated enrollment or profile access, no cross-origin changes',async()=>{
 const {request:r}=fixture();
 assert.equal((await r('/api/child/account',{login:'demo',password:pw})).statusCode,401);
 assert.equal((await r('/api/child/account',{login:'demo',password:pw},parent)).statusCode,401);
 assert.equal((await r('/api/child/account',{login:'demo',password:pw},a,'https://other.example')).statusCode,403);
 assert.equal((await r('/api/child/profile',undefined)).statusCode,401);
 assert.equal((await r('/api/child/account',{login:'demo',password:'short'},a)).statusCode,400);
});
test('import does not overwrite a profile and wrong/unknown credentials fail alike',async()=>{
 const {request:r}=fixture();
 const saved={name:'Первый',school:''};
 assert.equal((await r('/api/child/profile',saved,a)).statusCode,200);
 const attempted=await r('/api/child/profile',{name:'Другой',school:'',initialize:true},a);
 assert.deepEqual(JSON.parse(attempted.body).profile,saved);
 await r('/api/child/account',{login:'demo',password:pw},a);
 for(const login of ['demo','none']){
  const denied=await r('/api/child/login',{login,password:'Wrong-password-12345'});
  assert.equal(denied.statusCode,401);assert.equal(denied.headers['Set-Cookie'],undefined);
 }
});
test('rate limit applies before costly key derivation',async()=>{
 const {accounts}=fixture();
 for(let i=0;i<8;i++)await assert.rejects(accounts.signIn({login:'unknown',password:pw},'192.0.2.1'),/bad credentials/);
 await assert.rejects(accounts.signIn({login:'unknown',password:pw},'192.0.2.2'),/rate limited/);
});
test('email addresses and Cyrillic nicknames can open a pre-existing learner profile',async()=>{
 const password='Мой пароль!🧭 987';
 for(const [supplied,canonical] of [['Pilot+Courses@Example.Test','pilot+courses@example.test'],['Островок25','островок25'],['User@пример.рф','user@xn--e1afmkfd.xn--p1ai']]){
  const {request:r,credentials}=fixture();
  assert.equal((await r('/api/child/profile',{name:'Тест',school:''},a)).statusCode,200);
  assert.equal((await r('/api/child/account',{login:supplied,password},a)).statusCode,201);
  assert(credentials.has(canonical));
  const reentry=await r('/api/child/login',{login:canonical,password});
  assert.equal(reentry.statusCode,200);
  assert.equal(JSON.parse((await r('/api/child/profile',undefined,b)).body).profile.name,'Тест');
 }
});
test('registration reports the field that needs fixing without disclosing a password',async()=>{
 const {request:r}=fixture();
 for(const [login,password,expected] of [['no@@example.test',pw,'invalid login'],['space here',pw,'invalid login'],['demo','short','invalid password']]){
  const answer=await r('/api/child/account',{login,password},a);
  assert.equal(answer.statusCode,400);
  assert.equal(JSON.parse(answer.body).error,expected);
 }
 assert.equal((await r('/api/child/account',{login:'demo',password:pw},a)).statusCode,201);
 assert.equal(JSON.parse((await r('/api/child/account',{login:'other',password:pw},a)).body).error,'account configured');
});


const avatar='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAQABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCOAoiP/9k=';
test('avatar and optional learner fields migrate, are visible on the second device, and never leak to a sibling',async()=>{
 const {request:r}=fixture(),path='/api/child/profile';
 await r(path,{name:'София',school:'Математика'},a);
 const loaded=JSON.parse((await r(path,{patch:{name:'Старое имя',surname:'Тестовая',schoolName:'Школа',hobbies:'Шахматы',photo:avatar},migration:true},a)).body);
 assert.equal(loaded.profile.name,'София');
 assert.equal(loaded.profile.photo,avatar);
 assert.equal(loaded.profile.surname,'Тестовая');
 assert.equal(loaded.profile.schoolName,'Школа');
 assert.equal(loaded.profile.hobbies,'Шахматы');
 assert.equal(JSON.parse((await r(path,undefined,other)).body).profile,null);
 assert.equal((await r(path,{patch:{photo:avatar}},parent)).statusCode,401);
 const wrongTarget=JSON.parse((await r(path,{patch:{hobbies:'Роботы'},childId:'child-a'},other)).body);
 assert.equal(wrongTarget.profile.photo,undefined);
 assert.equal(JSON.parse((await r(path,undefined,a)).body).profile.hobbies,'Шахматы');
 await r('/api/child/account',{login:'demo',password:pw},a);
 assert.equal((await r('/api/child/login',{login:'demo',password:pw})).statusCode,200);
 const newDevice=await r(path,undefined,b);
 assert.equal(newDevice.headers['Cache-Control'],'no-store');
 assert.deepEqual(JSON.parse(newDevice.body).profile,loaded.profile);
});

test('concurrent profile edits protect different fields, detect stale writes and cannot resurrect deleted photos',async()=>{
 const {request:r}=fixture(),path='/api/child/profile';
 const initial=JSON.parse((await r(path,{patch:{name:'София',photo:avatar,hobbies:'Шахматы',schoolName:'Школа'}},a)).body);
 const removed=JSON.parse((await r(path,{patch:{photo:''},base:{photo:initial.versions.photo}},a)).body);
 assert.equal(removed.profile.photo,'');
 const migrated=JSON.parse((await r(path,{patch:{photo:avatar},migration:true},a)).body);
 assert.equal(migrated.profile.photo,'');
 const edited=JSON.parse((await r(path,{patch:{hobbies:'Шитьё',photo:avatar},base:{hobbies:initial.versions.hobbies,photo:initial.versions.photo}},a)).body);
 assert.deepEqual(edited.conflicts,['photo']);
 assert.equal(edited.profile.photo,'');
 assert.equal(edited.profile.hobbies,'Шитьё');
 assert.equal(edited.profile.schoolName,'Школа');
 const retry=JSON.parse((await r(path,{patch:{hobbies:'Шитьё'},base:{hobbies:initial.versions.hobbies}},a)).body);
 assert.deepEqual(retry.conflicts,[]);
 assert.equal((await r(path,{patch:{photo:'data:image/svg+xml;base64,AAAA'}},a)).statusCode,400);
 assert.equal((await r(path,{patch:{photo:'data:image/jpeg;base64,'+'A'.repeat(120000)}},a)).statusCode,400);
 const big=Buffer.from(avatar.split(',')[1],'base64');
 const sof=big.indexOf(Buffer.from([0xff,0xc0]));
 assert(sof>0);big.writeUInt16BE(600,sof+7);
 assert.equal((await r(path,{patch:{photo:'data:image/jpeg;base64,'+big.toString('base64')}},a)).statusCode,400);
 assert.equal((await r(path,{patch:{name:'Тест'},base:{name:'bad stamp'}},a)).statusCode,400);
});
