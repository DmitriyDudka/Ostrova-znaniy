'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../preview/sound.js'), 'utf8');
function setup(initial, startSuspended = false) {
 const events = {}, notes = [], stops = [], settings = new Map(), timers = new Map();
 if(initial) settings.set('islands-sound-v1', initial);
 let timer = 0, clock = 0;
 const button = {setAttribute(k,v){this[k]=v;}};
 class AudioContext {
  constructor(){this.state=startSuspended?'suspended':'running';this.sampleRate=48000;}
  async resume(){this.state='running';}
  get currentTime(){return clock;}
  createOscillator(){
   const pitchChanges=[];
   const frequency={setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v,t){pitchChanges.push({v,t});}};
   const osc={frequency,connect(node){return node;},start(t){notes.push({pitch:frequency.value,time:t,type:osc.type,pitchChanges});},stop(t){stops.push(t);}};
   return osc;
  }
  createBufferSource(){return {connect(node){return node;},start(t){notes.push({type:'noise',time:t});},stop(t){stops.push(t);}};}
  createBuffer(_channels,length){const f=new Float32Array(length);return {getChannelData(){return f;}};}
  createBiquadFilter(){return {frequency:{},Q:{},connect(node){return node;}};}
  createGain(){return {connect(){return this;},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}}};}
 }
 const window = {AudioContext,addEventListener(n,f){events[n]=f;}};
 const document = {querySelectorAll(){return [button];},addEventListener(n,f){events[n]=f;}};
 vm.runInNewContext(source,{window,document,localStorage:{getItem:k=>settings.get(k),setItem:(k,v)=>settings.set(k,v)},setTimeout(fn){timers.set(++timer,fn);return timer;},clearTimeout(id){timers.delete(id);}});
 function click(kind, options={}) {
  const target={disabled:options.disabled,getAttribute(){return null;},matches(s){return kind==='switch'?s==='[data-island-sound]':kind==='answer'&&s.includes('[data-answer]');}};
  events.click({isTrusted:options.isTrusted!==false,target:{closest:()=>target}});
 }
 function flush(){for(const [id,f] of timers){timers.delete(id);f();}}
 return {button,click,flush,notes,stops,settings,events,audio:window.IslandsSound,advance:s=>clock+=s};
}
test('interactive clicks are short; disabled and synthetic clicks stay silent',()=>{
 const x=setup();x.click('tap',{disabled:true});x.click('tap',{isTrusted:false});x.flush();assert.equal(x.notes.length,0);
 x.click('tap');x.flush();assert.equal(x.notes.length,1);
});
test('correct and incorrect answers have different cues without a double tap',()=>{
 const x=setup();x.click('answer');x.audio.play('answer');x.flush();assert.deepEqual(x.notes.map(n=>n.pitch),[587,784]);
 x.advance(1);x.click('answer');x.audio.play('retry');x.flush();assert.deepEqual(x.notes.slice(2).map(n=>n.pitch),[440,523]);
});
test('finish plays a celebration or a clearly distinct upward encouragement cue',()=>{
 const x=setup();x.click('next');x.audio.play('win');x.flush();assert.deepEqual(x.notes.map(n=>n.pitch),[523,659,784,1047]);
 x.advance(1);x.click('next');x.audio.play('encourage');x.flush();assert.deepEqual(x.notes.slice(4).map(n=>n.pitch),[392,523,587]);
 assert.equal(x.notes.length,7);
});
test('clicks during the result do not cover the melody',()=>{
 const x=setup();x.audio.play('win');x.click('tap');x.flush();assert.equal(x.notes.length,4);
 x.advance(1);x.click('tap');x.flush();assert.equal(x.notes.length,5);
});
test('mute is persisted and synchronizes across tabs',()=>{
 const x=setup('off');x.audio.play('win');assert.equal(x.notes.length,0);assert.equal(x.button['aria-pressed'],'false');
 x.click('switch');assert.equal(x.settings.get('islands-sound-v1'),'on');assert.equal(x.notes.length,1);
 x.events.storage({key:'islands-sound-v1',newValue:'off'});x.audio.play('encourage');assert.equal(x.notes.length,1);assert.equal(x.button['aria-pressed'],'false');
});
test('each pet action has its own timbre, timed movement and envelope', () => {
 const x=setup();
 x.audio.play('feed');
 assert.deepEqual(x.notes.map(n=>n.type),['noise','noise','triangle']);
 assert(x.notes[2].time>.27);
 x.advance(1);x.audio.play('play');
 const laughs=x.notes.slice(3);
 assert.equal(laughs.length,3);
 assert(laughs.every(n=>n.type==='triangle' && n.pitchChanges[0].v>n.pitch && n.pitchChanges[1].v<n.pitchChanges[0].v));
 x.advance(1);x.audio.play('pat');
 const sigh=x.notes.slice(6);
 assert.equal(sigh.length,2);
 assert(sigh.every(n=>n.pitch<200 && n.pitchChanges[1].v<150));
 x.advance(1);x.audio.play('unlock');
 assert.deepEqual(x.notes.slice(8).map(n=>n.pitch),[587,880,1175,1568]);
 x.advance(1);x.audio.play('equip');
 assert.deepEqual(x.notes.slice(12).map(n=>n.pitch),[660,990]);
});
test('pet cues override the pending tap and stop cleanly when muted', () => {
 const x=setup();
 x.click('tap');x.audio.play('play');x.flush();
 assert.equal(x.notes.length,3);
 x.advance(.06);x.click('switch');
 assert(x.stops.slice(-3).every(t=>Math.abs(t-.085)<.00001));
 x.audio.play('pat');
 assert.equal(x.notes.length,3);
});
test('gesture can resume audio before scheduling a pet sound', async () => {
 const x=setup(null,true);
 x.click('tap');x.audio.play('play');
 await Promise.resolve();
 x.flush();
 assert.equal(x.notes.length,3);
});
