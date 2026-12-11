import * as T from 'three';
import {createRoom} from './room-diorama.mjs';
import {createInteriorCamera,frameInterior} from './room-camera.mjs';
import {createPlush} from './pet-plush.mjs';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const TAU=Math.PI*2;
const ZOOM_MIN=.9,ZOOM_MAX=1.65;
const fitZoom=x=>Number.isFinite(x)?Math.min(ZOOM_MAX,Math.max(ZOOM_MIN,x)):1;
function mount(canvas,{reducedMotion=false,initialYaw=-.24,initialZoom=1,onZoom}={}){
 const lightGraphics=Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null;}
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 const scene=new T.Scene(),camera=createInteriorCamera();
 const diorama=createRoom(scene,{compact:lightGraphics});
 const sky=new T.HemisphereLight(0xfff0ee,0xc2a2dd,2.2);scene.add(sky);
 function lamp(color,intensity,x,y,z){const o=new T.DirectionalLight(color,intensity);o.position.set(x,y,z);scene.add(o);return o;}
 const keyLight=lamp(0xffe2c9,2.75,-3,6,5),rimLight=lamp(0xb4c8ff,1.48,4,4,-4),fillLight=lamp(0xffebf8,.46,4,2,4);
 const pet=new T.Group();pet.position.set(.25,.062,1.82);pet.scale.setScalar(1.31);scene.add(pet);const core=new T.Group();pet.add(core);
 const facing=Math.atan2(camera.position.x-pet.position.x,camera.position.z-pet.position.z);
 const sphere=new T.SphereGeometry(1,lightGraphics?40:48,lightGraphics?28:36);
 const plush=createPlush(lightGraphics);
 const materials=[];
 const mat=(color,roughness=.81)=>{const r=new T.MeshStandardMaterial({color,roughness});materials.push(r);return r;};
 const fabric=(color,depth,rich)=>{const m=plush.make(color,depth,rich);materials.push(m);return m;};
 const main=fabric(0xc28b5d,.023,true),leg=fabric(0xb48055,.021),paw=fabric(0x81543b,.016),
  headMat=fabric(0xc79768,.024,true),muzzle=fabric(0x7c503b,.011),ear=fabric(0x7d4c3b,.013),
  innerEar=fabric(0x9b5f4d,.016),nose=mat(0x34201b,.93),eye=mat(0x201914,.17),iris=mat(0x5e3528,.36),
  glint=new T.MeshBasicMaterial({color:0xffeed7}),softGlint=new T.MeshBasicMaterial({color:0xb9a897}),
  seam=mat(0x8e644c,.97);
 materials.push(glint,softGlint);
 const appleRed=mat(0xe04856,.53),leafGreen=mat(0x499c52),mouthPink=mat(0xeea095), berryPink=mat(0xc54f83,.58), carrotOrange=mat(0xf6954d,.67), pearGreen=mat(0xadbf60,.66), biscuitDough=mat(0xc99058), darkChip=mat(0x754d46);
 const lilac=mat(0x8b64ca),brass=mat(0xe5a64f,.38),sleepPale=mat(0xa6dfff,.48);
 const palette={
  scarf:[[0xe88479,0xffc77f],[0x5ca2cd,0xffdc89],[0x7a5fbd,0xf4b0de],[0x479585,0xf3cb5c],[0xd64575,0xffeee1]],
  hat:[[0x8b64ca,0xea9cd3],[0x4e96b8,0xa7e0eb],[0xd35872,0xffbb76],[0x68995c,0xe8dc82],[0x564ba0,0xffd77c]],
  bow:[[0x8b64ca,0xea9cd3],[0xe672a4,0xffdcc5],[0x51b1af,0xceecdf],[0xfe925c,0xffd693],[0x586bd8,0xddcaff]],
  crown:[[0xa6dfff,0xe5a64f],[0xf0b74f,0xfeefb6],[0xa47bea,0xffb8dc],[0x63b79f,0xf8e68b],[0x5c8de3,0xe1ecfa]],
  glasses:[[0x5a416f,0xa782be],[0x945b84,0xf2bfcd],[0x467a95,0x9adee6],[0x9c6040,0xffcd86],[0x4b5179,0xdecdf7],[0xc88628,0xffe785]],
  watch:[[0x8b64ca,0xe5a64f],[0x4ba9a0,0xaeefe4],[0xc95674,0xffcb8d],[0x5290bf,0xc4e7fc],[0x575b8e,0xd6c8ee]],
  vest:[[0x65b2a1,0x8b64ca],[0x7e9ce5,0xf7d777],[0xd67c8f,0xffd3b6],[0x55956f,0xbce3a5],[0x775cbb,0xf2caf4]]
 };
 const wear={};
 for(const [key,colors] of Object.entries(palette)){const [base,trim]=colors[0];wear[key]={main:mat(base,.64),trim:mat(trim,.48),colors};}

 function ell(parent,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const a=new T.Mesh(sphere,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.rotation.set(rx,ry,rz);parent.add(a);return a;
 }
 const curveGeos=[];
 function arc(parent,m,pts,r=.018){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,9,false);curveGeos.push(g);const a=new T.Mesh(g,m);parent.add(a);return a;
 }
 function group(parent,x=0,y=0,z=0){const a=new T.Group();parent.add(a);a.position.set(x,y,z);return a;}
 const body=group(core,0,1.05,0);
 // Color lies in the fur instead of a second hard-edged oval sitting on top.
 const torsoGeo=sphere.clone(),p=torsoGeo.attributes.position,colors=[];
 const cream=new T.Color(0xffedd5),tan=new T.Color(0xe7c4a0),tint=new T.Color();
 for(let j=0;j<p.count;j++){
  const x=p.getX(j), y=p.getY(j), z=p.getZ(j);
  const light=T.MathUtils.smoothstep(z,.20,.99)*(1-Math.min(1,x*x*.85))*Math.exp(-((y+.18)**2)/.9);
  tint.copy(tan).lerp(cream,light);colors.push(tint.r,tint.g,tint.b);
 }
 torsoGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));curveGeos.push(torsoGeo);
 const torsoMat=main.clone();torsoMat.vertexColors=true;materials.push(torsoMat);
 const torso=new T.Mesh(torsoGeo,torsoMat);torso.position.y=.16;torso.scale.set(.569,.688,.478);body.add(torso);
 const arms=[];
 for(const i of [-1,1]){
  ell(core,leg,i*.265,.45,0,.205,.47,.23,0,0,i*-.065);
  ell(core,paw,i*.263,.128,.14,.198,.135,.285,0,i*.105);
  const toes=group(core,i*.263,0,.14);toes.rotation.y=i*.105;
  for(const x of [-.060,.035])arc(toes,seam,[[x,.206,.209],[x,.191,.240],[x,.166,.265]],.005);

  const a=group(core,i*.46,1.48,0);a.rotation.z=i*.23;arms.push(a);
  ell(a,main,i*.074,-.218,.04,.167,.33,.185,.09,0,i*.20);
  ell(a,paw,i*.123,-.472,.116,.133,.143,.141);
  for(const x of [-.042,.032])arc(a,seam,[[i*.123+x,-.521,.238],[i*.123+x,-.546,.226],[i*.123+x,-.566,.216]],.0045);
 }
 const head=group(core,0,2.08,.096);
 const headGeo=sphere.clone(),positions=headGeo.attributes.position;
 const softShape=(v,p)=>Math.sign(v)*Math.abs(v)**p;
 for(let j=0;j<positions.count;j++)positions.setXYZ(j,softShape(positions.getX(j),.78),softShape(positions.getY(j),.7),softShape(positions.getZ(j),.76));
 headGeo.computeVertexNormals();curveGeos.push(headGeo);
 const headBody=new T.Mesh(headGeo,headMat);headBody.position.set(0,.07,0);headBody.scale.set(.736,.556,.56);head.add(headBody);
 for(const i of [-1,1]){
  ell(head,main,i*.49,.496,-.039,.151,.188,.125,0,0,i*-.20);
  ell(head,ear,i*.493,.519,.052,.104,.125,.063,0,0,i*-.20);
  ell(head,innerEar,i*.492,.493,.091,.073,.076,.030,0,0,i*-.20);
  arc(head,main,[[i*.438,.566,.093],[i*.472,.615,.093],[i*.532,.604,.083],[i*.579,.559,.070]],.014);
 }
 const patchGeometry=sphere.clone(),patch=patchGeometry.attributes.position;
 for(let j=0;j<patch.count;j++)patch.setXYZ(j,softShape(patch.getX(j),.57),softShape(patch.getY(j),.57),softShape(patch.getZ(j),.61));
 patchGeometry.computeVertexNormals();curveGeos.push(patchGeometry);
 const nosePatch=new T.Mesh(patchGeometry,muzzle);nosePatch.position.set(0,-.117,.522);nosePatch.scale.set(.464,.251,.157);head.add(nosePatch);
 const eyes=[],happyEyes=[];
 for(const i of [-1,1]){
  ell(head,nose,i*.085,-.047,.679,.032,.016,.010,0,0,i*-.34);
  for(let j=0;j<3;j++)ell(head,seam,i*(.202+j*.043),-.097-j*.036,.672-j*.005,.007,.008,.007);
  const lens=group(head,i*.430,.158,.471);lens.rotation.y=i*.36;eyes.push(lens);
  ell(lens,seam,0,.001,-.006,.073,.080,.041);
  ell(lens,iris,0,0,.005,.060,.069,.042);
  ell(lens,eye,0,.005,.028,.047,.054,.031);
  ell(lens,glint,-.015,.025,.054,.011,.012,.007);
  ell(lens,softGlint,.024,-.019,.053,.006,.007,.004);
  happyEyes.push(arc(head,eye,[[i*.378,.155,.501],[i*.432,.188,.507],[i*.486,.155,.470]],.014));
 }
 const noseLine=arc(head,nose,[[0,-.089,.684],[0,-.151,.687]],.010);
 const smile=arc(head,nose,[[-.153,-.164,.680],[-.080,-.198,.688],[0,-.148,.691],[.080,-.198,.688],[.153,-.164,.680]],.013);
 const talking=group(head,0,-.182,.681);
 ell(talking,nose,0,0,0,.119,.053,.024);
 ell(talking,mouthPink,0,-.020,.019,.067,.024,.013);
 const treat=group(core,.58,1.105,.52),foodMesh=Object.fromEntries(['apple','berry','carrot','pear','biscuit','cheese','meat','cake'].map(food=>[food,group(treat)]));
 const apple=foodMesh.apple;
 ell(apple,appleRed,-.05,0,0,.13,.133,.115);ell(apple,appleRed,.048,0,0,.13,.136,.115);
 ell(apple,nose,.007,.130,0,.016,.046,.017,0,0,-.27);
 ell(apple,leafGreen,.066,.152,.014,.078,.027,.034,0,0,.33);
 const berry=foodMesh.berry;
 for(const [x,y,z] of [[-.079,.041,0],[0,.065,.05],[.074,.048,0],[-.041,-.033,.05],[.04,-.04,.05],[0,-.078,0],[0,0,-.053]])ell(berry,berryPink,x,y,z,.069,.071,.063);
 ell(berry,leafGreen,-.055,.118,0,.071,.022,.049,0,0,.23);
 ell(berry,leafGreen,.055,.120,0,.068,.022,.044,0,0,-.19);
 const carrot=foodMesh.carrot;carrot.rotation.z=-.34;
 const carrotGeo=new T.ConeGeometry(.084,.315,22);curveGeos.push(carrotGeo);
 const carrotRoot=new T.Mesh(carrotGeo,carrotOrange);carrotRoot.rotation.z=Math.PI;carrotRoot.position.y=-.046;carrot.add(carrotRoot);
 ell(carrot,carrotOrange,0,.097,0,.081,.037,.081);
 for(const i of [-1,0,1])ell(carrot,leafGreen,i*.034,.18,0,.024,.087,.025,0,0,i*-.39);
 const pear=foodMesh.pear;
 ell(pear,pearGreen,0,-.036,0,.123,.108,.110);ell(pear,pearGreen,0,.05,0,.090,.119,.087);
 ell(pear,nose,.011,.164,.002,.018,.044,.017,0,0,-.23);
 ell(pear,leafGreen,.052,.175,.021,.055,.019,.034,0,0,.4);
 const biscuit=foodMesh.biscuit;
 ell(biscuit,biscuitDough,0,0,0,.139,.132,.048);
 for(const [x,y] of [[-.065,.047],[.037,.072],[.017,-.018],[-.061,-.056],[.079,-.048]])ell(biscuit,darkChip,x,y,.047,.020,.018,.013);
 // Food in the play room is pretend; each snack has a distinct tabletop silhouette.
 const cheese=foodMesh.cheese, cheeseGold=mat(0xffc255,.62), cheeseHole=mat(0xbd7825,.77);
 const wedge=new T.Shape();wedge.moveTo(-.148,-.085);wedge.lineTo(.145,-.085);wedge.lineTo(.127,.099);wedge.closePath();
 const wedgeGeo=new T.ExtrudeGeometry(wedge,{depth:.105,bevelEnabled:true,bevelSize:.017,bevelThickness:.015,bevelSegments:2,steps:1});
 curveGeos.push(wedgeGeo);
 const wedgeMesh=new T.Mesh(wedgeGeo,cheeseGold);wedgeMesh.position.z=-.055;cheese.add(wedgeMesh);cheese.rotation.y=.20;
 for(const [x,y,r] of [[.081,.019,.023],[-.063,-.053,.022],[.067,-.050,.015]])ell(cheese,cheeseHole,x,y,.054,r,r*.86,.003);
 const meat=foodMesh.meat, roasted=mat(0xab5b4a,.66), grilled=mat(0x784637), bone=mat(0xffe6c0);
 meat.rotation.z=-.31;
 ell(meat,roasted,-.025,.018,0,.151,.100,.073);ell(meat,bone,.102,-.007,0,.088,.034,.034);
 ell(meat,bone,.169,.015,0,.036,.033,.033);ell(meat,bone,.174,-.028,0,.037,.033,.033);
 for(const x of [-.083,-.033,.017])ell(meat,grilled,x,.03,.068,.011,.052,.008,0,0,-.30);
 const cake=foodMesh.cake, sponge=mat(0xe6a17a), icing=mat(0xffdbe7,.61), jam=mat(0xbb5274);
 const cakeBase=new T.CylinderGeometry(.135,.148,.055,20);curveGeos.push(cakeBase);
 for(const [y,m] of [[-.048,sponge],[.005,jam],[.055,sponge],[.096,icing]]){const layer=new T.Mesh(cakeBase,m);layer.position.y=y;if(m===jam)layer.scale.y=.27;if(m===icing)layer.scale.y=.7;cake.add(layer);}
 ell(cake,berryPink,.018,.135,.009,.036,.041,.033);
 ell(cake,leafGreen,.041,.17,.002,.030,.009,.020,0,0,.25);
 const delight=group(core);
 const gem=new T.OctahedronGeometry(.07);curveGeos.push(gem);
 for(const [x,y,z] of [[-.83,2.52,.39],[.84,2.41,.4],[-.71,2.9,.05],[.70,2.83,.07]]){
  const spark=new T.Mesh(gem,brass);spark.position.set(x,y,z);spark.scale.set(1,1.8,.85);delight.add(spark);
 }
 const wrap=group(core), hat=group(head), bow=group(head,.43,.49,.28), crown=group(head), frame=group(head), watch=group(arms[1]), vest=group(body);
 const sleepGlyph=group(core,.86,2.53,.30);
 for(const [i,sz] of [[0,.09],[1,.071],[2,.05]]){
  const g=group(sleepGlyph,i*.16,i*.13,0);g.rotation.z=-.18;
  arc(g,sleepPale,[[-sz,sz,0],[sz,sz,0],[-sz,-sz,0],[sz,-sz,0]],.013);
 }
 ell(wrap,wear.scarf.main,0,1.713,.054,.515,.125,.454);ell(wrap,wear.scarf.main,.231,1.59,.425,.16,.139,.093,0,0,-.23);
 const scarfTail=ell(wrap,wear.scarf.main,.296,1.38,.416,.107,.245,.054,0,0,.18);
 const scarfMarks=group(wrap,.31,1.31,.472);scarfMarks.rotation.z=.18;
 for(let i=-1;i<=1;i++)ell(scarfMarks,wear.scarf.trim,i*.049,-.054,.001,.017,.049,.013);
 const scarfStripe=arc(wrap,wear.scarf.trim,[[.202,1.444,.466],[.297,1.415,.476],[.389,1.405,.466]],.014);
 const hatTop=ell(hat,wear.hat.main,0,.565,.03,.527,.213,.437);
 ell(hat,wear.hat.trim,0,.47,.036,.613,.112,.50);
 const hatPom=ell(hat,wear.hat.trim,.035,.778,.036,.116,.106,.112);
 const hatStars=group(hat);
 for(const i of [-1,0,1])ell(hatStars,glint,i*.132,.58,.428-Math.abs(i)*.014,.029,.028,.014);
 const bowLeft=ell(bow,wear.bow.main,-.113,.008,.02,.163,.082,.067,0,0,.35),bowRight=ell(bow,wear.bow.main,.113,.008,.02,.163,.082,.067,0,0,-.35);
 ell(bow,wear.bow.trim,0,0,.074,.063,.067,.044);
 const bowTails=group(bow);
 for(const i of [-1,1])ell(bowTails,wear.bow.main,i*.048,-.087,.028,.049,.107,.036,0,0,i*.48);
 ell(crown,wear.crown.main,0,.58,.055,.508,.107,.423);
 const crownJewels=group(crown);
 for(let k=-2;k<=2;k++){
  const a=k*.54,y=.696+(2-Math.abs(k))*.037,x=Math.sin(a)*.408,z=.08+Math.cos(a)*.37;
  ell(crown,wear.crown.main,x,y,z,.075,.172-Math.abs(k)*.018,.066,0,0,-a*.32);
  ell(crownJewels,wear.crown.trim,x,y+.111-Math.abs(k)*.01,z+.026,.048,.061,.047);
 }
 const rim=new T.TorusGeometry(.115,.025,12,32);curveGeos.push(rim);
 const rims=[];
 for(const i of [-1,1]){
  const g=new T.Mesh(rim,wear.glasses.main);g.position.set(i*.430,.154,.535);g.rotation.y=i*.20;rims.push(g);frame.add(g);
  ell(frame,wear.glasses.trim,i*.544,.174,.519,.029,.024,.019);
 }
 arc(frame,wear.glasses.main,[[-.315,.165,.557],[0,.184,.587],[.315,.165,.557]],.026);
 for(const i of [-1,1])arc(frame,wear.glasses.main,[[i*.544,.18,.519],[i*.663,.19,.394],[i*.699,.181,.167]],.022);
 const questStarFrame=group(frame);
 for(const i of [-1,1]){
  const star=new T.Mesh(gem,wear.glasses.trim);
  star.position.set(i*.552,.297,.532);star.scale.set(.66,1,.36);questStarFrame.add(star);
 }
 ell(watch,wear.watch.main,.115,-.36,.14,.16,.069,.16);
 const watchBezel=ell(watch,wear.watch.trim,.177,-.365,.262,.092,.089,.044);
 ell(watch,glint,.178,-.365,.298,.060,.058,.011);
 arc(watch,wear.watch.main,[[.177,-.32,.308],[.177,-.367,.312],[.207,-.384,.31]],.012);
 ell(vest,wear.vest.main,0,.13,-.086,.558,.556,.416);
 for(const i of [-1,1]){
  ell(vest,wear.vest.main,i*.277,.093,.334,.246,.465,.198,0,0,i*.105);
  arc(vest,wear.vest.trim,[[i*.345,.40,.45],[i*.22,.19,.535],[i*.16,.01,.518],[i*.18,-.21,.46]],.020);
 }
 for(const y of [.17,-.015,-.16])ell(vest,brass,.145,y,.505,.042,.042,.026);
 const vestBadge=group(vest,-.307,.274,.518);
 for(const [x,y] of [[0,-.025],[-.039,.009],[.037,.009]])ell(vestBadge,wear.vest.trim,x,y,0,.036,.043,.018);
 function variant(group,key,id){
  const v=id===key?1:typeof id==='string'&&id.startsWith(key+'-')?Number(id.slice(key.length+1)):0;
  group.visible=Number.isInteger(v)&&v>=1&&v<=wear[key].colors.length;
  if(!group.visible)return 0;
  const m=wear[key],[main,trim]=m.colors[v-1];
  m.main.color.setHex(main);m.trim.color.setHex(trim);
  return v;
 }
 const sh=document.createElement('canvas');sh.width=sh.height=128;
 const ctx=sh.getContext('2d');const fade=ctx.createRadialGradient(64,64,2,64,64,63);fade.addColorStop(0,'rgba(72,33,76,.33)');fade.addColorStop(.46,'rgba(72,33,76,.18)');fade.addColorStop(1,'rgba(72,33,76,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(sh);const sm=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 const shadowG=new T.PlaneGeometry(3.05,2.37);const shadow=new T.Mesh(shadowG,sm);shadow.rotation.x=-Math.PI/2;shadow.position.set(pet.position.x,.081,pet.position.z+.08);scene.add(shadow);
 let yaw=Number.isFinite(initialYaw)?initialYaw:-.24,width=0,height=0,gone=false,id=0,drag=null,pinch=null,spinFrom=0,spinAt=0,reaction=null,blinkAt=0,idleTimer=0,night=false,zoom=fitZoom(initialZoom);
 const fingers=new Map();
 const duration={feed:1550,play:1290,pat:1150,unlock:960,wave:1510,tickle:1380,nap:2360,dance:2100};
 const env=p=>Math.sin(Math.PI * Math.min(1,Math.max(0,p)));
 const clamp=p=>Math.min(1,Math.max(0,p));
 function render(){
  if(gone||!width||!height)return;
  pet.rotation.y=yaw+facing;renderer.render(scene,camera);
 }
 function resize(){
  if(gone)return;
  const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight);if(w<1||h<1||(w===width&&h===height))return;width=w;height=h;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lightGraphics?2:1.75,Math.sqrt((lightGraphics?820000:1060000)/(w*h))));renderer.setSize(w,h,false);
  frameInterior(camera,w/h,zoom);render();
 }
 function theme(dark){
  night=dark;
  sky.color.setHex(dark?0xc0cffa:0xfff0ee);sky.groundColor.setHex(dark?0x645479:0xc2a2dd);sky.intensity=dark?1.38:2.2;
  keyLight.color.setHex(dark?0xffddbe:0xffe2c9);keyLight.intensity=dark?1.66:2.75;
  rimLight.color.setHex(dark?0x879ff8:0xb4c8ff);rimLight.intensity=dark?2.36:1.48;
  fillLight.intensity=dark?.35:.46;sm.opacity=dark?.75:1;
 }
 function setState(n={}){
  const sc=variant(wrap,'scarf',n.scarf),ha=variant(hat,'hat',n.hat),bo=variant(bow,'bow',n.hat),cr=variant(crown,'crown',n.hat);
  const gl=variant(frame,'glasses',n.glasses),wt=variant(watch,'watch',n.watch),ve=variant(vest,'vest',n.vest);questStarFrame.visible=gl===6;
  scarfMarks.visible=sc!==1;scarfStripe.visible=sc>=3;scarfTail.scale.y=sc===5?.28:.245;
  hatTop.scale.y=ha===4?.25:.213;hatPom.scale.setScalar(ha===4?.084:.116);hatStars.visible=ha===3||ha===5;
  bowLeft.scale.x=bowRight.scale.x=bo===5?.184:.163;bowTails.visible=bo===2||bo>=4;
  crownJewels.scale.y=cr===5?1.025:1;
  for(const g of rims){g.scale.set(gl===4?1.12:1,gl===2?.87:gl===4?.90:1,1);}
  watchBezel.scale.set(wt===4?.104:.092,wt===3?.105:.089,.044);
  vestBadge.visible=ve>=2;vestBadge.scale.setScalar(ve===5?1.26:1);
  if((n.theme==='night')!==night)theme(n.theme==='night');
  diorama.setState(n);render();
 }
 function setZoom(value){
  const next=fitZoom(value);
  if(Math.abs(next-zoom)>.001){
   zoom=next;camera.zoom=zoom;camera.updateProjectionMatrix();render();
   if(typeof onZoom==='function')onZoom(zoom);
  }
  return zoom;
 }
 function neutral(){
  core.position.set(0,0,0);core.rotation.set(0,0,0);body.scale.set(1,1,1);head.rotation.set(0,0,-.014);
  arms[0].rotation.set(0,0,-.23);arms[1].rotation.set(0,0,.23);
  eyes.forEach(e=>{e.visible=true;e.scale.y=1;});happyEyes.forEach(e=>{e.visible=false;});
  talking.visible=false;noseLine.visible=true;smile.visible=true;treat.visible=false;delight.visible=false;sleepGlyph.visible=false;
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
  }else if(kind==='wave'){
   if(p>.16&&p<.91)mouth(.28);if(p>.31&&p<.64)grin();
   if(still){arms[1].rotation.z=2.03;}
   else {arms[1].rotation.z=.23+fade*(1.77+.29*Math.sin(p*TAU*4));arms[1].rotation.x=-.38*fade;head.rotation.z=-.17*fade;}
  }else if(kind==='tickle'){
   grin();mouth(.67+.32*Math.sin(p*TAU*6));
   if(!still){core.rotation.z=.13*Math.sin(p*TAU*5)*fade;core.rotation.y=.12*Math.sin(p*TAU*4)*fade;core.position.y=Math.abs(Math.sin(p*TAU*5))*.085*fade;head.rotation.x=-.28*fade;arms[0].rotation.z=-.23-.83*fade;arms[1].rotation.z=.23+.81*fade;}
  }else if(kind==='nap'){
   grin();sleepGlyph.visible=true;mouth(.28+.25*Math.sin(p*TAU*2));sleepGlyph.position.y=2.42+(still?.08:.14*env(p));
   if(!still){head.rotation.x=.24*fade;head.rotation.z=.29*fade;core.rotation.z=.08*fade;body.scale.y=1+.043*Math.sin(p*TAU*3)*fade;}
  }else if(kind==='dance'){
   grin();mouth(.42+.28*Math.sin(p*TAU*4));
   if(!still){
    const swing=Math.sin(p*TAU*3),up=Math.abs(swing)*fade;
    core.position.x=.215*swing*fade;core.position.y=.19*up;core.rotation.z=-.16*swing*fade;core.rotation.y=.38*swing*fade;
    arms[0].rotation.z=-.23-fade*(.84+.51*swing);arms[1].rotation.z=.23+fade*(.84-.51*swing);
    head.rotation.z=.13*swing;shadow.scale.setScalar(1-.09*up);
   }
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
 function react(kind,{food='apple'}={}){
  if(gone||!Object.hasOwn(duration,kind))return false;
  if(kind==='feed'){
   const selected=Object.hasOwn(foodMesh,food)?food:'apple';
   for(const [id,mesh] of Object.entries(foodMesh))mesh.visible=id===selected;
  }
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
 function distance(){
  const [a,b]=fingers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
 }
 function down(e){
  if(e.button>0)return;if(spinAt){spinAt=0;paint(performance.now());}
  if(fingers.size>=2)return;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(fingers.size===2){pinch={start:Math.max(1,distance()),zoom};drag=null;}
  else drag={id:e.pointerId,x:e.clientX,yaw};
  try{canvas.setPointerCapture(e.pointerId);}catch{}
 }
 function move(e){
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch){setZoom(pinch.zoom*distance()/pinch.start);return;}
  if(drag?.id===e.pointerId){yaw=drag.yaw+(e.clientX-drag.x)*.015;render();}
 }
 function up(e){
  if(!fingers.delete(e.pointerId))return;
  if(pinch){pinch=null;const [first]=fingers.entries();drag=first?{id:first[0],x:first[1].x,yaw}:null;}
  else if(drag?.id===e.pointerId)drag=null;
 }
 function key(e){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-.30:.30);render();}
  else if(e.key==='+'||e.key==='='||e.key==='-'||e.key==='0'){e.preventDefault();setZoom(e.key==='0'?1:zoom+(e.key==='-'?-.16:.16));}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}
 }
 function lost(e){e.preventDefault();canvas.closest('.space')?.classList.remove('rendered');}
 canvas.tabIndex=0;canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('keydown',key);canvas.addEventListener('webglcontextlost',lost);
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(canvas);window.addEventListener('resize',resize);
 neutral();setState();resize();scheduleBlink();
 return {setState,setZoom,getZoom:()=>zoom,spin,react,getYaw:()=>yaw,destroy(){
  if(gone)return;gone=true;if(id)cancelAnimationFrame(id);clearTimeout(idleTimer);ro?.disconnect();window.removeEventListener('resize',resize);
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('keydown',key);canvas.removeEventListener('webglcontextlost',lost);
  diorama.dispose();plush.dispose();sphere.dispose();shadowG.dispose();tex.dispose();sm.dispose();materials.forEach(m=>m.dispose());curveGeos.forEach(g=>g.dispose());renderer.dispose();renderer.forceContextLoss();
 }};
}
window.IslandsPetModel={mount};
