'use strict';
(async()=>{
 const page=document.body.dataset.familyPage;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/pilot-sw.js').catch(()=>{});
 const root=document.querySelector('main');
 const minimum=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?180:1150;
 const started=Date.now();
 const showForMinimum=()=>new Promise(resolve=>setTimeout(resolve,Math.max(0,minimum-(Date.now()-started))));
 const status=document.getElementById('family-status');
 const help=message=>{if(status)status.textContent=message;};
 async function api(path,body,timeout=12000){
  const r=await fetch(path,{cache:'no-store',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(timeout)}:{}),...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  if(!r.ok){const error=new Error('request failed');error.status=r.status;try{error.code=(await r.json()).error;}catch{}throw error;}
  return r.json();
 }
 if(page==='parent'){
  if(new URLSearchParams(location.search).has('error'))help('Войти не получилось. В тесте доступны только приглашённые Google-аккаунты.');
  const controls=document.getElementById('parent-controls'),list=document.getElementById('children');
  const gifts={'':'Без сюрприза',treat:'Вкусняшка от родителей',game:'Выбери игру для всей семьи',story:'Выбери сказку на вечер'};
  function questSettings(child){
   const details=document.createElement('details'),title=document.createElement('summary'),label=document.createElement('label'),status=document.createElement('p');
   const form=document.createElement('form'),select=document.createElement('select'),save=document.createElement('button');
   title.textContent='Конверт за квест дня';label.textContent='Сюрприз на сегодня ';save.textContent='Сохранить';status.setAttribute('role','status');
   for(const [value,text] of Object.entries(gifts)){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
   label.append(select);form.append(label,save);details.append(title,form,status);
   const path='/api/family/daily-quest';
   let loading=false;
   const lock=v=>{select.disabled=v;save.disabled=v;};
   lock(true);
   details.addEventListener('toggle',async()=>{
    if(!details.open||loading)return;
    lock(true);loading=true;
    try{
     const q=await api(path+'?childId='+encodeURIComponent(child.id));
     select.value=q.gift??'';
     status.textContent='Сегодня: математика '+q.today.math+'/3, русский '+q.today.russian+'/3.'+(q.opened?' Конверт уже открыт.':'');
     lock(q.opened===true);
    }catch{status.textContent='Не получилось загрузить настройки.';}
    finally{loading=false;}
   });
   form.addEventListener('submit',async e=>{
    e.preventDefault();lock(true);
    try{
     const q=await api(path,{childId:child.id,gift:select.value||null});
     select.value=q.gift??'';
     status.textContent=q.opened?'Конверт уже открыт.':q.gift?'Сюрприз сохранён до полуночи по Москве.':'На сегодня сюрприза нет.';
     lock(q.opened===true);
    }catch{status.textContent='Не получилось сохранить. Попробуйте снова.';lock(false);}
   });
   return details;
  }
  async function draw(){
   const {children}=await api('/api/family/children'); controls.hidden=false; document.getElementById('parent-signin').hidden=true;
   list.replaceChildren();
   for(const child of children){
    const item=document.createElement('li'),button=document.createElement('button');
    button.textContent='Получить ссылку: '+child.alias; item.append(button,questSettings(child));list.append(item);
    button.addEventListener('click',async()=>{
     button.disabled=true;
     try{
      const result=await api('/api/family/child-link',{childId:child.id});
      const link=new URL(result.path,location.origin).href;
      const box=document.getElementById('child-link');box.value=link;box.hidden=false;box.select();
      help('Откройте эту одноразовую ссылку на устройстве ребёнка. Она действует 10 минут.');
     }catch{help('Не получилось создать ссылку. Повторите попытку.');}
     finally{button.disabled=false;}
    });
   }
  }
  document.getElementById('add-child').addEventListener('submit',async event=>{
   event.preventDefault();const b=event.currentTarget, field=b.elements.alias;
   try{await api('/api/family/children',{alias:field.value});b.reset();await draw();help('Профиль создан.');}
   catch{help('Не получилось создать профиль.');}
  });
  try{await draw();}catch(e){if(e.status!==401)help('Сервис временно недоступен.');}
 }
 if(page==='study'){
  const launch=document.getElementById('study-launch'),shell=document.getElementById('game-shell');
  const launchText=document.getElementById('study-launch-text'),hint=document.getElementById('launch-message');
  const retry=document.getElementById('study-retry'),signIn=document.getElementById('child-sign-in');
  const form=document.getElementById('child-login');
  if(!launch||!hint||!form)return;
  function message(text){hint.textContent=text;}
  function loadingError(){
   launchText.textContent='Не удалось открыть игру';
   signIn.hidden=true;retry.hidden=false;launch.classList.add('launch-error');
   message('Проверь интернет и попробуй снова.');
  }
  function revealSignIn(text){
   launchText.textContent='Вход для ребёнка';
   launch.classList.add('launch-sign-in');
   retry.hidden=true;signIn.hidden=false;message(text??'');
  }
  function loading(){
   launchText.textContent='Открываем игру…';
   launch.classList.remove('launch-error','launch-sign-in');
   signIn.hidden=true;retry.hidden=true;message('');
  }
  let invite=new URLSearchParams(location.hash.slice(1)).get('invite'),ready=false;
  let inviteProblem='';
  if(invite)history.replaceState(null,'',location.pathname);
  async function start(){
   loading();
   try{
    if(invite){
     try{await api('/api/child/enter',{invite});}
     catch(e){if(e.status!==404&&e.status!==400)throw e;inviteProblem='Ссылка уже использована или истекла. Войди с паролем или попроси новое приглашение.';}
     invite=null;
    }
    const {childId}=await api('/api/child/session');
    if(!/^[a-f0-9-]{36}$/.test(childId))throw Error('bad profile');
    window.islandsPilotChildId=childId;
    window.islandsLearningReady=false;
    window.islandsLearningOffline=false;
    if(location.pathname==='/child')history.replaceState(null,'','/study'+location.hash);
    if(!ready){ready=true;activateStudy();}
    else location.reload();
   }catch(e){
    if(e.status===401){await showForMinimum();revealSignIn(inviteProblem);}
    else loadingError();
   }
  }
  retry.addEventListener('click',()=>start());
  form.addEventListener('submit',async e=>{
   e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');
   if(!f.elements.login.value.trim()||!f.elements.password.value){message('Введи логин или почту и пароль.');return;}
   b.disabled=true;message('Входим…');
   try{await api('/api/child/login',{login:f.elements.login.value,password:f.elements.password.value},22000);f.reset();inviteProblem='';await start();}
   catch(err){message(err.status===429?'Слишком много попыток. Попробуй через 15 минут.':err.status===503?'Сервис временно недоступен.':'Проверь логин и пароль.');}
   finally{b.disabled=false;}
  });
  function activateStudy(){
  const accountForm=document.getElementById('child-enroll'), logout=document.getElementById('child-logout');
  const accountStatus=document.getElementById('account-status');
  api('/api/child/account').then(({configured})=>{
   accountForm.hidden=configured;logout.hidden=!configured;
   if(configured)accountStatus.textContent='Для этого профиля настроен вход по логину и паролю.';
  }).catch(()=>{accountStatus.textContent='Не удалось проверить настройки входа.';});
  const accountFeedback=document.getElementById('account-feedback')??accountStatus;
  accountForm.addEventListener('submit',async e=>{
   e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');
   const loginField=f.elements.login,passField=f.elements.password;
   loginField.removeAttribute('aria-invalid');passField.removeAttribute('aria-invalid');
   const login=loginField.value.trim(),password=passField.value;
   function invalid(input,message){input.setAttribute('aria-invalid','true');accountFeedback.textContent=message;}
   if(login.length<3){invalid(loginField,'Введи адрес почты или придумай логин от 3 символов.');return;}
   if([...password].length<12){invalid(passField,'Пароль должен быть не короче 12 символов.');return;}
   if(new TextEncoder().encode(password).length>256){invalid(passField,'Пароль слишком длинный. Сделай его короче.');return;}
   b.disabled=true;accountFeedback.textContent='Сохраняем вход…';
   try{
    await api('/api/child/account',{login,password},22000);
    f.reset();f.hidden=true;logout.hidden=false;
    accountStatus.textContent='Вход настроен. На другом устройстве используй тот же логин или почту и пароль.';
   }catch(err){
    if(err.code==='account configured'){
     f.reset();f.hidden=true;logout.hidden=false;accountStatus.textContent='Вход для этого профиля уже настроен. Используй прежний логин и пароль.';
    }else if(err.status===409)invalid(loginField,'Этот логин уже занят. Попробуй другой.');
    else if(err.code==='invalid login')invalid(loginField,'Проверь адрес почты или используй в логине буквы, цифры, точку, дефис или подчёркивание. Без пробелов.');
    else if(err.code==='invalid password')invalid(passField,'Пароль должен быть не короче 12 символов. Попробуй другой пароль.');
    else if(err.status===429)accountFeedback.textContent='Слишком много попыток. Попробуй через 15 минут.';
    else if(err.status===401)accountFeedback.textContent='Вход истёк. Зайди в этот профиль снова и повтори.';
    else accountFeedback.textContent='Не удалось подтвердить сохранение. Проверь интернет и попробуй ещё раз.';
   }finally{b.disabled=false;}
  });
  logout.addEventListener('click',async()=>{
   if(locked||Object.keys(pending).length){accountStatus.textContent='Подожди завершения синхронизации перед выходом.';return;}
   logout.disabled=true;
   try{await api('/api/child/logout',{});location.replace('/child');}
   catch{accountStatus.textContent='Не удалось выйти. Попробуй ещё раз.';logout.disabled=false;}
  });
  let locked=false,queued=false,timer=null;
  let profileVersions={},pending={},profileReady=false,checkProfile=true;
  const pendingKey='islands-profile-pending-'+window.islandsPilotChildId;
  const versionKey='islands-profile-versions-'+window.islandsPilotChildId;
  const allowed=['name','school','surname','schoolName','hobbies','photo'];
  function readLocal(key){try{return JSON.parse(localStorage.getItem(key))??{};}catch{return {};}}
  function storeLocal(key,value){try{if(Object.keys(value).length)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);}catch{}}
  const prior=readLocal(pendingKey),legacy=prior.format!==2;
  for(const field of allowed){
   const value=legacy?prior[field]:prior.fields?.[field]?.value;
   if(typeof value==='string')pending[field]={value,...(legacy?{}:{base:prior.fields[field].base})};
  }
  profileVersions=readLocal(versionKey);
  function profileStatus(message){
   window.islandsProfileSyncStatus=message;
   const inline=document.getElementById('learner-profile-sync');
   if(inline)inline.textContent=message;
  }
  profileStatus('Проверяем профиль в облаке…');
  function persistQueue(){storeLocal(pendingKey,Object.keys(pending).length?{format:2,fields:pending}:{});}
  window.islandsProfileChanged=changes=>{
   for(const [field,value] of Object.entries(changes)){
    if(!allowed.includes(field)||typeof value!=='string')continue;
    const base=Object.hasOwn(pending,field)?pending[field].base:profileVersions[field];
    pending[field]={value,base};
   }
   persistQueue();
   profileStatus('Сохранено на этом устройстве. Синхронизируем…');
   window.islandsProgressChanged();
  };
  async function syncProfile(){
   let current=await api('/api/child/profile');
   if(!current.versions)throw Error('profile unavailable');
   if(!profileReady){
    const fromDevice=window.islandsReadProfile();
    const migration=Object.fromEntries(allowed.filter(k=>fromDevice[k]&&(k!=='name'||fromDevice[k]!=='Исследовательница')&&!Object.hasOwn(current.profile??{},k)&&!Object.hasOwn(pending,k)).map(k=>[k,fromDevice[k]]));
    if(Object.keys(migration).length)current=await api('/api/child/profile',{patch:migration,migration:true});
    profileReady=true;
   }
   let conflicts=[];
   if(Object.keys(pending).length){
    const sent={...pending};
    const patch=Object.fromEntries(Object.entries(sent).map(([field,entry])=>[field,entry.value]));
    const base=Object.fromEntries(Object.entries(sent).filter(([,entry])=>entry.base!==undefined).map(([field,entry])=>[field,entry.base]));
    current=await api('/api/child/profile',{patch,base});
    conflicts=current.conflicts??[];
    for(const [field,entry] of Object.entries(sent)){
     if(pending[field]===entry)delete pending[field];
     else if(pending[field]&&!conflicts.includes(field))pending[field].base=current.versions[field];
    }
    persistQueue();
   }
   profileVersions=current.versions;
   storeLocal(versionKey,profileVersions);
   // New edits made while the request was in flight remain local and in the queue.
   const synced=Object.fromEntries(Object.entries(current.profile??{}).filter(([field])=>!Object.hasOwn(pending,field)));
   window.islandsApplyCloudProfile(synced);
   return conflicts.length>0;
  }
  async function sync(){
   if(locked){queued=true;return;}
   locked=true;
   try{
    const snapshot=window.islandsReadProgress();
    const pack={version:1,completed:snapshot.completed,days:snapshot.days,hatched:snapshot.hatched,learning:snapshot.learning};
    const result=await api('/api/child/progress',pack);
    const first=!window.islandsLearningReady;
    window.islandsApplyCloudProgress(result.progress);window.islandsQuestState?.(result.questEnvelope??null);
    window.islandsLearningReady=true;window.islandsLearningOffline=false;
    if(first&&(location.hash==='#compass'||location.hash==='#expedition'))window.islandsRefreshLearning?.();
    let conflict=false;
    if(checkProfile||!profileReady||Object.keys(pending).length){
     try{
      checkProfile=false;conflict=await syncProfile();
      profileStatus(conflict?'Поле изменили на другом устройстве. Показали актуальные данные.':Object.keys(pending).length?'Синхронизируем профиль…':'Профиль сохранён в облаке.');
     }catch(e){checkProfile=true;throw e;}
    }
    help(conflict?'Одно из полей уже изменилось на другом устройстве. Показали актуальные данные.':Object.keys(pending).length?'Сохраняем изменения…':'Прогресс и профиль сохранены в облаке.');
   }catch(e){if(checkProfile||Object.keys(pending).length)profileStatus(e.status===401?'Войди снова, чтобы синхронизировать профиль.':'Нет связи с облаком. Данные на этом устройстве не пропадут.');if(!window.islandsLearningReady){window.islandsLearningOffline=true;window.islandsRefreshLearning?.();}help(e.status===401?'Вход истёк. Войди снова или попроси новое приглашение.':'Локальная копия остаётся на устройстве. Повторим при подключении.');}
   finally{locked=false;if(queued){queued=false;sync();}}
  }
  window.islandsQuestOpen=async()=>{
   const snapshot=window.islandsReadProgress();
   const result=await api('/api/child/progress',{version:1,completed:snapshot.completed,days:snapshot.days,hatched:snapshot.hatched,learning:snapshot.learning});
   window.islandsApplyCloudProgress(result.progress);
   return api('/api/child/daily-quest',{});
  };
  window.islandsProgressChanged=()=>{clearTimeout(timer);timer=setTimeout(sync,300);};
  const refresh=()=>{checkProfile=true;sync();};
  addEventListener('online',refresh);
  addEventListener('focus',refresh);
  addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  const script=document.createElement('script');script.src=typeof ISLANDS_FAMILY_RELEASE==='boolean'?'/learning-v9/app.js?v=26':'/app.js?v=8';
  script.onload=async()=>{
   if(typeof window.islandsReadProgress!=='function'){loadingError();return;}
   sync();await showForMinimum();if(launch)launch.hidden=true;if(shell)shell.inert=false;
  };
  script.onerror=loadingError;document.head.append(script);
  }
  await start();
 }
})();

