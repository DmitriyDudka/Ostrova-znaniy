'use strict';
(async()=>{
 const page=document.body.dataset.familyPage;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/pilot-sw.js').catch(()=>{});
 const root=document.querySelector('main');
 const status=document.getElementById('family-status');
 const help=message=>{if(status)status.textContent=message;};
 async function api(path,body){
  const r=await fetch(path,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  if(!r.ok){const error=new Error('request failed');error.status=r.status;throw error;}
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
  let invite=new URLSearchParams(location.hash.slice(1)).get('invite');
  if(invite){
   history.replaceState(null,'','/child');
   help('Подключаем профиль…');
   try{await api('/api/child/enter',{invite});location.replace('/study');return;}
   catch{help('Ссылка недействительна, уже использована или истекла. Попросите родителя создать новую.');return;}
  }
  try{await api('/api/child/session');location.replace('/study');}
  catch{help('Для первого входа откройте ссылку, которую создал родитель.');}
 }
 if(page==='study'){
  try{
   const {childId}=await api('/api/child/session');
   if(!/^[a-f0-9-]{36}$/.test(childId))throw Error('bad profile');
   window.islandsPilotChildId=childId;
  }catch(e){if(e.status===401)location.replace('/child');else if(root)root.textContent='Не удалось проверить профиль. Проверьте интернет и обновите страницу.';return;}
  let locked=false,queued=false,timer=null;
  async function sync(){
   if(locked){queued=true;return;}
   locked=true;
   try{
    const snapshot=window.islandsReadProgress();
    const pack={version:1,completed:snapshot.completed,days:snapshot.days,hatched:snapshot.hatched};
    const result=await api('/api/child/progress',pack);
    window.islandsApplyCloudProgress(result.progress);
    help('Прогресс сохранён в облаке.');
   }catch(e){help(e.status===401?'Вход истёк. Попросите родителя открыть новую ссылку.':'Локальная копия остаётся на устройстве. Повторим при подключении.');}
   finally{locked=false;if(queued){queued=false;sync();}}
  }
  window.islandsProgressChanged=()=>{clearTimeout(timer);timer=setTimeout(sync,300);};
  addEventListener('online',sync);
  addEventListener('focus',sync);
  const script=document.createElement('script');script.src='/app.js';script.onload=sync;
  script.onerror=()=>{if(root)root.textContent='Не удалось загрузить уроки.';};document.head.append(script);
 }
})();
