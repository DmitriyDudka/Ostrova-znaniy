'use strict';
(async()=>{
 const page=document.body.dataset.familyPage;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/pilot-sw.js').catch(()=>{});
 const root=document.querySelector('main');
 const minimum=page==='study'&&(()=>{try{const quick=Date.now()-Number(sessionStorage.getItem('islands-opened-from-child'))<8000;sessionStorage.removeItem('islands-opened-from-child');return quick;}catch{return false;}})()?0:page==='child'||page==='study'?(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?180:1150):0;
 const started=Date.now();
 const showForMinimum=()=>new Promise(resolve=>setTimeout(resolve,Math.max(0,minimum-(Date.now()-started))));
 async function openStudy(){await showForMinimum();try{sessionStorage.setItem('islands-opened-from-child',String(Date.now()));}catch{}location.replace('/study');}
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
 if(page==='child'){
  const heading=(document.getElementById('child-heading-text')??document.getElementById('child-heading')),signIn=document.getElementById('child-sign-in');
  const loginForm=document.getElementById('child-login'),retry=document.getElementById('child-retry');
  function reveal(message=''){
   heading.textContent='Вход для ребёнка';
   document.body.dataset.childReady='true';
   signIn.hidden=false;retry.hidden=true;help(message);
  }
  function available(){
   heading.textContent='Не удалось открыть игру';
   document.body.dataset.childReady='true';
   retry.hidden=false;help('Проверь интернет и попробуй снова.');
  }
  async function checkSession(inviteProblem=''){
   heading.textContent='Открываем игру…';
   delete document.body.dataset.childReady;
   retry.hidden=true;signIn.hidden=true;help('');
   try{await api('/api/child/session');await openStudy();}
   catch(e){if(e.status===401){await showForMinimum();reveal(inviteProblem);}else available();}
  }
  retry.addEventListener('click',()=>checkSession());
  loginForm.addEventListener('submit',async e=>{
   e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');
   if(!f.elements.login.value.trim()||!f.elements.password.value){help('Введи логин или почту и пароль.');return;}
   b.disabled=true;help('Входим…');
   try{await api('/api/child/login',{login:f.elements.login.value,password:f.elements.password.value},22000);f.reset();await openStudy();}
   catch(err){help(err.status===429?'Слишком много попыток. Попробуй через 15 минут.':err.status===503?'Сервис временно недоступен.':'Проверь логин и пароль.');}
   finally{b.disabled=false;}
  });
  const invite=new URLSearchParams(location.hash.slice(1)).get('invite');
  if(invite){
   history.replaceState(null,'','/child');
   help('Подключаем профиль…');
   try{await api('/api/child/enter',{invite});await openStudy();return;}
   catch(e){if(e.status===404||e.status===400)await checkSession('Ссылка недействительна, уже использована или истекла. Войди с паролем или попроси новое приглашение.');else available();}
   return;
  }
  await checkSession();
 }
 if(page==='study'){
  const launch=document.getElementById('study-launch'),shell=document.getElementById('game-shell');
  function loadingError(){
   if(!launch){if(root)root.textContent='Не удалось открыть игру. Обнови страницу.';return;}
   document.getElementById('study-launch-text').textContent='Не удалось открыть игру';
   document.getElementById('study-retry').hidden=false;
   launch.classList.add('launch-error');
  }
  try{
   const {childId}=await api('/api/child/session');
   if(!/^[a-f0-9-]{36}$/.test(childId))throw Error('bad profile');
   window.islandsPilotChildId=childId;
  }catch(e){if(e.status===401)location.replace('/child');else loadingError();return;}
  const accountForm=document.getElementById('child-enroll'), logout=document.getElementById('child-logout');
  const accountStatus=document.getElementById('account-status');
  try{
   const {configured}=await api('/api/child/account');
   accountForm.hidden=configured; logout.hidden=!configured;
   if(configured)accountStatus.textContent='Для этого профиля настроен вход по логину и паролю.';
  }catch{accountStatus.textContent='Не удалось проверить настройки входа.';}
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
    const pack={version:1,completed:snapshot.completed,days:snapshot.days,hatched:snapshot.hatched};
    const result=await api('/api/child/progress',pack);
    window.islandsApplyCloudProgress(result.progress);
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
   }catch(e){help(e.status===401?'Вход истёк. Войди снова или попроси новое приглашение.':'Локальная копия остаётся на устройстве. Повторим при подключении.');}
   finally{locked=false;if(queued){queued=false;sync();}}
  }
  window.islandsProgressChanged=()=>{clearTimeout(timer);timer=setTimeout(sync,300);};
  addEventListener('online',sync);
  addEventListener('focus',sync);
  const script=document.createElement('script');script.src='/app.js?v=7';
  script.onload=async()=>{
   if(typeof window.islandsReadProgress!=='function'){loadingError();return;}
   sync();await showForMinimum();if(launch)launch.hidden=true;if(shell)shell.inert=false;
  };
  script.onerror=loadingError;document.head.append(script);
 }
})();

