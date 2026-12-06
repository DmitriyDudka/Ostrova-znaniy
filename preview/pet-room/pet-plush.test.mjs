import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildPlushPixels,createPlush} from './pet-plush.mjs';
test('plush fibers are deterministic, varied, opaque, and bounded on compact devices',()=>{
 const a=buildPlushPixels(128),b=buildPlushPixels(128);
 assert.deepEqual(a,b);
 assert.equal(a.ink.length,128*128*4);
 const tones=new Set(),heights=new Set();
 for(let i=0;i<a.ink.length;i+=4){
  assert.equal(a.ink[i+3],255);assert.equal(a.relief[i+3],255);
  tones.add(a.ink[i]);heights.add(a.relief[i]);
 }
 assert(tones.size>20&&heights.size>45);
});
test('compact fur reuses the two filtered textures across cloth materials',()=>{
 const plush=createPlush(true),head=plush.make(0xc79768,.024,true),paw=plush.make(0x81543b,.016);
 assert.equal(head.map,paw.map);assert.equal(head.bumpMap,paw.bumpMap);
 assert.notEqual(head.map,head.bumpMap);
 assert.equal(head.map.image.width,256);
 assert.equal(head.map.generateMipmaps,true);
 assert(head.sheen>paw.sheen);
 let disposed=0;head.map.addEventListener('dispose',()=>disposed++);head.bumpMap.addEventListener('dispose',()=>disposed++);
 plush.dispose();assert.equal(disposed,2);
 head.dispose();paw.dispose();
});
