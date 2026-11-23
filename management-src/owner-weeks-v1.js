/* Reuse the private report's filters and verified daily rows for the six-week comparison. */
function applyPakkomOwnerWeeksV1(source) {
 const marker='/* PAKKOM_OWNER_WEEKS_V1 */', anchor='function renderWeeks(){';
 if(source.includes(marker)||!source.includes(anchor))return source;
 const css=`<style id="owner-weeks-v1">
 #weekGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;overflow:visible}
 #weekGrid .owner-week{display:block;width:100%;height:auto;min-width:0;background:var(--card,var(--p2,#13223a));color:var(--tx,inherit);text-align:left;font:inherit;cursor:pointer;border:1px solid var(--line,var(--bd,#263b58));border-radius:10px;padding:10px}
 #weekGrid .owner-week[aria-pressed=true]{outline:2px solid var(--blue,#175fbe);outline-offset:-2px}
 #weekGrid .owner-week:focus-visible{outline:3px solid var(--blue,#175fbe)}
 #weekGrid .owner-week strong{display:block;margin:0 0 8px}
 #weekGrid .owner-week dl{margin:0}
 #weekGrid .owner-week dl div{display:flex;justify-content:space-between;align-items:baseline;gap:5px;margin-top:4px}
 #weekGrid .owner-week dt,#weekGrid .owner-week dd{margin:0}
 #weekGrid .owner-week dd{text-align:right;font-variant-numeric:tabular-nums}
 #weekGrid .owner-week small{display:block;color:var(--mut,#546477);line-height:1.3;margin-top:5px}
 </style>`;
 const render=String.raw`/* PAKKOM_OWNER_WEEKS_V1 */
 let pakkomWeekWindowEnd='';
 const pakkomWeekDates=new Set(DATA.daily.map(r=>r.iso));
 const pakkomWeekCalendar=[...pakkomWeekDates].sort();
 function pakkomWeekShift(iso,days){
  const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
 }
 function pakkomMonday(iso){return pakkomWeekShift(iso,-(new Date(iso+'T00:00:00Z').getUTCDay()+6)%7);}
 function renderWeeks(){
  const grid=document.getElementById('weekGrid');
  if(!grid||!pakkomWeekCalendar.length)return;
  const first=pakkomWeekCalendar[0],last=pakkomWeekCalendar.at(-1);
  const selectedEnd=state.to||last, selectedWeek=pakkomMonday(selectedEnd);
  if(!pakkomWeekWindowEnd||selectedWeek>pakkomWeekWindowEnd||selectedWeek<pakkomWeekShift(pakkomWeekWindowEnd,-35))pakkomWeekWindowEnd=selectedWeek;
  const oldest=pakkomWeekShift(pakkomWeekWindowEnd,-42),end=pakkomWeekShift(pakkomWeekWindowEnd,6);
  const prior={from:state.from,to:state.to,week:state.week};
  let pool;
  try{
   state.from=oldest;state.to=end;state.week='history';
   pool=base(true).filter(r=>r.iso>=oldest&&r.iso<=end);
  }finally{Object.assign(state,prior);}
  const measures=new Map();
  function measure(from,to){
   const key=from+'|'+to;if(measures.has(key))return measures.get(key);
   for(let dt=from;dt<=to;dt=pakkomWeekShift(dt,1))if(!pakkomWeekDates.has(dt))return null;
   const rows=pool.filter(r=>r.iso>=from&&r.iso<=to);
   const included=groups(rows).filter(passes).flatMap(g=>g.rows);
   const value=agg(included);measures.set(key,value);return value;
  }
  const change=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b!==0?new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:1,signDisplay:'exceptZero'}).format((a-b)/Math.abs(b)):'—';
  const amount=n=>Number.isFinite(n)?new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+' ₽':'—';
  const label=s=>s.slice(8)+'.'+s.slice(5,7);
  const metric=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>';
  let cards='';
  for(let i=0;i<6;i++){
   const monday=pakkomWeekShift(pakkomWeekWindowEnd,-7*i),sunday=pakkomWeekShift(monday,6);
   const from=monday<first?first:monday,to=sunday>last?last:sunday;
   if(from>to||sunday<first)continue;
   const s=measure(from,to),lastWeek=measure(pakkomWeekShift(from,-7),pakkomWeekShift(to,-7));
   const active=state.from===from&&state.to===to||(!state.from&&state.week===monday);
   const title=label(from)+'–'+label(to);
   cards+='<button type="button" class="owner-week" data-week="'+monday+'" data-from="'+from+'" data-to="'+to+'" aria-pressed="'+active+'"><strong>'+title+'</strong>';
   if(s){
    cards+='<dl>'+metric('ЧП после НДС',amount(s.profit))+metric('Заказы, шт.',num(s.ordersQty))+metric('Сумма заказов',money(s.ordersRub))+metric('Реклама',money(s.ads))+metric('CPO',money(s.cpo))+'</dl>';
    if(lastWeek)cards+='<small>'+(from!==monday||to!==sunday?'К тем же дням прошлой недели':'К предыдущей неделе')+' · ЧП '+change(s.profit,lastWeek.profit)+' · заказы '+change(s.ordersQty,lastWeek.ordersQty)+' · реклама '+change(s.ads,lastWeek.ads)+'</small>';
    else cards+='<small>Для сравнения не хватает дней предыдущей недели.</small>';
   }else cards+='<small>Нет полного набора ежедневных отчётов.</small>';
   cards+='</button>';
  }
  grid.innerHTML=cards;
  grid.querySelectorAll('button[data-week]').forEach(button=>{button.onclick=()=>{
   const {week,from,to}=button.dataset;
   if(typeof setRangeV17==='function'){setRangeV17(from,to,week);return;}
   state.week=week;state.from=from;state.to=to;state.expanded=null;
   const select=document.getElementById('fWeek');if(select)select.value=week;
   renderWeekly();
  };});
 }
 function renderPreviousPakkomWeeks(){`;
 return source.replace('</head>',()=>css+'</head>').replace(anchor,()=>render);
}

/* A new owner release can only advance with confirmed costs, VAT and profit. */
function applyPakkomCostedOwnerPeriodV1(source,update){
 for(const [,entries] of update.days){
  for(const row of entries){
   const [buyouts,sales,returns]=row.slice(3,6);
   if((buyouts||sales||returns)&&![row[11],row[12],row[13],row[14]].every(Number.isFinite)){
    throw Error('Финансовый выпуск остановлен: нет подтверждённых ставок для проданного или возвращённого товара.');
   }
  }
 }
 return applyPakkomFinancialPeriodV1(source,update,'owner');
}
