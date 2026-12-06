'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const text=readFileSync(require.resolve('../cloud/appearance.js'),'utf8');
function browser(existing=new Map(),photoTools={}) {
 const device={matches:false,addEventListener(_,f){this.changed=f;}};
 const document={documentElement:{dataset:{}},querySelector:()=>null};
 if(photoTools.createElement)document.createElement=photoTools.createElement;
 const listeners={};
 const window={islandsPilotChildId:'test-child',addEventListener:(k,fn)=>{listeners[k]=fn;}};
 const localStorage={getItem:k=>existing.get(k)??null,setItem:(k,v)=>existing.set(k,v)};
 vm.runInNewContext(text,{matchMedia:()=>device,document,window,localStorage,createImageBitmap:photoTools.createImageBitmap});
 return {device,document,window,listeners,app:window.islandsAppearance,storage:existing};
}
test('system mode tracks the phone and manual modes survive a reload',()=>{
 const a=browser();assert.equal(a.document.documentElement.dataset.theme,'day');
 a.device.matches=true;a.device.changed();assert.equal(a.document.documentElement.dataset.theme,'night');
 a.app.setTheme('day');a.device.changed();assert.equal(a.document.documentElement.dataset.theme,'day');
 a.app.setTheme('night');assert.equal(browser(a.storage).document.documentElement.dataset.theme,'night');
 a.storage.set('islands-theme-v1','day');a.listeners.pageshow();assert.equal(a.document.documentElement.dataset.theme,'day');
 a.storage.set('islands-theme-v1','night');a.listeners.storage({key:'islands-theme-v1'});assert.equal(a.document.documentElement.dataset.theme,'night');
});
test('private profile and image are stored only under the current child ID',async()=>{
 const a=browser();
 a.app.saveProfile({surname:'  Ученица ',schoolName:'Школа',hobbies:'Шахматы',photo:'data:image/jpeg;base64,AA==',name:'Не хранится здесь'});
 assert.equal(a.app.profile().surname,'Ученица');assert.equal(a.app.profile().photo,'data:image/jpeg;base64,AA==');
 assert(!a.storage.get('islands-private-profile-test-child').includes('Не хранится здесь'));
 a.app.saveProfile({photo:'https://example.test/image.jpg'});assert.equal(a.app.profile().photo,'data:image/jpeg;base64,AA==');
 a.window.islandsPilotChildId='different';assert.equal(a.app.profile().surname,'');assert.equal(a.app.profile().photo,'');
 await assert.rejects(a.app.avatarFile({type:'image/svg+xml',size:30}),/Invalid image/);
});
test('both rewards counters link to achievements without account changes',()=>{
 const page=readFileSync(require.resolve('../cloud/study.html'),'utf8');
 assert.equal((page.match(/class="stat-link" href="#awards"/g)||[]).length,2);
 assert.match(page,/class="avatar" href="#profile"/);
});

test('photo chooser output is cropped and re-encoded for the local avatar',async()=>{
 const calls=[],file={type:'image/png',size:100};
 const canvas={getContext:()=>({fillRect(){},drawImage:(...p)=>calls.push(p.slice(1))}),toDataURL:(type)=>{assert.equal(type,'image/jpeg');return 'data:image/jpeg;base64,AA==';}};
 let closed=false;
 const a=browser(new Map(),{createElement:()=>canvas,createImageBitmap:async received=>{assert.equal(received,file);return {width:80,height:100,close(){closed=true;}};}});
 const photo=await a.app.avatarFile(file);assert.deepEqual(calls,[[0,10,80,80,0,0,288,288]]);
 assert(closed);a.app.saveProfile({photo});assert.equal(a.app.profile().photo,photo);
});
