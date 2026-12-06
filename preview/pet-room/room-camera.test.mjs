import * as T from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoom} from './room-diorama.mjs';
import {createInteriorCamera,frameInterior} from './room-camera.mjs';

test('floor, walls or ceiling cover the viewport at default and widest zoom',()=>{
 const scene=new T.Scene(),world=createRoom(scene);
 scene.updateMatrixWorld(true);
 const raycaster=new T.Raycaster();
 for(const aspect of [.70,.97,1.24,2.2])for(const zoom of [.9,1,1.65]){
  const camera=createInteriorCamera();frameInterior(camera,aspect,zoom);camera.updateMatrixWorld();
  for(const y of [-1,-.5,0,.5,1])for(const x of [-1,-.5,0,.5,1]){
   raycaster.setFromCamera(new T.Vector2(x,y),camera);
   assert(raycaster.intersectObjects(scene.children,true).length>0,`background visible ${aspect} ${zoom} ${x} ${y}`);
  }
 }
 world.dispose();
});

test('default mobile and desktop views leave space for head and feet while pet fills most of the height',()=>{
 for(const aspect of [.75,.97,1.24,2.2]){
  const camera=createInteriorCamera();frameInterior(camera,aspect,1);camera.updateMatrixWorld();
  const foot=new T.Vector3(.25,.10,2.26).project(camera);
  const crown=new T.Vector3(.25,3.68,1.96).project(camera);
  assert(foot.y>-.99&&crown.y<.95);
  assert(crown.y-foot.y>1.50);
  assert(Math.abs(foot.x)<.1&&Math.abs(crown.x)<.1);
 }
});
