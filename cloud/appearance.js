'use strict';
(()=>{
 const themeKey='islands-theme-v1';
 const system=matchMedia('(prefers-color-scheme: dark)');
 const validTheme=x=>['system','day','night'].includes(x)?x:'system';
 const get=(k)=>{try{return localStorage.getItem(k);}catch{return null;}};
 let mode=validTheme(get(themeKey));
 function paint(){
  const dark=mode==='night'||(mode==='system'&&system.matches);
  document.documentElement.dataset.theme=dark?'night':'day';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#17142a':'#7151cc');
 }
 const restoreTheme=()=>{mode=validTheme(get(themeKey));paint();};
 window.addEventListener('pageshow',restoreTheme);
 window.addEventListener('storage',event=>{if(event.key===themeKey||event.key===null)restoreTheme();});
 system.addEventListener?.('change',paint);paint();
 const scoped=()=>window.islandsPilotChildId?'islands-private-profile-'+window.islandsPilotChildId:null;
 const photoPattern=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
 function profile(){
  const key=scoped();let saved=null;
  try{saved=key?JSON.parse(get(key)):null;}catch{}
  const text=(field,max)=>typeof saved?.[field]==='string'?saved[field].slice(0,max):'';
  const photo=text('photo',120000);
  return {surname:text('surname',60),schoolName:text('schoolName',100),hobbies:text('hobbies',300),photo:photoPattern.test(photo)?photo:''};
 }
 function saveProfile(changes){
  const k=scoped();if(!k)throw Error('No profile');
  const before=profile(),next={...before};
  for(const [key,max] of Object.entries({surname:60,schoolName:100,hobbies:300})){
   if(typeof changes[key]==='string')next[key]=changes[key].trim().slice(0,max);
  }
  if(typeof changes.photo==='string'&&(!changes.photo||(changes.photo.length<=120000&&photoPattern.test(changes.photo))))next.photo=changes.photo;
  localStorage.setItem(k,JSON.stringify(next));
  return next;
 }
 async function avatarFile(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12*1024*1024)throw Error('Invalid image');
  let source;
  if(typeof createImageBitmap==='function'){
   try{source=await createImageBitmap(file);}catch{}
  }
  if(!source){
   const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Invalid photo'));
    reader.readAsDataURL(file);
   });
   if(typeof data!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Invalid photo');
   source=new Image();source.src=data;await source.decode();
  }
  try{
   const w=source.naturalWidth??source.width,h=source.naturalHeight??source.height;
   if(!w||!h||w*h>48000000)throw Error('Invalid image size');
   const canvas=document.createElement('canvas'),side=Math.min(w,h);
   canvas.width=canvas.height=288;
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.fillStyle='#eee8fb';ctx.fillRect(0,0,288,288);
   ctx.drawImage(source,(w-side)/2,(h-side)/2,side,side,0,0,288,288);
   const photo=canvas.toDataURL('image/jpeg',0.76);
   if(!photoPattern.test(photo)||photo.length>120000)throw Error('Photo too large');
   return photo;
  }finally{source.close?.();}
 }
 window.islandsAppearance={
  theme:()=>mode,
  setTheme(value){mode=validTheme(value);paint();try{localStorage.setItem(themeKey,mode);return true;}catch{return false;}},
  profile,saveProfile,avatarFile
 };
})();
