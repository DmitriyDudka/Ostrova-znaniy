'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const KEY='islands-plusha-room-v1',OLD='islands-preview-study-v1';
function boot(map=new Map()){
 const listeners={},nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',dataset:{},setAttribute(){},focus(){}});return nodes.get(k);};
 const window={};const d={documentElement:node('document'),querySelector:k=>k==='#petCanvas'?null:node(k),addEventListener(k,fn){listeners[k]=fn;}};
 const c={window,document:d,localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},setTimeout:fn=>fn()};
 vm.runInNewContext(src('missions.js'),c);vm.runInNewContext(src('room.js'),c);
 const hit=d=>listeners.click({target:{closest:()=>({dataset:d})}});
 return {window,map,hit,html:()=>node('#roomMain').innerHTML,stored:()=>JSON.parse(map.get(KEY)??'null')};
}
const record=n=>JSON.stringify({completed:Object.fromEntries(Array.from({length:n},(_,i)=>['math-'+(i+1),{best:1}]))});
test('existing school work is required and never overwritten',()=>{
 const m=new Map([[OLD,record(5)]]), app=boot(m);assert.match(app.html(),/5 из 6/);assert.doesNotMatch(app.html(),/petCanvas/);
 app.hit({mission:'ice-bridge'});assert.match(app.html(),/5 из 6/);
 m.set(OLD,record(6));const ready=boot(m);assert.match(ready.html(),/petCanvas/);assert.match(ready.html(),/Угощения: <b>1/);
 ready.hit({action:'feed'});ready.hit({action:'feed'});assert.equal(ready.stored().fed,1);
 assert.match(boot(m).html(),/Угощения: <b>0/);assert.equal(m.get(OLD),record(6));
});
test('nine distinct missions accept all right and all wrong paths, without duplicate rewards',()=>{
 const m=new Map([[OLD,record(6)]]),a=boot(m),missions=a.window.ISLANDS_ROOM_MISSIONS;
 assert.equal(missions.length,9);assert.equal(new Set(missions.map(x=>x.world+':'+x.level)).size,9);
 a.hit({action:'go-room'});assert.match(a.html(),/Малышка Плюша/);
 for(const mission of missions){
  for(const good of [false,true,true]){
   a.hit({mission:mission.id});
   for(const q of mission.questions){
    assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);assert.equal(q.options.filter(o=>o===q.answer).length,1);
    a.hit({action:'hint'});assert.match(a.html(),/class="hint"/);assert(q.hint.length>3);assert(q.explanation.length>3);
    a.hit({answer:String(q.options.findIndex(o=>good?o===q.answer:o!==q.answer))});
    assert.match(a.html(),good?/Верно!/:/Правильный ответ/);
    a.hit({action:'next'});
   }
   assert.match(a.html(),good?/Миссия пройдена/:/Ты сделала первый шаг/);
  }
  assert.match(a.html(),/Повтор не начисляет награду/);
 }
 a.hit({action:'go-room'});assert.match(a.html(),/Мастер приключений/);assert.match(a.html(),/Угощения: <b>10/);
 assert.equal(Object.keys(a.stored().best).length,9);assert.equal(m.get(OLD),record(6));
 a.hit({gear:'bow'});a.hit({gear:'glasses'});a.hit({gear:'lantern'});a.hit({action:'theme'});
 const b=boot(m);assert.match(b.html(),/room-lantern/);assert.deepEqual(b.stored().equipped,{hat:'bow',glasses:'glasses',room:'lantern'});assert.equal(b.stored().theme,'night');
});
