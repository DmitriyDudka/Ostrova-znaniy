'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');
const out=process.env.ISLANDS_FAMILY_BUILD;
if(!out)throw Error('Build family mode and set ISLANDS_FAMILY_BUILD');
function fixture(old={}){
 const local=new Map(Object.entries(old)),dom=new Map(),hooks={};
 function node(id){
  if(!dom.has(id))dom.set(id,{innerHTML:'',textContent:'',value:'',hidden:true,addEventListener(){},setAttribute(){},focus(){},replaceChildren(){},classList:{toggle(){},add(){},remove(){}}});
  return dom.get(id);
 }
 const document={querySelector:node,querySelectorAll:()=>[],getElementById:id=>id==='family-account-slot'?null:node('#'+id),addEventListener:(k,fn)=>{hooks[k]=fn;}};
 let pushes=0;
 const window={islandsPilotChildId:'aed11111-2222-4333-8444-555555555555',islandsLearningReady:true,addEventListener(){},scrollTo(){},islandsProgressChanged(){pushes++;},islandsAppearance:{profile:()=>({photo:''}),theme:()=> 'system'}};
 const ctx=vm.createContext({window,document,localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)},location:{hash:'#home',protocol:'https:'},confirm:()=>true,setTimeout(){},clearTimeout(){},URL,console});
 const e=s=>vm.runInContext(s,ctx);
 for(const name of ['content','olympiads','learning-state','extra-content','learning','ui','app'])e(fs.readFileSync(path.join(out,name+'.js'),'utf8'));
 const click=data=>hooks.click({target:{closest:()=>({dataset:data})}});
 const type=value=>{node('#number-input').value=value;hooks.submit({target:{id:'number-answer'},preventDefault(){}});};
 return {e,local,click,type,node,window,pushes:()=>pushes};
}
test('all published lessons accept hits and misses through actual button and numeric-input handlers',()=>{
 const f=fixture(),rows=JSON.parse(JSON.stringify(f.e("LESSONS.filter(l=>!['daily'].includes(l.subject))")));
 assert.equal(rows.length,91);
 let count=0;
 for(const l of rows){
  for(const hit of [true,false]){
   f.click({start:l.id});
   for(const [i,q] of l.questions.entries()){
    f.click({action:'hint'});
    assert.equal(f.node('#preview-question-hint').hidden,false,l.id+':'+i);
    f.node('#preview-question-hint').hidden=true;
    const typed=l.subject==='math'&&i%2===0&&/^\d+$/.test(q.answer);
    if(typed)f.type(hit?q.answer:String(Number(q.answer)+1));
    else f.click({answer:String(q.options.indexOf(hit?q.answer:q.options.find(o=>o!==q.answer)))});
    assert.match(f.e("quiz(state.active.id)"),hit?/Почему:/ :/На будущее:/,l.id);
    f.click({action:'next'});count++;
   }
   assert.equal(f.e('lastResult.score'),hit?l.questions.length:0,l.id);
   assert.match(f.e('result()'),hit?/Отлично!/ :/Разобрать ответы/,l.id);
   assert.equal(f.e('state.completed['+JSON.stringify(l.id)+'].best'),l.questions.length,l.id);
  }
 }
 assert.equal(count,830);
 assert(f.pushes()>500);
});
test('family launcher preserves account controls and only uses family assets',()=>{
 const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
 assert.match(html,/<div id="family-account-slot" hidden>/);
 assert.match(html,/<form id="child-enroll"/);
 assert.match(html,/family-ui\.js\?v=13/);
 assert.doesNotMatch(html,/Тестовая версия|\/preview\//);
 const f=fixture();assert.doesNotMatch(f.e('home()'),/Проверка занятий/);
});
test('current device loads the same old learner key and merges results without overwriting it',()=>{
 const key='islands-child-aed11111-2222-4333-8444-555555555555';
 const older={version:1,name:'Тестовый профиль',completed:{'english-1':{best:6,attempts:1,last:'2026-12-04'}},days:{'2026-12-04':['english-1']},hatched:0};
 const f=fixture({[key]:JSON.stringify(older)});
 assert.equal(f.e('state.name'),'Тестовый профиль');
 assert.equal(f.e("state.completed['english-1'].best"),6);
 f.window.islandsApplyCloudProgress({version:1,completed:{'reading-5':{best:3,attempts:1,last:'2026-12-04'}},days:{'2026-12-04':['reading-5']},hatched:0,learning:{daily:{'2026-12-04':2}}});
 const final=JSON.parse(f.local.get(key));
 assert.equal(final.completed['english-1'].best,6);assert.equal(final.completed['reading-5'].best,3);
 assert.equal(final.learning.daily['2026-12-04'],2);assert.equal(final.name,'Тестовый профиль');
 assert(!f.local.has('islands-preview-study-v1'));
});

test('parent suggestions use local mistakes or cloud best scores without a report download',()=>{
 const {e}=fixture();
 assert.match(e('studyPanel()'),/после первого завершённого занятия/);
 e(`state.completed={
  'math-1':{best:8,last:'2026-12-04',wrong:[0,0,4,99]},
  'math-2':{best:3,last:'2026-12-04'},
  'reading-1':{best:LESSONS.find(l=>l.id==='reading-1').questions.length, last:'2026-12-04',wrong:[]},
  'daily-compass-5':{best:0,last:'2026-12-04',wrong:[0]}
 }`);
 const html=e('parent(true)');
 assert.match(html,/id="study-recommendations" open/);
 assert.match(html,/Ошибок в последней попытке на этом устройстве: 2/);
 assert.match(html,/Лучший сохранённый результат: 3 из/);
 assert.match(html,/data-start="math-1"/);
 assert.match(html,/data-start="math-2"/);
 assert.doesNotMatch(html,/data-start="(?:daily-compass-5|reading-1)"|Отчёт для разбора/);
 assert.match(html,/Скачать прогресс/);
 e(`state.completed={'math-1':{best:LESSONS.find(l=>l.id==='math-1').questions.length,last:'2026-12-04',wrong:[]}}`);
 assert.match(e('studyPanel()'),/нет тем, которые явно нужно повторить/);
});
