from pathlib import Path
import json,sys
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1])
family='--family' in sys.argv
out.mkdir(parents=True,exist_ok=True)
def load(name): return (root/name).read_text()
def put(name,content): (out/name).write_text(content)
def change(s, old,new):
 if s.count(old)!=1:
  raise ValueError(f"Preview patch does not match the production source: {old[:80]}")
 return s.replace(old,new,1)
if family:
 base=load('cloud/study.html')
 base=base.replace('/style.css?v=8','/learning-v9/style.css?v=12')
 base=base.replace('<details class="panel credentials-card">','<div id="family-account-slot" hidden><details class="panel credentials-card">',1).replace('</details><footer>','</details></div><footer>',1)
 launch='<script src="/family-ui.js?v=8"></script>'
 if launch not in base: raise ValueError('family loading script missing')
 base=base.replace(launch,''.join(f'<script src="/learning-v9/{x}.js'+('?v=11' if x=='learning' else '?v=24' if x=='extra-content' else '?v=28' if x=='ui' else '')+'"></script>' for x in ('learning-state','daily-quest','extra-content','learning','ui'))+'<script src="/reminders-ui.js?v=15"></script><script src="/family-ui.js?v=28"></script>')
else:
 base=load('cloud/study.html')
 start=base.index('<div id="study-launch"')
 end=base.index('<div class="shell"',start)
 base=base[:start]+base[end:]
 base=base.replace('<div class="workspace"><header>', '<div class="workspace"><div class="preview-ribbon">Тестовая версия · отдельно от семейного прогресса</div><header>')
 base=base.replace(' id="game-shell" inert',' id="game-shell"')
 start=base.index('<details class="panel credentials-card">')
 end=base.index('</details>',start)+len('</details>')
 base=base[:start]+base[end:]
 base=base.replace('<link rel="manifest" href="/manifest.webmanifest">','')
 base=base.replace('href="icon.svg"','href="/preview/icon.svg"').replace('/style.css?v=8','/preview/style.css').replace('/appearance.js?v=8','/preview/appearance.js')
 base=base.replace('<title>Острова знаний</title>','<title>Острова знаний · тестовая версия</title><meta name="robots" content="noindex, nofollow">')
 start=base.index('<script src="content.js">')
 base=base[:start]+''.join(f'<script src="/preview/{x}.js"></script>' for x in ('content','olympiads','daily-quest','extra-content','learning','ui','app'))+'</body></html>'
