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
  async function draw(){
   const {children}=await api('/api/family/children'); controls.hidden=false; document.getElementById('parent-signin').hidden=true;
   list.replaceChildren();
   for(const child of children){
    const item=document.createElement('li'),button=document.createElement('button');
    button.textContent='Получить ссылку: '+child.alias; item.append(button);list.append(item);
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
   if(locked||pendingProfile){accountStatus.textContent='Подожди завершения синхронизации перед выходом.';return;}
   logout.disabled=true;
   try{await api('/api/child/logout',{});location.replace('/child');}
   catch{accountStatus.textContent='Не удалось выйти. Попробуй ещё раз.';logout.disabled=false;}
  });
  let locked=false,queued=false,timer=null;
  let pendingProfile=null;
  const pendingKey='islands-profile-pending-'+window.islandsPilotChildId;
  try{pendingProfile=JSON.parse(localStorage.getItem(pendingKey));}catch{}
  window.islandsProfileChanged=profile=>{
   pendingProfile=profile;
   try{localStorage.setItem(pendingKey,JSON.stringify(profile));}catch{}
   window.islandsProgressChanged();
  };
  async function sync(){
   if(locked){queued=true;return;}
   locked=true;
   try{
    const snapshot=window.islandsReadProgress();
    const pack={version:1,completed:snapshot.completed,days:snapshot.days,hatched:snapshot.hatched,learning:snapshot.learning};
    const result=await api('/api/child/progress',pack);
    const first=!window.islandsLearningReady;
    window.islandsApplyCloudProgress(result.progress);
    window.islandsLearningReady=true;window.islandsLearningOffline=false;
    if(first&&(location.hash==='#compass'||location.hash==='#expedition'))window.islandsRefreshLearning?.();
    let profileResult;
    const submitted=pendingProfile;
    if(submitted){
     profileResult=await api('/api/child/profile',submitted);
     if(pendingProfile===submitted){
      pendingProfile=null;
      try{localStorage.removeItem(pendingKey);}catch{}
     }
    }else{
     profileResult=await api('/api/child/profile');
     if(!pendingProfile&&!profileResult.profile&&(snapshot.name!=='Исследовательница'||snapshot.school)){
      profileResult=await api('/api/child/profile',{name:snapshot.name,school:snapshot.school,initialize:true});
     }
    }
    if(!pendingProfile&&profileResult.profile)window.islandsApplyCloudProfile(profileResult.profile);
    help(pendingProfile?'Сохраняем изменения…':'Прогресс сохранён в облаке.');
   }catch(e){if(!window.islandsLearningReady){window.islandsLearningOffline=true;window.islandsRefreshLearning?.();}help(e.status===401?'Вход истёк. Войди снова или попроси новое приглашение.':'Локальная копия остаётся на устройстве. Повторим при подключении.');}
   finally{locked=false;if(queued){queued=false;sync();}}
  }
  window.islandsProgressChanged=()=>{clearTimeout(timer);timer=setTimeout(sync,300);};
  addEventListener('online',sync);
  addEventListener('focus',sync);
  const script=document.createElement('script');script.src=typeof ISLANDS_FAMILY_RELEASE==='boolean'?'/learning-v9/app.js?v=13':'/app.js?v=8';
  script.onload=async()=>{
   if(typeof window.islandsReadProgress!=='function'){loadingError();return;}
   sync();await showForMinimum();if(launch)launch.hidden=true;if(shell)shell.inert=false;
  };
  script.onerror=loadingError;document.head.append(script);
  }
  await start();
 }
})();

