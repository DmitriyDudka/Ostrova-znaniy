// Appended by build.py before the first render. Unlocks are derived from existing completed records.
const RESERVE_MARKS={
 capy:'<circle cx="32" cy="32" r="29" fill="#fde5c5"/><path d="M13 47q1-17 13-20h16q9 2 9 11v10H13" fill="#c68a5d"/><circle cx="38" cy="28" r="11" fill="#d49865"/><circle cx="31" cy="19" r="4" fill="#ae704b"/><rect x="39" y="27" width="16" height="10" rx="5" fill="#dda875"/><circle cx="41" cy="26" r="1.6" fill="#4a312d"/><circle cx="53" cy="30" r="1.6" fill="#4a312d"/><path d="M16 47h33" stroke="#5b926d" stroke-width="3" stroke-linecap="round"/>',
 hare:'<circle cx="32" cy="32" r="29" fill="#eadcff"/><path d="M23 33q-12-23 0-24 5 0 7 19m5 0q8-23 13-14 2 8-8 20" fill="#777096"/><ellipse cx="32" cy="41" rx="16" ry="14" fill="#777096"/><path d="M27 47q5 6 10 0" fill="none" stroke="#e9d9f7" stroke-width="2"/><circle cx="26" cy="39" r="1.7" fill="#fff"/><circle cx="37" cy="39" r="1.7" fill="#fff"/><path d="m45 32-6-6-1 9 7-2 6 4 2-8Z" fill="#da8bc4"/>',
 robot:'<circle cx="32" cy="32" r="29" fill="#dcf3ed"/><path d="M32 22v-8" stroke="#42666d" stroke-width="3"/><circle cx="32" cy="13" r="4" fill="#eeae63"/><rect x="14" y="24" width="36" height="25" rx="9" fill="#69b4aa"/><rect x="20" y="28" width="24" height="14" rx="6" fill="#234856"/><circle cx="27" cy="35" r="2" fill="#fff"/><circle cx="37" cy="35" r="2" fill="#fff"/><path d="M22 48v5m20-5v5" stroke="#42666d" stroke-width="3" stroke-linecap="round"/>',
 axo:'<circle cx="32" cy="32" r="29" fill="#d9f6ff"/><path d="M24 40Q8 45 13 53q13-3 19-8m-12-15-10-8m9 13-10-1m34-4 10-8m-9 13 10-1" fill="none" stroke="#c276a2" stroke-width="5" stroke-linecap="round"/><rect x="17" y="22" width="30" height="24" rx="12" fill="#f8aaca"/><circle cx="26" cy="32" r="1.8" fill="#664469"/><circle cx="38" cy="32" r="1.8" fill="#664469"/><path d="M29 37q3 4 6 0" fill="none" stroke="#664469" stroke-width="1.5"/>',
 shush:'<circle cx="32" cy="32" r="29" fill="#eee4ff"/><path d="m14 35 1-15 8 3 7-9 5 7 9-4 3 9 5 2-3 11 3 6-11 5-16 1-13-7Z" fill="#75649e"/><ellipse cx="32" cy="35" rx="13" ry="10" fill="#ac98d4"/><circle cx="27" cy="33" r="2" fill="#37294f"/><circle cx="37" cy="33" r="2" fill="#37294f"/><path d="M29 38q3 3 6 0" fill="none" stroke="#37294f" stroke-width="1.5"/><path d="m49 15 2 3 4 1-4 1-2 4-1-4-4-1 4-1Z" fill="#ffc974"/>'
};
const RESERVE_FRIENDS=[
 {id:'capy-plusha',art:'capy',name:'Капибара Плюша',bio:'Обожает привалы у воды. У маяка у неё есть любимый камешек.',hint:'Реши 4 из 5 задач в экспедиции к маяку.',href:'#expedition',nav:'К маяку',stat:()=>Math.min(4,state.completed['expedition-lighthouse']?.best??0),goal:4},
 {id:'hare-klyaksa',art:'hare',name:'Зайка Клякса',bio:'Прячет загадки в карманах и придумывает смешные концовки сказок.',hint:'Пройди 5 разных уроков чтения или прочитай «Письмо Кляксы».',lesson:'reading-16',href:'#subject/reading',nav:'На остров чтения',stat:()=>state.completed['reading-16']?5:Math.min(5,reserveCount('reading')),goal:5},
 {id:'robot-pik',art:'robot',name:'Робот Пик',bio:'Подбирает полезные детали. Очень гордится своим круглым фонарём.',hint:'Пройди 3 задания олимпиадного клуба или собери «Детали для Пика».',lesson:'olympiad-workshop-1',href:'#subject/olympiad',nav:'В олимпиадный клуб',stat:()=>state.completed['olympiad-workshop-1']?3:Math.min(3,reserveCount('olympiad')),goal:3},
 {id:'axo-puzyrek',art:'axo',name:'Аксолотль Пузырёк',bio:'Под водой замечает даже крошечные пузырьки и любит исследовать дно.',hint:'Пройди занятие «Где живут аксолотли?» на острове окружающего мира.',lesson:'world-16',href:'#subject/world',nav:'На остров природы',stat:()=>Number(Boolean(state.completed['world-16'])),goal:1},
 {id:'shush-lantern',art:'shush',name:'Шуршик',bio:'Сторож мастерской игрушек. Боится темноты, зато отлично умеет чинить фонарики.',hint:'Пройди логическое задание «Фонарики Шуршика».',lesson:'olympiad-workshop-2',href:'#subject/olympiad',nav:'В олимпиадный клуб',stat:()=>Number(Boolean(state.completed['olympiad-workshop-2'])),goal:1}
];
const RESERVE_GEAR=[
 {id:'scarf',mark:'🧣',name:'Шарфик',hint:'6 разных школьных занятий',ready:()=>done()>=6},
 {id:'bag',mark:'🎒',name:'Рюкзачок',hint:'По одному занятию на каждом из 5 школьных островов',ready:()=>['math','russian','reading','english','world'].every(s=>reserveCount(s)>0)},
 {id:'light',mark:'🏮',name:'Фонарик',hint:'4 правильных ответа в экспедиции к маяку',ready:()=>RESERVE_FRIENDS[0].stat()>=4}
];
function reserveCount(subject){return LESSONS.filter(l=>l.subject===subject&&Object.hasOwn(state.completed,l.id)).length;}
function reservePick(kind){
 try{return localStorage.getItem(KEY+':reserve:'+kind)??'';}catch{return '';}
}
function reserveSet(kind,id){
 try{localStorage.setItem(KEY+':reserve:'+kind,id);return true;}catch{toast('Не удалось сохранить выбор на этом устройстве.');return false;}
}
function reserveSelected(){return RESERVE_FRIENDS.find(f=>reservePick('friend')===f.id&&f.stat()>=f.goal);}
function reserveEquipped(){return RESERVE_GEAR.find(g=>reservePick('gear')===g.id&&g.ready());}
function reserveArt(f){return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+RESERVE_MARKS[f.art]+'</svg>';}
function reserveHome(){
 const f=reserveSelected(),g=reserveEquipped();
 return f?'<a class="panel reserve-home" href="#pets">'+reserveArt(f)+'<span><b>'+f.name+'</b><small>Твой спутник'+(g?' · '+g.mark+' '+g.name:'')+'</small></span></a>':'';
}
function reserveResult(){
 const friends=RESERVE_FRIENDS.filter(f=>f.stat()>=f.goal);
 const out=(lastResult?.newFriends??[]).map(id=>friends.find(f=>f.id===id)).filter(Boolean);
 return out.length?'<aside class="panel reserve-earned"><h2>Новые друзья: '+out.map(f=>f.name).join(', ')+'</h2><a class="secondary" href="#pets">Открыть заповедник</a></aside>':'';
}
function reservePanel(){
 const selected=reserveSelected(), equipped=reserveEquipped();
 return `<section class="reserve" aria-labelledby="reserve-title"><h2 id="reserve-title">Заповедник спутников</h2><p class="subtitle">У каждого друга своя история. Пройденные раньше занятия тоже засчитываются.</p>
 <div class="pets-grid">${RESERVE_FRIENDS.map(f=>{const n=f.stat(),unlocked=n>=f.goal,active=selected?.id===f.id;return `<article class="pet-card reserve-card ${active?'selected':''}">
 <span class="reserve-portrait">${unlocked?reserveArt(f):'<span aria-hidden="true">✦</span>'}</span><h3>${unlocked?f.name:'След нового друга'}</h3><p>${unlocked?f.bio:f.hint}</p>
 ${unlocked?`<button class="secondary" data-reserve-friend="${f.id}" aria-pressed="${active}">${active?'Твой спутник ✓':'Взять с собой'}</button>${active&&equipped?`<small>${equipped.mark} ${equipped.name}</small>`:''}`:`<small>${n} из ${f.goal}</small>${f.lesson&&LESSONS.some(l=>l.id===f.lesson)?`<button class="secondary" data-start="${f.lesson}">К заданию</button>`:`<a class="secondary" href="${f.href}">${f.nav}</a>`}`}</article>`;}).join('')}</div>
 <section class="panel reserve-gear"><h3>Находки для спутников</h3><p>Надень одну вещь на спутника. Награды не пропадают, если сделать паузу.</p>
 <div class="reserve-gear-list">${RESERVE_GEAR.map(g=>`<div><b>${g.mark} ${g.name}</b><small>${g.hint}</small>${g.ready()?`<button class="secondary" data-reserve-gear="${g.id}" aria-pressed="${equipped?.id===g.id}">${equipped?.id===g.id?'Снять':'Надеть'}</button>`:'<small>Пока закрыто</small>'}</div>`).join('')}</div></section></section>`;
}
function reserveClick(kind,id){
 if(kind==='friend'){
  if(!RESERVE_FRIENDS.some(f=>f.id===id&&f.stat()>=f.goal)||!reserveSet('friend',id))return;
 }else{
  if(!RESERVE_GEAR.some(g=>g.id===id&&g.ready())||!reserveSet('gear',reserveEquipped()?.id===id?'':id))return;
 }
 render(false);
 document.querySelector('[data-reserve-'+kind+'="'+id+'"]')?.focus();
}
