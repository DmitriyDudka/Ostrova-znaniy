'use strict';
const KEY=window.islandsPilotChildId?'islands-child-'+window.islandsPilotChildId:'islands-Anna-v1';
const PETS=[['Луми','🦊','Лисёнок солнечных полян'],['Мята','🐰','Хранительница лесных троп'],['Капля','🐳','Исследовательница океана'],['Искра','🐲','Дракончик смелых идей'],['Пиксель','🐼','Любитель сложных загадок'],['Соня','🦉','Мудрая читательница'],['Персик','🦁','Друг отважных путешественников'],['Звёздочка','🦄','Хранительница всех островов']];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const empty=()=>({version:1,name:'Исследовательница',completed:{},days:{},hatched:0,selected:-1,active:null,school:'',history:[]});
function validate(raw){
 if(!raw||raw.version!==1||typeof raw.completed!=='object'||!raw.completed||Array.isArray(raw.completed))throw Error('Неверный формат файла');
 const s=empty();s.name=typeof raw.name==='string'?raw.name.trim().slice(0,30)||'Исследовательница':'Исследовательница';s.school=typeof raw.school==='string'?raw.school.slice(0,300):'';
 for(const l of LESSONS){const c=raw.completed[l.id];if(c&&Number.isInteger(c.best)&&c.best>=0&&c.best<=l.questions.length&&Number.isInteger(c.attempts)&&c.attempts>0){s.completed[l.id]={best:c.best,attempts:Math.min(c.attempts,100000),last:typeof c.last==='string'?c.last.slice(0,10):'',wrong:Array.isArray(c.wrong)?[...new Set(c.wrong.filter(i=>Number.isInteger(i)&&i>=0&&i<l.questions.length))]:[]}}}
 if(raw.days&&typeof raw.days==='object')for(const [date,ids]of Object.entries(raw.days)){if(/^\d{4}-\d{2}-\d{2}$/.test(date)&&Array.isArray(ids))s.days[date]=[...new Set(ids.filter(id=>LESSONS.some(l=>l.id===id)))]}
 const max=Math.min(PETS.length,Math.floor(Object.keys(s.completed).length/3));s.hatched=Number.isInteger(raw.hatched)?Math.max(0,Math.min(max,raw.hatched)):0;s.selected=Number.isInteger(raw.selected)&&raw.selected>=0&&raw.selected<s.hatched?raw.selected:-1;
 const a=raw.active,l=a&&LESSONS.find(l=>l.id===a.id);if(l&&Number.isInteger(a.index)&&a.index>=0&&a.index<l.questions.length&&Number.isInteger(a.score)&&a.score>=0&&a.score<=a.index+(a.answered?1:0)&&Array.isArray(a.wrong)&&typeof a.answered==='boolean'&&(!a.answered||typeof a.choice==='string'&&a.choice.length<=100)){s.active={id:l.id,index:a.index,score:a.score,wrong:a.wrong.filter(i=>Number.isInteger(i)&&i>=0&&i<l.questions.length),answered:a.answered,choice:a.answered?a.choice:null}}
 if(Array.isArray(raw.history))s.history=raw.history.slice(-2000).filter(e=>e&&LESSONS.some(l=>l.id===e.lesson)&&Number.isInteger(e.index)&&e.index>=0&&e.index<LESSONS.find(l=>l.id===e.lesson).questions.length&&['answer','hint'].includes(e.type)&&typeof e.at==='string'&&Number.isFinite(Date.parse(e.at))&&typeof e.choice==='string'&&e.choice.length<=100).map(e=>({lesson:e.lesson,index:e.index,type:e.type,at:e.at,choice:e.choice}));
 return s;
}
// Inputs are normalized by validate(). Only merge backups for the same learner.
function mergeProgress(local,incoming){
 const result={...local,completed:{...local.completed},days:{...local.days}};
 const pristine=!Object.keys(local.completed).length&&!Object.keys(local.days).length&&!local.active&&!local.history.length;
 if(pristine&&local.name===empty().name)result.name=incoming.name;
 if(!local.school)result.school=incoming.school;
 for(const [id,other] of Object.entries(incoming.completed)){
  const own=local.completed[id];
  // Legacy backups don't identify individual attempts; max avoids recounting on reimport.
  result.completed[id]=own?{...(other.last>own.last?other:own),best:Math.max(own.best,other.best),attempts:Math.max(own.attempts,other.attempts)}:other;
 }
 for(const [date,ids] of Object.entries(incoming.days)){
  result.days[date]=[...new Set([...(local.days[date]||[]),...ids])];
 }
 result.hatched=Math.max(local.hatched,incoming.hatched);
 if(local.selected<0)result.selected=incoming.selected;
 // Never replace a lesson in progress, or restart a completed local lesson from an old backup.
 if(!local.active&&incoming.active&&!local.completed[incoming.active.id])result.active=incoming.active;
 const events=new Map();
 for(const event of [...local.history,...incoming.history]){
  events.set(JSON.stringify([event.lesson,event.index,event.type,event.at,event.choice]),event);
 }
 result.history=[...events.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-2000);
 return validate(result);
}
let state=empty(),storageOK=true,lastResult=null;
try{const raw=localStorage.getItem(KEY);if(raw)state=validate(JSON.parse(raw))}catch(e){storageOK=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;window.islandsProgressChanged?.()}catch(e){storageOK=false;toast('Не удалось сохранить прогресс. Скачайте копию в разделе «Родителям».')}}
const done=()=>Object.keys(state.completed).length;
const stars=()=>LESSONS.reduce((sum,l)=>sum+(state.completed[l.id]?Math.ceil(state.completed[l.id].best/l.questions.length*3):0),0);
function streak(){let d=new Date();if(!state.days[today()]?.length)d.setDate(d.getDate()-1);let n=0;for(let i=0;i<3660;i++){const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');if(!state.days[k]?.length)break;n++;d.setDate(d.getDate()-1)}return n}
const unlocked=()=>Math.min(PETS.length,Math.floor(done()/3));
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),4500)}
function meter(n,total){return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}" aria-label="Прогресс"><div style="width:${Math.min(100,n/total*100)}%"></div></div>`}
const art=`<svg viewBox="0 0 400 285" role="img" aria-label="Волшебный остров с лисёнком, деревьями и яйцом"><ellipse cx="218" cy="247" rx="141" ry="16" fill="#d9ceec" opacity=".6"/><g class="floating"><path d="M70 186 Q190 143 338 182 L295 229 184 252 99 221Z" fill="#b29bd5"/><path d="m97 211 86 41 29-57Z" fill="#9a83c4"/><ellipse cx="203" cy="181" rx="136" ry="46" fill="#a4cbbb"/><ellipse cx="203" cy="176" rx="135" ry="36" fill="#c4e6c9"/><path d="M153 193Q184 158 233 176T298 174" fill="none" stroke="#f3e4bb" stroke-width="20" stroke-linecap="round"/><g transform="translate(291 77)"><rect x="-5" y="33" width="10" height="67" rx="4" fill="#a48373"/><path d="M-39 50 0-35 39 50Z" fill="#679e86"/><path d="M-30 24 0-43 30 24Z" fill="#7bb697"/></g><g transform="translate(105 108)"><rect x="-4" y="15" width="8" height="55" rx="4" fill="#a48373"/><circle cy="-1" r="29" fill="#94bc8c"/><circle cx="-14" cy="8" r="20" fill="#a9ce9f"/></g><g transform="translate(192 112)"><path d="M24 36Q72 24 62 68Q34 78 18 61" fill="#df995e"/><path d="M54 46Q70 42 62 68L46 68Z" fill="#fff3d6"/><ellipse cy="45" rx="32" ry="37" fill="#efa967"/><ellipse cy="49" rx="21" ry="24" fill="#fff3d6"/><path d="M-35 2 -37-37 -11-15 M35 2 37-37 11-15" fill="#e9995e" stroke="#e9995e" stroke-width="5" stroke-linejoin="round"/><path d="M-29-10-30-27-18-15 M29-10 30-27 18-15" fill="#f3ccae"/><ellipse cy="3" rx="38" ry="30" fill="#efa967"/><path d="M-34 6Q-19-3 0 13Q19-3 34 6Q28 32 0 32Q-28 32-34 6" fill="#fff3dc"/><ellipse cx="-14" cy="3" rx="3" ry="4" fill="#493c50"/><ellipse cx="14" cy="3" rx="3" ry="4" fill="#493c50"/><path d="M-5 15Q0 22 5 15" stroke="#493c50" fill="none" stroke-width="3" stroke-linecap="round"/><ellipse cx="-17" cy="76" rx="13" ry="7" fill="#dc945c"/><ellipse cx="17" cy="76" rx="13" ry="7" fill="#dc945c"/></g><g transform="translate(267 183) rotate(12)"><path d="M-16 0C-20-13-9-40 0-40S20-13 16 0Q0 17-16 0" fill="#fff2c5"/><ellipse cx="3" cy="-19" rx="5" ry="7" fill="#e9ba70"/><circle cx="-8" cy="-4" r="4" fill="#e9ba70"/></g><g fill="#fff9d5"><path d="m64 72 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/><path d="m248 43 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><path d="m345 125 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></g><g fill="#eee8fb"><ellipse cx="102" cy="45" rx="31" ry="10"/><circle cx="99" cy="37" r="12"/><ellipse cx="338" cy="78" rx="26" ry="9"/><circle cx="333" cy="70" r="11"/></g><g fill="#e6abca"><circle cx="125" cy="188" r="5"/><circle cx="310" cy="188" r="5"/></g></g></svg>`;
function recommendation(){if(state.active)return LESSONS.find(l=>l.id===state.active.id);const weak=LESSONS.find(l=>state.completed[l.id]&&state.completed[l.id].best/l.questions.length<.75);if(weak)return weak;const dayCount=(state.days[today()]||[]).length;const s=SUBJECTS[dayCount%SUBJECTS.length];return LESSONS.find(l=>l.subject===s.id&&!state.completed[l.id])||LESSONS.find(l=>!state.completed[l.id])||LESSONS[dayCount%LESSONS.length]}
function home(){const rec=recommendation(),daily=(state.days[today()]||[]).length,ready=unlocked()>state.hatched;return `<h1>${esc(state.name)}, привет! <span aria-hidden="true">☀️</span></h1><p class="subtitle">Новый день — маленькое открытие. Куда отправимся сегодня?</p><section class="hero"><div class="hero-copy"><div class="eyebrow">БОЛЬШОЕ ПУТЕШЕСТВИЕ НАЧИНАЕТСЯ</div><h2>Целый мир открытий<br>ждёт тебя!</h2><p>${state.active?'Продолжим с того места, где остановились?':`Сегодня исследуем: «${esc(rec.title)}». Маленькие шаги приводят к большим победам.`}</p><button class="primary" data-start="${rec.id}">${state.active?'Продолжить занятие':'Начать приключение'} <span aria-hidden="true">✦</span></button></div><div class="hero-art">${art}</div></section><div class="section-title"><h2>Твои острова знаний</h2><span>5 предметов + олимпиадный клуб · 2 класс</span></div><div class="dashboard"><div><div class="subjects">${SUBJECTS.map(s=>{const ls=LESSONS.filter(l=>l.subject===s.id),count=ls.filter(l=>state.completed[l.id]).length;return `<a class="subject" href="#subject/${s.id}" style="--tint:${s.color}15"><div class="subject-top"><span class="subject-icon">${s.icon}</span><span class="subject-count">${ls.length} занятий</span></div><h3>${s.name}</h3><p>${s.description}</p>${meter(count,ls.length)}<div class="subject-bottom"><span>${s.island}</span><span>${count} / ${ls.length}</span></div></a>`}).join('')}</div><div class="all-open"><span>🧭</span>Все острова открыты. Выбирай тему, которую проходишь в школе!</div></div><aside class="side-column"><section class="sidecard"><h3>Твой новый друг</h3><div class="egg-area"><div class="egg" aria-label="Золотое яйцо"></div></div><b>${ready?'Пора открыть яйцо!':state.hatched===PETS.length?'Все друзья с тобой!':'Кто же прячется внутри?'}</b><p>${ready?'Ты отлично потрудилась. Познакомься с новым питомцем!':state.hatched===PETS.length?'Повторяй темы и собирай звёзды.':`Ещё ${3-done()%3} новых занятия до следующего яйца.`}</p>${meter(state.hatched===PETS.length?3:ready?3:done()%3,3)}<p class="tiny">${Math.min(done(),24)} из 24 занятий до всей коллекции</p>${ready?'<button class="primary" data-action="hatch">Открыть яйцо</button>':'<a class="secondary" href="#pets">Моя коллекция</a>'}</section><section class="sidecard"><h3>Маленькая цель дня</h3><p>Три коротких занятия — и ты молодец!</p><div class="goal-dots">${[0,1,2].map(i=>`<span class="${daily>i?'done':''}">${daily>i?'✓':'✦'}</span>`).join('')}</div><div class="goal-row"><span>Занятия сегодня</span><b>${Math.min(3,daily)} / 3</b></div><p>${daily>=3?'Цель достигнута! Самое время отдохнуть. 🌿':'Можно остановиться в любой момент и вернуться позже.'}</p></section></aside></div>`}
function subject(id){const s=SUBJECTS.find(s=>s.id===id);if(!s)return home();const olympiad=id==='olympiad',activeLevel=window.olympiadLevel||'warmup',lessons=LESSONS.filter(l=>l.subject===id&&(!olympiad||l.olympiadLevel===activeLevel));return `<a class="back" href="#home">Все острова</a><h1>${s.icon} ${s.island}</h1><p class="subtitle">${s.name} · Выбирай школьную тему или проходи по порядку</p>${olympiad?`<section class="level-picker"><h2>Выбери уровень</h2><p>Можно начать с любого. Если стало легко — попробуй следующий!</p><div class="level-options">${OLYMPIAD_LEVELS.map(([key,label,desc,icon])=>`<button class="level-button ${activeLevel===key?'selected':''}" data-level="${key}"><span>${icon}</span><b>${label}</b><small>${desc}</small></button>`).join('')}</div><p class="olympiad-note">Задания авторские и тренировочные. Они развивают рассуждение и не являются официальным туром олимпиады.</p></section>`:''}<div class="lesson-list">${lessons.map((l,i)=>{const c=state.completed[l.id];return `<article class="lesson-row"><div class="lesson-number">${c?'✓':i+1}</div><div class="info"><h3>${esc(l.title)}</h3><p>${l.questions.length} заданий · 5–10 минут${c?` · Лучший результат: ${c.best}/${l.questions.length}`:''}</p></div><button class="secondary" data-start="${l.id}">${state.active?.id===l.id?'Продолжить':c?'Повторить':'Начать'}</button></article>`}).join('')}</div>`}
function start(id){const l=LESSONS.find(l=>l.id===id);if(!l)return;if(state.active&&state.active.id!==id){if(!confirm('Начать другое занятие? Незавершённое занятие придётся начать сначала. Результаты завершённых занятий сохранятся.'))return}if(state.active?.id!==id)state.active={id,index:0,score:0,wrong:[],answered:false,choice:null};save();location.hash='lesson/'+id;render()}
function quiz(id){const l=LESSONS.find(l=>l.id===id),a=state.active;if(!l)return home();if(!a||a.id!==id)return `<a href="#subject/${l.subject}" class="back">К темам предмета</a><div class="panel"><h1>${esc(l.title)}</h1><p>${esc(l.rule)}</p><button class="primary" data-start="${l.id}">Начать занятие</button></div>`;const q=l.questions[a.index];return `<div class="quiz"><a class="back" href="#subject/${l.subject}">К темам · прогресс сохранён</a><div class="lesson-head"><h1>${esc(l.title)}</h1><span class="tiny">${a.index+1} / ${l.questions.length}</span></div>${meter(a.index,l.questions.length)}${l.story?`<details open><summary>📖 Прочитай историю</summary><p class="story">${esc(l.story)}</p></details>`:''}<details><summary>💡 Вспомнить правило</summary><p>${esc(l.rule)}</p></details><section class="question-card"><div class="question-number">ИССЛЕДОВАНИЕ ${a.index+1}</div><h2>${esc(q.prompt)}</h2>${l.subject==='math'&&a.index%2===0&&/^\d+$/.test(q.answer)?`<form id="number-answer"><label for="number-input">Впиши ответ</label><div class="number-row"><input id="number-input" type="text" inputmode="numeric" pattern="[0-9]+" maxlength="3" autocomplete="off" aria-label="Твой ответ" required ${a.answered?'disabled':''} value="${a.answered?esc(a.choice):''}"><button class="primary" type="submit" ${a.answered?'disabled':''}>Проверить</button></div></form>`:`<div class="answers">${q.options.map((o,i)=>`<button class="answer ${a.answered?(o===q.answer?'correct':o===a.choice?'wrong':''):''}" data-answer="${i}" ${a.answered?'disabled':''}>${esc(o)}</button>`).join('')}</div>`}<div class="feedback" role="status" aria-live="polite">${a.answered?`<b>${a.choice===q.answer?'Верно! Отличная работа. ✨':'Давай разберёмся вместе. 🌱'}</b><br>${esc(q.explanation)}`:''}</div><div class="quiz-actions"><button class="secondary" data-action="hint">Подсказка</button>${a.answered?`<button class="primary" data-action="next">${a.index===l.questions.length-1?'Завершить занятие':'Следующее задание'}</button>`:'<span class="tiny">Выбери один ответ</span>'}</div></section></div>`}
function answer(index,typed){const a=state.active;if(!a||a.answered)return;const l=LESSONS.find(l=>l.id===a.id),q=l.questions[a.index];if(typed===undefined&&!q.options[index])return;a.choice=typed===undefined?q.options[index]:typed;a.answered=true;recordStudy('answer',a.choice);if(a.choice===q.answer)a.score++;else a.wrong.push(a.index);save();render(false)}
function next(){const a=state.active;if(!a?.answered)return;const l=LESSONS.find(l=>l.id===a.id);if(a.index<l.questions.length-1){a.index++;a.answered=false;a.choice=null;save();render();return}const old=state.completed[l.id],before=stars();state.completed[l.id]={best:Math.max(old?.best||0,a.score),attempts:(old?.attempts||0)+1,last:today(),wrong:a.wrong};state.days[today()]=[...new Set([...(state.days[today()]||[]),l.id])];lastResult={id:l.id,score:a.score,total:l.questions.length,earned:stars()-before,first:!old};state.active=null;save();location.hash='result';render()}
function result(){if(!lastResult)return home();const r=lastResult;return `<div class="result"><div class="result-icon">${r.score/r.total>=.75?'🏆':'🌱'}</div><h1>${r.score===r.total?'Без единой ошибки!':'Занятие завершено!'}</h1><p>Правильных ответов: <b>${r.score} из ${r.total}</b>.<br>${r.score===r.total?'Ты прекрасно разобралась в этой теме.':'Ошибки помогают учиться. Повтори тему, когда будешь готова.'}</p><div class="result-stars">${'⭐'.repeat(Math.ceil(r.score/r.total*3))||'✦'}</div><div class="reward-badge">${r.earned>0?`+${r.earned} к коллекции звёзд`:'Лучший результат сохранён'}</div><p>${r.first?'Ещё один шаг к новому питомцу!':'Повторение укрепляет знания. За каждую тему можно собрать до трёх звёзд.'}</p>${unlocked()>state.hatched?'<button class="primary" data-action="hatch">🥚 Открыть новое яйцо</button>':''}<div><a href="#home" class="primary">На острова</a><button class="secondary" data-start="${r.id}">Повторить тему</button></div></div>`}
function pets(){return `<h1>Твои маленькие друзья 🥚</h1><p class="subtitle">Каждые три новых занятия — новый питомец. Собери всех восьмерых!</p>${unlocked()>state.hatched?'<div class="panel"><h2>Новое яйцо готово!</h2><p>Внутри тебя ждёт друг. Он появится в твоей коллекции навсегда.</p><button class="primary" data-action="hatch">Открыть яйцо</button></div>':''}<div class="pets-grid">${PETS.map((p,i)=>`<article class="pet-card ${state.selected===i?'selected':''}"><span class="pet-face ${i>=state.hatched?'locked':''}">${i<state.hatched?p[1]:'🥚'}</span><h3>${i<state.hatched?p[0]:'Таинственное яйцо'}</h3><p>${i<state.hatched?p[2]:`Откроется после ${(i+1)*3} новых занятий`}</p>${i<state.hatched?`<button class="secondary" data-pet="${i}" ${state.selected===i?'disabled':''}>${state.selected===i?'Твой спутник ✓':'Взять с собой'}</button>`:''}</article>`).join('')}</div>`}
function hatch(){if(state.hatched>=unlocked())return;const p=PETS[state.hatched];state.selected=state.hatched;state.hatched++;save();render(false);document.querySelector('#reward-content').innerHTML=`<div class="eyebrow">НОВЫЙ ДРУГ В КОЛЛЕКЦИИ</div><span class="pet-face floating">${p[1]}</span><h2>Это ${p[0]}!</h2><p>${p[2]}. Теперь вы будете исследовать острова вместе!</p>`;document.querySelector('#reward').showModal()}
function awards(){const perfect=LESSONS.filter(l=>state.completed[l.id]?.best===l.questions.length).length;const badges=[['🌱','Первый шаг','Заверши первое занятие',done()>=1],['🥚','Новый друг','Открой первое яйцо',state.hatched>=1],['🌍','Исследователь','Пройди занятие по каждому предмету',SUBJECTS.every(s=>LESSONS.some(l=>l.subject===s.id&&state.completed[l.id]))],['⭐','Звёздный час','Собери 15 звёзд',stars()>=15],['💎','Точно в цель','Пройди 5 тем без ошибок',perfect>=5],['🏆','Хранитель островов','Пройди все занятия',done()===LESSONS.length]];return `<h1>Каждый шаг — достижение 🏆</h1><p class="subtitle">Твои старания превращаются в маленькие победы.</p><div class="stats-grid"><div class="stat"><b>${stars()}</b><span>звёзд знаний</span></div><div class="stat"><b>${done()}</b><span>завершённых тем</span></div><div class="stat"><b>${state.hatched}</b><span>новых друзей</span></div></div><div class="awards-grid">${badges.map(b=>`<article class="award-card ${b[3]?'':'locked'}"><span>${b[0]}</span><h3>${b[1]}</h3><p>${b[2]}</p><b>${b[3]?'Получено ✓':'Впереди'}</b></article>`).join('')}</div>`}
function profilePanel(){
 const appearance=window.islandsAppearance;
 if(!appearance)return `<section class="panel"><h2>Профиль и школа</h2><form id="profile-form"><label>Имя <input name="name" type="text" maxlength="30" value="${esc(state.name)}" required></label><label>Учебники или текущие темы <input name="school" type="text" maxlength="300" value="${esc(state.school)}"></label><button class="secondary" type="submit">Сохранить</button></form></section>`;
 const local=appearance.profile(),theme=appearance.theme();
 return `<section class="panel learner-card"><div class="learner-intro"><span class="learner-avatar" aria-hidden="true">${local.photo?`<img src="${esc(local.photo)}" alt="">`:esc(state.name[0])}</span><div><h2>${esc(state.name)}</h2><p>Твой профиль на Островах знаний</p></div></div>
 <form id="profile-form" class="learner-form">
 <label>Имя <input name="name" type="text" maxlength="30" autocomplete="off" value="${esc(state.name)}" required></label>
 <label>Фамилия <input name="surname" type="text" maxlength="60" autocomplete="off" value="${esc(local.surname)}"></label>
 <label>Школа <input name="schoolName" type="text" maxlength="100" autocomplete="off" value="${esc(local.schoolName)}"></label>
 <label>Увлечения <input name="hobbies" type="text" maxlength="300" value="${esc(local.hobbies)}" placeholder="Например, рисование или шахматы"></label>
 <label class="learner-wide">Учебники или текущие темы <input name="school" type="text" maxlength="300" value="${esc(state.school)}" placeholder="Например, сложение до 100"></label>
 <div class="learner-wide"><button class="primary" type="submit">Сохранить профиль</button></div>
 </form>
 <div class="photo-settings"><label class="secondary">Добавить фото <input id="learner-photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
 ${local.photo?'<button type="button" class="secondary" data-action="remove-learner-photo">Убрать фото</button>':''}</div>
 <p class="tiny">${window.islandsPilotChildId?'Данные и фото видны после входа в этот профиль на другом устройстве. Поля можно оставить пустыми.':'В тестовой игре данные и фото остаются только на этом устройстве.'}</p>${window.islandsPilotChildId?'<p id="learner-profile-sync" class="tiny" role="status">'+esc(window.islandsProfileSyncStatus??'Проверяем профиль в облаке…')+'</p>':''}</section>
 <section class="panel theme-panel"><h2>Оформление</h2>
 <fieldset class="theme-switch"><legend>Тема игры</legend><div class="theme-options">
 ${[['system','▣','Как в телефоне'],['day','☀','День'],['night','☾','Ночь']].map(([mode,icon,label])=>`<label class="theme-choice"><input type="radio" name="theme-mode" value="${mode}"${mode===theme?' checked':''}><span><i aria-hidden="true">${icon}</i>${label}</span></label>`).join('')}
 </div></fieldset><p>«Как в телефоне» меняет оформление вместе с системой.</p></section>`;
}
function learnerProfile(){
 return `<a class="back" href="#home">‹ Мои острова</a><h1>Профиль ученика</h1><p class="subtitle">Имя, фото и оформление игры</p>${profilePanel()}`;
}
function parent(adviceOpen=false){return `<h1>Учимся с интересом</h1><p class="subtitle">Прогресс ${esc(state.name)} · дополнительные занятия для второго класса</p><div class="stats-grid"><div class="stat"><b>${done()} / ${LESSONS.length}</b><span>изучено тем</span></div><div class="stat"><b>${stars()}</b><span>звёзд за знания</span></div><div class="stat"><b>${Object.keys(state.days).length}</b><span>дней с занятиями</span></div></div>${studyPanel(adviceOpen)}<section class="panel"><h2>Школьные темы</h2><p>Выбирайте тему, которую сейчас проходят в классе. Порядок учебников может отличаться. Это дополнительный тренажёр: он пока не охватывает весь годовой курс.</p>${SUBJECTS.map(s=>{const ls=LESSONS.filter(l=>l.subject===s.id);return `<a class="report-row" href="#subject/${s.id}"><b>${s.icon} ${s.name}</b><span>${ls.filter(l=>state.completed[l.id]).length} / ${ls.length} тем</span></a>`}).join('')}</section>${window.islandsAppearance?'<section class="panel"><h2>Профиль и настройки</h2><p>Имя, фото, школа и тема оформления.</p><a class="secondary" href="#profile">Открыть профиль</a></section>':profilePanel()}<section class="panel"><h2>Сохранить и перенести прогресс</h2><p>${window.islandsPilotChildId?'Завершённые занятия, имя и учебная памятка синхронизируются в облаке. Незавершённое упражнение и подробная история ответов остаются на этом устройстве.':'Прогресс хранится только в этом браузере. Перед очисткой браузера скачайте копию; на другом устройстве её можно объединить с уже пройденными занятиями.'}</p><div class="form-row"><button class="primary" data-action="export">Скачать прогресс</button><button class="secondary" data-action="import">Объединить с копией</button><input id="import-file" type="file" accept="application/json,.json" hidden></div><p id="storage-status">${storageOK?'Локальное сохранение доступно.':'Сохранение недоступно или файл повреждён. Скачайте резервную копию.'}</p></section><section class="panel"><h2>Как заниматься</h2><p>Начните с одного короткого занятия. Обсудите объяснение ошибки, попросите рассказать правило своими словами. Чередуйте счёт, чтение и задания о мире; делайте перерывы и практикуйтесь без экрана.</p><p>Полезное задание вне приложения: измерить предметы линейкой, пересказать рассказ, понаблюдать за растением или найти знакомые английские слова.</p><p>Все задания бесплатны. Нет рекламы, покупок и внешних ИИ-сервисов. Материалы авторские; приложение не связано с Учи.ру.</p><p id="offline-status">Проверяем готовность к работе без интернета…</p></section>`}

