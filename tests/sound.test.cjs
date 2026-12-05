'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../preview/sound.js'), 'utf8');
function setup(initial) {
 const events = {}, notes = [], settings = new Map(), timers = new Map();
 if(initial) settings.set('islands-sound-v1', initial);
 let timer = 0, clock = 0;
 const button = {setAttribute(k,v){this[k]=v;}};
 class AudioContext {
  constructor(){this.state='running';}
  get currentTime(){return clock;}
  createOscillator(){
   const osc={frequency:{},connect(node){return node;},start(t){notes.push({pitch:osc.frequency.value,time:t});},stop(t){osc.stopTime=t;}};
   return osc;
  }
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
 return {button,click,flush,notes,settings,events,audio:window.IslandsSound,advance:s=>clock+=s};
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
