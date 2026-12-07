'use strict';
// Legacy cards are also checked in the preview; keep their original IDs.
Object.assign(LESSONS.find(l=>l.id==='russian-5').questions[0],{
 prompt:'В записке написано: «Подруга ждёт у окна». Как написать имя подруги правильно?',
 options:['аня','Аня','аНя'],answer:'Аня',hint:'Посмотри на первую букву: перед тобой имя человека.',
 explanation:'Имя человека начинается с заглавной буквы. Остальные буквы пишем строчными: Аня.'
});
Object.assign(LESSONS.find(l=>l.id==='reading-4').questions[3],{
 options:['Миша','Аня','Лев','Нина'],
 explanation:'В рассказе Нина принесла два кубика. Её действие и помогло Льву.'
});
Object.assign(LESSONS.find(l=>l.id==='math-1').questions[1],{
 hint:'Сначала дополни 38 до 40. Сколько останется прибавить из семи?',
 explanation:'К 38 прибавь 2, получится 40. От семи осталось 5. Значит, 38 + 7 = 40 + 5 = 45.'
});
LESSONS.find(x=>x.id==='math-8').rule='Неизвестное слагаемое: из суммы вычти известное. Неизвестное вычитаемое: из числа, от которого вычитали, вычти остаток. Если ищешь, сколько было до вычитания, сложи остаток и то, что вычли. Проверь подстановкой.';
LESSONS.push(EXPEDITION,...DAILY);
for(const edit of ISLANDS_REVIEW_EDITS){
 const question=LESSONS.find(x=>x.id===edit.id)?.questions[edit.index];
 if(!question)throw Error('Unknown review correction for '+edit.id+':'+edit.index);
 Object.assign(question,edit.patch);
}
const PREVIEW_CRYSTAL='Алый кристалл маяка';
const PREVIEW_RUBY=`<svg class="expedition-ruby" viewBox="0 0 128 128" aria-hidden="true" focusable="false">
 <ellipse cx="64" cy="111" rx="29" ry="6" fill="#9e174b" opacity=".22"/>
 <path d="M64 9 89 26 99 67 64 109 29 67 39 26Z" fill="#b30d40" stroke="#7e1038" stroke-width="2" stroke-linejoin="round"/>
 <path d="M64 9 39 26 45 64 64 109 64 49Z" fill="#f54063"/>
 <path d="M64 9 89 26 83 64 64 49Z" fill="#ff7187"/>
 <path d="M45 64 29 67 64 109Z" fill="#dd1e51"/>
 <path d="M83 64 99 67 64 109Z" fill="#97113f"/>
 <path d="M64 49 83 64 64 109 45 64Z" fill="#ea2856"/>
 <path d="M64 9 55 34 45 64 39 26Z" fill="#ff9aa7"/>
 <path d="M14 42l4 8 8 4-8 4-4 8-4-8-8-4 8-4Zm93 52 3 5 5 3-5 3-3 5-3-5-5-3 5-3Z" fill="#e87b9d"/>
 <path d="m105 16 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffb9c9"/>
</svg>`;
const previewKey='islands-preview-extras-2026-12-04';
function previewMeta(){
 if(ISLANDS_FAMILY_RELEASE)return window.islandsLearningState.normalize(state.learning)??{};
 try{const s=JSON.parse(localStorage.getItem(previewKey));if(s&&typeof s==='object')return s;}catch{}
 return {};
}
function previewStore(s){
 if(ISLANDS_FAMILY_RELEASE){
  const previous=state.learning;
  state.learning=window.islandsLearningState.normalize(s)??undefined;
  save();
  if(!storageOK)state.learning=previous;
  return storageOK;
 }
 try{localStorage.setItem(previewKey,JSON.stringify(s));return true;}
 catch{toast('Не удалось сохранить пробу на этом устройстве.');return false;}
}
function previewOptions(q){
 // Preserve authored order for accessibility. QA verifies that each answer appears exactly once.
 return q.options;
}
function previewTimes(q,l){return q.audioText?'<div class="lesson-audio"><button type="button" class="secondary" data-action="preview-audio">🔊 Послушать</button><details><summary>Прочитать реплику</summary><p lang="en">'+esc(q.audioText)+'</p></details></div>':'';}
function previewSpeak(){
 const l=LESSONS.find(x=>x.id===state.active?.id),q=l?.questions[state.active.index];
 if(!q?.audioText)return;
 const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
 if(!voice||typeof SpeechSynthesisUtterance==='undefined'){const fallback=document.querySelector('.lesson-audio details');if(fallback)fallback.open=true;toast('На устройстве нет подходящего голоса. Открылся текст реплики.');return;}
 const line=new SpeechSynthesisUtterance(q.audioText);line.lang=voice.lang;line.voice=voice;line.rate=.82;
 window.speechSynthesis.cancel();window.speechSynthesis.speak(line);
}
function previewHint(){
 const a=state.active;if(!a)return;
 const l=LESSONS.find(x=>x.id===a.id),q=l?.questions[a.index];if(!q)return;
 const step=document.getElementById('preview-question-hint');
 if(step){step.hidden=!step.hidden;if(!step.hidden)recordStudy('hint','');}
}
function previewOutcome(r,l){
 const list=r.wrong||[];
 if(!list.length)return '';
 return '<details class="preview-review"><summary>Разобрать ответы ('+list.length+')</summary>'+list.map(i=>{
  const q=l.questions[i];return '<article><h3>'+esc(q.prompt)+'</h3><p><strong>Правильный ответ:</strong> '+esc(q.answer)+'</p><p>'+esc(q.explanation)+'</p><p><strong>С чего начать:</strong> '+esc(previewClue(l,q))+'</p></article>';
 }).join('')+'</details>';
}
function previewRewardStatus(meta,best){
 if(best<4)return 'locked';
 if(meta.rewardUsed)return 'redeemed';
 if(meta.rewardOpened)return 'opened';
 return 'eligible';
}
function previewChestPanel(){
 const meta=previewMeta(),best=state.completed[EXPEDITION.id]?.best??0;
 const phase=previewRewardStatus(meta,best);
 const offer=PREVIEW_REWARDS[meta.reward];
 const visual=phase==='eligible'?'<button class="primary" data-action="preview-chest">Открыть сундук</button>':
 phase==='opened'?('<p><strong>'+PREVIEW_CRYSTAL+' найден!</strong> '+(offer?'<br>Семейная награда: '+esc(offer):'<br>Покажи находку родителю, чтобы выбрать семейную награду.')+'</p>'):
 phase==='redeemed'?'<p><strong>'+PREVIEW_CRYSTAL+' в коллекции.</strong><br>Семейная награда уже отмечена как полученная.</p>':
 '<p>Сундук откроется, если решить хотя бы 4 задачи из 5. Попытки не ограничены, подсказки разрешены.</p>';
 return '<section class="panel preview-chest"><div aria-hidden="true" class="preview-chest-icon">'+(phase==='opened'||phase==='redeemed'?PREVIEW_RUBY:'🧰')+'</div>'+visual+'</section>';
}
function previewChestOpen(){
 const m=previewMeta();
 if(previewRewardStatus(m,state.completed[EXPEDITION.id]?.best??0)!=='eligible')return;
 m.rewardOpened=true;if(!previewStore(m))return;render(false);
 const box=document.querySelector('#reward-content');
 box.innerHTML='<div class="eyebrow">СОКРОВИЩЕ НАЙДЕНО</div><div class="ruby-stage floating">'+PREVIEW_RUBY+'</div><h2>'+PREVIEW_CRYSTAL+'</h2><p>Этот кристалл зажигает маяк. Теперь он в твоей коллекции!</p><p>'+esc(m.reward==null?'Покажи находку родителю: вы сможете выбрать небольшую награду вместе.':'Семейная награда: '+PREVIEW_REWARDS[m.reward])+'</p>';
 document.querySelector('#reward').showModal();
}
function previewFamilyPanel(){
 const meta=previewMeta();
 return '<section class="panel"><h2>Награда от родителей</h2><p>Заранее выберите, как отметить находку Алого кристалла. Это не деньги и не покупка в игре.</p><form id="preview-reward-form"><label>Небольшая награда <select name="reward"><option value="">Решим вместе позже</option>'+PREVIEW_REWARDS.map((r,i)=>'<option value="'+i+'"'+(meta.reward===i?' selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label><button class="secondary" type="submit">Сохранить награду</button></form>'+(meta.rewardOpened&&!meta.rewardUsed?'<button class="secondary" data-action="preview-redeem">Отметить награду полученной</button>':'')+'<p class="tiny">'+(ISLANDS_FAMILY_RELEASE?'Выбирайте награду вместе с родителем.':'Настройки сохранены только в тестовой версии на этом устройстве.')+'</p></section>';
}
function previewAcceptReward(){
 const m=previewMeta();if(!m.rewardOpened||m.rewardUsed||(state.completed[EXPEDITION.id]?.best??0)<4)return;
 m.rewardUsed=true;if(previewStore(m))render(false);
}
function previewTreasureCard(){
 if(!previewMeta().rewardOpened)return '';
 return '<section class="panel preview-chest">'+PREVIEW_RUBY+'<h2>'+PREVIEW_CRYSTAL+'</h2><p>Найден в экспедиции «Маяк в тумане».</p><a class="secondary" href="#expedition">К маяку</a></section>';
}
function previewExpedition(){
 const l=EXPEDITION;return '<a class="back" href="#home">На острова</a><h1>Экспедиция: '+esc(l.title)+'</h1><p class="subtitle">Пять коротких задач: письмо, счёт, слова, безопасный путь и радио.</p><section class="panel"><h2>Зажги маяк</h2><p>Маяк погас. Прочитай заметку смотрителя, пройди пять испытаний и найди Алый кристалл, чтобы зажечь свет.</p><button class="primary" data-start="'+l.id+'">Начать экспедицию</button></section>'+previewChestPanel();
}
let previewCompassSpin=null,previewCompassReveal=null;
const previewCompassSubjects=['math','russian','reading','world','english'];
const previewCompassGlyphs=['＋','А','✎','❋','EN'];
function previewDrawn(m,day){return Math.min(2,Math.max(0,Number(m.daily?.[day])||0));}
function previewCompassIcon(angle){
 return `<svg class="compass-dial" viewBox="0 0 180 180" aria-hidden="true" focusable="false">
  <circle cx="90" cy="90" r="76" class="compass-ring"/>
  <circle cx="90" cy="90" r="64" class="compass-inner"/>
  <circle cx="90" cy="90" r="54" class="compass-track"/>
  ${previewCompassGlyphs.map((g,i)=>{const a=i*Math.PI*2/5;return `<text x="${90+Math.sin(a)*56}" y="${90-Math.cos(a)*56+4}">${g}</text>`;}).join('')}
  <g class="compass-needle" style="--needle-angle:${angle}deg">
   <path d="M90 48 104 91 90 99 76 91Z" fill="#f55a73"/>
   <path d="M90 132 76 91 90 83 104 91Z" fill="#8864dc"/>
   <path d="M90 49 87 92 76 91Z" fill="#ff9da7"/>
   <circle cx="90" cy="90" r="7" class="compass-hub"/>
  </g>
 </svg>`;
}
function previewDailyPage(){
 const m=previewMeta(),day=today(),ids=previewDailySet(day),n=previewDrawn(m,day),busy=previewCompassSpin?.day===day;
 const recent=previewCompassReveal?.day===day?previewCompassReveal.id:null;
 const cards=ids.slice(0,busy?previewCompassSpin.index:n).map(id=>DAILY.find(x=>x.id===id));
 const pointer=busy?previewCompassSpin.id:ids[n-1];
 const stop=previewCompassSubjects.indexOf(DAILY.find(x=>x.id===pointer)?.kind);
 const angle=stop<0?0:stop*72;
 const status=busy?'Компас выбирает задание…':recent?'Выпало задание: '+DAILY.find(l=>l.id===recent).title+'.'+(n>=2?' Это второй сюрприз на сегодня.':''):n>=2?'На сегодня всё. Можно сделать перерыв, а основные уроки остаются открыты.':'Нажми на компас, чтобы открыть задание.';
 const pending=ISLANDS_FAMILY_RELEASE&&!window.islandsLearningReady;
 const disabled=busy||pending||n>=2;
 return '<a class="back" href="#home">На острова</a><h1>Компас дня 🧭</h1><p class="subtitle">Два коротких сюрприза по разным предметам. Пропускать дни можно: ничего не сгорает.</p>'+
 '<section class="panel preview-compass'+(busy?' compass-spinning':'')+'"><h2>Открыто сегодня: '+(busy?previewCompassSpin.index:n)+' из 2</h2>'+
 '<button type="button" class="compass-button" data-action="preview-spin"'+(disabled?' disabled':'')+' aria-label="Повернуть компас">'+previewCompassIcon(angle)+'<span>'+ (busy?'Крутится…':n>=2?'Два задания открыты':'Повернуть компас')+'</span></button>'+
 '<p class="compass-status" role="status" aria-live="polite">'+esc(pending?(window.islandsLearningOffline?'Чтобы открыть задание, подключись к интернету.':'Загружаем дневной счётчик из облака…'):status)+'</p></section>'+
 cards.map(x=>{const fresh=x.id===recent;return '<article class="lesson-row compass-card'+(fresh?' compass-card-reveal':'')+'"><div class="info">'+(fresh?'<p class="compass-new">ТВОЁ НОВОЕ ЗАДАНИЕ</p>':'')+'<h3>'+esc(x.title)+'</h3><p>'+esc(SUBJECTS.find(s=>s.id===x.kind)?.name??'Бонус')+' · '+(state.completed[x.id]?.last===day?'Сделано сегодня':'Короткое задание')+'</p></div><button class="secondary" data-start="'+x.id+'">'+(state.completed[x.id]?.last===day?'Повторить':'Открыть')+'</button></article>';}).join('');
}
function previewSpin(){
 const m=previewMeta(),day=today(),n=previewDrawn(m,day);
 if(previewCompassSpin||n>=2||(ISLANDS_FAMILY_RELEASE&&!window.islandsLearningReady))return false;
 const spin={day,index:n,id:previewDailySet(day)[n]};
 // Reserve the draw before animation, even if the user closes or reloads the page.
 m.daily={[day]:n+1};if(!previewStore(m))return false;
 previewCompassReveal=null;previewCompassSpin=spin;render(false);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 setTimeout(()=>{
  if(previewCompassSpin!==spin)return;
  previewCompassSpin=null;
  if(today()===spin.day)previewCompassReveal=spin;
  if(location.hash==='#compass')render(false);
 },reduced?80:1460);
 return true;
}
function previewAllowedDaily(id,day,m){
 return previewDailySet(day).slice(0,previewCompassSpin?.day===day?previewCompassSpin.index:previewDrawn(m,day)).includes(id);
}
function previewQaResetCompass(){
 if(previewCompassSpin)return;
 const m=previewMeta();delete m.daily;previewCompassReveal=null;
 if(previewStore(m)){location.hash='#compass';render();}
}
function previewRouteFor(l){return l.subject==='multiplication'?'#multiplication':l.subject==='quest'?'#daily-quest':l.subject==='expedition'?'#expedition':l.subject==='daily'?'#compass':'#subject/'+l.subject;}
function previewLab(){
 return '<h1>Проверка занятий</h1><p class="subtitle">Можно открыть любой урок без ожидания или оплаты. Результаты не попадают в профиль Софии.</p>'+
 SUBJECTS.map(s=>'<details class="panel"><summary>'+esc(s.name)+' · 15 занятий</summary>'+LESSONS.filter(l=>l.subject===s.id).map(l=>'<div class="report-row"><b>'+esc(l.title)+'</b><button class="secondary" data-start="'+l.id+'">Открыть</button></div>').join('')+'</details>').join('')+
 '<p><a class="secondary" href="#expedition">Проверить экспедицию</a> <a class="secondary" href="#compass">Проверить компас</a> <button type="button" class="secondary" data-action="preview-qa-reset-compass">Сбросить прокруты для теста</button></p>';
}
function previewHomeCards(){return '<section class="preview-features"><a class="panel" href="#expedition"><strong>🗺️ Маяк в тумане</strong><span>Экспедиция и сундук</span></a><a class="panel" href="#compass"><strong>🧭 Компас дня</strong><span>Два коротких сюрприза</span></a>'+(ISLANDS_FAMILY_RELEASE?'':'<a class="panel" href="#lab"><strong>🧪 Проверка занятий</strong><span>Открыть любой урок</span></a>')+'</section>';}
