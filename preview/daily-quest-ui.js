let dailyQuestEnvelope=null,dailyQuestBusy=false,dailyQuestError='';
const questStart=subject=>LESSONS.find(l=>l.id===window.IslandsDailyQuest.id(subject,questDate()));
function dailyQuestPanel(detail=false){
 const Q=window.IslandsDailyQuest,day=Q.day(),ids=state.days[day],counts=Q.counts(ids,day),complete=Q.complete(ids,day),earned=Q.earned(state);
 const envelope=dailyQuestEnvelope?.day===day?dailyQuestEnvelope:null;
 const rows=[['math','Математика','🧮'],['russian','Русский язык','✏️']].map(([key,name,mark])=>{
  const value=Math.min(Q.goal,counts[key]),lesson=questStart(key);
  return `<li class="quest-subject"><div><strong><span aria-hidden="true">${mark}</span> ${name}</strong><progress max="${Q.goal}" value="${value}" aria-label="${name}"></progress></div><b>${value} из ${Q.goal}</b>${detail&&value<Q.goal&&lesson?`<button class="secondary" data-start="${esc(lesson.id)}">К вопросам</button>`:''}</li>`;
 }).join('');
 const room=window.islandsPilotChildId?'/pet-room/':'/preview/pet-room/';
 return `<section class="daily-quest ${complete?'quest-complete':''}" aria-labelledby="daily-quest-title">
  <div class="quest-content"><div class="quest-kicker">КВЕСТ ДНЯ <span aria-hidden="true">✦</span></div>
  <h2 id="daily-quest-title">${complete?'Квест выполнен!':'Миссия от Плюши'}</h2>
  <p>${complete?'Ты справилась! Можно отдохнуть.':'Ответь на 3 коротких вопроса по математике и 3 по русскому. Если ошибёшься, подсказки помогут разобраться.'}</p>
  <ul class="quest-list">${rows}</ul>
  <p class="quest-reward">${earned?'🌟 Очки «Звёздный след» открыты в гардеробе Плюши.':'🌟 За первый полный квест откроются очки «Звёздный след» для Плюши.'}</p>
  ${!detail?`<a class="primary" href="#daily-quest">${complete?'Посмотреть награду':'Открыть квест'}</a>`:
    `${earned?`<a class="primary" href="${room}?quest=wardrobe">К очкам Плюши</a>`:''}
    ${envelope?.gift?`<div class="quest-envelope" role="status">💌 <b>${esc(envelope.gift)}</b><p>Покажи этот конверт родителям.</p></div>`:
     envelope?.available?`<div class="quest-envelope"><b>💌 Родители оставили сюрприз!</b><p>${complete?'Теперь конверт можно открыть.':'Конверт откроется после квеста.'}</p>${complete?`<button class="primary" data-action="quest-envelope" ${dailyQuestBusy?'disabled':''}>Открыть конверт</button>`:''}<p role="status">${esc(dailyQuestError)}</p></div>`:''}
    <p class="quest-pause">Делай паузы. Если пропустишь день, уже заработанное останется.</p>`}
  </div><span class="quest-art" aria-hidden="true"><span>✦</span><span>🔎</span><span>✧</span></span></section>`;
}
function dailyQuestPage(){return '<a class="back" href="#home">На острова</a>'+dailyQuestPanel(true);}
window.islandsQuestState=offer=>{
 if(JSON.stringify(offer)===JSON.stringify(dailyQuestEnvelope))return;
 dailyQuestEnvelope=offer;
 if(location.hash==='#daily-quest')render(false);
};
async function dailyQuestOpen(){
 if(dailyQuestBusy||!window.islandsQuestOpen)return;
 dailyQuestBusy=true;dailyQuestError='';render(false);
 try{dailyQuestEnvelope=await window.islandsQuestOpen();window.IslandsSound?.play('open');}
 catch{dailyQuestError='Не получилось открыть конверт. Проверь интернет и попробуй ещё раз.';}
 finally{dailyQuestBusy=false;if(location.hash==='#daily-quest')render(false);}
}