prefix='/learning-v9/' if family else '/preview/'
room='/pet-room/' if family else '/preview/pet-room/'
door='<a class="plusha-nav plusha-card" href="'+room+'"><svg class="plusha-portrait" viewBox="0 0 108 78" aria-hidden="true"><rect x="2" y="2" width="104" height="74" rx="22" fill="#e5d6fc"/><path d="M12 59q42-19 84 0v4q0 11-13 11H25Q12 74 12 63" fill="#c4b0ea"/><path d="M79 11v12m-6-6h12M28 17v8m-4-4h8" stroke="#fff6d3" stroke-width="3" stroke-linecap="round"/><g class="plusha-portrait-pet"><ellipse cx="53" cy="67" rx="26" ry="4" fill="#6b3b79" opacity=".17"/><ellipse cx="54" cy="55" rx="23" ry="13" fill="#aa6e52"/><ellipse cx="37" cy="31" rx="8" ry="10" fill="#a3644d"/><ellipse cx="68" cy="31" rx="8" ry="10" fill="#a3644d"/><rect x="27" y="30" width="53" height="31" rx="15" fill="#d29569"/><rect x="44" y="44" width="20" height="14" rx="4" fill="#885437"/><path d="M50 47l2 1m6-1-2 1" fill="none" stroke="#442520" stroke-width="1.3" stroke-linecap="round"/><circle cx="39" cy="43" r="2.6" fill="#342235"/><circle cx="69" cy="43" r="2.6" fill="#342235"/><path d="M48 53q3 5 6 0 3 5 6 0" fill="none" stroke="#442520" stroke-width="1.3" stroke-linecap="round"/></g></svg><span class="plusha-nav-text"><strong>Домик Плюши</strong><small data-plusha-hint></small></span><span class="plusha-enter" aria-hidden="true">›</span></a>'
series='<a class="stat-link series-stat" href="#awards" aria-label="Дни занятий подряд: открыть достижения"><svg class="series-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="5"/><path d="M7.5 3.5v4m9-4v4M3 10h18m-12 5 2 2 4-4"/></svg><span><b id="streak">0 дней</b><small>подряд</small></span></a>'
base=change(base,'<a class="stat-link" href="#awards" aria-label="Дни занятий подряд: открыть достижения">🔥 <b id="streak">0</b></a>',series)
base=base.replace('<div class="header-stats">','<div class="header-stats"><button type="button" class="sound-toggle" data-island-sound aria-pressed="true">Звук: вкл.</button>',1)
launch='<script src="/reminders-ui.js?v=15"></script>' if family else '<script src="/preview/app.js"></script>'
if not family: base=base.replace('/preview/extra-content.js','/preview/extra-content.js?v=24')
base=base.replace(launch,'<script src="'+prefix+'sound.js?v=22"></script>'+launch,1)
if family: base=base.replace('/learning-v9/style.css?v=12','/learning-v9/style.css?v=28').replace('/appearance.js?v=8','/appearance.js?v=22')
put('index.html',base)
put('sound.js',load('preview/sound.js'))
from shutil import copyfile
(out/'audio').mkdir(exist_ok=True)
for f in ('plusha-bite.wav','plusha-giggle.wav','CREDITS.txt'): copyfile(root/'preview/audio'/f,out/'audio'/f)
put('style.css',load('style.css')+'\n'+load('preview/preview.css')+'\n'+load('preview/multiplication.css')+'\n'+load('preview/subject-nudges.css')+'\n'+load('preview/interface-polish.css'))
put('appearance.js',load('cloud/appearance.js').replace('islands-theme-v1','islands-preview-theme-v1').replace("const scoped=()=>window.islandsPilotChildId?'islands-private-profile-'+window.islandsPilotChildId:null;","const scoped=()=>'islands-preview-local-profile-v1';"))
for a in ('content.js','olympiads.js','icon.svg'): put(a,load(a))
put('learning-state.js',load('cloud/learning-state.js'))
put('daily-quest.js',load('cloud/daily-quest.js'))
for a in ('learning.js','ui.js'): put(a,load('preview/'+a))

data=[]
for a in sorted((root/'preview/content').glob('*.json'),key=lambda p:(p.name.startswith('2026-12-'),p.name)):
 for l in json.loads(a.read_text()):
  if l['subject']=='olympiad': l['olympiadLevel']=l['level']
  data.append(l)
