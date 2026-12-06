'use strict';
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.IslandsDailyQuest=api;
})(typeof window==='object'?window:globalThis,()=>{
 const goal=3;
 const gifts=Object.freeze({treat:'Вкусняшка от родителей',game:'Выбери игру для всей семьи',story:'Выбери сказку на вечер'});
 const day=(date=new Date())=>new Date(+date+10800000).toISOString().slice(0,10);
 const rotation=7;
 const slot=date=>((Math.floor(Date.parse(date+'T00:00:00Z')/86400000)%rotation)+rotation)%rotation;
 const id=(subject,date)=>'daily-quest-'+subject+'-'+slot(date);
 function counts(ids,date=day()){
  const done=new Set(Array.isArray(ids)?ids:[]);
  return {math:done.has(id('math',date))?goal:0,russian:done.has(id('russian',date))?goal:0};
 }
 const complete=(ids,date=day())=>{const c=counts(ids,date);return c.math>=goal&&c.russian>=goal;};
 const earned=progress=>progress?.questEarned===true||Object.entries(progress?.days??{}).some(([date,ids])=>complete(ids,date));
 return {goal,gifts,day,counts,complete,earned,rotation,id};
});
