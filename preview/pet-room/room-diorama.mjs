import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Static decor is instanced by geometry/material. Only the changing furniture,
// cloth and lights have their own groups. No textures over the network.
export function createRoom(scene,{compact=false}={}){
 const room=new T.Group();scene.add(room);
 const cube=new T.BoxGeometry(1,1,1), soft=new RoundedBoxGeometry(1,1,1,1,.087);
 const sphere=new T.SphereGeometry(1,compact?12:18,compact?10:12);
 const disc=new T.CylinderGeometry(1,1,1,compact?32:44);
 const pot=new T.CylinderGeometry(1,.76,1,16);
 const diamond=new T.OctahedronGeometry(1);
 const geos=[cube,soft,sphere,disc,pot,diamond], mats=[], staticBatches=new Map();
 const glass=new T.MeshBasicMaterial({color:0xd9edf7});mats.push(glass);
 const lit=new T.MeshStandardMaterial({color:0xffe0a6,emissive:0xffb05a,emissiveIntensity:.44,roughness:.38});mats.push(lit);
 const material=(color,roughness=.87)=>{const m=new T.MeshStandardMaterial({color,roughness});mats.push(m);return m;};
 const c={
  plinth:material(0xc0849f), edge:material(0xe8b6b1), floor:material(0xb87056),
  board0:material(0xde9d70),board1:material(0xe4a579),board2:material(0xd68e67),board3:material(0xd99869),
  back:material(0xe8b5c0),side:material(0xd3a8c4),base:material(0xf6d3cc),trim:material(0xf8d6cd),
  walnut:material(0x8e544d), wood:material(0xbd775f), pink:material(0xcf8fa9),
  duvet:material(0x9e83c8), stripe:material(0xba9cde), cream:material(0xffe5d4),
  paper:material(0xf8d6bc), rose:material(0xda7897), green:material(0x5b8b70),
  sage:material(0x8bb589), leaf:material(0x6a9d76), blue:material(0x77a4c3), beige:material(0xe7b49f),
  burg:material(0xaa6085), silver:material(0xb9a2c8,.56), ink:material(0x5b4566),
  monitor:material(0x91accf,.42), peach:material(0xeaa783), soil:material(0x88604e)
 };
 const trans=new T.Object3D();
 function prop(parent,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  if(parent===room){
   const id=geo.id+':'+mat.id;
   if(!staticBatches.has(id))staticBatches.set(id,{geo,mat,poses:[]});
   trans.position.set(x,y,z);trans.scale.set(sx,sy,sz);trans.rotation.set(rx,ry,rz);trans.updateMatrix();
   staticBatches.get(id).poses.push(trans.matrix.clone());return;
  }
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.set(rx,ry,rz);parent.add(mesh);return mesh;
 }
 const group=(x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);room.add(o);return o;};
 const box=(parent,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>prop(parent,cube,mat,x,y,z,sx,sy,sz,rx,ry,rz);
 const round=(parent,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>prop(parent,soft,mat,x,y,z,sx,sy,sz,rx,ry,rz);
 const oval=(parent,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>prop(parent,sphere,mat,x,y,z,sx,sy,sz,rx,ry,rz);
 const cylinder=(parent,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>prop(parent,disc,mat,x,y,z,sx,sy,sz,rx,ry,rz);
 function cable(points,mat,radius=.021){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const geo=new T.TubeGeometry(path,24,radius,6,false);geos.push(geo);
  room.add(new T.Mesh(geo,mat));return path;
 }
 // The camera is inside: wood continues below the viewer and walls cover
 // the full image. Furniture still occupies its original editable positions.
 box(room,c.floor,0,-.026,2.15,16.7,.075,10.54);
 const boards=[c.board0,c.board1,c.board2,c.board3];
 for(let row=0;row<33;row++){
  const z=-2.934+row*.322;
  const rowCuts=row%2===0?[-8.36,-6.38,-4.54,-2.52,-.48,1.55,3.57,5.51,7.50,8.36]:[-8.36,-7.52,-5.57,-3.62,-1.62,.64,2.86,4.76,6.70,8.36];
  for(let i=1;i<rowCuts.length;i++){const a=rowCuts[i-1],b=rowCuts[i];box(room,boards[(row*11+i*13)%4],(a+b)/2,.014,z,b-a-.018,.021,.309);}
 }
 // Back wall, side walls and ceiling close the field in every orientation.
 box(room,c.back,0,3.44,-3.073,16.73,6.90,.151);
 box(room,c.side,-8.31,3.44,2.15,.152,6.90,10.55);
 box(room,c.side,8.31,3.44,2.15,.152,6.90,10.55);
 box(room,c.side,0,6.86,2.15,16.73,.12,10.55);
 for(const [m,y,t] of [[c.base,.10,.17],[c.trim,.212,.064]]){
  box(room,m,0,y,-2.971,16.73,t,.094);
  for(const sign of [-1,1])box(room,m,sign*8.21,y,2.15,.105,t,10.55);
 }
 // Extend the wall detail beyond the original arrangement for wide screens.
 for(const x of [-7.7,-6.5,-5.3,5.1,6.3,7.5])box(room,c.pink,x,.84,-2.986,.033,1.29,.017);
 box(room,c.pink,0,1.50,-2.991,16.70,.045,.044);
 // Window: painted sky, solid casements and an upholstered seat-like sill.
 const wx=-2.15,wy=2.24,wz=-2.934;
 round(room,c.pink,wx,wy,wz,2.12,1.87,.107);
 box(room,glass,wx,wy,wz+.07,1.94,1.69,.045);
 const skyBottom=material(0xb6c7e2),cloud=material(0xffeef4);
 box(room,skyBottom,wx,1.68,wz+.102,1.87,.45,.012);
 for(const [x,y,r] of [[-.42,.26,1],[.54,.43,.8],[-.61,-.32,.85],[.27,-.21,.64]]){
  oval(room,cloud,wx+x,wy+y,wz+.12,.235*r,.075*r,.019);
  oval(room,cloud,wx+x+.08,wy+y+.049,wz+.123,.117*r,.070*r,.014);
 }
 for(const dx of [-1,0,1])round(room,c.cream,wx+dx*.95,wy,wz+.14,.083,1.77,.087);
 for(const dy of [-1,0,1])round(room,c.cream,wx,wy+dy*.83,wz+.14,1.98,.078,.088);
 round(room,c.trim,wx,1.342,wz+.245,2.239,.102,.366);
 round(room,c.walnut,wx,3.254,wz+.262,2.57,.062,.081);
 for(const dx of [-1,1])oval(room,c.peach,wx+dx*1.277,3.25,wz+.276,.064,.064,.066);
 // Curtain cloth built from a mesh grid: gathered top, swept tieback and folds.
 const clothMat=material(0xba82a8),tieMat=material(0xffd4c1);
 clothMat.side=T.DoubleSide;
 const cloth={};const curtains=group(wx,3.205,wz+.275);
 function clothMesh(side,open,h){
  const coords=[],index=[],cols=27,rows=19;
  for(let j=0;j<=rows;j++){
   const t=j/rows;
   const gather=Math.exp(-((t-.61)**2)/.021)*(open?.27:.18);
   const span=.90-gather+(open?.064:.167)*t*t;
   const shift=gather*.78+.086*t;
   for(let i=0;i<=cols;i++){
    const u=i/cols;
    const x=side*(.16+u*span+shift);
    const y=-t*h+(t**5)*(.025*Math.cos(u*14*Math.PI)+.014*Math.sin(u*21));
    const z=.065+.066*Math.cos(u*Math.PI*10+t*.4)+.025*Math.sin(t*3);
    coords.push(x,y,z);
    if(i<cols&&j<rows){const k=j*(cols+1)+i;index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(index);g.computeVertexNormals();geos.push(g);return g;
 }
 for(let k=1;k<=5;k++){
  const drape=new T.Group();curtains.add(drape);cloth[k]=drape;
  const length=[1.71,1.90,1.55,1.79,2.0][k-1];
  for(const sign of [-1,1]){
   drape.add(new T.Mesh(clothMesh(sign,k!==4,length),clothMat));
   const tieX=sign*(k===4?.72:.8),ty=-.61*length;
   round(drape,tieMat,tieX,ty,.104,.48,.049,.085,0,0,sign*.07);
   oval(drape,tieMat,tieX-sign*.18,ty-.086,.15,.061,.096,.051,0,0,-sign*.24);
   for(let i=0;i<4;i++)cylinder(drape,tieMat,sign*(.31+.217*i),.008,.088,.036,.09,.036);
  }
 }
 // Bed: turned posts, headboard, split pillow flanges, blanket seams and blanket roll.
 const bx=-2.58,bz=-.77;
 for(const x of [-.81,.81])for(const z of [-1.31,1.32]){
  round(room,c.walnut,bx+x,.26,bz+z,.143,.536,.147);
  if(z<0){round(room,c.walnut,bx+x,.79,bz+z,.13,.577,.137);oval(room,c.wood,bx+x,1.102,bz+z,.090,.094,.09);}
 }
 round(room,c.wood,bx,.46,bz,1.76,.315,2.84);
 round(room,c.pink,bx,.82,bz-1.331,1.68,.56,.206);
 round(room,c.cream,bx,.66,bz,1.65,.265,2.73);
 for(const x of [-.405,.405]){
  round(room,c.cream,bx+x,.845,bz-.856,.732,.21,.59,0,0,x*.17);
  round(room,c.paper,bx+x,.844,bz-.70,.655,.152,.325,0,0,x*.17);
 }
 round(room,c.duvet,bx,.84,bz+.36,1.73,.24,1.66,.012,0,.025);
 round(room,c.stripe,bx,.897,bz-.315,1.735,.141,.291,.025,0,.025);
 round(room,c.stripe,bx,.756,bz+1.118,1.723,.293,.267,.09,0,0);
 round(room,c.duvet,bx+.806,.70,bz+.339,.213,.287,1.54,0,0,-.14);
 for(let i=0;i<7;i++)round(room,c.stripe,bx-.65+i*.217,.959,bz+.42,.035,.014,.83);
 oval(room,c.rose,bx+.31,1.024,bz-.63,.226,.071,.175,0,.4,.08);
 oval(room,c.rose,bx+.464,1.02,bz-.60,.142,.075,.127,0,.4,-.12);
 // Small gallery/shelving wall, books in two stacks and a trailing plant.
 for(const [x,y,w] of [[-.25,2.65,1.32],[.03,2.00,1.70],[-.19,1.32,1.29]]){
  round(room,c.wood,x,y,-2.71,w,.076,.46);
  for(const sign of [-1,1])box(room,c.walnut,x+sign*w*.39,y-.16,-2.82,.063,.293,.224);
 }
 const bookColors=[c.burg,c.rose,c.blue,c.sage,c.stripe,c.peach,c.cream];
 function books(cx,y,z,count,pick=0){
  for(let j=0;j<count;j++){
   const w=.104+(j%3)*.028,h=.29+(j%3)*.081;
   round(room,bookColors[(j+pick)%bookColors.length],cx+j*.132,y+h*.5,z,w,h,.24,0,0,j===count-1?-.10:0);
   box(room,c.paper,cx+j*.132,y+h*.23,z+.124,w*.73,.033,.012);
  }
 }
 books(-.65,2.695,-2.68,5);books(-.64,1.363,-2.65,7,2);
 for(let j=0;j<3;j++)round(room,bookColors[2+j],.47,2.08+j*.071,-2.66,.36-j*.05,.055,.254,0,.12*j,0);
 function plantTiny(x,y,z,colors=[c.beige,c.sage,c.green],scale=1,parent=room){
  const [ceramic,leaves,stems]=colors;
  prop(parent,pot,ceramic,x,y+.11*scale,z,.15*scale,.22*scale,.145*scale);
  cylinder(parent,c.soil,x,y+.222*scale,z,.125*scale,.019*scale,.124*scale);
  for(let j=0;j<6;j++){
   const a=j*2.39;
   oval(parent,j%2?leaves:stems,x+Math.cos(a)*.083*scale,y+(.31+(j%3)*.054)*scale,z+Math.sin(a)*.084*scale,.075*scale,(.13+(j%3)*.027)*scale,.072*scale,Math.sin(a)*.36,0,Math.cos(a)*.46);
  }
 }
 plantTiny(.20,2.697,-2.68);plantTiny(-.40,2.05,-2.69,[c.rose,c.sage,c.green],.83);
 // Bookcase, chunky stool and working doll-sized desk.
 const dx=2.10,dz=-2.27;
 const deskWood=material(0xbe7c69),deskTrim=material(0xe7bba9);
 const deskGroup=group(dx,0,dz);
 for(const x of [-.67,.67])for(const z of [-.28,.28])round(deskGroup,deskWood,x,.49,z,.124,.974,.12,0,0,x*.10);
 round(deskGroup,deskWood,0,.96,0,1.66,.145,.94);
 round(deskGroup,deskTrim,.452,.786,.13,.59,.23,.61);
 oval(deskGroup,c.walnut,.454,.784,.462,.048,.039,.031);
 const laptop=new T.Group();laptop.position.set(-.19,1.052,-.083);laptop.rotation.y=.04;deskGroup.add(laptop);
 round(laptop,c.silver,0,.017,0,.64,.046,.449);
 round(laptop,c.ink,0,.044,-.048,.555,.013,.207);
 for(let j=0;j<4;j++)box(laptop,c.silver,0,.054,-.112+j*.047,.477,.006,.011);
 const laptopLid=new T.Group();laptopLid.position.set(0,.028,-.200);laptopLid.rotation.x=-.15;laptop.add(laptopLid);
 round(laptopLid,c.silver,0,.196,0,.645,.417,.055);
 round(laptopLid,c.ink,0,.201,.031,.588,.361,.021);
 box(laptopLid,c.monitor,0,.206,.044,.551,.316,.015);
 round(laptopLid,c.cream,-.12,.218,.052,.23,.025,.004);
 round(laptopLid,c.cream,-.063,.167,.053,.347,.017,.005);
 const deskExtras=new T.Group();deskGroup.add(deskExtras);
 round(deskExtras,c.paper,-.37,1.058,.065,.414,.038,.30,0,.24,0);
 round(deskExtras,c.rose,-.389,1.078,.072,.328,.017,.243,0,.24,0);
 prop(deskGroup,pot,c.burg,.48,1.104,-.21,.072,.14,.07);
 for(let j=0;j<3;j++)box(deskGroup,[c.rose,c.stripe,c.sage][j],.44+j*.035,1.212,-.21,.015,.241,.016,0,0,-.12+j*.09);
 const lampMat=material(0xc085a7,.51);
 const lamp=new T.Group();deskGroup.add(lamp);
 cylinder(lamp,deskTrim,.56,1.064,.204,.109,.046,.107);
 cylinder(lamp,deskTrim,.56,1.223,.204,.027,.303,.027);
 prop(lamp,pot,lampMat,.56,1.411,.204,.132,.185,.132,0,0,Math.PI);
 oval(lamp,lit,.56,1.335,.204,.067,.039,.067);
 for(const x of [-.26,.26])for(const z of [-.17,.17])round(room,c.walnut,dx-.20+x*.75,.198,dz+.73+z,.071,.385,.071,0,0,x*.215);
 round(room,c.burg,dx-.20,.425,dz+.732,.66,.16,.49);
 round(room,c.pink,dx-.20,.55,dz+.891,.66,.234,.115);
 const sx=3.51,sz=-2.57;
 round(room,c.wood,sx,.925,sz-.173,.826,1.812,.13);
 for(const sign of [-1,1])round(room,c.wood,sx+sign*.391,.921,sz,.101,1.833,.48);
 for(const y of [.095,.63,1.154,1.767])round(room,c.wood,sx,y,sz,.86,.10,.516);
 books(sx-.283,.706,sz,5,3);
 for(let j=0;j<3;j++)round(room,bookColors[j],sx+.11,.192+j*.085,sz,.38,.07,.31);
 plantTiny(sx,1.824,sz,[c.rose,c.sage,c.green],.85);
 // Cast a miniature glowing string with dropped diamonds, not a bright HUD effect.
 const wire=cable([[-3.78,3.34,-2.84],[-2.61,3.15,-2.84],[-1.49,3.44,-2.84],[-.21,3.08,-2.85],[1.05,3.39,-2.85],[2.24,3.03,-2.85],[3.81,3.34,-2.85]],c.walnut,.017);
 for(let i=0;i<=19;i++){
  const p=wire.getPoint(i/19);
  box(room,c.walnut,p.x,p.y-.035,p.z,.021,.070,.021);
  prop(room,diamond,lit,p.x,p.y-.097,p.z,.039,.063,.039,0,Math.PI/4,0);
 }
 // Framed pastel art and a little night lantern reward.
 round(room,c.wood,2.04,2.45,-2.929,1.23,.79,.095);
 round(room,c.cream,2.04,2.45,-2.866,1.10,.66,.036);
 const orb=material(0xe492a6);
 oval(room,orb,1.90,2.55,-2.837,.163,.159,.021);
 round(room,c.duvet,2.085,2.33,-2.823,.74,.126,.029,0,0,-.12);
 round(room,c.stripe,2.16,2.36,-2.81,.64,.097,.025,0,0,.18);
 const lantern=group(-.28,2.77,-2.50);
 round(lantern,c.walnut,0,.02,0,.255,.053,.242);
 round(lantern,lit,0,.18,0,.201,.278,.191);
 for(const x of [-.104,.104])for(const z of [-.099,.099])box(lantern,c.walnut,x,.182,z,.026,.302,.026);
 round(lantern,c.walnut,0,.33,0,.246,.057,.243);
 const starWindow=group(wx,wy,wz+.127);const starlight=material(0xffefc3);
 for(const [x,y] of [[-.62,.47],[.54,.18],[.37,.63],[-.49,-.06],[-.18,.32]])prop(starWindow,diamond,starlight,x,y,0,.033,.064,.017,0,0,.4);
 // Woven floor rug with genuinely different shape patterns and a coordinated pot.
 const rugBase=material(0x9e7caf),rugEdge=material(0xdeadc4),rugPattern=material(0xe9c6cd);
 const rug=group(.72,.027,1.25);
 cylinder(rug,rugEdge,0,.009,0,1.68,.037,1.16);
 cylinder(rug,rugBase,0,.028,0,1.588,.021,1.079);
 const rugDots=new T.Group();rug.add(rugDots);
 const rugShapes=new T.Group();rug.add(rugShapes);
 for(let j=0;j<25;j++){
  const a=j*Math.PI*2/25;
  oval(rugDots,rugPattern,Math.cos(a)*1.47,.045,Math.sin(a)*.985,.035,.006,.036);
 }
 for(const [x,z,k] of [[-.80,-.06,-.14],[-.61,.34,.11],[.56,-.49,.48],[.95,.21,.7],[-.90,-.54,-.7]]){
  prop(rugShapes,diamond,rugPattern,x,.048,z,.112,.010,.069,0,k,0);
 }
 const plantMat=material(0xd89faf),foliage=material(0x8caa79),foliageDark=material(0x658d72);
 const plantGroup=group(3.22,0,.10);
 plantTiny(0,0,0,[plantMat,foliage,foliageDark],1.68,plantGroup);
 const plantFlowers=new T.Group();plantGroup.add(plantFlowers);
 for(const [x,y,z] of [[-.093,.695,.07],[.118,.645,.01],[.051,.741,-.07]]){
  oval(plantFlowers,c.rose,x,y,z,.069,.057,.07);oval(plantFlowers,c.paper,x,y+.045,z,.032,.021,.03);
 }
 // Front side table stays away from the pet's screen-space silhouette.
 const tx=-1.81,tz=1.43;
 for(const [x,z] of [[-.28,.18],[.28,.18],[0,-.31]])round(room,c.walnut,tx+x,.254,tz+z,.09,.49,.09,0,0,-x*.29);
 cylinder(room,c.wood,tx,.535,tz,.479,.115,.440);
 cylinder(room,c.pink,tx,.595,tz,.435,.022,.399);
 round(room,c.duvet,tx-.18,.637,tz+.087,.25,.075,.186,0,-.35,0);
 round(room,c.cream,tx-.18,.666,tz+.087,.238,.022,.173,0,-.35,0);
 cylinder(room,c.cream,tx+.16,.635,tz-.03,.118,.054,.118);
 prop(room,pot,c.burg,tx+.16,.728,tz-.03,.073,.161,.074);
 cylinder(room,c.walnut,tx+.16,.811,tz-.03,.061,.012,.061);
 for(const {geo,mat,poses} of staticBatches.values()){
  const mesh=new T.InstancedMesh(geo,mat,poses.length);poses.forEach((pose,i)=>mesh.setMatrixAt(i,pose));mesh.instanceMatrix.needsUpdate=true;
  room.add(mesh);
 }
 const id=(v,key)=>v===key?1:typeof v==='string'&&v.startsWith(key+'-')?Math.max(1,Math.min(5,Number(v.slice(key.length+1))||1)):1;
 const pal={
  curtain:[[0xde987e,0xffd4bc],[0x7cbaa3,0xddf3dc],[0xaa81bd,0xf8d7ef],[0xd6aa61,0xffe8b3],[0x799ece,0xe7def7]],
  desk:[[0xbe7c69,0xf2c3a9],[0xd092a9,0xf6c7d1],[0x8c8cc6,0xe6d1eb],[0x8caa8f,0xe8dfb1],[0xae7eb4,0xe6b2d4]],
  rug:[[0xb392ca,0xe3b7d3,0xf7d7d5],[0x79a9b7,0xb2ded9,0xe4f2db],[0xe7a1ac,0xf7c9c6,0xffebd5],[0x9698d3,0xc6c4ee,0xf3d2f2],[0xb09abd,0xffdcb1,0xfae3d1]],
  plant:[[0xd89faf,0x8caa79,0x658d72],[0xb99bd3,0x73a48b,0x53866d],[0xdfba85,0x9fbd76,0x6c895e],[0x87b5cd,0x8ebc8e,0x5c9b79],[0xd28da6,0x9db988,0x73946c]]
 };
 function setState(s){
  const cv=id(s.curtain,'curtain'),dv=id(s.desk,'desk'),rv=id(s.rug,'rug'),pv=id(s.plant,'plant');
  for(let k=1;k<=5;k++)cloth[k].visible=k===cv;
  clothMat.color.setHex(pal.curtain[cv-1][0]);tieMat.color.setHex(pal.curtain[cv-1][1]);
  deskWood.color.setHex(pal.desk[dv-1][0]);deskTrim.color.setHex(pal.desk[dv-1][1]);lampMat.color.setHex(pal.desk[dv-1][0]);
  laptop.visible=dv===2;deskExtras.visible=!laptop.visible;lamp.visible=dv!==3;lamp.scale.y=dv===5?1.11:1;lamp.position.y=dv===5?-.12:0;
  rugBase.color.setHex(pal.rug[rv-1][0]);rugEdge.color.setHex(pal.rug[rv-1][1]);rugPattern.color.setHex(pal.rug[rv-1][2]);
  rugDots.visible=rv!==3;rugShapes.visible=rv!==1; rug.scale.set(rv===4?.9:1,1,rv===2?1.08:1);
  plantMat.color.setHex(pal.plant[pv-1][0]);foliage.color.setHex(pal.plant[pv-1][1]);foliageDark.color.setHex(pal.plant[pv-1][2]);
  plantFlowers.visible=pv===3||pv===5;plantGroup.scale.setScalar(pv===4?.83:pv===5?1.13:1);
  const roomReward=String(s.room??'');lantern.visible=roomReward.startsWith('lantern');starWindow.visible=roomReward.startsWith('starroom');
  const dark=s.theme==='night';glass.color.setHex(dark?0x555b8e:0xd9edf7);skyBottom.color.setHex(dark?0x7776a6:0xb6c7e2);
  cloud.color.setHex(dark?0x9a93bd:0xffeef4);starlight.emissive.setHex(dark?0xf1c486:0x000000);starlight.emissiveIntensity=dark?.78:0;
  lit.emissiveIntensity=dark?1.36:.44;
  if(lantern.visible)lantern.scale.setScalar(id(roomReward,'lantern')===4?1.22:1);
 }
 return {setState,dispose(){room.removeFromParent();mats.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());}};
}