function recordStudy(type,choice){const a=state.active;if(!a)return;state.history.push({lesson:a.id,index:a.index,type,choice,at:new Date().toISOString()});state.history=state.history.slice(-2000)}
// Recommend only from recorded results, not from an isolated unfinished answer.
function studyRecommendations(lessons,completed){
 const finished=lessons.filter(l=>!['daily','expedition'].includes(l.subject)&&Object.hasOwn(completed,l.id)).map(l=>{
  const c=completed[l.id],total=l.questions.length;
  const lastMistakes=Array.isArray(c.wrong)?[...new Set(c.wrong)].filter(i=>Number.isInteger(i)&&i>=0&&i<total):[];
  return {l,c,total,lastMistakes,score:c.best/total};
 }).sort((a,b)=>(b.c.last||'').localeCompare(a.c.last||''));
 const items=finished.slice(0,12).filter(x=>x.lastMistakes.length||x.score<1).sort((a,b)=>
  Number(b.lastMistakes.length>0)-Number(a.lastMistakes.length>0)||
  a.score-b.score||b.lastMistakes.length-a.lastMistakes.length);
 return {items:items.slice(0,2),finished:finished.length};
}
function studyPanel(open=false){
 const {items,finished}=studyRecommendations(LESSONS,state.completed);
 const intro=finished?'До двух тем по последним завершённым занятиям.':'Подсказки появятся после первого завершённого занятия.';
 const tips=items.length?items.map(({l,c,total,lastMistakes})=>{
  const q=l.questions[lastMistakes[0]],reason=q?'Ошибок в последней попытке на этом устройстве: '+lastMistakes.length+'.':'Лучший сохранённый результат: '+c.best+' из '+total+'.';
  const next=q?'Разберите вопрос вместе, затем попробуйте пройти тему ещё раз.':'Откройте правило в начале урока и попробуйте пройти его ещё раз.';
  return '<article class="study-tip"><h3>'+esc(l.title)+'</h3><p>'+esc(reason)+'</p>'+(q?'<details><summary>Посмотреть пример ошибки</summary><p>'+esc(q.prompt)+'</p><p><strong>Как решить:</strong> '+esc(q.explanation)+'</p></details>':'')+'<p>'+next+'</p><button type="button" class="secondary" data-start="'+esc(l.id)+'">Повторить занятие<span class="sr-only">: '+esc(l.title)+'</span></button></article>';
 }).join(''):(finished?'<p>В последних завершённых занятиях нет тем, которые явно нужно повторить. Можно перейти к новой теме или вернуться к любой знакомой.</p><a class="secondary" href="#home">Выбрать занятие</a>':'<p>Пока рано делать выводы. Начните с одной знакомой темы, а после итогов вернитесь сюда.</p><a class="secondary" href="#home">К занятиям</a>');
 const events=state.history.filter(e=>e.type==='answer').slice(-10).reverse();
 return '<section class="panel study-panel"><h2>План повторения</h2><p>'+intro+'</p><details id="study-recommendations"'+(open?' open':'')+'><summary class="primary">Что повторить?</summary><div class="study-tips">'+tips+'</div></details>'+(events.length?'<details><summary>Последние ответы на этом устройстве</summary>'+events.map(e=>{
  const l=LESSONS.find(l=>l.id===e.lesson),q=l?.questions[e.index];
  return q?'<div class="report-row"><div><b>'+esc(l.title)+'</b><br>'+esc(q.prompt)+'<br><span>Ответ: '+esc(e.choice)+' · '+(e.choice===q.answer?'верно':'нужно повторить')+'</span></div></div>':'';
 }).join('')+'</details>':'')+'</section>';
}

