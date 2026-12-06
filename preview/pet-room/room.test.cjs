'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const KEY='islands-plusha-room-v1',OLD='islands-preview-study-v1';
function boot(map=new Map(),sample=false){
 const sounds=[],clips=[],listeners={},nodes=new Map();
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',dataset:{},setAttribute(){},focus(){}});return nodes.get(k);};
 const window={IslandsSound:{play:(k,style)=>{sounds.push(k);clips.push([k,style]);}}};const d={documentElement:node('document'),querySelector:k=>k==='#petCanvas'?null:node(k),addEventListener(k,fn){listeners[k]=fn;}};
 const c={window,document:d,location:{search:sample?'?wardrobe=1':''},URLSearchParams,localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},setTimeout:fn=>fn()};
 vm.runInNewContext(src('missions.js'),c);vm.runInNewContext(src('room.js'),c);
 const hit=d=>listeners.click({target:{closest:()=>({dataset:d})}});
 return {window,map,sounds,clips,hit,html:()=>node('#roomMain').innerHTML,stored:()=>JSON.parse(map.get(KEY)??'null')};
}
const record=n=>JSON.stringify({completed:Object.fromEntries(Array.from({length:n},(_,i)=>['math-'+(i+1),{best:1}]))});
test('existing school work is required and never overwritten',()=>{
 const m=new Map([[OLD,record(5)]]), app=boot(m);assert.match(app.html(),/5 из 6/);assert.match(app.html(),/Осталось ещё одно занятие/);assert.doesNotMatch(app.html(),/petCanvas/);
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
  for(const [attempt,good] of [false,true,true].entries()){
   a.hit({mission:mission.id});
   for(const q of mission.questions){
    assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);assert.equal(q.options.filter(o=>o===q.answer).length,1);
    a.hit({action:'hint'});assert.match(a.html(),/class="hint"/);assert(q.hint.length>3);assert(q.explanation.length>3);
    a.hit({answer:String(q.options.findIndex(o=>good?o===q.answer:o!==q.answer))});
    assert.match(a.html(),good?/Верно!/:/Правильный ответ/);
    a.hit({action:'next'});
   }
   assert.match(a.html(),good?/Миссия пройдена/:/Ты сделала первый шаг/);
   if(attempt===1){assert.match(a.html(),/award-space/);assert.match(a.html(),/Новинка:/);}
   else assert.doesNotMatch(a.html(),/award-space/);
  }
  assert.match(a.html(),/Повтор не начисляет награду/);
 }
 a.hit({action:'go-room'});assert.match(a.html(),/Мастер приключений/);assert.match(a.html(),/Угощения: <b>10/);
 assert.equal(Object.keys(a.stored().best).length,9);assert.equal(m.get(OLD),record(6));
 a.hit({gear:'bow'});a.hit({gear:'glasses'});a.hit({gear:'lantern'});
 if(a.stored().equipped.hat!=='bow')a.hit({gear:'bow'});
 if(a.stored().equipped.room!=='lantern')a.hit({gear:'lantern'});
 const b=boot(m);assert.match(b.html(),/room-lantern/);
 assert.equal(b.stored().equipped.hat,'bow');assert.equal(b.stored().equipped.glasses,undefined);
 assert.equal(b.stored().equipped.room,'lantern');
 assert.equal(b.stored().equipped.scarf,'scarf');assert.equal(b.stored().equipped.watch,'watch');
 assert.equal(b.stored().equipped.vest,'vest');
});

test('care triggers distinct cues and preview fitting keeps normal progress untouched',()=>{
 const m=new Map([[OLD,record(6)]]),a=boot(m);
 for(const action of ['feed','play','pat'])a.hit({action});
 assert.deepEqual(a.sounds,['feed','play','pat']);
 const before=m.get(KEY),sample=boot(m,true);
 assert.match(sample.html(),/data-garment="scarf"/);
 for(const item of ['hat','crown','vest','glasses','watch','bow']) {
  sample.hit({gear:item});
  assert.match(sample.html(),new RegExp('data-garment="'+item+'"'));
 }
 assert.equal(m.get(KEY),before);
 assert(m.has(KEY+':wardrobe-sample'));
});

test('gate counts distinct regular lessons, not repeat attempts, olympiads or daily tasks',()=>{
 const progress=JSON.parse(record(4));
 progress.completed['math-2'].attempts=8;
 progress.completed['daily-test']={};
 progress.completed['expedition-lighthouse']={};
 progress.completed['olympiad-1']={};
 const app=boot(new Map([[OLD,JSON.stringify(progress)]]));
 assert.match(app.html(),/4 из 6/);
 assert.match(app.html(),/Осталось ещё 2 занятия/);
 assert.doesNotMatch(app.html(),/petCanvas/);
});