patches=[entry for p in sorted((root/'preview/review').glob('*.json')) for entry in json.loads(p.read_text())]
put('extra-content.js','const ISLANDS_FAMILY_RELEASE='+str(family).lower()+';\nconst ISLANDS_REVIEW_EDITS='+json.dumps(patches,ensure_ascii=False,separators=(',',':'))+';\nLESSONS.push(...'+json.dumps(data,ensure_ascii=False,separators=(',',':'))+');\n')
s=load('app.js')
if not family:s=change(s,s.splitlines()[1],"const KEY='islands-preview-study-v1';")
s=change(s,'const done=()=>Object.keys(state.completed).length;', "const done=()=>Object.keys(state.completed).filter(id=>!id.startsWith('daily-')&&!id.startsWith('expedition-')).length;")
s=change(s,"const unlocked=()=>Math.min(PETS.length,Math.floor(done()/3));","const unlocked=()=>Math.min(PETS.length,Math.floor(done()/3));")
s=change(s,"if(state.active?.id!==id)state.active", "if(l.subject==='daily'&&!previewAllowedDaily(id,today(),previewMeta())){toast('Задание ещё не выпало в компасе.');return;}if(state.active?.id!==id)state.active")
s=change(s,'</section><div class="section-title"><h2>Твои острова знаний', '</section>${previewHomeCards()}<div class="section-title"><h2>Твои острова знаний')
s=s.replace('href="#subject/${l.subject}"', 'href="${previewRouteFor(l)}"')
s=s.replace("['daily','expedition'].includes(l.subject)", "['daily','expedition','quest'].includes(l.subject)")
s=change(s,'<h2>${esc(q.prompt)}</h2>${l.subject', '<h2>${esc(q.prompt)}</h2>${previewTimes(q,l)}<div id="preview-question-hint" class="preview-hint" hidden><b>С чего начать:</b> ${esc(previewClue(l,q))}</div>${l.subject')
s=change(s,"${esc(q.explanation)}`:' requirement'", "${esc(q.explanation)}`:' requirement'") if False else s
s=change(s,"${esc(q.explanation)}`:'')", "${esc(q.explanation)}`:'')") if False else s
s=change(s,"🌱'}</b><br>${esc(q.explanation)}","🌱'}</b><p><strong>Почему:</strong> ${esc(q.explanation)}</p>${a.choice===q.answer?'':'<p><strong>На будущее:</strong> '+esc(previewClue(l,q))+'</p>'}")
s=change(s,'<span class="tiny">Выбери один ответ</span>',"""<span class="tiny">${documentlessHintInstruction(l,q,a)}</span>""")
s=change(s,'function quiz(id){',r"""function documentlessHintInstruction(l,q,a){return l.subject==='math'&&a.index%2===0&&/^\d+$/.test(q.answer)?'Впиши число':'Выбери один ответ';}
function quiz(id){""")
s=change(s,'first:!old};state.active=null','first:!old,wrong:[...a.wrong]};state.active=null')
a=s.index('function result(){');b=s.index('function pets()',a)
s=s[:a]+'''function result(){
 if(!lastResult)return home();
 const r=lastResult,l=LESSONS.find(x=>x.id===r.id),label=previewResult(r.score,r.total);
 const isExp=l.subject==='expedition',isDaily=l.subject==='daily',isQuest=l.subject==='quest';
 return `<div class="result"><div class="result-icon" aria-hidden="true">${label.min?'🏆':'🌱'}</div><h1>${label.title}</h1>
 <p>Правильных ответов: <b>${r.score} из ${r.total}</b>.</p>
 <p>${label.min?(isExp?'Ты справилась с заданием маяка.':'Ты справилась. Позже попробуй похожую задачу без подсказки.'):'Ниже разберём, с чего лучше начать. Можно попробовать снова.'}</p>
 ${previewOutcome(r,l)}${reserveResult()}${isExp?previewChestPanel():''}
 <div><a href="${isQuest?'#daily-quest':isDaily?'#compass':isExp?'#expedition':'#home'}" class="primary">${isQuest?'К квесту':isDaily?'К компасу':isExp?'К маяку':'На острова'}</a>
 <button class="secondary" data-start="${r.id}">Попробовать ещё раз</button></div></div>`;
}
'''+s[b:]
s=change(s,'${profilePanel()}`;','''<div class="profile-stack">${profilePanel()}<details class="panel credentials-card"><summary><span class="credential-icon" aria-hidden="true">⇄</span><span><strong>Вход на другом устройстве</strong><small>В тестовой версии вход отключён</small></span><span class="credential-arrow" aria-hidden="true">⌄</span></summary><p>Эта версия не записывает результаты в семейный аккаунт. Можно проверять уроки, не меняя прогресс ребёнка.</p></details></div>`;''')
s=change(s,"""${window.islandsAppearance?'<section class="panel"><h2>Профиль""","""${previewFamilyPanel()}${window.islandsAppearance?'<section class="panel"><h2>Профиль""")
s=change(s,"page==='parent'?parent(!scroll&&document.querySelector('#study-recommendations')?.open):page==='profile'", "page==='parent'?parent(!scroll&&document.querySelector('#study-recommendations')?.open):page==='lab'?previewLab():page==='expedition'?previewExpedition():page==='compass'?previewDailyPage():page==='profile'")
i=s.index("case 'hint':")
j=s.index("case 'hatch':",i)
s=s[:i]+"""case 'hint':previewHint();break;case 'preview-audio':previewSpeak();break;case 'preview-chest':previewChestOpen();break;case 'preview-redeem':previewAcceptReward();break;case 'preview-spin':previewSpin();break;case 'preview-qa-reset-compass':previewQaResetCompass();break;"""+s[j:]
s=change(s,"document.addEventListener('submit',e=>{if(e.target.id==='number-answer')","""document.addEventListener('submit',e=>{if(e.target.id==='preview-reward-form'){e.preventDefault();const m=previewMeta(),v=e.target.elements.reward.value;if(v==='')delete m.reward;else if(PREVIEW_REWARDS[Number(v)])m.reward=Number(v);if(previewStore(m)){render(false);toast('Награда выбрана.');}return;}if(e.target.id==='number-answer')""")
s=change(s,"if(!window.islandsPilotChildId&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>offlineStatus()).catch(()=>{});","")
i=s.index('async function offlineStatus()');j=s.index("document.addEventListener('click'",i)
s=s[:i]+"""async function offlineStatus(){const el=document.querySelector('#offline-status');if(el)el.textContent='Результаты теста сохраняются только в этом браузере. Открой тест по ссылке, чтобы загрузить задания.';}
"""+s[j:]
s=s.replace("function recommendation(){","function coreLessons(){return LESSONS.filter(l=>!['daily','expedition','quest'].includes(l.subject));}\nfunction recommendation(){")
a=s.index("function recommendation()");b=s.index("function home()",a)
v=s[a:b].replace("const weak=LESSONS.find","const weak=coreLessons().find").replace("||LESSONS.find(l=>!state","||coreLessons().find(l=>!state").replace("LESSONS[dayCount%LESSONS.length]","coreLessons()[dayCount%coreLessons().length]")
s=s[:a]+v+s[b:]
s=s.replace("done()===LESSONS.length","done()===coreLessons().length").replace("daily=(state.days[today()]||[]).length","daily=(state.days[today()]||[]).filter(id=>!id.startsWith('daily-')&&!id.startsWith('expedition-')).length")
s=change(s,'Твои старания превращаются в маленькие победы.</p><div class="stats-grid">','Твои старания превращаются в маленькие победы.</p>${previewTreasureCard()}<div class="stats-grid">')
if family:
 s=change(s,"let state=empty(),storageOK=true,lastResult=null;","""let state=empty(),storageOK=true,lastResult=null;
const familyAccountSlot=document.getElementById('family-account-slot'), familyAccountCard=familyAccountSlot?.querySelector('.credentials-card');""")
 s=change(s,'const s=empty();s.name=',"""const s=empty();const learn=window.islandsLearningState?.normalize(raw.learning);if(learn)s.learning=learn;s.name=""")
 s=change(s,'const pristine=!Object.keys(local.completed)',"""const learn=window.islandsLearningState?.merge(local.learning,incoming.learning);if(learn)result.learning=learn;
 const pristine=!Object.keys(local.completed)""")
 a=s.index('<details class="panel credentials-card">');b=s.index('</details>',a)+len('</details>')
 s=s[:a]+s[b:]
 s=change(s,"const m=document.querySelector('#main');m.innerHTML=", """const m=document.querySelector('#main');
 if(familyAccountCard)familyAccountSlot.append(familyAccountCard);
 m.innerHTML=""")
 s=change(s,"document.querySelector('#stars').textContent=stars();", """if(page==='profile'&&familyAccountCard)m.querySelector('.profile-stack')?.append(familyAccountCard);
 document.querySelector('#stars').textContent=stars();""")
 s=s.replace("page==='lab'?previewLab():", "")
 s=s.replace("if(!state.active&&!document.activeElement?.closest('#profile-form'))render(false);","if(!state.active&&!previewCompassSpin&&!document.activeElement?.closest('#profile-form'))render(false);")
 s += "\nwindow.islandsRefreshLearning=()=>{ if(location.hash==='#compass'||location.hash==='#expedition')render(false); };\n"
 s=s.replace("case 'preview-qa-reset-compass':previewQaResetCompass();break;", "")
 s=s.replace("Результаты теста сохраняются только в этом браузере. Открой тест по ссылке, чтобы загрузить задания.","Завершённые занятия сохраняются в облаке. Незавершённый урок остаётся в этом браузере.")
 s=s.replace("if(v==='')delete m.reward;else if(PREVIEW_REWARDS[Number(v)])m.reward=Number(v);if(previewStore(m))","if(v==='')m.reward=null;else if(PREVIEW_REWARDS[Number(v)])m.reward=Number(v);m.rewardAt=Date.now();if(previewStore(m))")
