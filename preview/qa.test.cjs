'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const dir=process.env.ISLANDS_PREVIEW_BUILD;
if(!dir)throw Error('Set ISLANDS_PREVIEW_BUILD to the output of preview/build.py');
const files=['content','olympiads','daily-quest','extra-content','learning','ui','app'];
function boot(){
 const raw=new Map(),disposed=new Map(),timers=[],empty=()=>({textContent:'',innerHTML:'',hidden:false,setAttribute(){},addEventListener(){},replaceChildren(){},showModal(){this.open=true;},focus(){},classList:{add(){},remove(){},toggle(){}}});
 const node=(sel)=>{if(!disposed.has(sel))disposed.set(sel,empty());return disposed.get(sel);};
 const context=vm.createContext({window:{scrollTo(){},addEventListener(){},islandsAppearance:{profile:()=>({surname:'',schoolName:'',hobbies:'',photo:''}),theme:()=> 'system'}},document:{querySelector:node,querySelectorAll:()=>[],getElementById:id=>node('#'+id),addEventListener(){}},
  localStorage:{getItem:k=>raw.get(k)??null,setItem(k,v){raw.set(k,v);}},location:{hash:'#home',protocol:'https:'},confirm:()=>true,addEventListener(){},
  setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout(){},URL,console});
 const evalJs=s=>vm.runInContext(s,context);
 for(const f of files)evalJs(fs.readFileSync(join(dir,f+'.js'),'utf8'));
 return {raw,evalJs,node,timers};
}
const plain=x=>JSON.parse(JSON.stringify(x));
test('School and olympiad lessons, 1 expedition, 30 daily cards; every authored answer is reachable',()=>{
 const e=boot().evalJs;
 const lessons=plain(e('LESSONS'));
 assert.equal(lessons.length,173);
 assert.equal(new Set(lessons.map(l=>l.id)).size,173);
 for(const [key,count] of Object.entries({math:22,russian:21,reading:21,world:21,english:21,olympiad:22}))assert.equal(lessons.filter(l=>l.subject===key).length,count,key);
 for(const [key,count] of Object.entries({warmup:6,explorer:6,challenge:5}))assert(lessons.filter(l=>l.olympiadLevel===key).length>=count,key);
 assert.equal(lessons.filter(l=>['warmup','explorer','challenge'].includes(l.olympiadLevel)).length,22);
 for(const l of lessons)for(const [i,q] of l.questions.entries()){
  const label=l.id+':'+(i+1);
  assert(q.prompt&&q.explanation&&q.answer,label);
  assert.equal(q.options.filter(a=>a===q.answer).length,1,label);
  assert.equal(q.options.length,new Set(q.options).size,label);
 }
 assert(e("LESSONS.flatMap(l=>l.questions).length")>=605);
});
test('grade each lesson both ways through actual quiz state and preserve the best result',()=>{
 const app=boot(),e=app.evalJs;
 const lessons=plain(e("LESSONS.filter(l=>!['daily','quest'].includes(l.subject)).map(l=>[l.id,l.questions.length])"));
 for(const [id,n] of lessons){
  const key=JSON.stringify(id);e('start('+key+')');
  for(let i=0;i<n;i++){
   const initial=e("quiz(state.active.id)");
   assert.match(initial,/id="preview-question-hint"/,id); assert(!initial.includes('<strong>Почему:</strong>'),id);
   e("answer(LESSONS.find(x=>x.id===state.active.id).questions[state.active.index].options.indexOf(LESSONS.find(x=>x.id===state.active.id).questions[state.active.index].answer));");
   assert.match(e("quiz(state.active.id)"),/Верно! Отличная работа/,id);
   assert.match(e("quiz(state.active.id)"),/<strong>Почему:<\/strong>/,id);e('next()');
  }
  assert.equal(e('lastResult.score'),n,id);assert.match(e('result()'),/Отлично!/,id);
  e('start('+key+')');
  for(let i=0;i<n;i++){e('answer(-1,"__wrong__")');assert.match(e('quiz(state.active.id)'),/На будущее/,id);e('next()');}
  assert.equal(e('lastResult.score'),0,id);assert.match(e('result()'),/Разобрать ответы/,id);
  assert.equal(e('state.completed['+key+'].best'),n,id);
 }
 assert(app.raw.has('islands-preview-study-v1'));
 assert(![...app.raw.keys()].some(x=>x.startsWith('islands-child-')));
});
test('daily compass persists two different subjects and refuses a third or undealt card',()=>{
 const app=boot(),e=app.evalJs;
 const ids=plain(e('previewDailySet(today())'));
 assert.notEqual(e('DAILY.find(x=>x.id==='+JSON.stringify(ids[0])+').kind'),e('DAILY.find(x=>x.id==='+JSON.stringify(ids[1])+').kind'));
 e('start('+JSON.stringify(ids[0])+')');assert.equal(e('state.active'),null);
 e("location.hash='#compass';previewSpin();previewSpin();");
 assert.equal(e('previewDrawn(previewMeta(),today())'),1,'only one draw while animating');
 assert.match(e('previewDailyPage()'),/compass-spinning/);
 assert.doesNotMatch(e('previewDailyPage()'),/data-start="daily-compass-/);
 assert.equal(e('previewAllowedDaily(previewDailySet(today())[0],today(),previewMeta())'),false);
 app.timers.find(t=>t.ms===1460).f();
 assert.match(e('previewDailyPage()'),/compass-card-reveal/);
 e('previewSpin()');app.timers.filter(t=>t.ms===1460).at(-1).f();
 assert.equal(e('previewSpin()'),false);
 assert.equal(e('previewDrawn(previewMeta(),today())'),2);
 assert.equal(e('previewDrawn(previewMeta(),"2040-01-02")'),0);
 for(const id of ids){
  e('start('+JSON.stringify(id)+');answer(0,DAILY.find(q=>q.id==='+JSON.stringify(id)+').questions[0].answer);next()');
  assert.equal(e('lastResult.score'),1);
 }
 assert.equal(e('done()'),0);
 e('previewStore({...previewMeta(),rewardOpened:true});previewQaResetCompass()');
 assert.equal(e('previewDrawn(previewMeta(),today())'),0);
 assert.equal(e('previewMeta().rewardOpened'),true);
});
test('profile stack is contiguous and an expedition reward is only redeemable once',()=>{
 const app=boot(),e=app.evalJs;
 assert.equal(e('previewRewardStatus({},3)'),'locked');
 e('previewChestOpen()');assert.equal(e('Boolean(previewMeta().rewardOpened)'),false);
 e('state.completed[EXPEDITION.id]={best:4};previewStore({reward:1});previewChestOpen();');
 assert.equal(e('previewRewardStatus(previewMeta(),4)'),'opened');
 assert.match(app.node('#reward-content').innerHTML,/Алый кристалл маяка/);
 assert.match(app.node('#reward-content').innerHTML,/expedition-ruby/);
 assert.match(app.node('#reward-content').innerHTML,/Выбрать сказку на вечер/);
 e('previewAcceptReward();previewAcceptReward();');assert.equal(e('previewRewardStatus(previewMeta(),4)'),'redeemed');
 const html=e('learnerProfile()');
 assert(html.indexOf('profile-stack')<html.indexOf('learner-card'));
 assert(html.indexOf('learner-card')<html.indexOf('Оформление'));assert(html.indexOf('Оформление')<html.lastIndexOf('Вход на другом устройстве'));
});
test('published preview uses only preview assets and has no registration or production sync code',()=>{
 const page=fs.readFileSync(join(dir,'index.html'),'utf8');
 assert.match(page,/noindex, nofollow/);
 assert.doesNotMatch(page,/family-ui\.js|\/child|child-enroll|rel="manifest"/);
 for(const file of page.matchAll(/(?:src|href)="(\/[^"]+)"/g))assert(file[1].startsWith('/preview/'),file[1]);
});

test('30 compass cards cover every rolling 15 days with two distinct subjects per day',()=>{
 const {DAILY,previewDailySet}=require('./learning.js');
 const byId=new Map(DAILY.map(card=>[card.id,card]));
 assert.equal(byId.size,30);
 assert.deepEqual(previewDailySet('2026-12-04'),['daily-compass-5','daily-compass-10']);
 const at=offset=>new Date(Date.UTC(2026,11,5+offset)).toISOString().slice(0,10);
 for(let offset=0;offset<46;offset++){
  const ids=[];
  for(let d=offset;d<offset+15;d++){
   const pair=previewDailySet(at(d));
   assert.equal(pair.length,2);
   assert.notEqual(byId.get(pair[0]).kind,byId.get(pair[1]).kind);
   ids.push(...pair);
  }
  assert.equal(new Set(ids).size,30);
 }
});

test('all compass exercises work on both correct and incorrect answers',()=>{
 for (const correct of [true,false]){
  const {evalJs:e}=boot();
  for(let i=0;i<15;i++){
   const day=new Date(Date.UTC(2026,11,5+i)).toISOString().slice(0,10);
   // Supply only the confirmed pair for the current fixture day.
   const ids=plain(e('previewDailySet('+JSON.stringify(day)+')'));
   e('previewAllowedDaily=id=>'+JSON.stringify(ids)+'.includes(id);');
   for(const id of ids){
    const l=JSON.stringify(id);
    e('start('+l+');');
    assert.equal(e('state.active.id'),id);
    e('var q=DAILY.find(l=>l.id==='+l+').questions[0]; answer(q.options.findIndex(x=>'+(correct?'x===q.answer':'x!==q.answer')+')); next();');
    assert.equal(e('lastResult.score'),correct?1:0);
   }
  }
 }
});

test('every Compass card can be drawn, answered both ways, and completed',()=>{
 const ids=new Set();
 for(let offset=0;offset<15;offset++){
  const app=boot(), e=app.evalJs;
  e(`Date=class extends Date{constructor(...a){super(...(a.length?a:[2026,11,5+${offset},12]));}};`);
  e('previewStore({daily:{[today()]:2}})');
  for(const id of plain(e('previewDailySet(today())'))){
   const key=JSON.stringify(id);
   for(const correct of [true,false]){
    e('start('+key+')');assert.equal(e('state.active?.id'),id);
    e(`{const q=DAILY.find(c=>c.id===${key}).questions[0];answer(q.options.indexOf(${correct?'q.answer':'q.options.find(x=>x!==q.answer)'}));}`);
    assert.match(e('quiz(state.active.id)'),correct?/Почему:/ :/На будущее:/);
    e('next()');
    assert.equal(e('lastResult.score'),correct?1:0,id);
    assert.match(e('result()'),/К компасу/);
   }
   assert.equal(e('state.completed['+key+'].best'),1,id);
   ids.add(id);
  }
 }
 assert.equal(ids.size,30);
});

test('series uses readable Russian labels and the room counts only regular lessons',()=>{
 const {evalJs:e,node}=boot();
 e("state.days={}; state.completed={};");
 assert.equal(e('seriesText()'),'0 дней');
 e("state.days={[today()]:['math-1']};");
 assert.equal(e('seriesText()'),'1 день');
 for(let i=1;i<3;i++)e("(()=>{const d=new Date();d.setDate(d.getDate()-"+i+");state.days[[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')]=['math-1'];})()");
 assert.equal(e('seriesText()'),'3 дня');
 assert.match(e('awards()'),/3 дня подряд/);
 assert.equal(e("state.completed={'daily-radio':{},'olympiad-mock':{},...Object.fromEntries(Array.from({length:5},(_,i)=>['math-'+(i+1),{}]))}; plushaHint()"),'Для открытия: 5 из 6 занятий');
 assert.equal(e("state.completed['russian-1']={}; plushaHint()"),'Плюша ждёт тебя!');
 assert.match(e('pets()'),/class="plusha-nav plusha-card"/);
});

test('study has four navigation links, an independent room shortcut, and no fire indicator',()=>{
 const html=fs.readFileSync(join(dir,'index.html'),'utf8');
 const nav=html.match(/<nav aria-label="Основное меню">([\s\S]*?)<\/nav>/)[1];
 assert.equal((nav.match(/data-nav=/g)||[]).length,4);
 assert.doesNotMatch(nav,/Плюши/);
 const rendered=boot().evalJs("home()");
 assert.match(rendered,/plusha-home-shortcut" href="\/preview\/pet-room\/"/);
 assert.match(rendered,/<strong>Домик Плюши<\/strong>/);
 assert.doesNotMatch(html,/🔥/);
 assert.match(html,/class="series-icon"/);
});
