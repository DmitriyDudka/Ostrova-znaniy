'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {selectSubjects,dayIndex}=require('../preview/subject-nudges.js');

const subjects=[
 ['math','Математика','🏔️'],['russian','Русский язык','🌳'],['reading','Чтение','⛵'],
 ['world','Окружающий мир','🌻'],['english','Английский язык','🎈']
].map(([id,name,icon])=>({id,name,icon}));
const lessons=subjects.map(s=>({id:s.id+'-1',subject:s.id})).concat([
 {id:'daily-quest-math-0',subject:'quest'}, {id:'daily-quest-russian-0',subject:'quest'},
 {id:'mult-2',subject:'multiplication'}
]);
const today='2026-12-07';
const days={'2026-12-02':['reading-1','world-1'],'2026-12-06':['english-1','reading-1']};
const choices=(state,visits={})=>selectSubjects(state,lessons,visits,today).map(p=>p.id);

test('needs activity on two dates; absent subjects surface first, including school basics',()=>{
 assert.deepEqual(choices({days:{'2026-12-06':['reading-1','english-1']}}),[]);
 assert.deepEqual(choices({days}),['math','russian']);
 assert.deepEqual(choices({days}, {math:'2026-12-06'}),['russian','world']);
});
test('recent synchronized completions and quests suppress reminders for their subject',()=>{
 const completed={
  'math-1':{last:'2026-12-07'},
  'daily-quest-russian-0':{last:'2026-12-04'},
  'world-1':{last:'2026-12-04'}
 };
 assert.deepEqual(choices({days,completed}),[]);
 assert.deepEqual(choices({days,completed:{'mult-2':{last:'2026-12-06'}}}),['russian','world']);
});
test('exact four-day threshold and invalid/future data',()=>{
 assert.deepEqual(choices({days},{math:'2026-12-03',russian:'2026-12-04'}),['world','math']);
 assert.deepEqual(choices({days},{math:'2026-02-30',russian:'2099-12-07'}),['math','russian']);
 assert.equal(dayIndex('2026-02-30'),null);
 assert.equal(dayIndex('2024-02-29')+1,dayIndex('2024-03-01'));
});

function browser() {
 const source=fs.readFileSync(path.join(__dirname,'../preview/subject-nudges.js'),'utf8');
 const store=new Map(), docEvents=new Map();
 const doc={ activeElement:null, busy:false, popup:null };
 function el(name) {
  return {name,children:[],events:new Map(), attrs:{},
   setAttribute(k,v){this.attrs[k]=v;},
   appendChild(child){this.children.push(child);},
   addEventListener(k,fn){this.events.set(k,fn);},
   contains(child){return child===this||this.children.some(c=>c.contains(child));},
   remove(){if(doc.popup===this)doc.popup=null;},
   focus(){doc.activeElement=this;}
  };
 }
 const main=el('main');
 main.parentNode={insertBefore(node){doc.popup=node;}};
 doc.querySelector=k=>k==='#main'?main:k.startsWith('dialog[open]')&&doc.busy?{}:null;
 doc.addEventListener=(k,fn)=>docEvents.set(k,fn);
 doc.removeEventListener=k=>docEvents.delete(k);
 doc.createElement=el;
 const win={document:doc,location:{hash:'#home'},islandsPilotChildId:'id-1',islandsLearningReady:false,
  localStorage:{getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v)}};
 class Fixed extends Date { constructor(...args){if(args.length)super(...args);else super(2026,11,7,12);}}
 vm.runInNewContext(source,{window:win,Date:Fixed});
 const refresh=(key='islands-child-id-1',state={days})=>win.IslandsSubjectNudges.refresh({state,lessons,subjects,key});
 return {doc, docEvents, main, win, refresh, store};
}

test('home drawer waits for family sync, opens once, is keyboard-dismissable, and stays account-scoped',()=>{
 const {doc,docEvents,main,win,refresh,store}=browser();
 refresh();
 assert.equal(doc.popup,null);
 win.islandsLearningReady=true;
 win.location.hash='#lesson/math-1'; refresh();
 assert.equal(doc.popup,null);
 win.location.hash='#home'; refresh('islands-child-id-1',{days,active:{id:'math-1'}});
 assert.equal(doc.popup,null);
 doc.busy=true; refresh();
 assert.equal(doc.popup,null);
 doc.busy=false; refresh();
 const first=doc.popup;
 assert.equal(first.children[1].children[0].href,'#subject/russian');
 assert.equal(first.children[1].children[1].href,'#subject/world');
 doc.activeElement=first.children[2];
 docEvents.get('keydown')({key:'Escape'});
 assert.equal(doc.activeElement,main);
 assert.equal(doc.popup,null);
 refresh();
 assert.equal(doc.popup,null);
 win.islandsPilotChildId='id-2';
 refresh('islands-child-id-2');
 assert.notEqual(doc.popup,null);
 assert.equal(store.size,2);
});
test('opening the subject before returning home prevents stale recommendation',()=>{
 const {doc,win,refresh}=browser();
 win.islandsLearningReady=true;
 win.location.hash='#subject/russian'; refresh();
 assert.equal(doc.popup,null);
 win.location.hash='#home'; refresh();
 const card=doc.popup;
 assert.equal(card.children[1].children[0].href,'#subject/math');
 assert.equal(card.children[1].children[1].href,'#subject/world');
 card.children[2].events.get('click')();
 assert.equal(doc.popup,null);
});
