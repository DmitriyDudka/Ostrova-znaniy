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
LESSONS.push(EXPEDITION,...DAILY);
const previewKey='islands-preview-extras-2026-12-04';
function previewMeta(){
 try{const s=JSON.parse(localStorage.getItem(previewKey));if(s&&typeof s==='object')return s;}catch{}
 return {};
}
function previewStore(s){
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
 phase==='opened'?('<p><strong>Сокровище найдено!</strong> '+(offer?'<br>'+esc(offer):'<br>Покажи жетон родителю: он выберет семейную награду.')+'</p>'):
 phase==='redeemed'?'<p><strong>Награда уже отмечена как полученная.</strong> Повторяй экспедицию сколько хочешь.</p>':
 '<p>Сундук откроется, если решить хотя бы 4 задачи из 5. Попытки не ограничены, подсказки разрешены.</p>';
 return '<section class="panel preview-chest"><div aria-hidden="true" class="preview-chest-icon">'+(phase==='opened'||phase==='redeemed'?'💎':'🧰')+'</div>'+visual+'</section>';
}
function previewChestOpen(){
 const m=previewMeta();
 if(previewRewardStatus(m,state.completed[EXPEDITION.id]?.best??0)!=='eligible')return;
 m.rewardOpened=true;if(!previewStore(m))return;render(false);
 const box=document.querySelector('#reward-content');
 box.innerHTML='<div class="eyebrow">СОКРОВИЩЕ МАЯКА</div><span class="pet-face floating" aria-hidden="true">💎</span><h2>Жетон экспедиции</h2><p>'+esc(PREVIEW_REWARDS[m.reward]??'Покажи жетон родителю: вы сможете выбрать небольшую награду вместе.')+'</p>';
 document.querySelector('#reward').showModal();
}
function previewFamilyPanel(){
 const meta=previewMeta();
 return '<section class="panel"><h2>Награда от родителей</h2><p>Заранее выберите, что будет означать жетон за экспедицию. Это не деньги и не покупка в игре.</p><form id="preview-reward-form"><label>Небольшая награда <select name="reward"><option value="">Решим вместе позже</option>'+PREVIEW_REWARDS.map((r,i)=>'<option value="'+i+'"'+(meta.reward===i?' selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label><button class="secondary" type="submit">Сохранить награду</button></form>'+(meta.rewardOpened&&!meta.rewardUsed?'<button class="secondary" data-action="preview-redeem">Отметить награду полученной</button>':'')+'<p class="tiny">Настройки сохранены только в тестовой версии на этом устройстве.</p></section>';
}
function previewAcceptReward(){
 const m=previewMeta();if(!m.rewardOpened||m.rewardUsed||(state.completed[EXPEDITION.id]?.best??0)<4)return;
 m.rewardUsed=true;if(previewStore(m))render(false);
}
function previewExpedition(){
 const l=EXPEDITION;return '<a class="back" href="#home">На острова</a><h1>Экспедиция: '+esc(l.title)+'</h1><p class="subtitle">Пять коротких задач: письмо, счёт, слова, безопасный путь и радио.</p><section class="panel"><h2>Зажги маяк</h2><p>Маяк не включается. Прочитай заметку смотрителя и пройди пять испытаний.</p><button class="primary" data-start="'+l.id+'">Начать экспедицию</button></section>'+previewChestPanel();
}
function previewDrawn(m,day){return Math.min(2,Math.max(0,Number(m.daily?.[day])||0));}
function previewDailyPage(){
 const m=previewMeta(),day=today(),ids=previewDailySet(day),n=previewDrawn(m,day);
 const l=ids.slice(0,n).map(id=>DAILY.find(x=>x.id===id));
 return '<a class="back" href="#home">На острова</a><h1>Компас дня 🧭</h1><p class="subtitle">Два сюрприза по разным предметам. Пропускать дни можно: ничего не сгорает.</p><section class="panel preview-compass"><h2>Открыто сегодня: '+n+' из 2</h2>'+(n<2?'<button class="primary" data-action="preview-spin">Повернуть компас</button>':'<p>На сегодня всё. Можно сделать перерыв, а основные уроки остаются открыты.</p>')+'</section>'+l.map(x=>'<article class="lesson-row"><div class="info"><h3>'+esc(x.title)+'</h3><p>'+esc(SUBJECTS.find(s=>s.id===x.kind)?.name??'Бонус')+' · '+(state.completed[x.id]?.last===day?'Сделано сегодня':'Короткое задание')+'</p></div><button class="secondary" data-start="'+x.id+'">'+(state.completed[x.id]?.last===day?'Повторить':'Открыть')+'</button></article>').join('');
}
function previewSpin(){
 const m=previewMeta(),day=today(),n=previewDrawn(m,day);if(n>=2)return;
 m.daily={[day]:n+1};if(previewStore(m))render(false);
}
function previewAllowedDaily(id,day,m){return previewDailySet(day).slice(0,previewDrawn(m,day)).includes(id);}
function previewRouteFor(l){return l.subject==='expedition'?'#expedition':l.subject==='daily'?'#compass':'#subject/'+l.subject;}
function previewLab(){
 return '<h1>Проверка занятий</h1><p class="subtitle">Можно открыть любой урок без ожидания или оплаты. Результаты не попадают в профиль Софии.</p>'+
 SUBJECTS.map(s=>'<details class="panel"><summary>'+esc(s.name)+' · 15 занятий</summary>'+LESSONS.filter(l=>l.subject===s.id).map(l=>'<div class="report-row"><b>'+esc(l.title)+'</b><button class="secondary" data-start="'+l.id+'">Открыть</button></div>').join('')+'</details>').join('')+
 '<p><a class="secondary" href="#expedition">Проверить экспедицию</a> <a class="secondary" href="#compass">Проверить компас</a></p>';
}
function previewHomeCards(){return '<section class="preview-features"><a class="panel" href="#expedition"><strong>🗺️ Маяк в тумане</strong><span>Экспедиция и сундук</span></a><a class="panel" href="#compass"><strong>🧭 Компас дня</strong><span>Два коротких сюрприза</span></a><a class="panel" href="#lab"><strong>🧪 Проверка занятий</strong><span>Открыть любой урок</span></a></section>';}