function render(scroll=true){const [page='home',id]=location.hash.slice(1).split('/');const m=document.querySelector('#main');m.innerHTML=page==='subject'?subject(id):page==='lesson'?quiz(id):page==='pets'?pets():page==='awards'?awards():page==='parent'?parent(!scroll&&document.querySelector('#study-recommendations')?.open):page==='profile'?learnerProfile():page==='result'?result():home();document.querySelector('#stars').textContent=stars();document.querySelector('#streak').textContent=streak();const avatar=document.querySelector('.avatar');const photo=window.islandsAppearance?.profile().photo;if(photo){const img=document.createElement('img');img.src=photo;img.alt='';avatar.replaceChildren(img);}else avatar.textContent=state.selected>=0?PETS[state.selected][1]:state.name[0];avatar.setAttribute('aria-label','Профиль '+state.name);document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===(['subject','lesson','result'].includes(page)?'home':page)));document.title=(page==='lesson'?LESSONS.find(l=>l.id===id)?.title+' · ':'')+'Острова знаний';if(scroll){window.scrollTo({top:0,behavior:'instant'});m.focus({preventScroll:true})}if(page==='parent')offlineStatus()}
async function offlineStatus(){const el=document.querySelector('#offline-status');if(!el)return;try{const cached=await caches.open('islands-v7');const ready=(await cached.keys()).length>=6;el.textContent=ready?'Материалы сохранены для работы без интернета на этом адресе.':'Офлайн-копия ещё не готова. Откройте приложение через localhost или HTTPS и дождитесь загрузки.'}catch(e){el.textContent='Офлайн-копия недоступна на этом адресе. Через локальный HTTP-адрес телефона сервер на Mac должен работать.'}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.start)return start(b.dataset.start);if(b.dataset.level){window.olympiadLevel=b.dataset.level;render(false);return}if(b.dataset.answer!==undefined)return answer(Number(b.dataset.answer));if(b.dataset.pet!==undefined){const i=Number(b.dataset.pet);if(i>=0&&i<state.hatched){state.selected=i;save();render(false);toast(PETS[i][0]+' теперь твой спутник')}return}switch(b.dataset.action){case 'remove-learner-photo':try{window.islandsAppearance.saveProfile({photo:''});window.islandsProfileChanged?.({photo:''});for(const avatar of document.querySelectorAll('.avatar,.learner-avatar'))avatar.textContent=state.name[0];b.remove();toast(window.islandsProfileChanged?'Фото убрано. Обновляем профиль на других устройствах…':'Фото удалено.');}catch{toast('Не удалось удалить фото.');}break;case 'next':next();break;case 'hint':{const l=LESSONS.find(l=>l.id===state.active?.id);if(l){recordStudy('hint','');save();const ds=document.querySelectorAll('details');ds[ds.length-1].open=true;ds[ds.length-1].scrollIntoView({block:'center',behavior:'smooth'})}break}case 'hatch':hatch();break;case 'export':{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ostrova-progress-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}case 'import':document.querySelector('#import-file').click();break}});
document.addEventListener('submit',e=>{if(e.target.id==='number-answer'){e.preventDefault();const v=document.querySelector('#number-input').value.trim();if(/^\d+$/.test(v))answer(null,String(Number(v)));return}
 if(e.target.id!=='profile-form')return;
 e.preventDefault();
 const data=new FormData(e.target),appearance=window.islandsAppearance;
 const before={...appearance?.profile(),name:state.name,school:state.school};
 const plain=(k,n)=>String(data.get(k)??'').trim().replace(/[\x00-\x1f\x7f]/g,'').slice(0,n);
 const values={name:plain('name',30)||'Исследовательница',school:plain('school',300)};
 for(const [k,n] of Object.entries({surname:60,schoolName:100,hobbies:300}))if(data.has(k))values[k]=plain(k,n);
 // The cloud may have refreshed while this form had focus. Only write fields actually edited.
 const changed=Object.fromEntries(Object.entries(values).filter(([k,v])=>{
  const input=e.target.elements[k];
  return before[k]!==v&&String(data.get(k)??'')!==input?.defaultValue;
 }));
 if(!Object.keys(changed).length){toast('Изменений нет.');return;}
 try{appearance?.saveProfile(changed);}catch{toast('Не удалось сохранить данные на этом устройстве.');return;}
 if(Object.hasOwn(changed,'name'))state.name=changed.name;
 if(Object.hasOwn(changed,'school'))state.school=changed.school;
 save();
 window.islandsProfileChanged?.(changed);
 render(false);toast(window.islandsProfileChanged?'Сохранено на устройстве. Синхронизируем профиль…':'Профиль сохранён.');
});
document.addEventListener('change',async e=>{
 const input=e.target;
 if(input.name==='theme-mode'&&input.checked){const ok=window.islandsAppearance?.setTheme(input.value);toast(ok?'Тема изменена.':'Тема изменена, но не сохранена.');return;}
 if(input.id==='learner-photo'){
  const file=input.files?.[0];if(!file)return;
  try{
   const photo=await window.islandsAppearance.avatarFile(file);
   // Do not replace the form while someone is typing in it.
   const form=document.getElementById('profile-form');if(!form)return;
   window.islandsAppearance.saveProfile({photo});
   window.islandsProfileChanged?.({photo});
   const photoTargets=document.querySelectorAll('.avatar,.learner-avatar');
   for(const target of photoTargets){const img=document.createElement('img');img.src=photo;img.alt='';target.replaceChildren(img);}
   const tools=document.querySelector('.photo-settings');
   if(tools&&!tools.querySelector('[data-action="remove-learner-photo"]')){
    const remove=document.createElement('button');remove.type='button';remove.className='secondary';
    remove.dataset.action='remove-learner-photo';remove.textContent='Убрать фото';tools.append(remove);
   }
   toast(window.islandsProfileChanged?'Фото сохранено на устройстве. Синхронизируем профиль…':'Фото сохранено только на этом устройстве.');
  }catch{toast('Не удалось открыть фото. Подойдут JPG, PNG или WebP до 12 МБ.');}
  finally{input.value='';}
  return;
 }
 if(input.id!=='import-file'||!input.files[0])return;
 const file=input.files[0];
 try{
  if(file.size>2e6)throw Error('Слишком большой файл');
  const imported=validate(JSON.parse(await file.text()));
  if(!confirm('Объединить прогресс из копии с текущим? Продолжайте, только если копия принадлежит этому же ученику.'))return;
  const merged=mergeProgress(state,imported);
  // Commit to storage before changing the in-memory state, so a failed write preserves both.
  try{localStorage.setItem(KEY,JSON.stringify(merged))}catch(error){
   toast('Не удалось сохранить объединённый прогресс. Исходный прогресс не изменён.');
   return;
  }
  state=merged;storageOK=true;lastResult=null;render(false);window.islandsProgressChanged?.();toast('Прогресс объединён');
 }catch(error){toast('Не удалось загрузить: нужен файл прогресса Островов знаний.')}
 finally{input.value=''}
});
document.querySelector('#close-reward').addEventListener('click',()=>document.querySelector('#reward').close());window.addEventListener('hashchange',()=>render());window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=validate(JSON.parse(e.newValue));render(false)}catch(error){}}});
if(window.islandsPilotChildId){
 window.islandsReadProgress=()=>state;
 window.islandsReadProfile=()=>({...window.islandsAppearance?.profile(),name:state.name,school:state.school});
 window.islandsApplyCloudProfile=profile=>{
  const before=window.islandsReadProfile();
  const next={...state};
  if(typeof profile.name==='string')next.name=profile.name;
  if(typeof profile.school==='string')next.school=profile.school;
  const changes={};
  for(const field of ['surname','schoolName','hobbies','photo'])if(typeof profile[field]==='string'&&profile[field]!==before[field])changes[field]=profile[field];
  try{
   if(Object.keys(changes).length)window.islandsAppearance?.saveProfile(changes);
   if(state.name===next.name&&state.school===next.school&&!Object.keys(changes).length)return;
   localStorage.setItem(KEY,JSON.stringify(next));state=next;
  }catch{return;}
  // Never wipe in-progress form edits on a server response.
  if(!state.active&&!document.activeElement?.closest('#profile-form'))render(false);
 };
 window.islandsApplyCloudProgress=remote=>{
  const merged=mergeProgress(state,{...remote,name:state.name,school:state.school,history:[]});
  if(JSON.stringify(merged)===JSON.stringify(state))return;
  localStorage.setItem(KEY,JSON.stringify(merged));state=merged;
  if(!state.active&&!document.activeElement?.closest('#profile-form'))render(false);
 };
}
if(!window.islandsPilotChildId&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>offlineStatus()).catch(()=>{});
render();if(!storageOK)setTimeout(()=>toast('Не удалось прочитать сохранение. Проверьте раздел «Родителям».'),500);

