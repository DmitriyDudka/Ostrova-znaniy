import * as T from 'three';

// Seamless short-pile fibers; two shared, local textures replace thousands of
// meshes. No image service, CDN or per-frame work.
export function buildPlushPixels(size=256){
 const n=size*size, field=new Float32Array(n), ink=new Uint8Array(n*4), relief=new Uint8Array(n*4);
 let seed=8247941;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<n;i++)field[i]=(random()-.5)*.15;
 for(let j=0;j<size*size*.095;j++){
  let x=random()*size,y=random()*size;
  const len=2+Math.round(random()*size*.013), slant=(random()-.26)*.58, opacity=(.16+random()*.24)*(random()<.21?-1:1);
  for(let k=0;k<len;k++){
   const ix=Math.floor(x),iy=Math.floor(y),f=x-ix,weight=opacity*Math.sin(Math.PI*(k+1)/(len+1));
   const row=((iy%size+size)%size)*size;
   field[row+(ix%size+size)%size]+=weight*(1-f);
   field[row+((ix+1)%size+size)%size]+=weight*f;
   x+=slant+.12*Math.sin(k*.8);y+=.89;
  }
 }
 for(let i=0;i<n;i++){
  const x=i%size, y=Math.floor(i/size);
  const tuft=.033*Math.cos(2*Math.PI*(x*11+y*4)/size)*Math.sin(2*Math.PI*y*13/size);
  const tone=Math.max(185,Math.min(255,242+76*(field[i]+tuft)));
  const depth=Math.max(10,Math.min(244,116+158*(field[i]+tuft)));
  const a=i*4;
  ink[a]=tone;ink[a+1]=tone;ink[a+2]=Math.max(0,tone-3);ink[a+3]=255;
  relief[a]=depth;relief[a+1]=depth;relief[a+2]=depth;relief[a+3]=255;
 }
 return {ink,relief};
}
export function createPlush(compact=false){
 const size=compact?256:512,{ink,relief}=buildPlushPixels(size);
 function texture(data,isColor){
  const t=new T.DataTexture(data,size,size);
  t.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;t.needsUpdate=true;
  return t;
 }
 const map=texture(ink,true),bumpMap=texture(relief,false);
 return {
  make(color,bumpScale=.020,rich=false){return new T.MeshPhysicalMaterial({
   color,map,bumpMap,bumpScale,roughness:.96,metalness:0,
   sheen:rich?.43:.28,sheenColor:new T.Color(color).lerp(new T.Color(0xffe5c1),.42),sheenRoughness:.9,
   envMapIntensity:.22
  });},
  dispose(){map.dispose();bumpMap.dispose();}
 };
}
