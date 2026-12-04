'use strict';
(()=>{
 const pad=n=>String(n).padStart(2,'0');
 const options=(n,step=1)=>Array.from({length:n},(_,i)=>'<option>'+pad(i*step)+'</option>').join('');
 window.islandsRemindersPanel=()=>'<section class="panel study-reminders"><h2>Напоминания о занятиях</h2><p>Одно короткое уведомление в день на этом устройстве.</p><details id="study-reminders-controls"><summary>Настроить напоминание</summary><p>Время по Москве. По умолчанию каждый день в 15:00.</p><form id="study-reminders-form"><div class="form-row"><label>Часы <select name="hours">'+options(24)+'</select></label><label>Минуты <select name="minutes">'+options(12,5)+'</select></label></div><div class="form-row"><button type="submit" class="primary">Включить напоминания</button><button type="button" id="disable-study-reminders" class="secondary" hidden>Отключить</button></div></form><p id="study-reminder-status" role="status"></p></details></section>';
 const key=()=>document.querySelector('#study-reminders-form');
 const msg=text=>{const el=document.querySelector('#study-reminder-status');if(el)el.textContent=text;};
 const supported=()=>Boolean(window.isSecureContext&&'Notification'in window&&'PushManager'in window&&'serviceWorker'in navigator);
 const registration=async()=>{
  let timer;
  try{return await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('worker unavailable')),5000);})]);}
  finally{clearTimeout(timer);}
 };
 async function api(action,obj){
  const response=await fetch('/api/child/reminders/'+action,obj===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj),cache:'no-store'});
  if(!response.ok){const e=Error('request');e.status=response.status;throw e;}
  return response.json();
 }
 function update(form,value){
  const [h,m]=(value.time||'15:00').split(':');
  if(document.activeElement!==form.elements.hours)form.elements.hours.value=h;
  if(document.activeElement!==form.elements.minutes)form.elements.minutes.value=m;
  form.querySelector('[type=submit]').textContent=value.enabled?'Сохранить время':'Включить напоминания';
  form.querySelector('#disable-study-reminders').hidden=!value.enabled;
 }
 async function info(form){
  update(form,{});
  if(!supported()){form.hidden=true;msg('Откройте игру на телефоне в Chrome, чтобы включить уведомления.');return;}
  try{
   const reg=await registration(),sub=await reg.pushManager.getSubscription();
   const state=await api('info',{endpoint:sub?.endpoint??null});
   if(!form.isConnected)return;update(form,state);
   if(state.otherDevice){form.hidden=true;msg('Напоминания уже включены на другом устройстве. Настройте их там.');}
   else msg(state.enabled?'Напоминания включены на этом устройстве.':'Напоминания пока выключены.');
  }catch{if(form.isConnected)msg('Не удалось проверить настройки. Попробуйте ещё раз.');}
 }
 document.addEventListener('toggle',e=>{
  if(e.target.id==='study-reminders-controls'&&e.target.open){const form=key();if(form)info(form);}
 },true);
 document.addEventListener('submit',async e=>{
  const form=e.target;
  if(form.id!=='study-reminders-form')return;
  e.preventDefault();if(!supported())return;
  const button=form.querySelector('[type=submit]');
  const time=form.elements.hours.value+':'+form.elements.minutes.value;
  button.disabled=true;
  try{
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){msg('Уведомления не разрешены. Включите их в настройках сайта в Chrome.');return;}
   const reg=await registration(),existing=await reg.pushManager.getSubscription();
   const publicKey=existing?null:(await api('key')).publicKey;
   const bytes=publicKey?Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)):null;
   const sub=existing??await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   let state;
   try{state=await api('enable',{time,subscription:sub.toJSON()});}
   catch(error){if(!existing)await sub.unsubscribe().catch(()=>{});throw error;}
   update(form,state);
   msg(state.test==='accepted'?'Тест отправлен. Проверьте уведомления Android. Следующее напоминание завтра в '+time+' МСК.':state.test==='failed'?'Расписание сохранено, но тест не отправился. Нажмите «Сохранить время», чтобы попробовать снова.':'Время сохранено: '+time+' МСК.');
  }catch(err){msg(err.status===409?'Напоминания уже включены на другом устройстве.':'Не удалось включить напоминания. Попробуйте ещё раз в Chrome на телефоне.');}
  finally{button.disabled=false;}
 });
 document.addEventListener('click',async e=>{
  if(e.target.id!=='disable-study-reminders')return;
  const button=e.target,form=key();button.disabled=true;
  try{
   const reg=await registration(),sub=await reg.pushManager.getSubscription();
   if(sub){await api('disable',{endpoint:sub.endpoint});await sub.unsubscribe();}
   update(form,{});msg('Напоминания на этом устройстве выключены.');
  }catch{msg('Не удалось отключить. Попробуйте ещё раз.');}
  finally{button.disabled=false;}
 });
})();
