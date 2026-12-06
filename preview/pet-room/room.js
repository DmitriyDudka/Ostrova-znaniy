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
const theme=window.IslandsRoomTheme?.create({preview:!familyMode,onChange:applyTheme});
const wardrobeSample=!familyMode&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('wardrobe')==='1';
const text=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const fresh=()=>({best:{},equipped:{},fed:0,mood:'calm'});
function safeRead(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}}
function keep(raw){
 const n=fresh();if(!raw||typeof raw!=='object')return n;
 for(const m of list){const v=raw.best?.[m.id];if(Number.isInteger(v)&&v>=0&&v<=m.questions.length)n.best[m.id]=v;}
 for(const g of gear){if(raw.equipped?.[g[3]]===g[0]&&passed(n,g[4]))n.equipped[g[3]]=g[0];}
 n.fed=Number.isSafeInteger(raw.fed)&&raw.fed>=0?Math.min(raw.fed,1+Object.keys(n.best).filter(id=>passed(n,id)).length):0;
 n.mood=['calm','fed','play','pat'].includes(raw.mood)?raw.mood:'calm';return n;
}
function threshold(m){return Math.ceil(m.questions.length*.6);}
function passed(s,id){const m=list.find(x=>x.id===id);return !!m&&(s.best[id]??0)>=threshold(m);}
let state=familyMode?fresh():keep(safeRead(db)),level='easy',mission=null,model=null,roomTab='room';
function persist(next){try{localStorage.setItem(db,JSON.stringify(next));state=next;return true;}catch{tell('Не получилось сохранить. Проверь, что браузер разрешает хранить данные.');return false;}}
function tell(s){const el=qs('#roomStatus');el.textContent='';setTimeout(()=>{el.textContent=s;},25);}
function regular(){
 if(wardrobeSample)return 6;
 const p=safeRead(progressKey);
 return Object.keys({...cloudFinished,...p?.completed}).filter(id=>/^(math|russian|reading|world|english)-[0-9]+$/.test(id)).length;
}
const eligible=()=>regular()>=6;
const missionsWon=()=>list.filter(m=>passed(state,m.id)).length;
const treats=()=>Math.max(0,1+missionsWon()-state.fed);
function snd(kind){if(kind)window.IslandsSound?.play(kind);}
function modelState(){return {...state.equipped,theme:theme?.resolved()??'day'};}
function applyTheme(){
 const resolved=theme?.resolved()??'day',mode=theme?.mode()??'system';
 document.documentElement.dataset.theme=resolved;
 const selector=qs('#roomTheme');if(selector)selector.value=mode;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',resolved==='night'?'#191429':'#f6f2ff');
 model?.setState(modelState());
}
function gearLayers(){
 const e=state.equipped;
 return [
  e.vest&&'<path data-garment="vest" d="M75 132q14 15 35 14t36-14l11 22-4 36q-43 20-84 0l-4-36z" fill="#438b81" stroke="#286e67" stroke-width="2"/><path d="M110 145v47" stroke="#bce6cf" stroke-width="3"/><g fill="#eec279"><circle cx="117" cy="158" r="3"/><circle cx="117" cy="177" r="3"/></g>',
  e.scarf&&'<g data-garment="scarf" fill="#e97e8b" stroke="#b95072" stroke-width="2"><path d="M65 122q45 16 90 0l-3 15q-41 13-84 0z"/><path d="M134 131l20-1 8 45-18 3z"/><path d="M145 168l14-3" stroke="#ffc3ca"/></g>',
  e.watch&&'<g data-garment="watch"><path d="M153 167l20 5" stroke="#7043a0" stroke-width="8" stroke-linecap="round"/><circle cx="167" cy="171" r="8" fill="#ffd06a"/><circle cx="167" cy="171" r="5" fill="#fff3cd"/><path d="M167 167v4l3 2" fill="none" stroke="#714b91" stroke-width="1.5"/></g>',
  e.glasses&&'<g data-garment="glasses" fill="#b9ddfd" fill-opacity=".26" stroke="#49366b" stroke-width="3"><circle cx="76" cy="80" r="16"/><circle cx="144" cy="80" r="16"/><path d="M92 80q18-10 36 0M59 76l-6-4m108 4l6-4" fill="none"/></g>',
  e.hat==='hat'&&'<g data-garment="hat" fill="#9475d0" stroke="#634dab" stroke-width="2"><path d="M57 55q0-34 51-36 49-2 56 34-56 12-107 2z"/><path d="M54 52q60 13 113-2v12q-51 15-111 2z" fill="#754db8"/><circle cx="113" cy="18" r="10" fill="#f3a5cc"/></g>',
  e.hat==='bow'&&'<g data-garment="bow" fill="#ba83e1" stroke="#7845a8" stroke-width="2"><path d="M147 41q-29-20-26 13 3 12 26-2 27 16 29-3 0-23-29-8z"/><circle cx="148" cy="47" r="6" fill="#ffc2e4"/></g>',
  e.hat==='crown'&&'<g data-garment="crown" fill="#b2e8ff" stroke="#6b9ee5" stroke-width="2"><path d="M78 53l-5-23 23 10 14-22 14 22 23-10-5 23q-30 7-64 0z"/><path d="M110 32l7 8-7 8-7-8z" fill="#fff3aa"/></g>'
 ].filter(Boolean).join('');
}
function locked(){
 const count=Math.min(6,regular()),remaining=6-count;
 const ending=remaining===1?'занятие':remaining<=4?'занятия':'занятий';
 return `<section class="locked panel"><span class="rare">Дверца пока закрыта</span><h1>Домик Плюши</h1><p>Закончи 6 разных занятий на школьных островах, и Плюша откроет тебе дверь. Можно выбрать любой школьный предмет.</p><progress value="${count}" max="6" aria-label="Занятия до открытия домика"></progress><p>Пройдено: <b>${count} из 6.</b> ${remaining===1?'Осталось ещё одно занятие!':`Осталось ещё ${remaining} ${ending}.`}</p><a class="btn primary" href="${studyUrl}#home">Выбрать занятие</a></section>`;
}
function petStage(compact=false){return `<div class="space ${compact?'award-space':''} ${state.equipped.room?'room-'+state.equipped.room:''}"><div class="window" aria-hidden="true"><i>✦</i><i>✦</i><i>✧</i></div><div class="shelf" aria-hidden="true"><i></i><i></i><i></i></div><div class="rug" aria-hidden="true"></div><span class="room-light" aria-hidden="true"></span><span class="model-fallback" aria-hidden="true"><svg viewBox="0 0 220 245"><defs><radialGradient id="fur-flat" cx="34%" cy="29%"><stop stop-color="#eeb98e"/><stop offset="1" stop-color="#ac6a48"/></radialGradient></defs><ellipse cx="110" cy="228" rx="65" ry="10" fill="#75466d" opacity=".23"/><rect x="72" y="173" width="29" height="53" rx="14" fill="#a96545"/><rect x="119" y="173" width="29" height="53" rx="14" fill="#a96545"/><ellipse cx="86" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="134" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="110" cy="153" rx="55" ry="62" fill="url(#fur-flat)"/><ellipse cx="110" cy="165" rx="34" ry="38" fill="#e3ac7e"/><ellipse cx="59" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(14 59 150)"/><ellipse cx="162" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(-14 162 150)"/><ellipse cx="65" cy="48" rx="18" ry="22" fill="#af7256"/><ellipse cx="155" cy="48" rx="18" ry="22" fill="#af7256"/><ellipse cx="110" cy="83" rx="65" ry="51" fill="url(#fur-flat)"/><ellipse cx="110" cy="104" rx="42" ry="27" fill="#ebbc91"/><ellipse cx="110" cy="94" rx="21" ry="10" fill="#5c3a33"/><circle cx="76" cy="80" r="6" fill="#30212a"/><circle cx="144" cy="80" r="6" fill="#30212a"/><circle cx="74" cy="78" r="2" fill="#fff0d9"/><circle cx="142" cy="78" r="2" fill="#fff0d9"/><path d="M94 114q9 7 16-2 7 9 16 2" fill="none" stroke="#704737" stroke-width="3" stroke-linecap="round"/>${gearLayers()}</svg></span><canvas id="petCanvas" width="500" height="320" aria-label="Объёмная капибара Плюша"></canvas><span class="scene-emote" aria-hidden="true"><i></i><i></i><i></i></span></div>`;}
function roomScene(){
 const stage=missionsWon()>=6?'Мастер приключений':missionsWon()>=3?'Любопытная Плюша':'Малышка Плюша';
 const mood={calm:'Плюша рада тебя видеть!',fed:'Хрум! Плюше понравилось угощение.',play:'Плюша весело кружится!',pat:'Плюша довольно щурится.'}[state.mood];
 return `<section class="room-layout"><article class="panel room-card">${petStage()}<p class="friendship"><b>${stage}</b> · ${missionsWon()} из ${list.length} миссий</p><p class="subtitle">Проведи пальцем по фигурке, чтобы повернуть. Можно и кнопкой.</p>
 <div class="row"><button data-action="spin">↻ Повернуть</button><button data-action="feed" ${treats()?'':'disabled'}>🍎 Покормить</button><button data-action="play">✦ Поиграть</button><button data-action="pat">♡ Погладить</button></div><p class="mood" id="mood">${mood}</p><p class="subtitle">Угощения: <b>${treats()}</b>. Новое угощение за каждую впервые пройденную миссию.</p></article>
 <article class="panel wardrobe"><h2>Гардероб</h2><p class="subtitle">Новая вещь примеряется сразу. Можно менять аксессуары и сочетать их.</p><div class="gear-grid">${gear.map(g=>{const open=passed(state,g[4]),on=state.equipped[g[3]]===g[0];return `<article class="item ${open?'':'closed'}"><span class="item-icon" aria-hidden="true">${g[5]}</span><b>${g[1]}</b><small>${g[2]}</small>${open?`<button data-gear="${g[0]}" aria-pressed="${on}">${on?'Снять':'Выбрать'}</button>`:`<span class="subtitle">${text(list.find(m=>m.id===g[4])?.title??'Новая миссия')}</span>`}</article>`;}).join('')}</div></article></section>`;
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
 return `<section class="panel result ${good?'celebration':''}">${good?'<div class="sparkles" aria-hidden="true"><i>✧</i><i>✦</i><i>✷</i><i>✦</i><i>✧</i></div>':''}<span class="rare">${worldData[m.world].name}</span><h1>${good?'Ура! Миссия пройдена!':'Ты сделала первый шаг!'}</h1><p>Правильных ответов: <b>${mission.score} из ${m.questions.length}</b>.</p><p>${good?(mission.first&&newGear?'Новинка: '+newGear[1]+'. '+(newGear[3]==='room'?'Уже в домике!':'Плюша уже примерила её!')+' И ещё одно угощение.':'Лучший результат сохранён. Повтор не начисляет награду ещё раз.'):'Для новой награды нужно '+threshold(m)+' правильных ответа. Подсказки помогут в следующей попытке.'}</p>${mission.first&&newGear?petStage(true):''}<div class="row"><button class="primary" data-action="go-room">В домик</button><button data-action="back">К порталам</button><button data-mission="${m.id}">Повторить</button></div></section>`;
}
let waitingFor3D=false,failed3D=false;
function upgradeModel(){
 const canvas=qs('#petCanvas');
 if(!canvas||failed3D)return;
 if(model){model.setState(modelState());qs('.space').classList.add('rendered');return;}
 if(waitingFor3D)return;
 waitingFor3D=true;
 // First paint the character and controls. Locked rooms never load the engine.
 const mount=()=>{
  waitingFor3D=false;
  const target=qs('#petCanvas');
  if(!target)return;
  const scene=target.closest('.space');
  if(scene?.dataset.reaction){waitingFor3D=true;setTimeout(()=>{if(scene.isConnected)delete scene.dataset.reaction;mount();},1400);return;}
  try{
   model=window.IslandsPetModel?.mount(target,{reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true});
   if(model){model.setState(modelState());target.closest('.space')?.classList.add('rendered');}
   else failed3D=true;
  }catch{failed3D=true;}
 };
 const load=()=>{
  if(!qs('#petCanvas')){waitingFor3D=false;return;}
  if(window.IslandsPetModel){mount();return;}
  const script=document.createElement('script');
  script.src='pet-model-three.js?v=18';
  script.async=true;
  script.onload=mount;
  script.onerror=()=>{waitingFor3D=false;failed3D=true;};
  document.head.append(script);
 };
 const idle=()=>typeof window.requestIdleCallback==='function'?window.requestIdleCallback(load,{timeout:850}):setTimeout(load,80);
 // Even on WebKit without requestIdleCallback, paint the 2D room first.
 if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(()=>window.requestAnimationFrame(idle));else idle();
}
function draw(focus=false,reaction=null){
 const oldCanvas=qs('#petCanvas');
 const keepsModel=Boolean(model&&oldCanvas&&eligible()&&((!mission&&roomTab==='room')||(mission?.done&&mission.first)));
 if(!keepsModel){model?.destroy?.();model=null;}
 applyTheme();
 if(!eligible())main.innerHTML=locked();
 else if(mission)main.innerHTML=mission.done?result():sceneStatus();
 else main.innerHTML=`<section class="intro"><span class="rare">Редкий спутник · уютная игра без таймера</span><h1>Домик Плюши</h1><p>Поиграй с капибарой или отправься в новый мир за находками.</p><div class="row"><button data-action="go-room" aria-pressed="${roomTab==='room'}">Домик</button><button data-action="back" aria-pressed="${roomTab==='portals'}">Порталы и задания</button></div></section>`+(roomTab==='room'?roomScene():portal());
 let canvas=qs('#petCanvas');if(keepsModel&&canvas){canvas.replaceWith(oldCanvas);canvas=oldCanvas;}
 if(canvas)upgradeModel();
 if(reaction)react(reaction);
 if(focus)main.focus({preventScroll:true});
}
function react(kind){
 const scene=qs('.space');if(!scene)return;
 const symbols={feed:['·','🍎','·'],play:['✦','♪','✧'],pat:['♡','♥','♡'],unlock:['✧','✦','✧'],equip:['·','✦','·'],spin:['','↻','']};
 scene.dataset.reaction=kind;
 scene.querySelectorAll?.('.scene-emote i').forEach((el,i)=>el.textContent=symbols[kind]?.[i]??'');
 if(kind==='spin')model?.spin?.();
 else model?.react?.(kind);
}
document.addEventListener('change',ev=>{
 if(ev.target.id==='roomTheme')theme?.setMode(ev.target.value);
});
function start(id){const m=list.find(x=>x.id===id);if(!eligible()||!m)return;mission={data:m,i:0,score:0,choice:null,hint:false,done:false};snd('open');draw(true);}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,a=d.action;
 if(d.level&&Object.hasOwn(levels,d.level)){level=d.level;snd();draw();qs('[data-level="'+level+'"]')?.focus();return;}
 if(d.mission){start(d.mission);return;}
 if(d.gear){const g=gear.find(x=>x[0]===d.gear);if(!g||!passed(state,g[4]))return;const equipped={...state.equipped};if(equipped[g[3]]===g[0])delete equipped[g[3]];else equipped[g[3]]=g[0];if(persist({...state,equipped})){snd('equip');draw(false,'equip');qs('[data-gear="'+g[0]+'"]')?.focus();}return;}
 if(d.answer!==undefined&&mission&&!mission.done&&mission.choice===null){const q=mission.data.questions[mission.i],k=Number(d.answer);if(!Number.isInteger(k)||k<0||k>=q.options.length)return;
  mission.choice=k;const good=q.options[k]===q.answer;if(good)mission.score++;snd(good?'answer':'retry');draw();qs('[data-action=next]')?.focus();return;}
 if(!eligible())return;
 if(a==='back'||a==='go-room'){mission=null;roomTab=a==='back'?'portals':'room';snd('open');draw(true);return;}
 if(a==='hint'&&mission&&!mission.done&&mission.choice===null){mission.hint=!mission.hint;snd();draw();qs('[data-action=hint]')?.focus();return;}
 if(a==='next'&&mission&&!mission.done&&mission.choice!==null){
  if(mission.i+1<mission.data.questions.length){mission.i++;mission.choice=null;mission.hint=false;snd();draw(true);return;}
  const m=mission.data,first=!passed(state,m.id)&&mission.score>=threshold(m);
  const newItem=first?gear.find(g=>g[4]===m.id):null;
  const equipped=newItem?{...state.equipped,[newItem[3]]:newItem[0]}:state.equipped;
  if(!persist({...state,equipped,best:{...state.best,[m.id]:Math.max(state.best[m.id]??0,mission.score)}}))return;
  mission.first=first;mission.done=true;
  snd(newItem?'unlock':mission.score>=threshold(m)?'win':'encourage');
  draw(true,newItem?'unlock':null);return;
 }
 if(a==='spin'){draw(false,'spin');qs('[data-action=spin]')?.focus();return;}
 if(['feed','play','pat'].includes(a)){
  if(a==='feed'&&!treats())return;
  const mood={feed:'fed',play:'play',pat:'pat'}[a];
  if(!persist({...state,mood,fed:state.fed+Number(a==='feed')}))return;
  snd(a);draw(false,a);
  const message=qs('#mood');if(message)tell(message.textContent);qs('[data-action='+a+']')?.focus();
 }
});
async function startRoom(){
 applyTheme();
 if(!familyMode){
  if(wardrobeSample){
   db='islands-plusha-room-v1:wardrobe-sample';
   const previous=safeRead(db);
   state=previous?keep(previous):{...fresh(),best:Object.fromEntries(list.map(m=>[m.id,m.questions.length])),equipped:{scarf:'scarf'}};
   const label=qs('.top .test');if(label)label.textContent='Примерка · все вещи открыты только в этом примере';
  }
  draw();return;
 }
 function blocked(message, auth=false){
  main.innerHTML='<section class="panel locked"><h1>Домик Плюши</h1><p>'+message+'</p><a class="btn primary" href="/study">'+(auth?'Войти в игру':'К школьным островам')+'</a></section>';
 }
 try{
  const get=path=>fetch(path,{cache:'no-store',credentials:'same-origin'});
  let pack=null;
  try {
   const r=await get('/api/child/progress');
   if(r.status===401){blocked('Сначала войди в свой профиль, чтобы открыть домик.',true);return;}
   if(r.ok)pack=await r.json();
  } catch {}
  let childId=pack?.childId;
  if(!childId){
   const session=await get('/api/child/session');
   if(session.status===401){blocked('Сначала войди в свой профиль, чтобы открыть домик.',true);return;}
   if(!session.ok)throw Error('session');
   ({childId}=await session.json());
  }
  if(!/^[a-f0-9-]{36}$/.test(childId))throw Error('profile');
  db='islands-plusha-room-v1:'+childId;
  progressKey='islands-child-'+childId;
  const offline=!pack;
  if(offline&&!safeRead(progressKey)){blocked('Не удалось загрузить прогресс. Проверь интернет и открой домик ещё раз.');return;}
  cloudFinished=pack?.progress?.completed??{};
  state=keep(safeRead(db));
  draw();
  if(offline)tell('Показываем прогресс с этого устройства.');
 }catch{blocked('Не удалось загрузить профиль. Попробуй снова из игры.');}
}
startRoom();
})();
