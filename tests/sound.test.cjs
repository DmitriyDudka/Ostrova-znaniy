'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../preview/sound.js'), 'utf8');
function setup(initial, startSuspended = false, options = {}) {
 const events = {}, notes = [], stops = [], settings = new Map(), timers = new Map();
 if(initial) settings.set('islands-sound-v1', initial);
 let timer = 0, clock = 0, activated = false, resumes = 0;
 const pendingResumes = [];
 const button = {setAttribute(k,v){this[k]=v;}};
 class AudioContext {
  constructor(){this.state=startSuspended?'suspended':'running';this.sampleRate=48000;}
  resume(){
   resumes++;
   if(startSuspended==='strict'){
    if(!activated)return Promise.reject(new Error('No transient user activation'));
    return new Promise(resolve=>pendingResumes.push(()=>{this.state='running';resolve();}));
   }
   this.state='running';return Promise.resolve();
  }
  get currentTime(){return clock;}
  createOscillator(){
   const pitchChanges=[];
   const frequency={setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v,t){pitchChanges.push({v,t});}};
   const osc={frequency,connect(node){return node;},start(t){notes.push({pitch:frequency.value,time:t,type:osc.type,pitchChanges});},stop(t){stops.push(t);}};
   return osc;
  }
  createBufferSource(){return {connect(node){return node;},start(t){notes.push({type:'pcm',time:t,buffer:this.buffer});},stop(t){stops.push(t);}};}
  createBuffer(_channels,length,rate){const f=new Float32Array(length);return {duration:length/rate,getChannelData(){return f;}};}
  createBiquadFilter(){return {frequency:{},Q:{},connect(node){return node;}};}
  createGain(){return {connect(){return this;},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}}};}
 }
 const window = {AudioContext,location:{origin:'https://islands.test'},addEventListener(n,f){events[n]=f;}};
 const document = {body:{dataset:options.room?{roomMode:'preview'}:{}},currentScript:options.script?{src:options.script}:null,querySelectorAll(){return [button];},addEventListener(n,f){events[n]=f;}};
 vm.runInNewContext(source,{window,document,URL,fetch:options.fetch,localStorage:{getItem:k=>settings.get(k),setItem:(k,v)=>settings.set(k,v)},setTimeout(fn){timers.set(++timer,fn);return timer;},clearTimeout(id){timers.delete(id);}});
 function click(kind, options={}) {
  const target={disabled:options.disabled,getAttribute(){return null;},matches(s){return kind==='switch'?s==='[data-island-sound]':kind==='answer'&&s.includes('[data-answer]');}};
  activated = options.isTrusted!==false;
  events.click({isTrusted:activated,target:{closest:()=>target}});
  activated = false;
 }
 function flush(){for(const [id,f] of timers){timers.delete(id);f();}}
 return {button,click,flush,notes,stops,settings,events,audio:window.IslandsSound,advance:s=>clock+=s, resumeCount:()=>resumes, releaseAudio:()=>pendingResumes.splice(0).forEach(fn=>fn())};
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

