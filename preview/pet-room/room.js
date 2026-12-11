'use strict';
(()=>{
let db='islands-plusha-room-v1', progressKey='islands-preview-study-v1';
const familyMode=document.body?.dataset.roomMode==='family',studyUrl=document.body?.dataset.studyUrl||'../preview/';
let cloudFinished={},cloudQuest=false;
const worldData={
 ice:{name:'Ледяной город',mark:'❄',line:'Город фонарей, снежных мостов и ледяных витражей.'},
 toys:{name:'Мастерская игрушек',mark:'✦',line:'За дверью не страшно: здесь чинят, собирают и оживляют игрушки.'},
 stars:{name:'Сад созвездий',mark:'✧',line:'В саду растут звёздные цветы и шепчутся кометы.'}
};
const levels={easy:['Лёгкий','Короткие вопросы, один шаг.'],medium:['Средний','Нужно сопоставить подсказки или решить в два шага.'],hard:['Олимпиадный','Задачи со смекалкой. Подсказки всегда доступны.']};
const classics=[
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
const palettes=['#d7668a','#45a99e','#685ec6','#ba8337','#466fb0'];
const collection={
 scarf:['Шарфы','Мятный шарф','Шарф ночного неба','Медовый шарф','Полосатый шарф'],
 glasses:['Очки','Мятные очки','Лиловые очки','Янтарные очки','Голубые очки'],
 watch:['Часы','Часы с листиком','Лунные часы','Солнечные часы','Часы мореплавателя'],
 hat:['Шапки','Мятная шапка','Лунная шапка','Медовая шапка','Шапка морехода'],
 bow:['Банты','Мятный бант','Лунный бант','Янтарный бант','Голубой бант'],
 lantern:['Фонари','Фонарь светлячков','Лунный фонарь','Фонарь с солнцем','Морской фонарь'],
 crown:['Короны','Корона листьев','Лунная корона','Солнечная корона','Морская корона'],
 vest:['Жилеты','Жилет садовницы','Лиловый жилет','Жилет следопыта','Жилет моряка'],
 starroom:['Окна','Окно в сад','Окно на Луну','Окно на закат','Окно на море'],
 rug:['Коврики','Луговой коврик','Лунный коврик','Медовый коврик','Морской коврик'],
 plant:['Растения','Мятный росток','Лиловый цветок','Золотой цветок','Морской суккулент'],
 curtain:['Шторы','Мятные шторы','Сиреневые шторы','Шторы цвета мёда','Голубые шторы'],
 desk:['Столы','Стол с ноутбуком','Стол для рисования','Стол с книжками','Стол с настольной лампой']
};
const roomExtras=[
 ['rug','Коврик с облачком','обычный','rug',null,'◈',6],
 ['plant','Цветок в горшке','обычный','plant',null,'✿',6],
 ['curtain','Персиковые шторы','обычный','curtain',null,'▥',6],
 ['desk','Простой стол без компьютера','обычный','desk',null,'▤',6]
];
const gear=[...classics,...roomExtras].reduce((all,g,i)=>all.concat([
 [...g.slice(0,6),g[6]??0,palettes[0],g[0]],
 ...collection[g[0]].slice(1).map((title,j)=>[g[0]+'-'+(j+2),title,j>=2?'редкий':'обычный',g[3],null,g[5],7+j*3+i%3,palettes[j+1],g[0]])
]),[]).concat([['glasses-6','Очки «Звёздный след»','редкий','glasses',null,'✦',0,'#ffcc59','glasses']]);
const isFurniture=g=>['room','rug','plant','curtain','desk'].includes(g[3]);
const questUnlocked=()=>cloudQuest||window.IslandsDailyQuest?.earned(safeRead(progressKey))===true;
const gearOpen=(g,s)=>wardrobeSample||(g[0]==='glasses-6'?questUnlocked():g[4]?passed(s,g[4]):regular()>=g[6]);
const itemById=id=>gear.find(g=>g[0]===id);
const lessonWord=n=>n%100>=11&&n%100<=14?'занятий':n%10===1?'занятие':n%10>=2&&n%10<=4?'занятия':'занятий';
const moods={calm:'Плюша рада тебя видеть!',fed:'Хрум! Плюше понравилось угощение.',play:'Плюша весело кружится!',pat:'Плюша довольно щурится.',wave:'Плюша машет тебе лапкой!',tickle:'Хи-хи! Плюше щекотно.',nap:'Тише… Плюша сладко зевает.',dance:'Плюша танцует!'};
const actions={feed:['🍎','Покормить','fed'],play:['✦','Поиграть','play'],pat:['♡','Погладить','pat'],wave:['✋','Помахать','wave'],tickle:['❋','Пощекотать','tickle'],nap:['☾','Вздремнуть','nap'],dance:['♫','Потанцевать','dance']};
const foodRules=window.IslandsFoodMissions;
const foods=foodRules?.foods??{
 apple:{emoji:'🍎',label:'Яблоко',bite:'яблоко',legacy:true},
 berry:{emoji:'🫐',label:'Ягоды',bite:'ягоды',legacy:true},
 carrot:{emoji:'🥕',label:'Морковка',bite:'морковку',legacy:true},
 pear:{emoji:'🍐',label:'Груша',bite:'грушу',legacy:true},
 biscuit:{emoji:'🍪',label:'Печенье',bite:'печенье',legacy:true}
};
const list=window.ISLANDS_ROOM_MISSIONS??[];
const qs=s=>document.querySelector(s);
const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const fromPairs=pairs=>pairs.reduce((out,pair)=>(out[pair[0]]=pair[1],out),{});
const main=qs('#roomMain');
const theme=window.IslandsRoomTheme?.create({preview:!familyMode,onChange:applyTheme});
const wardrobeSample=!familyMode&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('wardrobe')==='1';
const text=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const fresh=()=>({best:{},equipped:{},fed:0,mood:'calm',pantry:foodRules?.clean()});
function safeRead(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}}
function keep(raw){
 const n=fresh();if(!raw||typeof raw!=='object')return n;
 for(const m of list){const v=raw.best?.[m.id];if(Number.isInteger(v)&&v>=0&&v<=m.questions.length)n.best[m.id]=v;}
 for(const g of gear){if(raw.equipped?.[g[3]]===g[0]&&gearOpen(g,n))n.equipped[g[3]]=g[0];}
 n.fed=Number.isSafeInteger(raw.fed)&&raw.fed>=0?Math.min(raw.fed,1+Object.keys(n.best).filter(id=>passed(n,id)).length):0;
 n.pantry=foodRules?foodRules.clean(raw.pantry):raw.pantry;
 n.mood=has(moods,raw.mood)?raw.mood:'calm';if(has(foods,raw.lastFood))n.lastFood=raw.lastFood;return n;
}
function threshold(m){return Math.ceil(m.questions.length*.6);}
function passed(s,id){const m=list.find(x=>x.id===id);return !!m&&(s.best[id]??0)>=threshold(m);}
let state=familyMode?fresh():keep(safeRead(db)),level='easy',mission=null,model=null,roomTab='room',category=null,trying=null,zoom=1,food='apple';
function persist(next){try{localStorage.setItem(db,JSON.stringify(next));state=next;return true;}catch{tell('Не получилось сохранить. Проверь, что браузер разрешает хранить данные.');return false;}}
function tell(s){const el=qs('#roomStatus');el.textContent='';setTimeout(()=>{el.textContent=s;},25);}
function regular(){
 if(wardrobeSample)return 50;
 const p=safeRead(progressKey);
 return Object.keys({...cloudFinished,...p?.completed}).filter(id=>/^(math|russian|reading|world|english)-[0-9]+$/.test(id)).length;
}
const eligible=()=>regular()>=6||questUnlocked();
const missionsWon=()=>list.filter(m=>passed(state,m.id)).length;
const legacyTreats=()=>Math.max(0,1+missionsWon()-state.fed);
const countFood=id=>state.pantry?.stock?.[id]??0;
const canFeed=id=>has(foods,id)&&(countFood(id)>0||(foods[id].legacy&&legacyTreats()>0));
function refreshState(){const saved=safeRead(db);if(saved&&typeof saved==='object')state=keep(saved);}
function foodBoard(){
 const date=foodRules?.today(),legacy=legacyTreats();
 return `<section class="room-food" aria-labelledby="roomFoodTitle"><div class="room-food-head">
  <div><span class="room-food-kicker">Задания дня</span><h2 id="roomFoodTitle">Добыть еду</h2></div><p>Выбери угощение и реши три коротких задания. Заработанное можно оставить на потом.</p></div>
  ${foodRules?'':'<p class="room-food-caption" role="status">Задания пока не загрузились. Попробуй обновить страницу; запас угощений доступен.</p>'}
  <div class="room-food-grid">${Object.entries(foods).map(([id,x])=>{
   const ready=countFood(id),claimed=!!date&&!foodRules.canEarn(state.pantry,id,date),legacyOnly=!ready&&x.legacy&&legacy>0;
   return `<article class="room-food-card"><button type="button" class="room-food-open" data-food="${id}" aria-label="${x.label}: ${x.subject??'задания'}. В запасе: ${ready}" ${!foodRules?'disabled':''}><span class="room-food-icon" aria-hidden="true">${x.emoji}</span><b class="room-food-title">${x.label}</b><span class="room-food-count" aria-label="В запасе: ${ready}">${ready}</span><small class="room-food-subject">${x.subject??'Угощение'}</small></button>
    ${canFeed(id)?`<button type="button" class="room-food-feed" data-feed-food="${id}" aria-label="Покормить: ${x.label}">${legacyOnly?'Из запаса':'Покормить'}</button>`:''}
    ${claimed?`<small class="room-food-claimed">Сегодня уже добыто</small>`:''}</article>`;
  }).join('')}</div><p class="room-food-caption">Общий запас: <b>${legacy}</b>. Он сохраняется и пополняется за первые победы в порталах.</p>
  <p class="room-food-caption">Сыр, мясо и торт здесь только для игры, не для настоящей капибары.</p></section>`;
}
function snd(kind,style){if(kind)window.IslandsSound?.play(kind,style);}
function displayedGear(){const g=itemById(trying);return g?{...state.equipped,[g[3]]:g[0]}:state.equipped;}
function modelState(){return {...displayedGear(),mood:state.mood,theme:theme?.resolved()??'day'};}
function liteState(){
 const ids=displayedGear(),out=modelState();
 for(const slot of ['hat','vest','watch','glasses','scarf']){const g=itemById(ids[slot]);if(g)out[slot]={id:g[8],color:gearPalette(ids,slot),quest:g[0]==='glasses-6'};}
 return out;
}
function baseGear(e,slot){return itemById(e[slot])?.[8]??'';}
function gearPalette(e,slot){const g=itemById(e[slot]);return g&&g[0]!==g[8]?g[7]:'';}
function zoomTo(value){zoom=Math.min(1.65,Math.max(.9,value));model?.setZoom?.(zoom);updateZoom(zoom);}
function updateZoom(value){zoom=value;const out=qs('#petZoom'),fallback=qs('.model-fallback');if(out)out.textContent=Math.round(value*100)+'%';fallback?.style?.setProperty('--pet-zoom',value);}

function applyTheme(){
 const resolved=theme?.resolved()??'day',appearance=theme?.mode()??'system';
 document.documentElement.dataset.theme=resolved;
 document.querySelectorAll?.('[name="room-theme"]').forEach(input=>{input.checked=input.value===appearance;});
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',resolved==='night'?'#191429':'#f6f2ff');
 if(model)model.setState(mode==='lite'?liteState():modelState());
}
function gearLayers(){
 const ids=displayedGear(),e=fromPairs(Object.keys(ids).map(slot=>[slot,baseGear(ids,slot)]));
 return [
  e.vest&&'<path data-garment="vest" d="M75 132q14 15 35 14t36-14l11 22-4 36q-43 20-84 0l-4-36z" fill="#438b81" stroke="#286e67" stroke-width="2"/><path d="M110 145v47" stroke="#bce6cf" stroke-width="3"/><g fill="#eec279"><circle cx="117" cy="158" r="3"/><circle cx="117" cy="177" r="3"/></g>',
  e.scarf&&'<g data-garment="scarf" fill="#e97e8b" stroke="#b95072" stroke-width="2"><path d="M65 122q45 16 90 0l-3 15q-41 13-84 0z"/><path d="M134 131l20-1 8 45-18 3z"/><path d="M145 168l14-3" stroke="#ffc3ca"/></g>',
  e.watch&&'<g data-garment="watch"><path d="M153 167l20 5" stroke="#7043a0" stroke-width="8" stroke-linecap="round"/><circle cx="167" cy="171" r="8" fill="#ffd06a"/><circle cx="167" cy="171" r="5" fill="#fff3cd"/><path d="M167 167v4l3 2" fill="none" stroke="#714b91" stroke-width="1.5"/></g>',
  e.glasses&&'<g data-garment="glasses" fill="#b9ddfd" fill-opacity=".26" stroke="#49366b" stroke-width="3"><circle cx="76" cy="80" r="16"/><circle cx="144" cy="80" r="16"/><path d="M92 80q18-10 36 0M59 76l-6-4m108 4l6-4" fill="none"/></g>',
  e.hat==='hat'&&'<g data-garment="hat" fill="#9475d0" stroke="#634dab" stroke-width="2"><path d="M57 55q0-34 51-36 49-2 56 34-56 12-107 2z"/><path d="M54 52q60 13 113-2v12q-51 15-111 2z" fill="#754db8"/><circle cx="113" cy="18" r="10" fill="#f3a5cc"/></g>',
  e.hat==='bow'&&'<g data-garment="bow" fill="#ba83e1" stroke="#7845a8" stroke-width="2"><path d="M147 41q-29-20-26 13 3 12 26-2 27 16 29-3 0-23-29-8z"/><circle cx="148" cy="47" r="6" fill="#ffc2e4"/></g>',
  e.hat==='crown'&&'<g data-garment="crown" fill="#b2e8ff" stroke="#6b9ee5" stroke-width="2"><path d="M78 53l-5-23 23 10 14-22 14 22 23-10-5 23q-30 7-64 0z"/><path d="M110 32l7 8-7 8-7-8z" fill="#fff3aa"/></g>'
 ].filter(Boolean).map(svg=>{
  const tag=svg.match(/data-garment="([^"]+)"/)?.[1];
  const color=gearPalette(ids,['bow','crown'].includes(tag)?'hat':tag);
  if(tag==='glasses'&&ids.glasses==='glasses-6')return svg.replace('#49366b','#b96c14')+'<path d="m150 63 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z" fill="#ffcf68"/>';
  return color?svg.replace(/fill="#[0-9a-f]{6}"/i,'fill="'+color+'"'):svg;
 }).join('');
}
function locked(){
 const count=Math.min(6,regular()),remaining=6-count;
 const ending=remaining===1?'занятие':remaining<=4?'занятия':'занятий';
 return `<section class="locked panel"><span class="rare">Дверца пока закрыта</span><h1>Домик Плюши</h1><p>Закончи 6 разных занятий на школьных островах, и Плюша откроет тебе дверь. Можно выбрать любой школьный предмет.</p><progress value="${count}" max="6" aria-label="Занятия до открытия домика"></progress><p>Пройдено: <b>${count} из 6.</b> ${remaining===1?'Осталось ещё одно занятие!':`Осталось ещё ${remaining} ${ending}.`}</p><a class="btn primary" href="${studyUrl}#home">Выбрать занятие</a></section>`;
}
function petStage(compact=false){
 const e=displayedGear(),room=baseGear(e,'room');
 const roomColors=['room','rug','plant','curtain','desk'].map(slot=>{const color=gearPalette(e,slot);return color?'--'+slot+'-color:'+color:'';}).filter(Boolean).join(';');
 return `<div class="space ${compact?'award-space':''} ${room?'room-'+room:''} ${e.rug?'room-has-rug':''} ${e.plant?'room-has-plant':''} ${e.desk==='desk-2'?'room-with-laptop':''}" style="${roomColors}"><div class="room-trim" aria-hidden="true"></div><div class="room-drapes" aria-hidden="true"><i></i><i></i></div><div class="room-desk-silhouette" aria-hidden="true"><i></i><b></b></div><div class="room-stool" aria-hidden="true"></div><div class="room-plant" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div class="window" aria-hidden="true"><i>✦</i><i>✦</i><i>✧</i></div><div class="shelf" aria-hidden="true"><i></i><i></i><i></i></div><div class="rug" aria-hidden="true"></div><span class="room-light" aria-hidden="true"></span><span class="model-fallback" aria-hidden="true"><svg viewBox="0 0 220 245"><defs><radialGradient id="fur-flat" cx="34%" cy="29%"><stop stop-color="#eeb98e"/><stop offset="1" stop-color="#ac6a48"/></radialGradient></defs><ellipse cx="110" cy="228" rx="65" ry="10" fill="#75466d" opacity=".23"/><rect x="72" y="173" width="29" height="53" rx="14" fill="#a96545"/><rect x="119" y="173" width="29" height="53" rx="14" fill="#a96545"/><ellipse cx="86" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="134" cy="220" rx="18" ry="11" fill="#915238"/><ellipse cx="110" cy="153" rx="55" ry="62" fill="url(#fur-flat)"/><ellipse cx="110" cy="165" rx="34" ry="38" fill="#e3ac7e"/><ellipse cx="59" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(14 59 150)"/><ellipse cx="162" cy="150" rx="14" ry="31" fill="#b77b54" transform="rotate(-14 162 150)"/><ellipse cx="65" cy="48" rx="18" ry="22" fill="#af7256"/><ellipse cx="155" cy="48" rx="18" ry="22" fill="#af7256"/><rect x="43" y="37" width="134" height="108" rx="42" fill="url(#fur-flat)"/><rect x="79" y="88" width="62" height="42" rx="14" fill="#895739"/><path d="M98 100l6 4m18-4l-6 4" stroke="#402323" stroke-width="3.5" stroke-linecap="round"/><circle cx="76" cy="80" r="6" fill="#30212a"/><circle cx="144" cy="80" r="6" fill="#30212a"/><circle cx="74" cy="78" r="2" fill="#fff0d9"/><circle cx="142" cy="78" r="2" fill="#fff0d9"/><path d="M110 106v9m-12 1q6 8 12 0 6 8 12 0" fill="none" stroke="#402323" stroke-width="3" stroke-linecap="round"/>${gearLayers()}</svg></span><canvas id="petCanvas" width="500" height="320" aria-label="Объёмная капибара Плюша"></canvas><span class="scene-emote" aria-hidden="true"><i></i><i></i><i></i></span></div>`;}
function requirement(g){
 if(g[0]==='glasses-6')return {label:'Закончи квест дня: 3 вопроса по математике и 3 по русскому',remaining:''};
 const m=list.find(x=>x.id===g[4]);
 if(m)return {label:'Миссия «'+m.title+'»: '+threshold(m)+' из '+m.questions.length+' ответов',remaining:passed(state,m.id)?'':'Осталось пройти эту миссию.'};
 const n=Math.max(0,g[6]-regular());
 return {label:g[6]+' разных школьных занятий',remaining:n?'Ещё '+n+' '+lessonWord(n)+'.':''};
}
function fitting(){
 if(!has(collection,category))return '';
 const items=gear.filter(g=>g[8]===category),inRoom=isFurniture(items[0]),opened=items.filter(g=>gearOpen(g,state)).length;
 return `<section id="fittingPanel" class="fitting" tabindex="-1" aria-labelledby="fittingTitle"><header><div><h3 id="fittingTitle">${collection[category][0]}</h3><small class="fitting-count">${opened} из ${items.length} открыто</small></div><button data-action="close-fit">Закрыть</button></header><div class="variants">${items.map(g=>{
  const open=gearOpen(g,state),on=state.equipped[g[3]]===g[0],trial=trying===g[0],need=requirement(g);
  return `<article class="variant ${trial?'is-trying':''}"><div class="variant-title"><span class="swatch" style="--swatch:${g[7]}" aria-hidden="true">${g[5]}</span><div><b>${g[1]}</b><small>${on?(inRoom?'В комнате':'На Плюше'):open?'Открыто':'Пока закрыто'}</small></div></div><p class="subtitle">${text(need.label)}${need.remaining&&!open?' · '+text(need.remaining):''}</p><div class="row"><button data-try="${g[0]}" aria-pressed="${trial}">${trial?'Убрать примерку':inRoom?'Посмотреть':'Примерить'}</button>${open?`<button class="primary" data-gear="${g[0]}">${on?(inRoom?'Убрать':'Снять'):(inRoom?'Поставить':'Надеть')}</button>`:g[0]==='glasses-6'?`<a class="btn" href="${studyUrl}#daily-quest">К квесту дня</a>`:g[4]?`<button data-mission="${g[4]}">К миссии</button>`:`<a class="btn" href="${studyUrl}#home">К занятиям</a>`}</div></article>`;
 }).join('')}</div></section>`;
}
function roomScene(){
 const stage=missionsWon()>=6?'Мастер приключений':missionsWon()>=3?'Любопытная Плюша':'Малышка Плюша';
 const stats=Object.keys(collection).map(id=>{const items=gear.filter(g=>g[8]===id);return {id,items,open:items.filter(g=>gearOpen(g,state)).length};});
 const tray=entries=>entries.map(({id,items,open})=>`<button class="category" data-category="${id}" aria-expanded="${category===id}" aria-controls="fittingPanel"><span aria-hidden="true">${items[0][5]}</span><b>${collection[id][0]}</b><small class="fitting-count">${open} из ${items.length} открыто</small></button>`).join('');
 return `<section class="room-layout"><article class="panel room-card">${petStage()}<div class="scene-controls row"><button data-action="spin" aria-label="Повернуть Плюшу">↻ Повернуть</button><button data-action="zoom-out" aria-label="Отдалить">−</button><output id="petZoom" aria-label="Масштаб">${Math.round(zoom*100)}%</output><button data-action="zoom-in" aria-label="Приблизить">+</button></div><p class="friendship"><b>${stage}</b> · ${missionsWon()} из ${list.length} миссий</p><p id="roomGraphics" class="subtitle" hidden>Лёгкая графика. Плюшу можно крутить и приближать.</p><p class="subtitle">Проведи по фигурке, чтобы повернуть. Разведи пальцы или нажми «+», чтобы приблизить.</p>
 <div class="care row" aria-label="Поиграть с Плюшей">${Object.entries(actions).filter(([id])=>id!=='feed').map(([id,[icon,label]])=>`<button data-action="${id}"><span aria-hidden="true">${icon}</span> ${label}</button>`).join('')}</div><p class="mood" id="mood">${state.mood==='fed'&&state.lastFood?'Хрум! Плюша съела '+foods[state.lastFood].bite+'.':moods[state.mood]}</p>${foodBoard()}</article>
 <article class="panel wardrobe"><h2>Гардероб</h2><p class="subtitle">Выбери вид вещи. Примерка ничего не меняет навсегда.</p><div class="gear-grid">${tray(stats.filter(x=>!isFurniture(x.items[0])))}</div><h2 class="decor-title">Обстановка</h2><div class="gear-grid">${tray(stats.filter(x=>isFurniture(x.items[0])))}</div><p class="subtitle">Школьные занятия: <b>${regular()}</b> · Миссии: <b>${missionsWon()} из ${list.length}</b></p>${fitting()}</article></section>`;
}
function portal(){
 return `<section class="panel portal"><h2>Порталы приключений</h2><div class="row" aria-label="Сложность">${Object.entries(levels).map(([id,[label]])=>`<button data-level="${id}" aria-pressed="${level===id}">${label}</button>`).join('')}</div><p class="subtitle">${levels[level][1]}</p><div class="world-grid">${Object.entries(worldData).map(([id,w])=>`<article class="world ${id}"><span class="world-mark" aria-hidden="true">${w.mark}</span><h3>${w.name}</h3><p>${w.line}</p>${list.filter(m=>m.world===id&&m.level===level).map(m=>`<button data-mission="${m.id}">${passed(state,m.id)?'✓ ':''}${text(m.title)}</button>`).join('')}</article>`).join('')}</div></section>`;
}
function sceneStatus(){
 const m=mission.data,q=m.questions[mission.i],chosen=mission.choice;
 const dish=mission.food?foods[mission.food]:null;
 const chapter=dish?dish.subject:worldData[m.world].name+' · '+levels[m.level][0];
 return `<section class="panel quiz"><button data-action="${dish?'food-back':'back'}">${dish?'К угощениям':'К порталам'}</button><p class="subtitle">${chapter} · ${mission.i+1} из ${m.questions.length}</p><h1>${text(m.title)}</h1><h2>${text(q.prompt)}</h2><div class="answers">${q.options.map((o,i)=>`<button data-answer="${i}" ${chosen===null?'':'disabled'} ${chosen===i?'data-chosen="true"':''}>${text(o)}</button>`).join('')}</div>${chosen===null?`<button data-action="hint" aria-expanded="${mission.hint}">Подсказка</button>${mission.hint?`<p class="hint">${text(q.hint)}</p>`:''}`:`<div class="feedback"><b>${q.options[chosen]===q.answer?'Верно!':'Давай разберёмся.'}</b><p>${text(q.explanation)}</p>${q.options[chosen]!==q.answer?`<p><b>Правильный ответ:</b> ${text(q.answer)}</p>`:''}</div><button class="primary" data-action="next">${mission.i+1===m.questions.length?(dish?'Проверить результат':'Завершить миссию'):'Дальше'}</button>`}</section>`;
}
function result(){
 if(mission.food){
  const dish=foods[mission.food],m=mission.data,good=mission.score>=m.threshold;
  const title=mission.first?'Ура! Угощение добыто!':good?'Отличная тренировка!':'Можно попробовать ещё';
  const tip=mission.first?'Угощение теперь в запасе. Дай его Плюше сейчас или оставь на потом.':mission.changedDay?'Наступил новый день. Открой сегодняшние задания, чтобы пополнить запас.':good?'Это угощение уже было добыто сегодня. Задания можно повторять для тренировки.':'Нужно ответить верно на '+m.threshold+' из '+m.questions.length+'. Подсказки помогут разобраться.';
  return `<section class="panel result ${mission.first?'celebration':''}"><span class="rare">${dish.emoji} ${dish.label}</span><h1>${title}</h1><p>Верных ответов: <b>${mission.score} из ${m.questions.length}</b>.</p><p>${tip}</p><div class="row">${mission.first?`<button class="primary" data-feed-food="${mission.food}">Покормить Плюшу</button>`:''}<button class="${mission.first?'':'primary'}" data-action="food-back">К угощениям</button><button data-food="${mission.food}">Повторить</button></div></section>`;
 }
 const m=mission.data,good=mission.score>=threshold(m),newGear=gear.find(g=>g[4]===m.id);
 return `<section class="panel result ${good?'celebration':''}">${good?'<div class="sparkles" aria-hidden="true"><i>✧</i><i>✦</i><i>✷</i><i>✦</i><i>✧</i></div>':''}<span class="rare">${worldData[m.world].name}</span><h1>${good?'Ура! Миссия пройдена!':'Ты сделала первый шаг!'}</h1><p>Правильных ответов: <b>${mission.score} из ${m.questions.length}</b>.</p><p>${good?(mission.first&&newGear?'Новинка: '+newGear[1]+'. '+(newGear[3]==='room'?'Уже в домике!':'Плюша уже примерила её!')+' И ещё одно угощение.':'Лучший результат сохранён. Повтор не начисляет награду ещё раз.'):'Для новой награды нужно '+threshold(m)+' правильных ответа. Подсказки помогут в следующей попытке.'}</p>${mission.first&&newGear?petStage(true):''}<div class="row"><button class="primary" data-action="go-room">В домик</button><button data-action="back">К порталам</button><button data-mission="${m.id}">Повторить</button></div></section>`;
}
let waitingFor3D=false,failed3D=false,mode='',pendingFeed=null;
function showModel(){
 const target=qs('#petCanvas'),scene=target?.closest('.space'),hint=qs('#roomGraphics');
 if(!scene||!model)return;
 model.setState(mode==='lite'?liteState():modelState());
 scene.classList.add('rendered');
 if(mode==='three')scene.classList.add('full-graphics');
 if(hint)hint.hidden=mode!=='lite';
 if(pendingFeed?.scene===scene){if(Date.now()-pendingFeed.time<3000)model.react?.('feed',{food:pendingFeed.food});pendingFeed=null;}
}
function upgradeModel(){
 const canvas=qs('#petCanvas');
 if(!canvas)return;
 if(model){showModel();return;}
 if(waitingFor3D)return;
 waitingFor3D=true;
 const options=()=>({initialZoom:zoom,onZoom:updateZoom,reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true});
 const loadScript=(src,onload,onerror)=>{
  const script=document.createElement('script');
  script.src=src;script.async=true;script.onload=onload;script.onerror=onerror;
  document.head.appendChild(script);
 };
 function mountLite(){
  waitingFor3D=false;
  let target=qs('#petCanvas');if(!target)return;
  // A WebGL canvas cannot be reused with Canvas 2D.
  const clean=target.cloneNode(false);
  target.parentNode.replaceChild(clean,target);target=clean;
  try{model=window.IslandsPetLite?.mount(target,options())||null;if(model){mode='lite';showModel();}}catch{model=null;}
 }
 function lite(){
  failed3D=true;
  if(window.IslandsPetLite){mountLite();return;}
  waitingFor3D=true;
  loadScript('pet-model-lite.js?v=28',mountLite,()=>{waitingFor3D=false;});
 }
 function mountThree(){
  waitingFor3D=false;
  const target=qs('#petCanvas');if(!target)return;
  try{
   model=window.IslandsPetModel?.mount(target,options())||null;
   if(!model){lite();return;}
   mode='three';showModel();
   function lost(){
    if(qs('#petCanvas')!==target||mode!=='three')return;
    target.removeEventListener('webglcontextlost',lost);
    target.closest('.space')?.classList.remove('rendered','full-graphics');
    const old=model;model=null;mode='';
    try{old?.destroy?.();}catch{}
    lite();
   }
   target.addEventListener('webglcontextlost',lost);
  }catch{try{model?.destroy?.();}catch{}model=null;mode='';lite();}
 }
 const load=()=>{
  if(!qs('#petCanvas')){waitingFor3D=false;return;}
  if(failed3D||typeof window.WebGL2RenderingContext!=='function'){lite();return;}
  if(window.IslandsPetModel){mountThree();return;}
  loadScript('pet-model-three.js?v=28',mountThree,lite);
 };
 const idle=()=>typeof window.requestIdleCallback==='function'?window.requestIdleCallback(load,{timeout:400}):setTimeout(load,30);
 if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(()=>window.requestAnimationFrame(idle));else idle();
}
function draw(focus=false,reaction=null){
 const oldCanvas=qs('#petCanvas'),fitScroll=document.querySelector('.variants')?.scrollTop??0;
 const keepsModel=Boolean(model&&oldCanvas&&eligible()&&((!mission&&roomTab==='room')||(mission?.done&&mission.first)));
 if(!keepsModel){const old=model;model=null;mode='';old?.destroy?.();}
 applyTheme();
 if(!eligible())main.innerHTML=locked();
 else if(mission)main.innerHTML=mission.done?result():sceneStatus();
 else main.innerHTML=`<section class="intro"><span class="rare">Редкий спутник · уютная игра без таймера</span><h1>Домик Плюши</h1><p>Поиграй с капибарой или отправься в новый мир за находками.</p><div class="row"><button data-action="go-room" aria-pressed="${roomTab==='room'}">Домик</button><button data-action="back" aria-pressed="${roomTab==='portals'}">Порталы и задания</button></div></section>`+(roomTab==='room'?roomScene():portal());
 let canvas=qs('#petCanvas');if(keepsModel&&canvas){canvas.replaceWith(oldCanvas);canvas=oldCanvas;}
 const variants=document.querySelector('.variants');if(variants?.isConnected)variants.scrollTop=fitScroll;
 if(canvas){upgradeModel();updateZoom(zoom);}
 if(reaction)react(reaction);
 if(focus)main.focus({preventScroll:true});
}
function react(kind){
 const scene=qs('.space');if(!scene)return;
 const symbols={feed:['·',foods[food].emoji,'·'],play:['✦','♪','✧'],pat:['♡','♥','♡'],wave:['✧','✋','✧'],tickle:['✦','♡','✦'],nap:['·','☾','✧'],dance:['♫','♪','♫'],unlock:['✧','✦','✧'],equip:['·','✦','·'],spin:['','↻','']};
 scene.dataset.reaction=kind;
 scene.querySelectorAll?.('.scene-emote i').forEach((el,i)=>el.textContent=symbols[kind]?.[i]??'');
 if(kind==='spin')model?.spin?.();
 else if(model)model.react?.(kind,kind==='feed'?{food}:undefined);
 else if(kind==='feed')pendingFeed={scene,food,time:Date.now()};
}
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&category){const last=category;category=null;trying=null;draw();qs('[data-category="'+last+'"]')?.focus();}});
document.addEventListener('change',ev=>{
 if(ev.target.name==='room-theme'&&ev.target.checked)theme?.setMode(ev.target.value);
});
function startFood(id){
 const date=foodRules?.today(),m=foodRules?.lesson(id,date);
 if(!eligible()||!m)return;
 category=null;trying=null;roomTab='room';
 mission={data:{...m,title:foods[id].emoji+' '+foods[id].label},food:id,i:0,score:0,choice:null,hint:false,done:false};
 snd('open');draw(true);qs('.quiz')?.scrollIntoView?.({block:'start'});
}
function focusFood(id){
 qs('[data-food="'+id+'"]')?.focus?.({preventScroll:true});qs('.room-food')?.scrollIntoView?.({block:'nearest'});
}
function feed(id){
 if(!eligible()||roomTab!=='room'||(mission&&(!mission.done||!mission.food)))return;
 refreshState();
 if(!canFeed(id)){tell('В запасе пока нет этого угощения.');draw();return;}
 const pantry=foodRules?.spend(state.pantry,id);
 const next={...state,pantry:pantry??state.pantry,mood:'fed',lastFood:id,fed:state.fed+Number(!pantry)};
 // Audio starts in the user's trusted tap event; this works with iOS autoplay rules.
 if(!persist(next))return;
 mission=null;food=id;snd('feed',id);draw(false,'feed');tell(qs('#mood')?.textContent??'Плюша поела!');
 if(window.matchMedia?.('(max-width: 720px)')?.matches)qs('.space')?.scrollIntoView?.({block:'nearest'});
 qs('[data-food="'+id+'"]')?.focus({preventScroll:true});
}
function start(id){const m=list.find(x=>x.id===id);if(!eligible()||!m)return;category=null;trying=null;mission={data:m,i:0,score:0,choice:null,hint:false,done:false};snd('open');draw(true);}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,a=d.action;
 if(d.level&&has(levels,d.level)){level=d.level;snd();draw();qs('[data-level="'+level+'"]')?.focus();return;}
 if(d.mission){start(d.mission);return;}
 if(d.food&&has(foods,d.food)&&roomTab==='room'&&(!mission||mission.done)){startFood(d.food);return;}
 if(d.feedFood&&has(foods,d.feedFood)){feed(d.feedFood);return;}
 if(a==='food-back'&&mission?.food){const id=mission.food;mission=null;draw();focusFood(id);return;}
 if(d.category&&has(collection,d.category)){
  category=d.category;trying=null;draw();
  qs('#fittingPanel')?.focus();
  if(window.matchMedia?.('(max-width: 720px)')?.matches)qs('.space')?.scrollIntoView?.({block:'start'});
  return;
 }
 if(d.try){const g=itemById(d.try);if(!g||g[8]!==category)return;trying=trying===g[0]?null:g[0];snd('equip');draw(false,'equip');qs('[data-try="'+g[0]+'"]')?.focus({preventScroll:true});return;}
 if(a==='close-fit'){const last=category;category=null;trying=null;draw();qs('[data-category="'+last+'"]')?.focus();return;}
 if(d.gear){refreshState();const g=itemById(d.gear);if(!g||!gearOpen(g,state))return;trying=null;const equipped={...state.equipped};if(equipped[g[3]]===g[0])delete equipped[g[3]];else equipped[g[3]]=g[0];if(persist({...state,equipped})){snd('equip');draw(false,'equip');qs('[data-gear="'+g[0]+'"]')?.focus({preventScroll:true});}return;}
 if(a==='zoom-in'||a==='zoom-out'){zoomTo(zoom+(a==='zoom-in'?.15:-.15));return;}
 if(d.answer!==undefined&&mission&&!mission.done&&mission.choice===null){const q=mission.data.questions[mission.i],k=Number(d.answer);if(!Number.isInteger(k)||k<0||k>=q.options.length)return;
  mission.choice=k;const good=q.options[k]===q.answer;if(good)mission.score++;snd(good?'answer':'retry');draw();qs('[data-action=next]')?.focus();return;}
 if(!eligible())return;
 if(a==='back'||a==='go-room'){mission=null;category=null;trying=null;roomTab=a==='back'?'portals':'room';snd('open');draw(true);return;}
 if(a==='hint'&&mission&&!mission.done&&mission.choice===null){mission.hint=!mission.hint;snd();draw();qs('[data-action=hint]')?.focus();return;}
 if(a==='next'&&mission&&!mission.done&&mission.choice!==null){
  if(mission.i+1<mission.data.questions.length){mission.i++;mission.choice=null;mission.hint=false;snd();draw(true);return;}
  const m=mission.data;
  refreshState();
  if(mission.food){
   mission.changedDay=m.date!==foodRules.today();
   const earned=mission.changedDay?null:foodRules.earn(state.pantry,mission.food,m.date,{score:mission.score,size:m.questions.length});
   if(earned&&!persist({...state,pantry:earned}))return;
   mission.first=!!earned;mission.done=true;
   snd(earned?'win':mission.score>=m.threshold?'answer':'encourage');draw(true);return;
  }
  const first=!passed(state,m.id)&&mission.score>=threshold(m);
  const newItem=first?gear.find(g=>g[4]===m.id):null;
  const equipped=newItem?{...state.equipped,[newItem[3]]:newItem[0]}:state.equipped;
  if(!persist({...state,equipped,best:{...state.best,[m.id]:Math.max(state.best[m.id]??0,mission.score)}}))return;
  mission.first=first;mission.done=true;
  snd(newItem?'unlock':mission.score>=threshold(m)?'win':'encourage');
  draw(true,newItem?'unlock':null);return;
 }
 if(a==='spin'){draw(false,'spin');qs('[data-action=spin]')?.focus();return;}
 if(!mission&&roomTab==='room'&&has(actions,a)&&a!=='feed'){
  refreshState();
  const mood=actions[a][2];
  if(!persist({...state,mood}))return;
  snd(a);
  draw(false,a);
  const message=qs('#mood');if(message)tell(message.textContent);qs('[data-action='+a+']')?.focus();
 }
});
async function startRoom(){
 applyTheme();
 if(!familyMode){
  if(wardrobeSample){
   db='islands-plusha-room-v1:wardrobe-sample';
   const previous=safeRead(db);
   state=previous?keep(previous):{...fresh(),best:fromPairs(list.map(m=>[m.id,m.questions.length])),equipped:{scarf:'scarf'}};
   const label=qs('.top .test');if(label)label.textContent='Примерка · все вещи открыты только в этом примере';
  }
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('quest')==='wardrobe')category='glasses';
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
  cloudQuest=window.IslandsDailyQuest?.earned(pack?.progress)===true;
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('quest')==='wardrobe')category='glasses';
  state=keep(safeRead(db));
  draw();
  if(offline)tell('Показываем прогресс с этого устройства.');
 }catch{blocked('Не удалось загрузить профиль. Попробуй снова из игры.');}
}
window.addEventListener?.('storage',ev=>{if(ev.key===db&&!mission&&roomTab==='room'){refreshState();draw();}});
startRoom();
})();
