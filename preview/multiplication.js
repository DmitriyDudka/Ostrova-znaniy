'use strict';
// The table uses the regular quiz and completed-lesson sync. IDs are permanent.
(function(root){
 const ROUTE='#multiplication', SUBJECT='multiplication', WIDTH=5;
 const HOW=[
  'При умножении на 1 число остаётся тем же. Если первым стоит 1, считай по единице.',
  'Удваивай: два одинаковых числа сложи между собой.',
  'Чтобы умножить на 3, к удвоенному числу прибавь ещё одно такое же.',
  'Чтобы умножить на 4, удвой число, а потом удвой результат.',
  'Считай пятёрками: 5, 10, 15, 20… Последняя цифра ответа будет 0 или 5.',
  'Вспомни результат умножения на 5 и прибавь ещё одно такое же число.',
  'Разбей 7 на 5 и 2. Сложи результаты умножения на 5 и на 2.',
  'Чтобы умножить на 8, удвой число три раза подряд.',
  'Вспомни результат умножения на 10 и отними одно такое же число.',
  'Чтобы умножить целое число от 1 до 10 на 10, допиши справа один ноль.'
 ];
 const groups=Array.from({length:10},(_,i)=>i+1);
 function question(a,b){
  const answer=a*b;
  const distractors=[a*(b-1),a*(b+1),answer-1,answer+1,answer+2,answer-2,answer+3,answer-3,answer+4];
  const wrong=[...new Set(distractors.filter(x=>x>0&&x<=100&&x!==answer))].slice(0,3).map(String);
  // Vary the position deterministically without changing the order of saved quiz sessions.
  const pos=(((a*31+b*17)^(a*b*7)^((a+b)>>1))>>>0)%4;
  wrong.splice(pos,0,String(answer));
  const repeated=Array(b).fill(a).join(' + ');
  return {
   prompt:a+' × '+b+' = ?',
   answer:String(answer), options:wrong,
   hint:b===1?'Первое число берём только один раз.':a===1?'Сосчитай столько единиц, сколько показывает второе число.':'Начни с '+a+' и прибавляй по '+a+'. Второе число говорит, сколько раз нужно взять '+a+'.',
   explanation:b===1?'Берём '+a+' один раз. Получается '+answer+'.':'Берём число '+a+' столько раз, сколько показывает число '+b+': '+repeated+' = '+answer+'.'
  };
 }
 const lessons=groups.flatMap(a=>[0,1].map(part=>{
  const from=part*WIDTH+1,to=from+WIDTH-1;
  // Interleave the five multipliers so the next answer cannot be guessed by counting up.
  const order=part?[2,0,4,1,3]:[0,3,1,4,2];
  return {
   id:'multiply-'+a+'-'+(part?'b':'a'), subject:SUBJECT, factor:a, from,to,
   title:'Таблица на '+a+' · часть '+(part+1),
   rule:HOW[a-1]+' Можно пользоваться подсказкой, времени на ответ сколько нужно.',
   story:'', questions:order.map(delta=>question(a,from+delta))
  };
 }));
 const best=(state,id)=>state?.completed?.[id]?.best??0;
 const mastered=(state,l)=>best(state,l.id)>=l.questions.length;
 function status(state){
  const passed=lessons.filter(l=>mastered(state,l)).length;
  const active=lessons.find(l=>l.id===state?.active?.id);
  const next=active??lessons.find(l=>!mastered(state,l))??null;
  return {passed,steps:lessons.length,examples:passed*WIDTH,totalExamples:lessons.length*WIDTH,complete:passed===lessons.length,next};
 }
 function summary(p){return p.passed+' из '+p.steps+' шагов · '+p.examples+' из '+p.totalExamples+' примеров';}
 function progress(p){
  return '<div class="multiply-meter"><progress value="'+p.passed+'" max="'+p.steps+'" aria-label="Пройденные шаги таблицы умножения"></progress><small>'+summary(p)+'</small></div>';
 }
 function card(state){
  const p=status(state);
  return '<a class="panel multiply-card" href="'+ROUTE+'"><span class="multiply-icon" aria-hidden="true">×</span><div class="multiply-card-copy"><span class="multiply-kicker">ОТДЕЛЬНЫЙ МАРШРУТ</span><h2>Таблица умножения</h2><p>'+(p.complete?'Вся таблица пройдена! Можно повторить любой шаг.':'От 1 × 1 до 10 × 10. По пять примеров за раз.')+'</p>'+progress(p)+'</div><span class="multiply-arrow" aria-hidden="true">›</span></a>';
 }
 function button(l,label,style='secondary'){
  return '<button type="button" class="'+style+'" data-start="'+l.id+'" aria-label="'+label+': '+l.title+'">'+label+'</button>';
 }
 function page(state){
  const p=status(state);
  const groupsMarkup=groups.map(a=>{
   const pair=lessons.filter(l=>l.factor===a);
   const done=pair.filter(l=>mastered(state,l)).length;
   const rows=pair.map(l=>{
    const record=state?.completed?.[l.id],ready=mastered(state,l);
    const label=state?.active?.id===l.id?'Продолжить':ready?'Повторить':record?'Попробовать ещё':'Начать';
    return '<li class="multiply-step"><span><b>На '+a+' от '+l.from+' до '+l.to+'</b><small>'+(ready?'Пройдено ✓':record?'Лучший результат: '+best(state,l.id)+' из '+WIDTH:'5 примеров')+'</small></span>'+button(l,label)+'</li>';
   }).join('');
   return '<article class="panel multiply-group"><h2><span>На '+a+'</span><small>'+done+' из 2 шагов</small></h2><ul>'+rows+'</ul></article>';
  }).join('');
  // The reference has the answers, but lives on the route page, not in an open quiz.
  const reference=groups.map(a=>'<li><b>На '+a+'</b><div>'+groups.map(b=>'<span>'+a+' × '+b+' = '+a*b+'</span>').join('')+'</div></li>').join('');
  return '<section class="multiply-page"><a class="back" href="#home">Все острова</a><h1>Таблица умножения</h1><p class="subtitle">Все примеры от 1 × 1 до 10 × 10. Можно проходить не по порядку и делать перерывы.</p><div class="panel multiply-banner"><span class="multiply-icon" aria-hidden="true">'+(p.complete?'✓':'×')+'</span><div class="multiply-card-copy"><h2>'+(p.complete?'Ты прошла всю таблицу!':'Твой маршрут')+'</h2>'+progress(p)+'<p>'+(p.complete?'Отличная работа. Возвращайся к любому шагу, если захочешь освежить память.':'Каждый шаг засчитывается после пяти верных ответов. Если ошибёшься, сначала разберём пример, а шаг можно повторить позже.')+'</p>'+(p.next?button(p.next,state?.active?.id===p.next.id?'Продолжить этот шаг':p.passed?'Следующий шаг':'Начать таблицу','primary'):'')+'</div></div><details class="multiply-reference"><summary>Памятка: вся таблица</summary><p>Загляни, чтобы вспомнить правило перед тренировкой. При умножении можно менять местами числа: 3 × 7 = 7 × 3.</p><ul>'+reference+'</ul></details><div class="multiply-groups">'+groupsMarkup+'</div></section>';
 }
 function result(score,total,state){
  const min=total>0&&score===total;
  if(min&&status(state).complete){
   return {min,title:'Вся таблица пройдена!',message:'Ты решила все 100 примеров. Отличная работа! Можно отдохнуть или повторить любимый шаг.'};
  }
  return {min,title:min?'Шаг пройден!':'Попрактикуемся ещё',message:min?'Все пять ответов верные! Можно перейти к следующему шагу или сделать перерыв.':'Посмотри разбор ниже. Чтобы засчитать этот шаг, реши все пять примеров верно в одной попытке.'};
 }
 const api={ROUTE,SUBJECT,lessons,status,card,page,result};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.IslandsMultiplication=api;
})(typeof window==='undefined'?null:window);