test('pet and room controls render before loading 3D; fallback still reacts if download fails',()=>{
 const sounds=[],renderQueue=[],scripts=[],listeners={},nodes=new Map([['#roomStatus',{textContent:''}]]);
 const main={innerHTML:'',focus(){}};
 const scene={dataset:{},isConnected:true,querySelectorAll:()=>[],classList:{add(){assert.fail('never mounted');}}};
 const canvas={closest:()=>scene};
 const window={WebGL2RenderingContext:function(){},requestAnimationFrame:cb=>renderQueue.push(cb),IslandsSound:{play:k=>sounds.push(k)}};
 const document={documentElement:{dataset:{}},addEventListener:(type,fn)=>listeners[type]=fn,
  head:{appendChild:script=>scripts.push(script)},createElement:name=>{assert.equal(name,'script');return {};},
  querySelector(sel){return sel==='#roomMain'?main:sel==='#petCanvas'?main.innerHTML.includes('petCanvas')?canvas:null:sel==='.space'?scene:nodes.get(sel)??null;}
 };
 const localStorage={getItem:k=>k===OLD?record(6):null,setItem(){}};
 vm.runInNewContext(src('room.js'),{window,document,localStorage,setTimeout:cb=>cb()});
 assert.match(main.innerHTML,/model-fallback/);
 assert.equal(scripts.length,0);
 renderQueue.shift()();
 assert.equal(scripts.length,0);
 renderQueue.shift()();
 assert.equal(scripts.length,1);
 assert.match(scripts[0].src,/pet-model-three\.js/);
 scripts[0].onerror();
 assert.match(scripts[1].src,/pet-model-lite\.js/);
 scripts[1].onerror();
 listeners.click({target:{closest:()=>({dataset:{action:'play'}})}});
 assert.equal(scene.dataset.reaction,'play');
 assert.deepEqual(sounds,['play']);
 assert.equal(scripts.length,2);
});

test('five scarf variants show school or mission requirements, preview without unlocking and persist only on equip',()=>{
 const map=new Map([[OLD,record(8)]]),a=boot(map);
 a.hit({category:'scarf'});
 assert.equal((a.html().match(/data-try="scarf(?:-\d)?"/g)||[]).length,5);
 assert.match(a.html(),/Льдинки для мостика.*2 из 3/);
 assert.match(a.html(),/16 разных школьных занятий · Ещё 8 занятий/);
 assert.doesNotMatch(a.html(),/data-gear="scarf-5"/);
 a.hit({try:'scarf-5'});assert.match(a.html(),/data-garment="scarf" fill="#466fb0"/);assert.equal(a.stored(),null);
 a.hit({gear:'scarf-5'});assert.equal(a.stored(),null);
 a.hit({action:'close-fit'});assert.doesNotMatch(a.html(),/data-garment="scarf"/);
 a.hit({category:'scarf'});assert.match(a.html(),/data-gear="scarf-2"/);
 a.hit({gear:'scarf-2'});assert.equal(a.stored().equipped.scarf,'scarf-2');
 assert.match(boot(map).html(),/data-garment="scarf" fill="#45a99e"/);
 a.hit({gear:'scarf-2'});assert.equal(a.stored().equipped.scarf,undefined);
});
test('independent furnishings combine, preview does not displace installed items, care has distinct cues',()=>{
 const a=boot(new Map([[OLD,record(25)]]));
 for(const [category,id] of [['rug','rug-5'],['plant','plant-2']]){
  a.hit({category});assert.equal((a.html().match(/data-try=/g)||[]).length,5);
  a.hit({gear:id});assert.equal(a.stored().equipped[category],id);
 }
 assert.match(a.html(),/room-has-rug room-has-plant/);
 a.hit({category:'rug'});a.hit({try:'rug'});assert.equal(a.stored().equipped.rug,'rug-5');
 for(const action of ['wave','tickle','nap','dance'])a.hit({action});
 assert.deepEqual(a.sounds.slice(-4),['wave','tickle','nap','dance']);
});

test('curtains and 3D desk remain independently equipped; swapping furniture preserves other decorations',()=>{
 const map=new Map([[OLD,record(30)]]),app=boot(map);
 for(const [category,id] of [['curtain','curtain-4'],['desk','desk-2']]){
  app.hit({category});assert.equal((app.html().match(/data-try=/g)||[]).length,5);
  app.hit({try:id});assert.equal(app.stored()?.equipped[category],undefined);
  app.hit({gear:id});assert.equal(app.stored().equipped[category],id);
 }
 assert.match(boot(map).html(),/room-with-laptop/);
 app.hit({gear:'desk'});assert.equal(app.stored().equipped.desk,'desk');
 assert.equal(app.stored().equipped.curtain,'curtain-4');
 assert.doesNotMatch(app.html(),/room-with-laptop/);
});
test('all five foods are available; only feeding spends a treat and records the chosen food',()=>{
 const map=new Map([[OLD,record(6)]]),app=boot(map);
 assert.equal((app.html().match(/data-food=/g)||[]).length,5);
 app.hit({food:'pear'});
 assert.equal(app.stored(),null);
 app.hit({action:'feed'});assert.equal(app.stored().fed,1);
 assert.equal(app.stored().lastFood,'pear');assert.match(app.html(),/Плюша съела грушу/);
 assert.deepEqual(app.clips.at(-1),['feed','pear']);
 app.hit({food:'carrot'});app.hit({action:'feed'});
 assert.equal(app.stored().fed,1);assert.equal(app.stored().lastFood,'pear');
});
