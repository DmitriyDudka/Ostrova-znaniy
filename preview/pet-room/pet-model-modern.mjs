import * as T from 'three';
const TAU=Math.PI*2;
function mount(canvas,{reducedMotion=false,initialYaw=-.44}={}){
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null;}
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.08,28);
 const sky=new T.HemisphereLight(0xfff0ee,0xc2a2dd,2.2);scene.add(sky);
 function lamp(color,intensity,x,y,z){const o=new T.DirectionalLight(color,intensity);o.position.set(x,y,z);scene.add(o);}
 lamp(0xffe2c9,2.75,-3,6,5);lamp(0xb4c8ff,1.48,4,4,-4);lamp(0xffebf8,.46,4,2,4);
 const pet=new T.Group();scene.add(pet);const core=new T.Group();pet.add(core);
 const sphere=new T.SphereGeometry(1,48,32);
 const materials=[];
 const mat=(color,roughness=.81)=>{const r=new T.MeshStandardMaterial({color,roughness});materials.push(r);return r;};
 const main=mat(0xb77a53), leg=mat(0xa96844), paw=mat(0x995a3e), headMat=mat(0xc68a5b), muzzle=mat(0xe2ae7b), ear=mat(0xaf6857), belly=mat(0xd99b70), nose=mat(0x583731,.52), eye=mat(0x261f28,.26), glint=mat(0xfff2de), cheek=mat(0xd38b71), brow=mat(0x996343);
 const lilac=mat(0x8b64ca), pink=mat(0xea9cd3), teal=mat(0x65b2a1), scarf=mat(0xe88479), brass=mat(0xe5a64f,.38), ice=mat(0xa6dfff,.38), glasses=mat(0x5a416f,.5);
 function ell(parent,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const a=new T.Mesh(sphere,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.rotation.set(rx,ry,rz);parent.add(a);return a;
 }
 const curveGeos=[];
 function arc(parent,m,pts,r=.018){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,9,false);curveGeos.push(g);const a=new T.Mesh(g,m);parent.add(a);return a;
 }
 function group(parent,x=0,y=0,z=0){const a=new T.Group();parent.add(a);a.position.set(x,y,z);return a;}
 const body=group(core,0,1.05,0);
 ell(body,main,0,.19,0,.55,.68,.45);
 ell(body,belly,0,.02,.331,.389,.493,.15);
 const arms=[];
 for(const i of [-1,1]){
  ell(core,leg,i*.265,.45,0,.205,.47,.23,0,0,i*-.065);
  ell(core,paw,i*.265,.14,.13,.224,.151,.338,0,i*.1);
  const a=group(core,i*.46,1.48,0);a.rotation.z=i*.23;arms.push(a);
  ell(a,main,i*.074,-.218,.04,.167,.33,.185,.09,0,i*.20);
  ell(a,paw,i*.13,-.473,.13,.15,.17,.15);
 }
 const head=group(core,0,2.08,.096);
 ell(head,headMat,0,.07,0,.713,.584,.565);
 for(const i of [-1,1]){
  ell(head,main,i*.48,.484,-.045,.181,.211,.138,0,0,i*-.20);
  ell(head,ear,i*.488,.496,.069,.111,.129,.049,0,0,i*-.20);
 }
 ell(head,muzzle,0,-.12,.442,.512,.301,.306);
 ell(head,nose,0,.015,.687,.242,.103,.09);
 for(const i of [-1,1]){
  ell(head,eye,i*.092,.023,.762,.033,.022,.014);
  const e=ell(head,eye,i*.382,.159,.444,.078,.102,.047,0,i*.29);
  ell(head,glint,i*.382-.020,.191,.485,.027,.027,.012);
  ell(head,glint,i*.382+.018,.134,.484,.011,.011,.008);
  ell(head,cheek,i*.474,-.014,.44,.084,.043,.027,0,i*.32);
  arc(head,brow,[[i*.306,.281,.46],[i*.378,.311,.458],[i*.456,.286,.408]],.014);
 }
 arc(head,nose,[[0,-.045,.758],[0,-.121,.737]],.014);
 arc(head,nose,[[-.165,-.155,.706],[-.091,-.174,.725],[0,-.130,.734],[.091,-.174,.725],[.165,-.155,.706]],.013);
 const wrap=group(core), hat=group(head), bow=group(head,.43,.49,.28), crown=group(head), frame=group(head), watch=group(arms[1]), vest=group(body);
 ell(wrap,scarf,0,1.713,.054,.515,.125,.454);ell(wrap,scarf,.231,1.59,.425,.16,.139,.093,0,0,-.23);
 ell(wrap,scarf,.296,1.38,.416,.107,.245,.054,0,0,.18);
 ell(hat,lilac,0,.47,.036,.613,.127,.50);ell(hat,lilac,0,.565,.03,.527,.213,.437);
 ell(hat,pink,.035,.778,.036,.116,.106,.112);
 ell(bow,lilac,-.106,0,.012,.157,.080,.067,0,0,.35);ell(bow,lilac,.106,0,.012,.157,.080,.067,0,0,-.35);ell(bow,pink,0,0,.067,.058,.059,.045);
 ell(crown,ice,0,.575,.037,.499,.102,.399);
 for(let k=-1;k<=1;k++){const a=k*.69;ell(crown,brass,Math.sin(a)*.37,.665+(k===0?.045:0),.06+Math.cos(a)*.247,.072,.149,.066,0,0,-a*.4);}
 const rim=new T.TorusGeometry(.115,.021,12,32);curveGeos.push(rim);
 for(const i of [-1,1]){const g=new T.Mesh(rim,glasses);g.position.set(i*.38,.154,.505);g.rotation.y=i*.20;frame.add(g);}
 arc(frame,glasses,[[-.265,.165,.518],[0,.188,.557],[.265,.165,.518]],.018);
 ell(watch,lilac,.115,-.36,.14,.16,.069,.16);
 ell(watch,brass,.177,-.365,.262,.092,.089,.044);ell(watch,glint,.178,-.365,.298,.060,.058,.011);
 arc(watch,lilac,[[.177,-.32,.308],[.177,-.367,.312],[.207,-.384,.31]],.012);
 ell(vest,teal,0,.05,-.04,.548,.536,.463);
 for(const i of [-1,1])ell(vest,teal,i*.289,.03,.321,.248,.47,.126,0,0,i*.11);
 for(const y of [.139,-.08])ell(vest,brass,.08,y,.478,.047,.047,.021);
 const sh=document.createElement('canvas');sh.width=sh.height=128;
 const ctx=sh.getContext('2d');const fade=ctx.createRadialGradient(64,64,2,64,64,63);fade.addColorStop(0,'rgba(72,33,76,.33)');fade.addColorStop(.46,'rgba(72,33,76,.18)');fade.addColorStop(1,'rgba(72,33,76,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(sh);const sm=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 const shadowG=new T.PlaneGeometry(2.9,2.32);const shadow=new T.Mesh(shadowG,sm);shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.016,.07);scene.add(shadow);
 let yaw=Number.isFinite(initialYaw)?initialYaw:-.44, val={},width=0,height=0,gone=false,id=0,drag=null,spinFrom=0,spinAt=0,lastMood='';
 function render(){
  if(gone||!width||!height)return;
  pet.rotation.y=yaw;renderer.render(scene,camera);
 }
 function resize(){
  if(gone)return;
  const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);if(w<1||h<1||(w===width&&h===height))return;width=w;height=h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.position.set(0,1.88,Math.max(6.65,4.2/(w/h)));camera.lookAt(0,1.4,0);camera.updateProjectionMatrix();render();
 }
 function setState(n={}){
  val=n;
  wrap.visible=Boolean(n.scarf);watch.visible=Boolean(n.watch);frame.visible=Boolean(n.glasses);vest.visible=Boolean(n.vest);
  hat.visible=n.hat==='hat';bow.visible=n.hat==='bow';crown.visible=n.hat==='crown';
  const happy=n.mood==='happy';head.rotation.z=happy?.09:-.014;arms[0].rotation.z=happy?-.47:-.23;arms[1].rotation.z=happy?.55:.23;
  if(n.mood!==lastMood)lastMood=n.mood;
  render();
 }
 function animate(t){
  if(gone)return;
  const p=Math.max(0,Math.min(1,(t-spinAt)/740)),q=1-(1-p)**3;
  yaw=spinFrom+TAU*q;core.position.y=Math.sin(p*Math.PI)*.105;
  if(p<1)id=requestAnimationFrame(animate);else{id=0;yaw%=TAU;core.position.y=0;}
  render();
 }
 function spin(){if(gone)return;if(id)cancelAnimationFrame(id);
  if(reducedMotion){id=0;yaw=(yaw+Math.PI/3)%TAU;render();return;}
  spinFrom=yaw;spinAt=performance.now();id=requestAnimationFrame(animate);
 }
 function down(e){
  if(e.button>0)return;if(id){cancelAnimationFrame(id);id=0;core.position.y=0;}
  drag={id:e.pointerId,x:e.clientX,yaw};try{canvas.setPointerCapture(e.pointerId);}catch{}
 }
 function move(e){if(drag?.id!==e.pointerId)return;yaw=drag.yaw+(e.clientX-drag.x)*.015;render();}
 function up(e){if(drag?.id===e.pointerId)drag=null;}
 function key(e){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-.30:.30);render();}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}
 }
 function lost(e){e.preventDefault();canvas.closest('.space')?.classList.remove('rendered');}
 canvas.tabIndex=0;canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('keydown',key);canvas.addEventListener('webglcontextlost',lost);
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(canvas);window.addEventListener('resize',resize);
 setState();resize();
 return {setState,spin,getYaw:()=>yaw,destroy(){
  if(gone)return;gone=true;if(id)cancelAnimationFrame(id);ro?.disconnect();window.removeEventListener('resize',resize);
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('keydown',key);canvas.removeEventListener('webglcontextlost',lost);
  sphere.dispose();shadowG.dispose();tex.dispose();sm.dispose();materials.forEach(m=>m.dispose());curveGeos.forEach(g=>g.dispose());renderer.dispose();renderer.forceContextLoss();
 }};
}
window.IslandsPetModel={mount};
