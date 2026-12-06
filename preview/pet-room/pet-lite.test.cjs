'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
function setup(hasTouchPointers, hasContext=true){
 let next=0, timer=0, marks=[], signature=0, paths=0;
 const frame=new Map(), listeners=new Map(), events=new Map();
 const ctx={setTransform(){},clearRect(){marks=[];signature=0;paths=0;},beginPath(){},moveTo(x,y){signature+=x*y;},lineTo(x,y){signature+=x*y;},closePath(){},fill(){if(paths++<25)marks.push(this.fillStyle);},stroke(){}};
 const canvas={style:{},setAttribute(){},getContext(kind){assert.equal(kind,'2d');return hasContext?ctx:null;},getBoundingClientRect(){return {width:800,height:510};},addEventListener(k,f){listeners.set(k,f);},removeEventListener(k){listeners.delete(k);}};
 const window={PointerEvent:hasTouchPointers?function(){}:undefined,devicePixelRatio:3,addEventListener(k,f){events.set(k,f);},removeEventListener(k){events.delete(k);},requestAnimationFrame(fn){frame.set(++next,fn);return next;},cancelAnimationFrame(id){frame.delete(id);}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/pet-model.js','utf8'),{window,performance:{now:()=>timer}});
 return {canvas,window,listeners,frame,stamp:()=>[Math.round(signature),paths,marks.join()].join(';'),flush(ms=16){timer+=ms;for(const [id,f] of [...frame]){frame.delete(id);f(timer);}},events};
}
test('software model draws and rotates without WebGL or PointerEvent, zooms and rests between interactions',()=>{
 const s=setup(false), zooms=[];
 const view=s.window.IslandsPetLite.mount(s.canvas,{reducedMotion:true,onZoom:x=>zooms.push(x)});
 s.flush();const initial=s.stamp();assert.equal(s.canvas.width,680);assert.equal(s.frame.size,0);
 const emit=(name,touches)=>s.listeners.get(name)({type:name,touches,cancelable:true,preventDefault(){}});
 emit('touchstart',[{clientX:100,clientY:100}]);emit('touchmove',[{clientX:175,clientY:100}]);
 s.flush();assert.notEqual(s.stamp(),initial);
 emit('touchstart',[{clientX:100,clientY:100},{clientX:200,clientY:100}]);
 emit('touchmove',[{clientX:80,clientY:100},{clientX:220,clientY:100}]);
 s.flush();assert.deepEqual(zooms,[1.4]);
 const beforeGear=s.stamp();
 view.setState({scarf:{id:'scarf',color:'#685ec6'}});s.flush();assert.notEqual(s.stamp(),beforeGear);
 const beforeSpin=s.stamp();
 view.spin();s.flush();assert.notEqual(s.stamp(),beforeSpin);
 view.destroy();assert.equal(s.listeners.size,0);assert.equal(s.frame.size,0);assert.equal(s.events.size,0);
});
test('lite renderer leaves the static image alone if even Canvas 2D is unavailable',()=>{
 const s=setup(true,false);
 assert.equal(s.window.IslandsPetLite.mount(s.canvas),null);
});