if family:
 s=change(s,'${studyPanel(adviceOpen)}<section','${studyPanel(adviceOpen)}${window.islandsRemindersPanel?.()??""}<section')
s=change(s,'const old=state.completed[l.id],before=stars();','const old=state.completed[l.id],before=stars(),friendsBefore=new Set(RESERVE_FRIENDS.filter(f=>f.stat()>=f.goal).map(f=>f.id));')
s=change(s,'wrong:[...a.wrong]};state.active=null','wrong:[...a.wrong],newFriends:RESERVE_FRIENDS.filter(f=>f.stat()>=f.goal&&!friendsBefore.has(f.id)).map(f=>f.id)};state.active=null')
s=change(s,'<aside class="side-column"><section','<aside class="side-column">${reserveHome()}<section')
s=s.replace('Все друзья с тобой!','Все 8 яичных питомцев открыты!').replace('из 24 занятий до всей коллекции','из 24 занятий для первых восьми питомцев')
s=change(s,'<p class="subtitle">Каждые три новых занятия — новый питомец. Собери всех восьмерых!</p>', '<p class="subtitle">За каждые три новых занятия открывается яйцо. Собери первых восьмерых!</p>${reservePanel()}<h2>Коллекция из яиц</h2>')
s=change(s,"if(b.dataset.pet!==undefined)","if(b.dataset.reserveFriend)return reserveClick('friend',b.dataset.reserveFriend);if(b.dataset.reserveGear)return reserveClick('gear',b.dataset.reserveGear);if(b.dataset.pet!==undefined)")
s=change(s,"state.selected=i;save();","state.selected=i;if(reserveSelected())reserveSet('friend','');save();")
s=change(s,"state.selected=state.hatched;state.hatched++;","state.selected=state.hatched;if(reserveSelected())reserveSet('friend','');state.hatched++;")
s=change(s,"else avatar.textContent=state.selected>=0?PETS[state.selected][1]:state.name[0];","else if(reserveSelected())avatar.innerHTML=reserveArt(reserveSelected());else avatar.textContent=state.selected>=0?PETS[state.selected][1]:state.name[0];")
s=change(s,"render();if(!storageOK)","\n"+load('preview/reserve.js')+"\nrender();if(!storageOK)")
s=change(s,"recordStudy('answer',a.choice);if(a.choice===q.answer)","recordStudy('answer',a.choice);window.IslandsSound?.play(a.choice===q.answer?'answer':'retry');if(a.choice===q.answer)")
s=change(s,"state.active=null;save();location.hash='result';render()","state.active=null;save();window.IslandsSound?.play(previewResult(a.score,l.questions.length).min?'win':'encourage');location.hash='result';render()")
s=change(s,"case 'preview-audio':previewSpeak();","case 'preview-audio':window.IslandsSound?.cancel();previewSpeak();")
s=change(s,"document.querySelector('#reward').showModal()","window.IslandsSound?.play('open');document.querySelector('#reward').showModal()")
s=change(s,"document.querySelector('#streak').textContent=streak();","document.querySelector('#streak').textContent=seriesText();document.querySelectorAll('[data-plusha-hint]').forEach(el=>{el.textContent=plushaHint();});")
s=change(s,'function coreLessons(){','function seriesText(){const n=streak(),m=n%100,k=n%10;return n+\' \'+(m>=11&&m<=14?\'дней\':k===1?\'день\':k>=2&&k<=4?\'дня\':\'дней\');}\nfunction plushaHint(){const n=Object.keys(state.completed).filter(id=>/^(math|russian|reading|world|english)-[0-9]+$/.test(id)).length;return n>=6||window.IslandsDailyQuest.earned(state)?\'Плюша ждёт тебя!\':\'Для открытия: \'+n+\' из 6 занятий\';}\nfunction seriesPanel(){return `<section class="panel series-panel"><b>${seriesText()} подряд</b><p>Засчитывается каждый день, когда ты закончила хотя бы одно занятие. Серия показывает регулярность, а звёзды — твои результаты.</p></section>`;}\nfunction coreLessons(){')
s=change(s,'</section>${previewHomeCards()}','</section>'+door.replace('plusha-card','plusha-card plusha-home-shortcut')+'${previewHomeCards()}')
s=change(s,'${reservePanel()}<h2>',door+'${reservePanel()}<h2>')
s=change(s,'Твои старания превращаются в маленькие победы.</p>','Твои старания превращаются в маленькие победы.</p>${seriesPanel()}')
s=change(s,'звёзд за знания</span></div>','звёзд за знания</span></div><div class="stat"><b>${seriesText()}</b><span>серия занятий</span></div>')
s=change(s,"let state=empty(),storageOK=true,lastResult=null;", """const questDate=()=>window.IslandsDailyQuest.day();
for(const subject of ['math','russian']){
 const sources=LESSONS.filter(l=>l.subject===subject&&/^(math|russian)-[1-9]$/.test(l.id)).sort((a,b)=>a.id.localeCompare(b.id));
 for(let k=0;k<window.IslandsDailyQuest.rotation;k++){
  const questions=[0,1,2].map((_,j)=>{const source=sources[(3*k+j)%sources.length];const q=source.questions[(k+j)%source.questions.length];return {...q,hint:previewClue(source,q)};});
  LESSONS.push({id:'daily-quest-'+subject+'-'+k,subject:'quest',questSubject:subject,title:subject==='math'?'Квест · Математика':'Квест · Русский язык',rule:'Три коротких вопроса. У каждого есть подсказка с первым шагом.',questions});
 }
}
let state=empty(),storageOK=true,lastResult=null;""")
s=change(s,"if(state.active?.id!==id)state.active={id,index:0,score:0,wrong:[],answered:false,choice:null};","""if(l.subject==='quest'&&id!==window.IslandsDailyQuest.id(l.questSubject,questDate())){toast('День сменился! Открой новый квест.');location.hash='daily-quest';return;}
 if(state.active?.id!==id||l.subject==='quest'&&state.active.questDay!==questDate())state.active={id,index:0,score:0,wrong:[],answered:false,choice:null,...(l.subject==='quest'?{questDay:questDate()}:{})};""")
