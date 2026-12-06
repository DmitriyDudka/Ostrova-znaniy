import * as T from 'three';
const TAU=Math.PI*2;
function mount(canvas,{reducedMotion=false,initialYaw=-.44}={}){
 const lightGraphics=Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!lightGraphics,powerPreference:'low-power'});}catch{return null;}
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.08,28);
 const sky=new T.HemisphereLight(0xfff0ee,0xc2a2dd,2.2);scene.add(sky);
 function lamp(color,intensity,x,y,z){const o=new T.DirectionalLight(color,intensity);o.position.set(x,y,z);scene.add(o);return o;}
 const keyLight=lamp(0xffe2c9,2.75,-3,6,5),rimLight=lamp(0xb4c8ff,1.48,4,4,-4),fillLight=lamp(0xffebf8,.46,4,2,4);
 const pet=new T.Group();scene.add(pet);const core=new T.Group();pet.add(core);
 const sphere=new T.SphereGeometry(1,lightGraphics?28:40,lightGraphics?20:28);
 const materials=[];
 const mat=(color,roughness=.81)=>{const r=new T.MeshStandardMaterial({color,roughness});materials.push(r);return r;};
 const main=mat(0xb77a53), leg=mat(0xa96844), paw=mat(0x995a3e), headMat=mat(0xc68a5b), muzzle=mat(0xe2ae7b), ear=mat(0xaf6857), belly=mat(0xd99b70), nose=mat(0x583731,.52), eye=mat(0x261f28,.26), glint=mat(0xfff2de), cheek=mat(0xd38b71), brow=mat(0x996343);
 const appleRed=mat(0xe04856,.53),leafGreen=mat(0x499c52),mouthPink=mat(0xeea095);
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
 const eyes=[],happyEyes=[];
 for(const i of [-1,1]){
  ell(head,eye,i*.092,.023,.762,.033,.022,.014);
  const lens=group(head,i*.382,.159,.444);lens.rotation.y=i*.28;eyes.push(lens);
  ell(lens,eye,0,0,0,.078,.102,.047);
  ell(lens,glint,-.020,.032,.042,.027,.027,.012);
  ell(lens,glint,.018,-.025,.042,.011,.011,.008);
  happyEyes.push(arc(head,eye,[[i*.319,.157,.496],[i*.381,.199,.492],[i*.441,.154,.468]],.014));
  ell(head,cheek,i*.474,-.014,.44,.084,.043,.027,0,i*.32);
  arc(head,brow,[[i*.306,.281,.46],[i*.378,.311,.458],[i*.456,.286,.408]],.014);
 }
 const noseLine=arc(head,nose,[[0,-.045,.758],[0,-.121,.737]],.014);
 const smile=arc(head,nose,[[-.165,-.155,.706],[-.091,-.174,.725],[0,-.130,.734],[.091,-.174,.725],[.165,-.155,.706]],.013);
 const talking=group(head,0,-.169,.733);
 ell(talking,nose,0,0,0,.133,.066,.030);
 ell(talking,mouthPink,0,-.024,.021,.073,.028,.014);
 const treat=group(core,.58,1.105,.52);
 ell(treat,appleRed,-.05,0,0,.13,.133,.115);ell(treat,appleRed,.048,0,0,.13,.136,.115);
 ell(treat,nose,.007,.130,0,.016,.046,.017,0,0,-.27);
 ell(treat,leafGreen,.066,.152,.014,.078,.027,.034,0,0,.33);
 const delight=group(core);
 const gem=new T.OctahedronGeometry(.07);curveGeos.push(gem);
 for(const [x,y,z] of [[-.83,2.52,.39],[.84,2.41,.4],[-.71,2.9,.05],[.70,2.83,.07]]){
  const spark=new T.Mesh(gem,brass);spark.position.set(x,y,z);spark.scale.set(1,1.8,.85);delight.add(spark);
 }
 const wrap=group(core), hat=group(head), bow=group(head,.43,.49,.28), crown=group(head), frame=group(head), watch=group(arms[1]), vest=group(body);
 ell(wrap,scarf,0,1.713,.054,.515,.125,.454);ell(wrap,scarf,.231,1.59,.425,.16,.139,.093,0,0,-.23);
 ell(wrap,scarf,.296,1.38,.416,.107,.245,.054,0,0,.18);
 ell(hat,lilac,0,.47,.036,.613,.127,.50);ell(hat,lilac,0,.565,.03,.527,.213,.437);
 ell(hat,pink,.035,.778,.036,.116,.106,.112);
 ell(bow,lilac,-.106,0,.012,.157,.080,.067,0,0,.35);ell(bow,lilac,.106,0,.012,.157,.080,.067,0,0,-.35);ell(bow,pink,0,0,.067,.058,.059,.045);
 ell(crown,ice,0,.58,.055,.508,.106,.423);
 for(let k=-2;k<=2;k++){const a=k*.54,y=.696+(2-Math.abs(k))*.037,x=Math.sin(a)*.408,z=.08+Math.cos(a)*.37;ell(crown,ice,x,y,z,.075,.172-Math.abs(k)*.018,.066,0,0,-a*.32);ell(crown,brass,x,y+.111-Math.abs(k)*.01,z+.026,.046,.057,.043);}
 const rim=new T.TorusGeometry(.115,.021,12,32);curveGeos.push(rim);
 for(const i of [-1,1]){const g=new T.Mesh(rim,glasses);g.position.set(i*.38,.154,.505);g.rotation.y=i*.20;frame.add(g);}
 arc(frame,glasses,[[-.265,.165,.518],[0,.188,.571],[.265,.165,.518]],.023);
 for(const i of [-1,1])arc(frame,glasses,[[i*.48,.18,.486],[i*.596,.19,.365],[i*.653,.181,.142]],.019);
 ell(watch,lilac,.115,-.36,.14,.16,.069,.16);
 ell(watch,brass,.177,-.365,.262,.092,.089,.044);ell(watch,glint,.178,-.365,.298,.060,.058,.011);
 arc(watch,lilac,[[.177,-.32,.308],[.177,-.367,.312],[.207,-.384,.31]],.012);
 ell(vest,teal,0,.13,-.086,.558,.556,.416);
 for(const i of [-1,1]){
  ell(vest,teal,i*.277,.093,.334,.246,.465,.198,0,0,i*.105);
  arc(vest,lilac,[[i*.345,.40,.45],[i*.22,.19,.535],[i*.16,.01,.518],[i*.18,-.21,.46]],.018);
 }
 for(const y of [.17,-.015,-.16])ell(vest,brass,.145,y,.505,.042,.042,.026);
 const sh=document.createElement('canvas');sh.width=sh.height=128;
 const ctx=sh.getContext('2d');const fade=ctx.createRadialGradient(64,64,2,64,64,63);fade.addColorStop(0,'rgba(72,33,76,.33)');fade.addColorStop(.46,'rgba(72,33,76,.18)');fade.addColorStop(1,'rgba(72,33,76,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(sh);const sm=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 const shadowG=new T.PlaneGeometry(2.9,2.32);const shadow=new T.Mesh(shadowG,sm);shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.016,.07);scene.add(shadow);
 let yaw=Number.isFinite(initialYaw)?initialYaw:-.44,width=0,height=0,gone=false,id=0,drag=null,spinFrom=0,spinAt=0,reaction=null,blinkAt=0,idleTimer=0,night=false;
 const duration={feed:1550,play:1290,pat:1150,unlock:960};
 const env=p=>Math.sin(Math.PI * Math.min(1,Math.max(0,p)));
 const clamp=p=>Math.min(1,Math.max(0,p));
 function render(){
  if(gone||!width||!height)return;
  pet.rotation.y=yaw;renderer.render(scene,camera);
 }
 function resize(){
  if(gone)return;
  const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);if(w<1||h<1||(w===width&&h===height))return;width=w;height=h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lightGraphics?1.18:1.55,Math.sqrt((lightGraphics?450000:850000)/(w*h))));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.position.set(0,1.88,Math.max(6.65,4.2/(w/h)));camera.lookAt(0,1.4,0);camera.updateProjectionMatrix();render();
 }
 function theme(dark){
  night=dark;
  sky.color.setHex(dark?0xc0cffa:0xfff0ee);sky.groundColor.setHex(dark?0x645479:0xc2a2dd);sky.intensity=dark?1.38:2.2;
  keyLight.color.setHex(dark?0xffddbe:0xffe2c9);keyLight.intensity=dark?1.66:2.75;
  rimLight.color.setHex(dark?0x879ff8:0xb4c8ff);rimLight.intensity=dark?2.36:1.48;
  fillLight.intensity=dark?.35:.46;sm.opacity=dark?.75:1;
 }
 function setState(n={}){
  wrap.visible=n.scarf==='scarf';watch.visible=n.watch==='watch';frame.visible=n.glasses==='glasses';vest.visible=n.vest==='vest';
  hat.visible=n.hat==='hat';bow.visible=n.hat==='bow';crown.visible=n.hat==='crown';
  if((n.theme==='night')!==night)theme(n.theme==='night');
  render();
 }
 function neutral(){
  core.position.set(0,0,0);core.rotation.set(0,0,0);body.scale.set(1,1,1);head.rotation.set(0,0,-.014);
  arms[0].rotation.set(0,0,-.23);arms[1].rotation.set(0,0,.23);
  eyes.forEach(e=>{e.visible=true;e.scale.y=1;});happyEyes.forEach(e=>{e.visible=false;});
  talking.visible=false;noseLine.visible=true;smile.visible=true;treat.visible=false;delight.visible=false;
  shadow.scale.set(1,1,1);
 }
 function grin(){eyes.forEach(e=>{e.visible=false;});happyEyes.forEach(e=>{e.visible=true;});}
 function mouth(open){
  talking.visible=true;talking.scale.y=.25+open*.85;smile.visible=false;noseLine.visible=false;
 }
 function applyReaction(kind,p,still){
  const fade=still?1:Math.min(clamp(p*6),clamp((1-p)*6));
  if(kind==='feed'){
   const bite=clamp(p*3.1),chew=(.5+.5*Math.sin(Math.max(0,p-.29)*Math.PI*24));
   treat.visible=p<.55;const remain=1-clamp((p-.38)*6.7);treat.scale.setScalar(Math.max(.02,remain));
   treat.position.set(.56*(1-bite),1.10+ bite*.765,.53+bite*.297);
   if(!still){arms[1].rotation.x=-.83*env(Math.min(1,p*1.28));arms[1].rotation.z=.23+.38*env(Math.min(1,p*1.42));head.rotation.x=.14*fade+.07*chew*fade;body.scale.y=1+.016*chew;}
   if(p>.22)mouth(chew);if(p>.32)grin();
  }else if(kind==='play'){
   grin();mouth(.7+.24*Math.cos(p*TAU*3));
   if(!still){
    const bounce=Math.abs(Math.sin(p*Math.PI*3))*fade;
    core.position.y=.26*bounce;core.rotation.z=.14*Math.sin(p*TAU)*fade;core.rotation.y=.27*Math.sin(p*TAU)*fade;
    body.scale.y=1+.075*bounce;head.rotation.x=-.12*fade;head.rotation.z=-.1*Math.sin(p*TAU*2)*fade;
    arms[0].rotation.z=-.23-1.10*fade;arms[1].rotation.z=.23+1.10*fade;
    shadow.scale.setScalar(1-.12*bounce);
   }
  }else if(kind==='pat'){
   grin();
   if(!still){core.rotation.z=.085*env(p);head.rotation.z=.25*fade;head.rotation.x=-.11*fade;core.position.y=-.027*fade;}
  }else if(kind==='unlock'){
   grin();delight.visible=true;delight.scale.setScalar(.7+fade*.4);
   if(!still){delight.rotation.y=.3*(p-.5);core.rotation.y=.17*Math.sin(TAU*p);core.position.y=.12*env(p);arms[0].rotation.z=-.23-.63*fade;arms[1].rotation.z=.23+.71*fade;}
  }
 }
 function paint(t){
  neutral();
  if(spinAt){
   const p=clamp((t-spinAt)/740);
   yaw=spinFrom+TAU*(1-(1-p)**3);
   core.position.y=Math.sin(p*Math.PI)*.105;
   if(p===1){yaw%=TAU;spinAt=0;}
  }
  if(reaction){
   const p=clamp((t-reaction.start)/duration[reaction.kind]);
   if(p>=1)reaction=null;else applyReaction(reaction.kind,reducedMotion?.43:p,reducedMotion);
  }
  if(blinkAt&&t-blinkAt<140&&!reaction)eyes.forEach(e=>{e.scale.y=1-.91*Math.sin(Math.PI*clamp((t-blinkAt)/140));});
  else if(blinkAt)blinkAt=0;
  render();
 }
 function tick(t){
  id=0;if(gone)return;paint(t);
  if(spinAt||(!reducedMotion&&reaction)||blinkAt)frameSoon();
 }
 function frameSoon(){if(!id&&!gone)id=requestAnimationFrame(tick);}
 function react(kind){
  if(gone||!Object.hasOwn(duration,kind))return false;
  spinAt=0;reaction={kind,start:performance.now()};
  if(reducedMotion){clearTimeout(idleTimer);paint(reaction.start);idleTimer=setTimeout(()=>{if(!gone)paint(performance.now());},duration[kind]+20);}
  else frameSoon();
  return true;
 }
 function scheduleBlink(){
  if(reducedMotion||gone)return;
  idleTimer=setTimeout(()=>{
   if(!document.hidden&&canvas.isConnected&&!reaction&&!spinAt){blinkAt=performance.now();frameSoon();}
   scheduleBlink();
  },3800+Math.random()*2400);
 }
 function spin(){if(gone)return;
  reaction=null;blinkAt=0;
  if(reducedMotion){yaw=(yaw+Math.PI/3)%TAU;paint(performance.now());return;}
  spinFrom=yaw;spinAt=performance.now();frameSoon();
 }
 function down(e){
  if(e.button>0)return;if(spinAt){spinAt=0;paint(performance.now());}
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
 neutral();setState();resize();scheduleBlink();
 return {setState,spin,react,getYaw:()=>yaw,destroy(){
  if(gone)return;gone=true;if(id)cancelAnimationFrame(id);clearTimeout(idleTimer);ro?.disconnect();window.removeEventListener('resize',resize);
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('keydown',key);canvas.removeEventListener('webglcontextlost',lost);
  sphere.dispose();shadowG.dispose();tex.dispose();sm.dispose();materials.forEach(m=>m.dispose());curveGeos.forEach(g=>g.dispose());renderer.dispose();renderer.forceContextLoss();
 }};
}
window.IslandsPetModel={mount};
