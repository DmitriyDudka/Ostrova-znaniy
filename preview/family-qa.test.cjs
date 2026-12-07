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
 for(const name of ['content','olympiads','learning-state','daily-quest','extra-content','learning','ui','app'])e(fs.readFileSync(path.join(out,name+'.js'),'utf8'));
 const click=data=>hooks.click({target:{closest:()=>({dataset:data})}});
 const type=value=>{node('#number-input').value=value;hooks.submit({target:{id:'number-answer'},preventDefault(){}});};
 return {e,local,click,type,node,window,pushes:()=>pushes};
}
test('all published lessons accept hits and misses through actual button and numeric-input handlers',()=>{
 const f=fixture(),rows=JSON.parse(JSON.stringify(f.e("LESSONS.filter(l=>!['daily','quest','multiplication'].includes(l.subject))")));
 assert.equal(rows.length,129);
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
 assert.equal(count,1150);
 assert(f.pushes()>500);
});
test('family launcher preserves account controls and only uses family assets',()=>{
 const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
 assert.match(html,/<div id="family-account-slot" hidden>/);
 assert.match(html,/<form id="child-enroll"/);
 assert.match(html,/family-ui\.js\?v=27/);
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

test('reserve recognizes an old profile without moving the eight original eggs',()=>{
 const key='islands-child-aed11111-2222-4333-8444-555555555555';
 const f=fixture();
 const ids=JSON.parse(f.e("JSON.stringify(LESSONS.filter(l=>['math','reading'].includes(l.subject)&&!l.id.endsWith('-16')&&!l.id.endsWith('-17')).slice(0,18).map(l=>l.id))"));
 const completed=Object.fromEntries(ids.map(id=>[id,{best:1,attempts:1,last:'2026-12-04'}]));
 completed['expedition-lighthouse']={best:3,attempts:1,last:'2026-12-04'};
 const old={version:1,name:'Проверка',completed,days:{'2026-12-04':ids},hatched:6,selected:5};
 const oldTab=fixture({[key]:JSON.stringify(old)});
 const {e}=oldTab;
 assert.equal(e('PETS.length'),8);assert.equal(e('state.hatched'),6);assert.equal(e('state.selected'),5);
 assert.equal(e('done()'),18);assert.match(e('home()'),/18 из 24 занятий для первых восьми питомцев/);
 assert.equal(e('RESERVE_FRIENDS[0].stat()'),3);
 oldTab.click({reserveFriend:'capy-plusha'});assert.equal(e('reserveSelected()'),undefined);
 oldTab.window.islandsApplyCloudProgress({...old,completed:{...completed,'expedition-lighthouse':{best:4,attempts:2,last:'2026-12-05'}}});
 assert.equal(e('RESERVE_FRIENDS[0].stat()'),4);
 assert.equal(e('state.hatched'),6);assert.equal(e("state.completed['expedition-lighthouse'].best"),4);
 assert.match(e('pets()'),/Капибара Плюша/);
 oldTab.click({reserveFriend:'capy-plusha'}); assert.equal(e('reserveSelected().id'),'capy-plusha');
 oldTab.click({reserveGear:'scarf'});assert.equal(e('reserveEquipped().id'),'scarf');
 assert.match(e('home()'),/Капибара Плюша/);
 assert.match(e('home()'),/Шарфик/);
 const again=fixture(Object.fromEntries(oldTab.local));assert.equal(again.e('reserveSelected().id'),'capy-plusha');
 assert.equal(again.e('reserveEquipped().id'),'scarf');
 oldTab.click({pet:'1'});assert.equal(e('reserveSelected()'),undefined);assert.equal(e('state.selected'),1);
});

test('retries do not inflate the reserve, and completing a mission reveals its own companion',()=>{
 const f=fixture(),{e}=f;
 e("state.completed['reading-1']={best:2,attempts:10,last:'2026-12-05'}");
 assert.equal(e("reserveCount('reading')"),1);
 assert.equal(e('RESERVE_FRIENDS[1].stat()'),1);
 for(const [lesson,friend] of [['reading-16','Зайка Клякса'],['world-16','Аксолотль Пузырёк'],['olympiad-workshop-1','Робот Пик'],['olympiad-workshop-2','Шуршик']]){
  assert.match(e('pets()'),new RegExp('data-start="'+lesson+'"'));
  const l=JSON.parse(e("JSON.stringify(LESSONS.find(l=>l.id==="+JSON.stringify(lesson)+"))"));
  f.click({start:lesson});
  for(const question of l.questions){
   f.click({answer:String(question.options.indexOf(question.answer))});f.click({action:'next'});
  }
  assert.match(e('result()'),new RegExp('Новые друзья: '+friend));
  assert.match(e('pets()'),new RegExp(friend));
 }
 assert.equal(e('state.hatched'),0);
});

test('Daily quest: featured before hero, one short quiz per subject, no penalty for mistakes, permanent wardrobe link',()=>{
 const f=fixture(),Q=f.window.IslandsDailyQuest;
 const home=f.e('home()');
 assert(home.indexOf('Миссия от Плюши')<home.indexOf('Целый мир открытий'));
 assert.match(f.e('dailyQuestPage()'),/3 коротких вопроса по математике и 3 по русскому/);
 assert.doesNotMatch(f.e('dailyQuestPage()'),/Вкусняшка|оставили сюрприз/);
 for(const subject of ['math','math','russian']){
  const id=Q.id(subject,Q.day());
  f.click({start:id});
  const questions=JSON.parse(f.e('JSON.stringify(state.active&&LESSONS.find(x=>x.id===state.active.id).questions)'));
  assert.equal(questions.length,3);
  for(const q of questions){
   f.click({answer:String(q.options.findIndex(v=>v!==q.answer))});
   assert.match(f.e('quiz(state.active.id)'),/На будущее/);
   f.click({action:'next'});
  }
  assert.match(f.e('result()'),/К квесту/);
 }
 assert.equal(f.e('state.days[questDate()].length'),2);
 assert.equal(f.e('state.questEarned'),true);
 assert.match(f.e('dailyQuestPage()'),/Квест выполнен!/);
 assert.match(f.e('dailyQuestPage()'),/К очкам Плюши/);
 assert.equal(f.e('done()'),0);
 f.window.islandsQuestState({day:Q.day(),available:true});
 assert.match(f.e('dailyQuestPage()'),/Открыть конверт/);
});

test('each of the seven rotating days has a reachable three-question quiz in both subjects',()=>{
 const f=fixture(),Q=f.window.IslandsDailyQuest;
 for(let i=0;i<7;i++){
  const today='2026-12-'+String(i+1).padStart(2,'0');
  Q.day=()=>today;
  for(const subject of ['math','russian']){
   const id=Q.id(subject,today);
   f.click({start:id});
   const questions=JSON.parse(f.e('JSON.stringify(LESSONS.find(x=>x.id===state.active.id).questions)'));
   assert.equal(questions.length,3);
   assert.equal(new Set(questions.map(q=>q.prompt)).size,3);
   for(const q of questions){
    assert(q.hint&&q.explanation);
    f.click({answer:String(q.options.indexOf(q.answer))});
    f.click({action:'next'});
   }
   assert.equal(f.e('lastResult.score'),3);
  }
  assert.equal(f.e('state.days[questDate()].length'),2);
 }
});
