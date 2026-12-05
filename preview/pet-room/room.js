'use strict';
(()=>{
let db='islands-plusha-room-v1', progressKey='islands-preview-study-v1';
const familyMode=document.body?.dataset.roomMode==='family',studyUrl=document.body?.dataset.studyUrl||'../preview/';
let cloudFinished={};
const worldData={
 ice:{name:'Ледяной город',mark:'❄',line:'Город фонарей, снежных мостов и ледяных витражей.'},
 toys:{name:'Мастерская игрушек',mark:'✦',line:'За дверью не страшно: здесь чинят, собирают и оживляют игрушки.'},
 stars:{name:'Сад созвездий',mark:'✧',line:'В саду растут звёздные цветы и шепчутся кометы.'}
};
const levels={easy:['Лёгкий','Короткие вопросы, один шаг.'],medium:['Средний','Нужно сопоставить подсказки или решить в два шага.'],hard:['Олимпиадный','Задачи со смекалкой. Подсказки всегда доступны.']};
const gear=[
 ['scarf','Шарф с искоркой','обычный','scarf','ice-bridge','🧣'],
 ['glasses','Круглые очки','обычный','glasses','toys-boxes','👓'],
 ['watch','Звёздные часы','обычный','watch','stars-lamps','⌚'],
 ['hat','Тёплая шапка','редкий','hat','ice-signs','🧢'],
 ['bow','Лиловый бант','редкий','hat','toys-note','🎀'],
 ['lantern','Фонарь для комнаты','редкий','room','stars-map','🏮'],
 ['crown','Ледяная корона','редкий','hat','ice-post','👑'],
 ['vest','Жилет мастера','редкий','vest','toys-factory','🧥'],
 ['starroom','Звёздное окно','редкий','room','stars-patterns','🌟']
];
const list=window.ISLANDS_ROOM_MISSIONS??[];
const qs=s=>document.querySelector(s);
const main=qs('#roomMain');
const text=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const fresh=()=>({best:{},equipped:{},fed:0,mood:'calm',theme:'day'});
function safeRead(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}}
function keep(raw){
 const n=fresh();if(!raw||typeof raw!=='object')return n;
 for(const m of list){const v=raw.best?.[m.id];if(Number.isInteger(v)&&v>=0&&v<=m.questions.length)n.best[m.id]=v;}
 for(const g of gear){if(raw.equipped?.[g[3]]===g[0]&&passed(n,g[4]))n.equipped[g[3]]=g[0];}
 n.fed=Number.isSafeInteger(raw.fed)&&raw.fed>=0?Math.min(raw.fed,1+Object.keys(n.best).filter(id=>passed(n,id)).length):0;
 n.mood=['calm','fed','play','pat'].includes(raw.mood)?raw.mood:'calm';n.theme=raw.theme==='night'?'night':'day';return n;
}
function threshold(m){return Math.ceil(m.questions.length*.6);}
function passed(s,id){const m=list.find(x=>x.id===id);return !!m&&(s.best[id]??0)>=threshold(m);}
let state=familyMode?fresh():keep(safeRead(db)),level='easy',mission=null,model=null,roomTab='room';
function persist(next){try{localStorage.setItem(db,JSON.stringify(next));state=next;return true;}catch{tell('Не получилось сохранить. Проверь, что браузер разрешает хранить данные.');return false;}}
function tell(s){const el=qs('#roomStatus');el.textContent='';setTimeout(()=>{el.textContent=s;},25);}
function regular(){
 const p=safeRead(progressKey);
 return Object.keys({...cloudFinished,...p?.completed}).filter(id=>/^(math|russian|reading|world|english)-[0-9]+$/.test(id)).length;
}
const eligible=()=>regular()>=6;
const missionsWon=()=>list.filter(m=>passed(state,m.id)).length;
const treats=()=>Math.max(0,1+missionsWon()-state.fed);
function snd(kind){if(kind)window.IslandsSound?.play(kind);}
function applyTheme(){
 document.documentElement.dataset.theme=state.theme;const b=qs('[data-action=theme]');b.textContent=state.theme==='night'?'Дневная тема':'Ночная тема';b.setAttribute('aria-pressed',String(state.theme==='night'));
}
function locked(){return `<section class="locked panel"><span class="rare">Редкий спутник</span><h1>Домик Плюши</h1><p>Пройди шесть разных занятий на школьных островах. Уже пройденные засчитываются!</p><progress value="${Math.min(6,regular())}" max="6" aria-label="Занятия до открытия домика"></progress><p><b>${Math.min(6,regular())} из 6 занятий</b></p><a class="btn primary" href="${studyUrl}#home">К школьным островам</a></section>`;}
function roomScene(){
 const stage=missionsWon()>=6?'Мастер приключений':missionsWon()>=3?'Любопытная Плюша':'Малышка Плюша';
 const mood={calm:'Плюша рада тебя видеть!',fed:'Хрум! Плюше понравилось угощение.',play:'Плюша весело кружится!',pat:'Плюша довольно щурится.'}[state.mood];
 return `<section class="room-layout"><article class="panel room-card"><div class="space ${state.equipped.room?'room-'+state.equipped.room:''}"><div class="window" aria-hidden="true"><i>✦</i><i>✦</i><i>✧</i></div><div class="shelf" aria-hidden="true"><i></i><i></i><i></i></div><div class="rug" aria-hidden="true"></div><span class="model-fallback" aria-hidden="true"><svg viewBox="0 0 220 245"><defs><radialGradient id="fur-flat" cx="34%" cy="29%"><stop stop-color="#eeb98e"/><stop offset="1" stop-color="#ac6a48"/></radialGradient></defs><ellipse cx="110" cy="228" rx="65" ry="10" fill="#75466d" opacity=".23"/><rect x="72" y="173" width="29" height="53" rx="14" fill="#a96545"/><rect x="119" y="173" width="29" height="53" rx="14" fill="#a96545"/><ellipse cx="86" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="134" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="110" cy="153" rx="55" ry="62" fill="url(#fur-flat)"/><ellipse cx="110" cy="165" rx="34" ry="38" fill="#e3ac7e"/><ellipse cx="59" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(14 59 150)"/><ellipse cx="162" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(-14 162 150)"/><ellipse cx="65" cy="48" rx="18" ry="22" fill="#af7256"/><ellipse cx="155" cy="48" rx="18" ry="22" fill="#af7256"/><ellipse cx="110" cy="83" rx="65" ry="51" fill="url(#fur-flat)"/><ellipse cx="110" cy="104" rx="42" ry="27" fill="#ebbc91"/><ellipse cx="110" cy="94" rx="21" ry="10" fill="#5c3a33"/><circle cx="76" cy="80" r="6" fill="#30212a"/><circle cx="144" cy="80" r="6" fill="#30212a"/><circle cx="74" cy="78" r="2" fill="#fff0d9"/><circle cx="142" cy="78" r="2" fill="#fff0d9"/><path d="M94 114q9 7 16-2 7 9 16 2" fill="none" stroke="#704737" stroke-width="3" stroke-linecap="round"/></svg></span><canvas id="petCanvas" width="500" height="320" aria-label="Объёмная капибара Плюша"></canvas></div><p class="friendship"><b>${stage}</b> · ${missionsWon()} из ${list.length} миссий</p><p class="subtitle">Проведи пальцем по фигурке, чтобы повернуть. Можно и кнопкой.</p>
 <div class="row"><button data-action="spin">↻ Повернуть</button><button data-action="feed" ${treats()?'':'disabled'}>🍎 Покормить</button><button data-action="play">✦ Поиграть</button><button data-action="pat">♡ Погладить</button></div><p class="mood" id="mood">${mood}</p><p class="subtitle">Угощения: <b>${treats()}</b>. Новое угощение за каждую впервые пройденную миссию.</p></article>
 <article class="panel wardrobe"><h2>Гардероб</h2><p class="subtitle">Вещи открываются за миссии. Можно сочетать аксессуары.</p><div class="gear-grid">${gear.map(g=>{const open=passed(state,g[4]),on=state.equipped[g[3]]===g[0];return `<article class="item ${open?'':'closed'}"><span class="item-icon" aria-hidden="true">${g[5]}</span><b>${g[1]}</b><small>${g[2]}</small>${open?`<button data-gear="${g[0]}" aria-pressed="${on}">${on?'Снять':'Выбрать'}</button>`:`<span class="subtitle">${text(list.find(m=>m.id===g[4])?.title??'Новая миссия')}</span>`}</article>`;}).join('')}</div></article></section>`;
}
function portal(){
 return `<section class="panel portal"><h2>Порталы приключений</h2><div class="row" aria-label="Сложность">${Object.entries(levels).map(([id,[label]])=>`<button data-level="${id}" aria-pressed="${level===id}">${label}</button>`).join('')}</div><p class="subtitle">${levels[level][1]}</p><div class="world-grid">${Object.entries(worldData).map(([id,w])=>`<article class="world ${id}"><span class="world-mark" aria-hidden="true">${w.mark}</span><h3>${w.name}</h3><p>${w.line}</p>${list.filter(m=>m.world===id&&m.level===level).map(m=>`<button data-mission="${m.id}">${passed(state,m.id)?'✓ ':''}${text(m.title)}</button>`).join('')}</article>`).join('')}</div></section>`;
}
function sceneStatus(){
 const m=mission.data,q=m.questions[mission.i],chosen=mission.choice;
 return `<section class="panel quiz"><button data-action="back">К порталам</button><p class="subtitle">${worldData[m.world].name} · ${levels[m.level][0]} · ${mission.i+1} из ${m.questions.length}</p><h1>${text(m.title)}</h1><h2>${text(q.prompt)}</h2><div class="answers">${q.options.map((o,i)=>`<button data-answer="${i}" ${chosen===null?'':'disabled'} ${chosen===i?'data-chosen="true"':''}>${text(o)}</button>`).join('')}</div>${chosen===null?`<button data-action="hint" aria-expanded="${mission.hint}">Подсказка</button>${mission.hint?`<p class="hint">${text(q.hint)}</p>`:''}`:`<div class="feedback"><b>${q.options[chosen]===q.answer?'Верно!':'Давай разберёмся.'}</b><p>${text(q.explanation)}</p>${q.options[chosen]!==q.answer?`<p><b>Правильный ответ:</b> ${text(q.answer)}</p>`:''}</div><button class="primary" data-action="next">${mission.i+1===m.questions.length?'Завершить миссию':'Дальше'}</button>`}</section>`;
}
function result(){
 const m=mission.data,good=mission.score>=threshold(m),newGear=gear.find(g=>g[4]===m.id);
 return `<section class="panel result ${good?'celebration':''}">${good?'<div class="sparkles" aria-hidden="true"><i>✧</i><i>✦</i><i>✷</i><i>✦</i><i>✧</i></div>':''}<span class="rare">${worldData[m.world].name}</span><h1>${good?'Ура! Миссия пройдена!':'Ты сделала первый шаг!'}</h1><p>Правильных ответов: <b>${mission.score} из ${m.questions.length}</b>.</p><p>${good?(mission.first&&newGear?'Открыто: '+newGear[1]+' и угощение для Плюши.':'Лучший результат сохранён. Повтор не начисляет награду ещё раз.'):'Для новой награды нужно '+threshold(m)+' правильных ответа. Подсказки помогут в следующей попытке.'}</p><div class="row"><button class="primary" data-action="go-room">В домик</button><button data-action="back">К порталам</button><button data-mission="${m.id}">Повторить</button></div></section>`;
}
function draw(focus=false){
 const oldCanvas=qs('#petCanvas');
 const keepsModel=Boolean(model&&oldCanvas&&eligible()&&!mission&&roomTab==='room');
 if(!keepsModel){model?.destroy?.();model=null;}
 applyTheme();
 if(!eligible())main.innerHTML=locked();
 else if(mission)main.innerHTML=mission.done?result():sceneStatus();
 else main.innerHTML=`<section class="intro"><span class="rare">Редкий спутник · уютная игра без таймера</span><h1>Домик Плюши</h1><p>Поиграй с капибарой или отправься в новый мир за находками.</p><div class="row"><button data-action="go-room" aria-pressed="${roomTab==='room'}">Домик</button><button data-action="back" aria-pressed="${roomTab==='portals'}">Порталы и задания</button></div></section>`+(roomTab==='room'?roomScene():portal());
 let canvas=qs('#petCanvas');if(keepsModel&&canvas){canvas.replaceWith(oldCanvas);canvas=oldCanvas;}
 if(canvas&&window.IslandsPetModel){
  try{model??=window.IslandsPetModel.mount(canvas,{reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true});if(model){model.setState({...state.equipped,mood:state.mood==='calm'?'calm':'happy'});qs('.space').classList.add('rendered');}}catch{}
 }
 if(focus)main.focus({preventScroll:true});
}
function start(id){const m=list.find(x=>x.id===id);if(!eligible()||!m)return;mission={data:m,i:0,score:0,choice:null,hint:false,done:false};snd('open');draw(true);}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,a=d.action;
 if(d.level&&Object.hasOwn(levels,d.level)){level=d.level;snd();draw();qs('[data-level="'+level+'"]')?.focus();return;}
 if(d.mission){start(d.mission);return;}
 if(d.gear){const g=gear.find(x=>x[0]===d.gear);if(!g||!passed(state,g[4]))return;const equipped={...state.equipped};if(equipped[g[3]]===g[0])delete equipped[g[3]];else equipped[g[3]]=g[0];if(persist({...state,equipped})){snd('open');draw();qs('[data-gear="'+g[0]+'"]')?.focus();}return;}
 if(d.answer!==undefined&&mission&&!mission.done&&mission.choice===null){const q=mission.data.questions[mission.i],k=Number(d.answer);if(!Number.isInteger(k)||k<0||k>=q.options.length)return;
  mission.choice=k;const good=q.options[k]===q.answer;if(good)mission.score++;snd(good?'answer':'retry');draw();qs('[data-action=next]')?.focus();return;}
 if(a==='theme'){if(persist({...state,theme:state.theme==='day'?'night':'day'})){applyTheme();snd();}return;}
 if(!eligible())return;
 if(a==='back'||a==='go-room'){mission=null;roomTab=a==='back'?'portals':'room';snd('open');draw(true);return;}
 if(a==='hint'&&mission&&!mission.done&&mission.choice===null){mission.hint=!mission.hint;snd();draw();qs('[data-action=hint]')?.focus();return;}
 if(a==='next'&&mission&&!mission.done&&mission.choice!==null){
  if(mission.i+1<mission.data.questions.length){mission.i++;mission.choice=null;mission.hint=false;snd();draw(true);return;}
  const m=mission.data,first=!passed(state,m.id)&&mission.score>=threshold(m);
  if(!persist({...state,best:{...state.best,[m.id]:Math.max(state.best[m.id]??0,mission.score)}}))return;
  mission.first=first;mission.done=true;snd(mission.score>=threshold(m)?'win':'encourage');draw(true);return;
 }
 if(a==='spin'){model?.spin?.();snd('play');return;}
 if(['feed','play','pat'].includes(a)){
  if(a==='feed'&&!treats())return;
  const mood={feed:'fed',play:'play',pat:'pat'}[a];
  if(!persist({...state,mood,fed:state.fed+Number(a==='feed')}))return;
  snd(a);draw();if(a==='play')model?.spin?.();
  const message=qs('#mood');if(message)tell(message.textContent);qs('[data-action='+a+']')?.focus();
 }
});
async function startRoom(){
 if(!familyMode){draw();return;}
 function blocked(message, auth=false){
  main.innerHTML='<section class="panel locked"><h1>Домик Плюши</h1><p>'+message+'</p><a class="btn primary" href="/study">'+(auth?'Войти в игру':'К школьным островам')+'</a></section>';
 }
 try{
  const get=path=>fetch(path,{cache:'no-store',credentials:'same-origin'});
  const session=await get('/api/child/session');
  if(session.status===401){blocked('Сначала войди в свой профиль, чтобы открыть домик.',true);return;}
  if(!session.ok)throw Error('session');
  const {childId}=await session.json();
  if(!/^[a-f0-9-]{36}$/.test(childId))throw Error('profile');
  db='islands-plusha-room-v1:'+childId;
  progressKey='islands-child-'+childId;
  let offline=false;
  try {
   const r=await get('/api/child/progress');
   if(r.status===401){blocked('Войди снова, чтобы открыть домик.',true);return;}
   if(!r.ok)throw Error('progress');
   cloudFinished=(await r.json()).progress?.completed??{};
  } catch {
   if(!safeRead(progressKey)){blocked('Не удалось загрузить прогресс. Проверь интернет и открой домик ещё раз.');return;}
   offline=true;
  }
  state=keep(safeRead(db));
  draw();
  if(offline)tell('Показываем прогресс с этого устройства.');
 }catch{blocked('Не удалось загрузить профиль. Попробуй снова из игры.');}
}
startRoom();
})();