function peak(data){let n=0;for(const value of data)n=Math.max(n,Math.abs(value));return n;}
test('all seven pet reactions are distinct, audible PCM clips with headroom, not ordinary taps', () => {
 const x=setup();
 const clips=new Set();
 for (const kind of ['feed','play','pat','wave','tickle','nap','dance']) {
   x.audio.play(kind);
   const note=x.notes.at(-1),data=note.buffer.getChannelData(0);
   assert.equal(note.type,'pcm',kind);
   assert(note.buffer.duration>=.4 && note.buffer.duration<=.9,kind);
   assert(peak(data)>.11 && peak(data)<.24,kind);
   assert.equal(data[0],0,kind);assert.equal(data.at(-1),0,kind);
   assert(data.every(Number.isFinite),kind);
   clips.add(Buffer.from(data.buffer).toString('base64'));
   x.advance(1);
 }
 assert.equal(clips.size,7);
 x.audio.play('unlock');assert.deepEqual(x.notes.slice(7).map(n=>n.pitch),[587,880,1175,1568]);
 x.advance(1);x.audio.play('equip');assert.deepEqual(x.notes.slice(11).map(n=>n.pitch),[660,990]);
});
test('giggle alternates distinct audible syllables and quiet gaps', () => {
 const x=setup();x.audio.play('play');
 const data=x.notes[0].buffer.getChannelData(0);
 const slice=(a,b)=>data.subarray(Math.round(a*24000),Math.round(b*24000));
 for(const [l,r] of [[.057,.081],[.234,.260],[.392,.423],[.548,.577]])assert(peak(slice(l,r))>.09);
 for(const [l,r] of [[.182,.195],[.350,.369],[.489,.503]])assert(peak(slice(l,r))<.025);
});
test('optional fruit ID changes feed sound without network', () => {
 const x=setup();x.audio.play('feed','apple');x.advance(1);x.audio.play('feed','banana');
 assert.notDeepEqual(x.notes[0].buffer.getChannelData(0),x.notes[1].buffer.getChannelData(0));
});
test('pet cues override pending tap and stop cleanly when muted', () => {
 const x=setup();
 x.click('tap');x.audio.play('play');x.flush();
 assert.equal(x.notes.length,1);
 x.advance(.06);x.click('switch');
 assert(Math.abs(x.stops.at(-1)-.085)<.00001);
 x.audio.play('pat');x.click('tap');x.flush();
 assert.equal(x.notes.length,1);
});
test('only the trusted event resumes audio, and the pending reaction wins on iOS-style delayed unlock', async () => {
 const x=setup(null,'strict');
 x.click('tap');
 // This handler models work done after transient activation on a new browser task.
 await Promise.resolve();
 x.audio.play('play');
 await Promise.resolve();
 assert.equal(x.resumeCount(),1);
 assert.equal(x.notes.length,0);
 x.releaseAudio();await new Promise(setImmediate);
 x.flush();
 assert.equal(x.notes.length,1);assert.equal(x.notes[0].type,'pcm');
});
test('mute while Safari is still resuming drops the pending sound', async () => {
 const x=setup(null,'strict');x.click('tap');x.audio.play('play');x.click('switch');
 x.releaseAudio();await new Promise(setImmediate);
 x.flush();assert.equal(x.notes.length,0);
});
function wavFixture(pitch, length=.30){
 const rate=24000, frames=Math.round(length*rate), b=Buffer.alloc(44+frames*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);
 b.write('data',36);b.writeUInt32LE(frames*2,40);
 for(let i=0;i<frames;i++) b.writeInt16LE(Math.round(20000*Math.sin(i*pitch/rate*2*Math.PI)),44+i*2);
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
}
test('pet room starts local recording preload without audio activation and plays synced samples on first tap', async () => {
 const requested=[];
 const x=setup(null,'strict',{room:true,script:'https://islands.test/shared/sound-v21.js',fetch:async url=>{
  requested.push(url.href);
  return {ok:true,arrayBuffer:async()=>wavFixture(url.href.includes('bite')?450:620)};
 }});
 await new Promise(setImmediate);
 assert.deepEqual(requested,['https://islands.test/shared/audio/plusha-bite.wav','https://islands.test/shared/audio/plusha-giggle.wav']);
 assert.equal(x.resumeCount(),0);
 x.click('tap');x.audio.play('play');x.releaseAudio();await new Promise(setImmediate);
 const clip=x.notes[0].buffer;
 assert.equal(clip.duration,.30);assert.equal(x.notes.length,1);
 const clipSamples=clip.getChannelData(0);
 assert(peak(clipSamples)>.40 && peak(clipSamples)<.44);assert.equal(clipSamples.at(-1),0);
 x.advance(1);x.audio.play('tickle');assert.equal(x.notes.at(-1).buffer,clip);
 x.advance(1);x.audio.play('feed');assert.notEqual(x.notes.at(-1).buffer,clip);assert.equal(x.notes.at(-1).buffer.duration,.30);
});
test('non-room and cross-origin scripts do not preload; bad/missing WAV falls back', async () => {
 let count=0;
 const fetch=async url=>{count++;return {ok:!url.href.includes('bite'),arrayBuffer:async()=>new ArrayBuffer(40)};};
 setup(null,false,{script:'https://islands.test/preview/sound.js',fetch});
 setup(null,false,{room:true,script:'https://outside.test/preview/sound.js',fetch});
 const x=setup(null,false,{room:true,script:'https://islands.test/preview/sound.js',fetch});
 await new Promise(setImmediate);
 assert.equal(count,2);
 x.audio.play('feed');assert.equal(x.notes.at(-1).buffer.duration,.66);
 x.advance(1);x.audio.play('play');assert.equal(x.notes.at(-1).buffer.duration,.69);
});
