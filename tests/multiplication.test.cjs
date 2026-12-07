'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const m=require('../preview/multiplication.js');
const progress=require('../cloud/progress.cjs');
const date='2026-12-08', record=best=>({best,attempts:1,last:date});
test('20 short lessons cover the entire ordered multiplication table once',()=>{
 assert.equal(m.lessons.length,20);
 assert.equal(new Set(m.lessons.map(l=>l.id)).size,20);
 const products=new Set(), positions=Array(4).fill(0);
 for(const l of m.lessons){
  assert.equal(l.subject,m.SUBJECT);
  assert.equal(l.questions.length,5);
  assert.match(l.id,/^multiply-(?:[1-9]|10)-[ab]$/);
  for(const q of l.questions){
   const [,aa,bb]=q.prompt.match(/^(\d+) × (\d+) = \?$/), a=Number(aa), b=Number(bb);
   assert.equal(a,l.factor);
   assert.ok(b>=l.from&&b<=l.to);
   assert.equal(q.answer,String(a*b));
   assert.equal(new Set(q.options).size,4);
   assert.ok(q.options.every(x=>/^\d{1,3}$/.test(x)&&Number(x)>=1&&Number(x)<=100));
   assert.equal(q.options.filter(x=>x===q.answer).length,1);
   assert.ok(q.hint&&q.explanation.endsWith(' '+q.answer+'.'));
   positions[q.options.indexOf(q.answer)]++;
   assert.ok(!products.has(a+':'+b));
   products.add(a+':'+b);
  }
 }
 for(let a=1;a<=10;a++)for(let b=1;b<=10;b++)assert.ok(products.has(a+':'+b));
 assert.ok(positions.every(n=>n>=12),JSON.stringify(positions));
});
test('only a perfect lesson advances the mastery meter; standard lesson scores do not count',()=>{
 const [l,next]=m.lessons;
 let state={completed:{[l.id]:record(4),'math-3':record(8)}};
 assert.equal(m.status(state).passed,0);
 assert.equal(m.status(state).next.id,l.id);
 assert.equal(m.result(4,5,state).min,false);
 assert.match(m.result(4,5,state).message,/разбор/);
 assert.match(m.page(state),/Лучший результат: 4 из 5/);
 assert.match(m.page({...state,active:{id:next.id}}),/Продолжить этот шаг/);
 state.completed[l.id]=record(5);
 assert.equal(m.status(state).passed,1);
 assert.equal(m.status(state).examples,5);
 assert.equal(m.status(state).next.id,next.id);
 assert.equal(m.result(5,5,state).min,true);
 assert.match(m.card(state),/href="#multiplication"/);
 assert.match(m.card(state),/5 из 100 примеров/);
});
test('cloud merge preserves all mastered steps across devices and weaker rematches',()=>{
 const make=(items)=>({version:1,hatched:0,completed:Object.fromEntries(items.map(l=>[l.id,record(5)])),days:{[date]:items.map(l=>l.id)}});
 const a=make(m.lessons.slice(0,10)), b=make(m.lessons.slice(10));
 const id=m.lessons[0].id;
 const c=progress.merge(progress.merge(a,b),{version:1,completed:{[id]:{...record(2),last:'2026-12-09'}},days:{'2026-12-09':[id]}});
 assert.equal(c.days[date].length,20);
 assert.equal(c.completed[id].best,5);
 assert.equal(m.status(c).complete,true);
 assert.equal(m.status(c).next,null);
 assert.equal(m.status(c).examples,100);
 assert.match(m.result(5,5,c).title,/Вся таблица пройдена/);
 assert.match(m.page(c),/Ты прошла всю таблицу/);
});

test('integrated family entry point runs incorrect and correct attempts for all 100 examples', {skip:!process.env.ISLANDS_FAMILY_BUILD},()=>{
 const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
 const handles={}, nodes=new Map(), lp=new Map();
 function node(id){
  if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,addEventListener(){},setAttribute(){},focus(){},replaceChildren(){},classList:{toggle(){},add(){},remove(){}}});
  return nodes.get(id);
 }
 const document={querySelector:node,querySelectorAll:()=>[],getElementById:id=>id==='family-account-slot'?null:node('#'+id),addEventListener:(name,fn)=>{handles[name]=fn;}};
 const phases=[];
 let pushes=0;
 let hash='#home';
 const location={get hash(){return hash;},set hash(v){hash=v.startsWith('#')?v:'#'+v;},protocol:'https:'};
 const window={islandsPilotChildId:'aed11111-2222-4333-8444-555555555555',islandsLearningReady:true,addEventListener(){},scrollTo(){},islandsProgressChanged(){pushes++;},islandsAppearance:{profile:()=>({photo:''}),theme:()=> 'system'},IslandsSound:{play:name=>phases.push(name)}};
 const ctx=vm.createContext({window,document,localStorage:{getItem:k=>lp.get(k)??null,setItem:(k,v)=>lp.set(k,v)},location,confirm:()=>true,setTimeout(){},clearTimeout(){},URL,console});
 const e=s=>vm.runInContext(s,ctx);
 const click=d=>handles.click({target:{closest:()=>({dataset:d})}});
 for(const name of ['content','olympiads','learning-state','daily-quest','extra-content','learning','ui','app'])e(fs.readFileSync(path.join(process.env.ISLANDS_FAMILY_BUILD,name+'.js'),'utf8'));
 assert.match(node('#main').innerHTML,/href="#multiplication"/);
 location.hash='#multiplication'; e('render()');
 assert.match(node('#main').innerHTML,/0 из 100 примеров/);
 for(const l of m.lessons){
  for(const attempt of ['one error','all correct']){
   click({start:l.id});
   assert.match(node('#main').innerHTML,/href="#multiplication"/);
   for(const [i,q] of l.questions.entries()){
    click({action:'hint'});assert.equal(node('#preview-question-hint').hidden,false);
    node('#preview-question-hint').hidden=true;
    const wrong=attempt==='one error'&&i===0;
    const option=wrong?q.options.find(x=>x!==q.answer):q.answer;
    click({answer:String(q.options.indexOf(option))});
    assert.match(node('#main').innerHTML,wrong?/На будущее:/ :/Почему:/);
    click({action:'next'});
   }
   const result=node('#main').innerHTML;
   assert.match(result,/href="#multiplication"/);
   assert.match(result,attempt==='one error'?/Попрактикуемся ещё/:/Шаг пройден|Вся таблица пройдена/);
   assert.equal(phases.at(-1),attempt==='one error'?'encourage':'win');
  }
 }
 assert.equal(e('window.IslandsMultiplication.status(state).complete'),true);
 assert.match(node('#main').innerHTML,/Вся таблица пройдена/);
 location.hash='#multiplication'; e('render()');
 assert.match(node('#main').innerHTML,/100 из 100 примеров/);
 assert.ok(pushes>=40);
});