s=change(s,"answered:a.answered,choice:a.answered?a.choice:null}","answered:a.answered,choice:a.answered?a.choice:null,...(l.subject==='quest'&&typeof a.questDay==='string'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(a.questDay)?{questDay:a.questDay}:{})}")
s=s.replace("const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};", "const today=()=>window.IslandsDailyQuest.day();")
s=s.replace("let d=new Date();if(!state.days[today()]?.length)d.setDate(d.getDate()-1)", "let d=new Date();if(!state.days[today()]?.length)d.setUTCDate(d.getUTCDate()-1)").replace("const k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');if(!state.days[k]?.length)break;n++;d.setDate(d.getDate()-1)","const k=window.IslandsDailyQuest.day(d);if(!state.days[k]?.length)break;n++;d.setUTCDate(d.getUTCDate()-1)")
s=change(s,"state.days[today()]=[...new Set([...(state.days[today()]||[]),l.id])];", """const todayKey=questDate();
 if(l.subject!=='quest'||a.questDay===todayKey)state.days[todayKey]=[...new Set([...(state.days[todayKey]||[]),l.id])];
 if(window.IslandsDailyQuest.complete(state.days[todayKey],todayKey))state.questEarned=true;""")
s=change(s,"const pristine=!Object.keys(local.completed)", "if(local.questEarned||incoming.questEarned)result.questEarned=true;\n const pristine=!Object.keys(local.completed)")
s=change(s,"s.name=typeof raw.name", "if(raw.questEarned===true)s.questEarned=true;s.name=typeof raw.name")
s=change(s,"Новый день — маленькое открытие. Куда отправимся сегодня?</p><section", "Новый день — маленькое открытие. Куда отправимся сегодня?</p>${dailyQuestPanel()}<section")
s=change(s,"page==='compass'?previewDailyPage():page==='profile'", "page==='compass'?previewDailyPage():page==='daily-quest'?dailyQuestPage():page==='profile'")
s=change(s,"case 'preview-spin':previewSpin();break;", "case 'quest-envelope':dailyQuestOpen();break;case 'preview-spin':previewSpin();break;")
s=change(s,"render();if(!storageOK)","\n"+load('preview/daily-quest-ui.js')+"\nrender();if(!storageOK)")
# The optional study route uses the existing persisted lesson records and quiz runner.
s=s.replace("!id.startsWith('expedition-')", "!id.startsWith('expedition-')&&!id.startsWith('multiply-')")
s=s.replace("!['daily','expedition','quest'].includes(l.subject)", "!['daily','expedition','quest','multiplication'].includes(l.subject)")
s=s.replace("done()} / ${LESSONS.length}", "done()} / ${coreLessons().length}")
s=s.replace("page==='daily-quest'?dailyQuestPage():", "page==='daily-quest'?dailyQuestPage():page==='multiplication'?window.IslandsMultiplication.page(state):")
s=s.replace("['subject','lesson','result'].includes(page)", "['subject','lesson','result','multiplication'].includes(page)")
s=s.replace("${dailyQuestPanel()}<section", "${dailyQuestPanel()}${window.IslandsMultiplication.card(state)}<section")
s=s.replace("${previewFamilyPanel()}", "${window.IslandsMultiplication.card(state)}${previewFamilyPanel()}")
s=s.replace("label=previewResult(r.score,r.total)", "label=l.subject==='multiplication'?window.IslandsMultiplication.result(r.score,r.total,state):previewResult(r.score,r.total)")
s=s.replace("const isExp=l.subject==='expedition',isDaily", "const isMultiply=l.subject==='multiplication',isExp=l.subject==='expedition',isDaily")
s=s.replace("<p>${label.min?", "<p>${isMultiply?esc(label.message):label.min?")
s=s.replace("${isQuest?'#daily-quest':", "${isMultiply?'#multiplication':isQuest?'#daily-quest':")
s=s.replace("${isQuest?'К квесту':", "${isMultiply?'К таблице умножения':isQuest?'К квесту':")
s=s.replace("play(previewResult(a.score,l.questions.length).min?", "play((l.subject==='multiplication'?a.score===l.questions.length:previewResult(a.score,l.questions.length).min)?")
s=s.replace("if(page==='parent')offlineStatus()}", "if(page==='parent')offlineStatus();window.IslandsSubjectNudges.refresh({state,lessons:LESSONS,subjects:SUBJECTS,key:KEY});}")
s=s.replace("if(location.hash==='#compass'||location.hash==='#expedition')render(false); };", "if(location.hash==='#compass'||location.hash==='#expedition'||location.hash==='#multiplication'||(!location.hash||location.hash==='#home')&&!state.active&&!document.getElementById('game-shell')?.inert)render(false); };")
s=load('preview/multiplication.js')+"\n"+load('preview/subject-nudges.js')+"\nLESSONS.push(...window.IslandsMultiplication.lessons);\n"+s
put('app.js',s)
