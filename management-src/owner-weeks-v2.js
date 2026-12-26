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
 [data-owner-tone="positive"]{color:#6de1a5!important}
 [data-owner-tone="negative"]{color:#ff9a9e!important}
 .kpi .v[data-owner-tone="neutral"]{color:var(--tx,inherit)!important}
 .owner-period-change{display:block;font-size:12px;line-height:1.4;margin-top:4px;color:var(--mut,#8fa2bc)}
 .pakkom-week-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 16px;margin:0 0 8px}
 .pakkom-week-heading>h2,.pakkom-week-heading>h3,.pakkom-week-heading>h4{margin:0}
 .project-expenses-summary{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:5px 13px;margin:0 0 7px;padding:6px 9px;border:1px solid var(--line,var(--bd,#263b58));border-radius:7px;background:var(--card,var(--p2,#13223a));font-size:12px;line-height:1.25;max-width:100%;box-sizing:border-box;min-width:0}
 .pakkom-week-heading>.project-expenses-summary{margin:0;flex:0 1 auto}
 .project-expenses-summary label,.project-expenses-summary .expense-cell{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
 .project-expenses-summary select,.project-expenses-summary input{font:inherit;color:var(--tx,inherit);background:var(--p2,#13223a);border:1px solid var(--line,var(--bd,#263b58));border-radius:4px;padding:3px 5px;min-width:0;width:auto;height:auto;box-sizing:border-box}
 .project-expenses-summary .expense-dates{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px}
 .project-expenses-summary .expense-dates[hidden],.project-expenses-summary [hidden]{display:none!important}
 .project-expenses-summary .expense-label{color:var(--mut,#8fa2bc)}
 .project-expenses-summary .expense-cell b{font-size:13px;font-variant-numeric:tabular-nums;font-weight:650}
 .project-expenses-summary .expense-net{padding-left:8px;border-left:1px solid var(--line,var(--bd,#263b58))}
 .project-expenses-summary .expense-net b{font-size:14px}
 .project-expenses-summary .expense-note{color:var(--mut,#8fa2bc);font-size:11px;white-space:normal;max-width:100%}
 .project-expenses-summary .expense-note.error{color:#ff9a9e}
 @media(max-width:800px){.project-expenses-summary{justify-content:flex-start;gap:6px 10px}.project-expenses-summary .expense-note{flex-basis:100%}.pakkom-week-heading>.project-expenses-summary{flex:1 1 100%}}
 .project-expenses-summary .profit-month-button,.pakkom-month-popover button{font:inherit;color:var(--tx,#e7eef8);background:var(--p2,#13223a);border:1px solid var(--line,#263b58);border-radius:5px;padding:4px 7px;cursor:pointer}
 .project-expenses-summary .profit-month-button{white-space:nowrap}
 .pakkom-month-popover{position:fixed;inset:auto;margin:0;box-sizing:border-box;width:min(740px,calc(100vw - 24px));max-height:min(520px,calc(100vh - 24px));overflow:auto;overscroll-behavior:contain;padding:12px;background:var(--card,#13223a);color:var(--tx,#e7eef8);border:1px solid var(--line,#39516f);border-radius:9px;box-shadow:0 10px 32px #0006;font:13px/1.35 Arial,sans-serif;z-index:10000}
 .pakkom-month-popover[hidden]{display:none!important}
 .pakkom-month-popover .month-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
 .pakkom-month-popover .month-head strong{font-size:14px}
 .pakkom-month-popover .month-table-scroll{overflow-x:auto}
 .pakkom-month-popover table{width:100%;border-collapse:collapse;table-layout:auto;font-variant-numeric:tabular-nums}
 .pakkom-month-popover th,.pakkom-month-popover td{padding:8px 9px;text-align:right;border-bottom:1px solid var(--line,#263b58);vertical-align:middle;white-space:nowrap}
 .pakkom-month-popover th{font-size:11px;font-weight:500;color:var(--mut,#9cacc0);background:transparent}
 .pakkom-month-popover th:first-child,.pakkom-month-popover td:first-child{text-align:left}
 .pakkom-month-popover .month-select{background:transparent;border:0;padding:0;color:inherit;text-align:left;font-weight:650;text-decoration:underline;text-underline-offset:3px}
 .pakkom-month-popover .month-select:focus-visible,.profit-month-button:focus-visible{outline:2px solid var(--blue,#175fbe);outline-offset:2px}
 .pakkom-month-popover small{display:block;font-size:10px;line-height:1.3;color:var(--mut,#9cacc0);font-weight:400;white-space:normal}
 .pakkom-month-popover tr[aria-selected=true]{background:var(--p2,#1a2e49)}
 .pakkom-month-popover td:last-child b{font-size:14px}
 .pakkom-month-popover .month-foot{color:var(--mut,#9cacc0);font-size:11px;margin-top:8px}
 @media(max-width:600px){.pakkom-month-popover{padding:8px}.pakkom-month-popover th,.pakkom-month-popover td{padding:6px 7px}.pakkom-month-popover table{min-width:480px}}
 #weekGrid .owner-week small{display:block;color:var(--mut,#546477);line-height:1.3;margin-top:5px}
 #pjPrivate{margin:6px 0;padding:8px 11px;color:var(--tx,#e5edfc);border:1px solid var(--line,#304258);background:var(--p2,#101d30);border-radius:8px;font-size:13px}
 #pjPrivate summary{cursor:pointer;font-weight:700;line-height:1.75}
 #pjPrivate summary>*{margin-left:15px}
 #pjPrivate span,#pjPrivate p,#pjPrivate small{color:var(--mut,#acbdd0);font-weight:400}
 #pjPrivate .pjGain{color:#65dfb8;font-weight:700}
 #pjPrivate .pjLoss{color:#ff9298}
 #pjPrivate .pjModes{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}
 #pjPrivate button{padding:5px 9px;border-radius:6px;cursor:pointer;background:#192944;color:#eff5ff;border:1px solid #394f6d}
 #pjPrivate button[aria-pressed=true]{background:#215bc6}
 #pjPrivate table{width:100%;min-width:0;table-layout:auto;border-collapse:collapse;font-variant-numeric:tabular-nums}
 #pjPrivate :is(th,td){position:static;width:auto;min-width:0;white-space:normal;text-align:right;padding:6px;border:0;border-bottom:1px solid #334357;background:transparent;font-size:12px}
 #pjPrivate th{color:#adc3df;font-weight:600;text-transform:none}
 #pjPrivate :is(th,td):first-child{text-align:left}
 #pjPrivate small{font-size:11px;display:inline-block}
 #pjPrivate tfoot{font-weight:700}
 #pjPrivate p{font-size:12px;margin:6px 0 0}
 @media(max-width:980px){#pjPrivate .pjReport{overflow:auto}#pjPrivate table{min-width:880px}}
 </style>`;
 const render=String.raw`/* PAKKOM_OWNER_WEEKS_V1 */
 let pakkomWeekWindowEnd='';
 const pakkomWeekDates=new Set(DATA.daily.map(r=>r.iso));
 const pakkomWeekCalendar=[...pakkomWeekDates].sort();
 function pakkomWeekShift(iso,days){
  const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
 }
 function pakkomMonday(iso){return pakkomWeekShift(iso,-(new Date(iso+'T00:00:00Z').getUTCDay()+6)%7);}
 const pakkomAmountFormat=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 function pakkomAmount(n,showPositive=false){
  return Number.isFinite(n)?(showPositive&&n>0?'+':'')+pakkomAmountFormat.format(n===0?0:n)+' ₽':'—';
 }
 function pakkomTone(direction){
  return Number.isFinite(direction)&&direction!==0?(direction>0?'positive':'negative'):'neutral';
 }
 function pakkomValue(html,direction,metric){
  return '<span data-owner-metric="'+metric+'" data-owner-tone="'+pakkomTone(direction)+'">'+html+'</span>';
 }
 function pakkomCpo(s){
  return s&&Number.isFinite(s.ads)&&Number.isFinite(s.ordersQty)&&s.ordersQty>0?s.ads/s.ordersQty:null;
 }
 function pakkomDifference(current,previous){
  return Number.isFinite(current)&&Number.isFinite(previous)&&previous!==0?(current-previous)/Math.abs(previous):null;
 }
 function pakkomChange(delta,metric){
  let label='—';
  if(Number.isFinite(delta)){
   const precision=delta&&Math.abs(delta)<.001?4:1;
   const fmt=new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:precision,signDisplay:'exceptZero'});
   label=delta&&Math.abs(delta)<.0000005?(delta>0?'+':'−')+'<0,0001 %':fmt.format(delta);
  }
  return pakkomValue(label,metric==='ads'?0:metric==='cpo'&&delta!==null?-delta:delta,metric+'-change');
 }
 function pakkomInScope(from,to){
  const savedWeek=state.week, savedFrom=state.from, savedTo=state.to;
  try{
   state.week='history';state.from=from;state.to=to;
   return base(true).filter(r=>r.iso>=from&&r.iso<=to);
  }finally{state.week=savedWeek;state.from=savedFrom;state.to=savedTo;}
 }
 function pakkomWeekMeasure(rows,from,to){
  for(let dt=from;dt<=to;dt=pakkomWeekShift(dt,1))if(!pakkomWeekDates.has(dt))return null;
  const inRange=rows.filter(r=>r.iso>=from&&r.iso<=to);
  return agg(groups(inRange).filter(passes).flatMap(g=>g.rows));
 }

 function pakkomProjectFinancial(from,to){
  const weekly=DATA.novemberWeekExpenses;
  if(weekly){
   // Complete November week blocks are authoritative; a partial older week has no daily cost allocation.
   if(from<weekly.scopeFrom||to>(DATA.projectExpenses?.verifiedThrough||weekly.scopeTo)||from>to)return null;
   const result={penalties:0,logistics:0,covered:0,missing:0,profit:0,net:null};
   let baseComplete=true;
   const daily=DATA.projectExpenses?.days||{};
   for(let dt=from;dt<=to;){
    const block=weekly.weeks.find(w=>w.from===dt&&w.to<=to);
    if(block){
     result.penalties+=block.penalties;result.logistics+=block.logistics;result.profit+=block.profit;
     for(let d=block.from;d<=block.to;d=pakkomWeekShift(d,1))result.covered++;
     dt=pakkomWeekShift(block.to,1);continue;
    }
    const e=daily[dt];
    if(Array.isArray(e)&&e.length===2&&e.every(Number.isFinite)){
     result.penalties+=e[0];result.logistics+=e[1];result.covered++;
    }else result.missing++;
    const rs=DATA.daily.filter(r=>r.iso===dt);
    if(!rs.length||rs.some(r=>!Number.isFinite(r.profit)))baseComplete=false;
    else result.profit+=rs.reduce((sum,r)=>sum+r.profit,0);
    dt=pakkomWeekShift(dt,1);
   }
   if(!baseComplete)result.profit=null;
   if(!result.missing&&baseComplete)result.net=result.profit-(DATA.projectExpenses?.penaltiesExcluded?0:result.penalties)-result.logistics;
   if(!result.covered){result.penalties=null;result.logistics=null;}
   return result;
  }
  const expenses=DATA.projectExpenses?.days;
  if(!expenses)return null;
  const result={penalties:0,logistics:0,covered:0,missing:0,profit:null,net:null};
  let baseComplete=true;
  for(let dt=from;dt<=to;dt=pakkomWeekShift(dt,1)){
   const e=expenses[dt];
   if(Array.isArray(e)&&e.length===2&&e.every(Number.isFinite)){
    result.penalties+=e[0];result.logistics+=e[1];result.covered++;
   }else result.missing++;
   if(!pakkomWeekDates.has(dt))baseComplete=false;
  }
  const rows=DATA.daily.filter(r=>r.iso>=from&&r.iso<=to);
  if(!rows.length||rows.some(r=>!Number.isFinite(r.profit)))baseComplete=false;
  if(baseComplete){
   result.profit=rows.reduce((total,r)=>total+r.profit,0);
   if(!result.missing)result.net=result.profit-(DATA.projectExpenses?.penaltiesExcluded?0:result.penalties)-result.logistics;
  }
  if(!result.covered){result.penalties=null;result.logistics=null;}
  return result;
 }
 function pakkomProfitWindow(from,to){
  const first=pakkomWeekCalendar[0],last=pakkomWeekCalendar.at(-1);
  const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  if(!valid(from)||!valid(to)||from>to||from<first||to>last)return null;
  const result={profit:0,penalties:0,logistics:0,covered:0,missing:0,net:null,knownNet:null};
  const weekly=DATA.novemberWeekExpenses,scope=weekly?.scopeFrom;
  // Expenses remain at project/week level. Never allocate a partial historical weekly charge.
  const byDate=new Map();
  for(const r of DATA.daily){
   if(r.iso<from||r.iso>to)continue;
   if(!byDate.has(r.iso))byDate.set(r.iso,{profit:0,valid:true});
   const d=byDate.get(r.iso);if(!Number.isFinite(r.profit)||r.costPending)d.valid=false;else d.profit+=r.profit;
  }
  let baseComplete=true;
  for(let dt=from;dt<=to;){
   const block=weekly?.weeks.find(w=>w.from===dt&&w.to<=to);
   if(block){
    result.profit+=block.profit;result.penalties+=block.penalties;result.logistics+=block.logistics;
    for(let d=block.from;d<=block.to;d=pakkomWeekShift(d,1))result.covered++;
    dt=pakkomWeekShift(block.to,1);continue;
   }
   const d=byDate.get(dt);
   if(!d?.valid)baseComplete=false;else result.profit+=d.profit;
   // Keep the previously approved November-only expense scope.
   const expense=(!scope||dt>=scope)?DATA.projectExpenses?.days?.[dt]:null;
   if(Array.isArray(expense)&&expense.length===2&&expense.every(Number.isFinite)){
    result.penalties+=expense[0];result.logistics+=expense[1];result.covered++;
   }else result.missing++;
   dt=pakkomWeekShift(dt,1);
  }
  // The existing whole-business control total is authoritative for the full available project history.
  const whole=from===first&&to===last;
  if(whole&&Number.isFinite(DATA.business?.profit)&&!DATA.daily.some(r=>r.costPending))result.profit=DATA.business.profit;
  else if(!baseComplete)result.profit=null;
  if(!result.covered){result.penalties=null;result.logistics=null;}
  if(Number.isFinite(result.profit)&&result.covered){
   result.knownNet=result.profit-(DATA.projectExpenses?.penaltiesExcluded?0:result.penalties)-result.logistics;
   if(!result.missing)result.net=result.knownNet;
  }
  return result;
 }

 function pakkomMonthRanges(){
  const first=pakkomWeekCalendar[0],last=pakkomWeekCalendar.at(-1);
  if(!first||!last)return [];
  const fmt=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}),out=[];
  let cursor=first.slice(0,7)+'-01';
  while(cursor<=last){
   const d=new Date(cursor+'T00:00:00Z'),next=new Date(d);
   next.setUTCMonth(next.getUTCMonth()+1);
   const nextIso=next.toISOString().slice(0,10),end=pakkomWeekShift(nextIso,-1);
   const from=cursor<first?first:cursor,to=end>last?last:end;
   const label=fmt.format(d).replace(/^./,x=>x.toUpperCase());
   out.push({id:cursor.slice(0,7),label,from,to});
   cursor=nextIso;
  }
  return out.reverse();
 }
 function pakkomMonthOverview(){
  const ranges=pakkomMonthRanges(),byDate=new Map();
  for(const r of DATA.daily){
   if(!byDate.has(r.iso))byDate.set(r.iso,{revenue:0,buyouts:0,revenueValid:true,buyoutsValid:true});
   const v=byDate.get(r.iso);
   if(r.financialComplete===false||!Number.isFinite(r.revenue))v.revenueValid=false;else v.revenue+=r.revenue;
   if(r.financialComplete===false||!Number.isFinite(r.buyoutsQty)||!Number.isInteger(r.buyoutsQty))v.buyoutsValid=false;else v.buyouts+=r.buyoutsQty;
  }
  return ranges.map(range=>{
   let turnover=0,sold=0,revenueValid=true,buyoutsValid=true;
   for(let dt=range.from;dt<=range.to;dt=pakkomWeekShift(dt,1)){
    const d=byDate.get(dt);
    if(!d?.revenueValid)revenueValid=false;else turnover+=d.revenue;
    if(!d?.buyoutsValid)buyoutsValid=false;else sold+=d.buyouts;
   }
   const p=pakkomProfitWindow(range.from,range.to);
   const profit=p?.net??p?.knownNet??p?.profit??null;
   const basis=!Number.isFinite(profit)?'Не подтверждена':DATA.projectExpenses?.penaltiesExcluded?(Number.isFinite(p.net)?'Без штрафов, с логистикой':p.covered?'Без штрафов, с учтённой логистикой':'До логистики, без штрафов'):Number.isFinite(p.net)?'После штрафов и логистики':p.covered?'После учтённых расходов':'До штрафов и логистики';
   return {...range,turnover:revenueValid?turnover:null,sold:buyoutsValid?sold:null,profit,basis};
  });
 }
 function pakkomMonthTable(){
  const fmt=new Intl.NumberFormat('ru-RU'),short=s=>s.slice(8)+'.'+s.slice(5,7);
  return '<div class="month-head"><strong>Прибыль по месяцам</strong><button type="button" data-month-close aria-label="Закрыть">Закрыть</button></div><div class="month-table-scroll"><table><thead><tr><th>Месяц</th><th title="Выручка по реализации с учётом возвратов">Оборот, ₽</th><th title="Выкупы за вычетом возвратов">Продано, шт.</th><th>ЧП, ₽</th></tr></thead><tbody>'+pakkomMonthOverview().map(r=>
   '<tr'+(pakkomProfitMode==='calendar:'+r.id?' aria-selected="true"':'')+'><td><button type="button" class="month-select" data-calendar-month="'+r.id+'">'+r.label+'</button><small>'+short(r.from)+'–'+short(r.to)+'</small></td><td>'+pakkomAmount(r.turnover)+'</td><td>'+(Number.isFinite(r.sold)?fmt.format(r.sold):'—')+'</td><td><b data-owner-tone="'+pakkomTone(r.profit)+'">'+pakkomAmount(r.profit)+'</b><small>'+r.basis+'</small></td></tr>'
  ).join('')+'</tbody></table></div><div class="month-foot">Нажми на месяц, чтобы выбрать его в сводке прибыли.</div>';
 }
 function pakkomBindMonthPopover(el){
  const trigger=el.querySelector('[data-profit-months]');
  if(!trigger)return;
  const panel=document.createElement('div');
  panel.id='pakkomMonthPopover';panel.className='pakkom-month-popover';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Прибыль по месяцам');
  const native=typeof panel.showPopover==='function'&&typeof panel.hidePopover==='function';
  if(native)panel.setAttribute('popover','auto');else panel.hidden=true;
  el.append(panel);
  const isOpen=()=>native?panel.matches(':popover-open'):!panel.hidden;
  const sync=()=>trigger.setAttribute('aria-expanded',String(isOpen()));
  const close=restore=>{
   if(isOpen()){if(native)panel.hidePopover();else panel.hidden=true;}
   sync();if(restore)trigger.focus();
  };
  const place=()=>{
   if(!isOpen())return;
   const a=trigger.getBoundingClientRect(),pad=12;
   panel.style.left='0px';panel.style.top='0px';
   const b=panel.getBoundingClientRect();
   panel.style.left=Math.max(pad,Math.min(a.right-b.width,window.innerWidth-b.width-pad))+'px';
   const below=a.bottom+6,above=a.top-b.height-6;
   panel.style.top=Math.max(pad,Math.min(below+b.height<=window.innerHeight-pad?below:above,window.innerHeight-b.height-pad))+'px';
  };
  const open=()=>{
   panel.innerHTML=pakkomMonthTable();
   panel.querySelector('[data-month-close]').onclick=()=>close(true);
   for(const b of panel.querySelectorAll('[data-calendar-month]'))b.onclick=()=>{
    pakkomProfitMode='calendar:'+b.dataset.calendarMonth;
    pakkomUpdateProfitStrip(el);
    close(true);
   };
   if(native)panel.showPopover();else panel.hidden=false;
   place();sync();panel.querySelector('[data-calendar-month]')?.focus();
  };
  trigger.onclick=()=>{if(isOpen())close(false);else open();};
  if(native)panel.addEventListener('toggle',sync);
  else document.addEventListener('pointerdown',e=>{if(isOpen()&&!panel.contains(e.target)&&!trigger.contains(e.target))close(false);});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true);}});
  window.addEventListener('resize',place);window.addEventListener('scroll',place,{capture:true,passive:true});
 }
 let pakkomProfitMode='selected',pakkomProfitFrom='',pakkomProfitTo='';
 function pakkomProfitRange(mode){
  const first=pakkomWeekCalendar[0],last=pakkomWeekCalendar.at(-1);
  if(mode.startsWith('calendar:')){const month=pakkomMonthRanges().find(r=>r.id===mode.slice(9));return month?[month.from,month.to]:['',''];}
  if(mode==='project')return [first,last];
  if(mode==='selected')return [state.from||first,state.to||last];
  if(mode==='custom')return [pakkomProfitFrom,pakkomProfitTo];
  const from=last.slice(0,7)+'-01';return [from<first?first:from,last];
 }
 function pakkomExpenseSplit(from,to){
  const values=Object.entries(DATA.projectExpenseBreakdown?.days||{}).filter(([d])=>d>=from&&d<=to);
  if(!values.length)return null;
  const [fineCharge,fineStorno,logisticCharge,logisticStorno]=values.reduce((a,[,v])=>a.map((x,i)=>x+v[i]),[0,0,0,0]);
  const date=d=>d.split('-').reverse().slice(0,2).join('.');
  const scope=values[0][0]===from&&values.at(-1)[0]===to&&Math.round((Date.parse(to)-Date.parse(from))/86400000)+1===values.length?'':date(values[0][0])+'–'+date(values.at(-1)[0]);
  return {fineCharge,fineStorno,logisticCharge,logisticStorno,fineNet:fineCharge-fineStorno,logisticNet:logisticCharge-logisticStorno,scope};
 }
 function pakkomCostCells(split){
  return [['Штрафы','penalties',split?.fineCharge],['Сторно штрафов','storno',split?.fineStorno],
          ['Логистика','logistics',split?.logisticCharge],['Сторно логистики','logisticStorno',split?.logisticStorno]];
 }
 function pakkomStornoWindow(from,to){
  const entries=Object.entries(DATA.projectStorno?.days||{}).filter(([d,v])=>d>=from&&d<=to&&Number.isFinite(v));
  return entries.length?entries.reduce((sum,[,v])=>sum+v,0):null;
 }
 function pakkomProfitAfterFines(p){
  // AO and AK are signed. Both net values already include their reversals.
  if(!p||p.missing||![p.profit,p.penalties,p.logistics].every(Number.isFinite))return null;
  return p.profit-p.penalties-p.logistics;
 }
 function pakkomRenderDailyStorno(){
  const grid=document.getElementById('dailyKpis');
  if(!grid||!grid.parentElement||!document.createElement)return;
  let el=document.getElementById('pakkomDailyStorno');
  if(!el){el=document.createElement('p');el.id='pakkomDailyStorno';el.className='hint';grid.after(el);}
  const model=pakkomProfitSummaryModel('selected');
  const split=model.error?null:pakkomExpenseSplit(model.from,model.to);
  el.textContent=split?[(split.scope?'Расходы '+split.scope:''),...pakkomCostCells(split).map(([label,key,n])=>label+' '+pakkomAmount(n)),'ЧП со штрафами '+pakkomAmount(model.afterFines)].filter(Boolean).join(' · '):'';
  el.hidden=!el.textContent;
 }
 function pakkomProfitSummaryModel(mode){
  const [from,to]=pakkomProfitRange(mode),p=pakkomProfitWindow(from,to);
  if(!p)return {from,to,error:'Укажи корректный период в пределах отчёта.'};
  const full=p.missing===0,known=p.covered>0;
  return {from,to,profit:p.profit,penalties:p.penalties,logistics:p.logistics,storno:pakkomStornoWindow(from,to),net:full?p.net:p.knownNet,afterFines:pakkomProfitAfterFines(p),
   netLabel:DATA.projectExpenses?.penaltiesExcluded?'ЧП без штрафов':full?'Итоговая ЧП':known?'ЧП после учтённых':'Итоговая ЧП',
   note:full?'':'Неполный период'};
 }
 function pakkomHideOrderExplanationIfAvailable(){if(typeof document.querySelectorAll==='function')pakkomHideOrderExplanation();}
 function pakkomHideOrderExplanation(){
  const title=t=>/^как\s+(?:определяются|считаются|рассчитываются)\s+заказы\s*[?!.:]?$/i.test(String(t||'').replace(/\s+/g,' ').trim());
  const hide=node=>{if(node){node.hidden=true;node.style?.setProperty?.('display','none','important');}};
  for(const node of document.querySelectorAll('summary,h2,h3,h4,h5,p,div,span,strong,b,button,a')){
   if(!title(node.textContent))continue;
   const details=node.closest?.('details');
   if(details){hide(details);continue;}
   const controlled=node.getAttribute?.('aria-controls');if(controlled)hide(document.getElementById(controlled));
   const own=node.closest?.('.hint,.note,.tech-note,.technical-note,.methodology,.order-explanation,.orders-explanation');
   if(own&&!own.querySelector('input,select,table,#weekGrid,#kpis,.kpi,canvas,svg')){hide(own);continue;}
   const p=node.parentElement;
   const headings=p?[...p.querySelectorAll('h1,h2,h3,h4,h5,h6')]:[];
   if(p&&['DIV','ASIDE','SECTION','ARTICLE'].includes(p.tagName)&&p.children.length<=8&&p.textContent.length<2500&&headings.every(h=>h===node)&&!p.querySelector('input,select,button,table,#weekGrid,#kpis,.kpi,canvas,svg')){
    hide(p);
   }else hide(node);
  }
 }
 function pakkomMountProfitStrip(grid){
  // No document in historical headless tests: leave the six-week renderer intact.
  if(!document.createElement||!grid.parentElement)return;
  pakkomHideOrderExplanation();
  const old=document.querySelectorAll('[data-pakkom-project-expenses]:not([data-pakkom-project-expenses="weekly-top"])');
  for(const node of old)node.remove();
  let el=document.getElementById('pakkomProfitStrip');
  if(!el){
   el=document.createElement('div');el.id='pakkomProfitStrip';el.className='project-expenses-summary';el.setAttribute('data-pakkom-project-expenses','weekly-top');
   el.innerHTML='<label><span class="expense-label">ЧП проекта</span><select aria-label="Период прибыли" data-profit-mode><option value="month">Месяц</option><option value="project">С начала проекта</option><option value="selected">Выбранный период</option><option value="custom">Свои даты</option></select></label><button type="button" class="profit-month-button" data-profit-months aria-haspopup="dialog" aria-controls="pakkomMonthPopover" aria-expanded="false">По месяцам ▾</button><span class="expense-dates" data-profit-dates hidden><input type="date" aria-label="Начало периода прибыли" data-profit-from><span>—</span><input type="date" aria-label="Конец периода прибыли" data-profit-to></span><span class="expense-label" data-profit-period></span><span class="expense-cell expense-net"><span class="expense-label">ЧП без штрафов</span><b data-profit-value="net"></b></span><span class="expense-cell"><span class="expense-label">Штрафы</span><b data-profit-value="penalties"></b></span><span class="expense-cell"><span class="expense-label">Сторно штрафов</span><b data-profit-value="storno"></b></span><span class="expense-cell"><span class="expense-label">Логистика</span><b data-profit-value="logistics"></b></span><span class="expense-cell"><span class="expense-label">Сторно логистики</span><b data-profit-value="logisticStorno"></b></span><span class="expense-cell expense-net"><span class="expense-label">ЧП со штрафами</span><b data-profit-value="afterFines"></b></span><span class="expense-note" data-profit-note role="status" aria-live="polite" hidden></span>';
   const heading=[...grid.parentElement.children].find(n=>n!==grid&&/^сводка по неделям\s*$/i.test(n.textContent.trim()));
   if(heading&&/^H[2-6]$/.test(heading.tagName)){
    const header=document.createElement('div');header.className='pakkom-week-heading';
    heading.before(header);header.append(heading,el);
   }else{
    // Prefer the existing heading's free right-hand space; fallback immediately above the cards.
    grid.before(el);
   }
   const mode=el.querySelector('[data-profit-mode]'),f=el.querySelector('[data-profit-from]'),t=el.querySelector('[data-profit-to]');
   const monthGroup=document.createElement('optgroup');monthGroup.label='Месяцы';
   for(const month of pakkomMonthRanges()){const opt=document.createElement('option');opt.value='calendar:'+month.id;opt.textContent=month.label;monthGroup.append(opt);}
   mode.append(monthGroup);
   for(const input of [f,t]){input.min=pakkomWeekCalendar[0];input.max=pakkomWeekCalendar.at(-1);}
   pakkomBindMonthPopover(el);
   mode.onchange=()=>{
    const prior=pakkomProfitRange(pakkomProfitMode);
    pakkomProfitMode=mode.value;
    if(pakkomProfitMode==='custom'&&(!pakkomProfitFrom||!pakkomProfitTo)){[pakkomProfitFrom,pakkomProfitTo]=prior;}
    pakkomUpdateProfitStrip(el);
   };
   f.onchange=()=>{pakkomProfitFrom=f.value;pakkomUpdateProfitStrip(el);};
   t.onchange=()=>{pakkomProfitTo=t.value;pakkomUpdateProfitStrip(el);};
  }
  pakkomUpdateProfitStrip(el);
 }
 function pakkomUpdateProfitStrip(el){
  const mode=el.querySelector('[data-profit-mode]'),custom=pakkomProfitMode==='custom';
  mode.value=pakkomProfitMode;
  const dates=el.querySelector('[data-profit-dates]');dates.hidden=!custom;
  if(custom){el.querySelector('[data-profit-from]').value=pakkomProfitFrom;el.querySelector('[data-profit-to]').value=pakkomProfitTo;}
  const m=pakkomProfitSummaryModel(pakkomProfitMode);
  const short=d=>String(d||'').split('-').reverse().join('.');
  const period=el.querySelector('[data-profit-period]');period.hidden=custom;period.textContent=m.error?'':short(m.from)+'–'+short(m.to);
  const split=m.error?null:pakkomExpenseSplit(m.from,m.to);
  for(const [,key,n] of [...pakkomCostCells(split),['','net',m.net],['','afterFines',m.afterFines]]){
   const cell=el.querySelector('[data-profit-value="'+key+'"]');
   cell.textContent=pakkomAmount(n);
   cell.dataset.ownerTone=pakkomTone(Number.isFinite(n)&&['penalties','logistics'].includes(key)?-n:n);
  }
  const note=el.querySelector('[data-profit-note]');
  note.textContent=m.error||(split?.scope?'Штрафы и логистика '+split.scope:m.note);
  const notice=Object.entries(DATA.dailyPublicationNotes||{}).filter(([day])=>day>='2026-12-24'&&m.from<=day&&m.to>=day).map(([,s])=>s).join(' ');
  if(notice&&!note.textContent.includes(notice))note.textContent=[note.textContent,notice].filter(Boolean).join(' · ');
  note.hidden=!note.textContent;note.classList.toggle('error',!!m.error);
 }
 function pakkomKpiProfitKind(title){
  if(/^(?:маржа|маржинальность)(?:$|[\s,%])/.test(title)||/^(?:чп|чистая прибыль)(?:[\s,]*%|\s+в процентах)/.test(title))return 'margin';
  if(/^(?:чп|чистая прибыль)(?:$|[\s,]|\/).*?(?:на|\/)\s*(?:(?:1|один)\s*)?выкуп/.test(title))return 'per-buyout';
  if(/^roi(?:$|[\s,%])/.test(title))return 'roi';
  if(/(?:^sku(?:$|[\s,.])|^(?:количество|число)\s+(?:sku|артикулов)|^артикулов(?:$|[\s,.]))/.test(title))return 'sku';
  if(/^(?:чп|чистая прибыль)(?:$|[\s,])/.test(title)&&!/[/%]|на заказ|в день|марж|план|прогноз|изменение|бизнес|с уч[её]том штрафов/.test(title))return 'profit';
  return '';
 }
 function pakkomPlaceRangeProfitKpis(grid,cards,s){
  const found=kind=>cards.find(x=>pakkomKpiProfitKind(x.title)===kind);
  const profit=found('profit');
  if(!profit||profit.card.parentElement!==grid)return;
  const percent=n=>Number.isFinite(n)?new Intl.NumberFormat('ru-RU',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1}).format(n):'—';
  const ratiosOk=Number.isFinite(s.profit);
  const margin=ratiosOk&&Number.isFinite(s.margin)?s.margin:ratiosOk&&s.revenue>0?s.profit/s.revenue:null;
  const roi=ratiosOk&&Number.isFinite(s.roi)?s.roi:ratiosOk&&s.cost>0?s.profit/s.cost:null;
  const perBuyout=ratiosOk&&s.buyoutsQty>0?s.profit/s.buyoutsQty:null;
  function show(kind,label,value,why){
   const existing=found(kind);
   if(existing?.card.parentElement===grid&&existing.value){
    existing.card.querySelector('.l').textContent=label;
    existing.value.textContent=value;
    return existing.card;
   }
   const card=document.createElement('div');card.className='kpi';card.dataset.rangeProfitMetric=kind;
   for(const [cls,text] of [['l',label],['v',value],['d',why]]){
    const part=document.createElement('div');part.className=cls;part.textContent=text;card.append(part);
   }
   return card;
  }
  profit.card.querySelector('.l').textContent='Чистая прибыль';
  const existingRoi=found('roi');
  const roiCard=existingRoi?.card.parentElement===grid?existingRoi.card:show('roi','ROI',percent(roi),'За выбранный диапазон');
  profit.card.after(show('margin','ЧП, %',percent(margin),'Доля чистой прибыли в выручке'),roiCard,
   show('per-buyout','ЧП на 1 выкуп',pakkomAmount(perBuyout),'Чистая прибыль на выкупленную единицу'));
  for(const entry of cards)if(pakkomKpiProfitKind(entry.title)==='sku'&&entry.card.parentElement===grid)grid.append(entry.card);
 }
 function pakkomDecorateKpis(gridId,daily){
  const grid=document.getElementById(gridId);
  if(!grid||!pakkomWeekCalendar.length)return;
  const cards=[...grid.querySelectorAll('.kpi')].map(card=>({card,title:(card.querySelector('.l')?.textContent||'').trim().toLowerCase(),value:card.querySelector('.v')}));
  if(!cards.length)return;
  const range=[state.from,state.to];
  const week=DATA.weeks?.find(w=>w.key===state.week);
  const from=range[0]||state.from||week?.start||pakkomWeekCalendar[0];
  const to=range[1]||state.to||week?.end||pakkomWeekCalendar.at(-1);
  const scoped=daily?(typeof managementDailyScopeV9==='function'?managementDailyScopeV9():pakkomInScope(from,to)):null;
  const selected=daily?groups(scoped).filter(passes):getGroups();
  const s=agg(selected.flatMap(g=>g.rows));
  const comparable=from===pakkomMonday(from)&&to>=from&&(to===pakkomWeekShift(from,6)||(to===pakkomWeekCalendar.at(-1)&&to<pakkomWeekShift(from,6)));
  const previousFrom=pakkomWeekShift(from,-7),previousTo=pakkomWeekShift(to,-7);
  const prev=comparable?pakkomWeekMeasure(pakkomInScope(previousFrom,previousTo),previousFrom,previousTo):null;
  const hasQtyCard=cards.some(x=>/заказ/.test(x.title)&&/шт|количеств/.test(x.title));
  for(const {card,title,value} of cards){
   if(!value)continue;
   let metric=null;
   if(pakkomKpiProfitKind(title)==='profit'||(/^(чп|чистая прибыль)\s+бизнеса/.test(title)&&!/[/%]/.test(title))){
    const business=title.includes('бизнес'),profit=business?DATA.business?.profit:s.profit;
    value.textContent=pakkomAmount(profit,true);value.dataset.ownerTone=pakkomTone(profit);
    if(DATA.projectExpenses){const label=card.querySelector('.l');if(label)label.textContent=DATA.projectExpenses?.penaltiesExcluded?(business?'ЧП бизнеса до логистики':'ЧП до логистики'):business?'ЧП бизнеса до штрафов и логистики':'ЧП до штрафов и логистики';}
    if(!business)metric='profit';
   }else if(/^cpo(?:$|[ ,])/.test(title)&&!/стандарт|норматив|max|лимит/.test(title)){
    value.textContent=pakkomAmount(pakkomCpo(s));metric='cpo';
   }else if(/заказ/.test(title)&&(/шт|количеств/.test(title)||(!hasQtyCard&&title==='заказы'&&/шт/.test(card.textContent)))){
    metric='ordersQty';
   }
   if(!metric||!comparable)continue;
   const delta=metric==='cpo'?pakkomDifference(pakkomCpo(s),pakkomCpo(prev)):pakkomDifference(s[metric],prev?.[metric]);
   if(metric==='cpo'){
    value.dataset.ownerTone=pakkomTone(delta===null?null:-delta);
    const description=card.querySelector('.d');
    if(description&&typeof zone==='function'&&['good','warn','bad'].some(k=>value.classList.contains(k))&&!/норматив|норма|контроль|критич/i.test(description.textContent)){
     const z=zone(s);
     if(['normal','control','critical'].includes(z.code))description.append(' · По нормативу: '+z.label);
    }
   }
   const line=document.createElement('div');line.className='owner-period-change';
   const period=to===pakkomWeekShift(from,6)?'К прошлой неделе':'К тем же дням прошлой недели';
   line.innerHTML=(metric==='ordersQty'?'Заказы, шт. · ':'')+period+' '+pakkomChange(delta,metric);
   card.append(line);
  }
  pakkomPlaceRangeProfitKpis(grid,cards,s);
  if(!daily)pakkomHideOrderExplanationIfAvailable();
 }
 function pjMeasure(from,to){
  const book=DATA.privatePurchases;
  const rows=DATA.daily.filter(r=>r.iso>=from&&r.iso<=to&&Object.hasOwn(book.colors,String(r.nmId)));
  const sum=(rs,k)=>rs.reduce((n,r)=>n+Number(r[k]||0),0);
  const items=Object.entries(book.colors).map(([id,name])=>{
   const rs=rows.filter(r=>String(r.nmId)===id);
   let singleLo=0,singleHi=0,minLoss=0,maxLoss=0,count=0,returns=0,paid=0,credit=0,lo=0,hi=0,shared=false,pending=false;
   for(const e of book.events){
    if(e.id!==id)continue;
    const mask=e.dates.map(day=>day>=from&&day<=to);
    if(!mask.some(Boolean))continue;
    if(!mask.every(Boolean)){pending=true;continue;}
    if(e.qty>0)count+=e.qty;else returns-=e.qty;
    if(e.paid!==null){minLoss+=Math.min(...e.expense);maxLoss+=Math.max(...e.expense);}
    if(e.paid===null)shared=true;else {paid+=e.paid;singleLo+=Math.min(...e.wb);singleHi+=Math.max(...e.wb);}
    credit+=e.credit;lo+=Math.min(...e.wb);hi+=Math.max(...e.wb);
   }
   const wb=sum(rs,'buyoutsQty'),client=wb-count+returns;
   return {singleLo,singleHi,minLoss,maxLoss,id,name,wb,client,count,returns,paid,credit,lo,hi,shared,pending,ads:sum(rs,'ads')};
  });
  const batch=book.batch.day>=from&&book.batch.day<=to?book.batch.paid:0;
  const paid=sum(items,'paid')+batch,credit=sum(items,'credit');
  const pending=items.some(x=>x.pending),missing=rows.some(x=>!Number.isFinite(x.profit));
  const result=sum(rows,'profit')-paid+credit*100/122;
  const batchItems=book.events.filter(e=>e.paid===null);
  const batchLo=batch?batch+sum(batchItems.map(e=>({n:Math.min(...e.expense)})),'n'):0;
  const batchHi=batch?batch+sum(batchItems.map(e=>({n:Math.max(...e.expense)})),'n'):0;
  return {batchLo,batchHi,minLoss:sum(items,'minLoss')+batchLo,maxLoss:sum(items,'maxLoss')+batchHi,items,paid,credit,pending,missing,result,batch,wb:sum(items,'wb'),count:sum(items,'count'),returns:sum(items,'returns'),client:sum(items,'client'),ads:sum(items,'ads'),lo:sum(items,'lo'),hi:sum(items,'hi')};
 }
 function pjMount(){
  const book=DATA.privatePurchases,grid=document.getElementById('kpis');
  if(!book||!grid||!grid.parentElement)return;
  let panel=document.getElementById('pjPrivate');
  if(!panel){
   panel=document.createElement('details');panel.id='pjPrivate';
   panel.innerHTML='<summary></summary><div class="pjBody"><div class="pjModes"><button type="button">За всё время</button><button type="button">Выбранные даты</button><span></span></div><div class="pjReport"></div></div>';
   grid.before(panel);
   panel.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{panel.dataset.mode=i?'period':'all';pjMount()});
   panel.addEventListener('toggle',()=>{panel.dataset.touched='yes'});
  }
  const last=pakkomWeekCalendar.at(-1),period=panel.dataset.mode==='period';
  const from=period?(state.from||pakkomWeekCalendar[0]):book.start,to=period?(state.to||last):last;
  const m=pjMeasure(from,to),fmt=n=>Math.round(n).toLocaleString('ru-RU'),rub=n=>fmt(n)+' ₽';
  const range=(l,h)=>Math.abs(l-h)<.005?rub(l):fmt(l)+'–'+rub(h);
  const gap=r=>range(r.paid-r.hi,r.paid-r.lo);
  const date=d=>d.slice(8)+'.'+d.slice(5,7);
  const res=m.pending||m.missing?'Уточняется':rub(m.result);
  const clients=m.pending?'Уточняется':m.client;
  const safe=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  panel.querySelector('summary').innerHTML='Пижамы · клиенты и самовыкупы <span>'+date(from)+'–'+date(to)+'</span> <b>Клиенты '+clients+'</b> <b>Самовыкупы '+(m.pending?'уточняются':m.count)+(m.returns?' · возврат '+m.returns:'')+'</b> <b class="'+(m.result<0?'pjLoss':'pjGain')+'">Итог '+res+'</b>';
  panel.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===period)));
  panel.querySelector('.pjModes span').textContent='Все 5 цветов · без старого красного';
  const line=(r,total)=>'<tr><td>'+ (total?'Итого':safe(r.name)+' <small>'+safe(r.id)+'</small>')+'</td><td>'+r.wb+'</td><td class="pjGain">'+(r.pending?'Уточняется':r.client)+'</td><td>'+(r.pending?'Уточняется':r.count)+'</td><td>'+r.returns+'</td><td>'+rub(r.ads)+'</td><td>'+(r.pending?'Уточняется':r.shared?(r.paid?rub(r.paid)+' + доля':'В группе'):rub(r.paid))+'</td><td>'+(r.pending?'Уточняется':range(r.lo,r.hi))+'</td><td>'+(r.pending?'Уточняется':r.shared?(r.paid?range(r.paid-r.singleHi,r.paid-r.singleLo)+' + доля':'В группе'):gap(r))+'</td><td>'+(r.pending?'Уточняется':r.shared&&!r.paid?'В группе':range(r.minLoss,r.maxLoss)+(r.shared?' + доля':''))+'</td></tr>';
  const total=line(m,true);
  let body='<table><thead><tr><th>Цвет и артикул WB</th><th>Выкупы WB¹</th><th>Клиенты</th><th>Самовыкупы</th><th>Возврат своих</th><th>Реклама</th><th>Оплата своих¹</th><th>К выплате WB за свои¹</th><th>Разница²</th><th>Затраты на свои³</th></tr></thead><tbody>'+m.items.map(x=>line(x,false)).join('')+'</tbody><tfoot>'+total+'</tfoot></table>';
  if(m.batch){const group=book.events.filter(e=>e.paid===null);const batchGap=range(m.batch-group.reduce((s,e)=>s+Math.max(...e.wb),0),m.batch-group.reduce((s,e)=>s+Math.min(...e.wb),0));body+='<p>29.11 · Общая оплата за чёрный, розовый и шоколадный — '+rub(m.batch)+'. Расход после выплаты WB — '+batchGap+'. С НДС по модели — '+range(m.batchLo,m.batchHi)+'. Разбивки оплаты по цветам нет.</p>';}
  if(m.pending)body+='<p>Дата шоколадного самовыкупа внутри недели неизвестна. Выбери целиком 14–20 декабря или весь период.</p>';
  if(m.items.some(x=>x.hi-x.lo>.005))body+='<p>Диапазон выплаты учитывает возможные совпадения в отчёте WB. Для точной суммы нужен номер покупки.</p>';
  body+='<p>¹ После возвратов. ² Личная оплата после возвратов минус выплата WB за свои. ³ Разница с себестоимостью списанных костюмов и НДС по модели. Реклама показана отдельно.</p>';
  if(!m.pending&&!m.missing)body+='<p>Затраты на свои уже входят в итог по ежедневной модели с рекламой и НДС. Из прибыли по пяти моделям вычтено '+rub(m.paid)+' личных расходов. Себестоимость возвращённых в продажу товаров восстановлена на '+rub(m.credit)+' до пересчёта НДС.</p>';
  if(to>book.through.split('.').reverse().join('-'))body+='<p>Самовыкупы сверены по '+safe(book.through)+'. Новые операции требуют сверки.</p>';
  panel.querySelector('.pjReport').innerHTML=body;
  if(!panel.dataset.touched&&typeof base==='function'){
   const shown=base(true);
   if(shown.length&&shown.every(r=>Object.hasOwn(book.colors,String(r.nmId))))panel.open=true;
  }
 }
 function renderWeeks(){
  pjMount();
  const grid=document.getElementById('weekGrid');
  if(!grid||!pakkomWeekCalendar.length)return;
  const first=pakkomWeekCalendar[0],last=pakkomWeekCalendar.at(-1);
  const selectedEnd=state.to||last, selectedWeek=pakkomMonday(selectedEnd);
  if(!pakkomWeekWindowEnd||selectedWeek>pakkomWeekWindowEnd||selectedWeek<pakkomWeekShift(pakkomWeekWindowEnd,-35))pakkomWeekWindowEnd=selectedWeek;
  const oldest=pakkomWeekShift(pakkomWeekWindowEnd,-42),end=pakkomWeekShift(pakkomWeekWindowEnd,6);
  const pool=pakkomInScope(oldest,end),measures=new Map();
  function measure(from,to){
   const key=from+'|'+to;
   if(!measures.has(key))measures.set(key,pakkomWeekMeasure(pool,from,to));
   return measures.get(key);
  }
  const label=s=>s.slice(8)+'.'+s.slice(5,7);
  const metric=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>';
  let cards='';
  for(let i=0;i<6;i++){
   const monday=pakkomWeekShift(pakkomWeekWindowEnd,-7*i),sunday=pakkomWeekShift(monday,6);
   const novemberStart=DATA.novemberWeekExpenses?.scopeFrom;
   const from=novemberStart&&monday<novemberStart&&sunday>=novemberStart?novemberStart:monday<first?first:monday,to=sunday>last?last:sunday;
   if(from>to||sunday<first)continue;
   const s=measure(from,to),lastWeek=measure(pakkomWeekShift(from,-7),pakkomWeekShift(to,-7));
   const active=state.from===from&&state.to===to||(!state.from&&state.week===monday);
   const title=from===to?label(from):label(from)+'–'+label(to);
   cards+='<button type="button" class="owner-week" data-week="'+monday+'" data-from="'+from+'" data-to="'+to+'" aria-pressed="'+active+'"><strong>'+title+'</strong>';
   if(s){
    const cpo=pakkomCpo(s),cpoDelta=pakkomDifference(cpo,pakkomCpo(lastWeek));
    const p=pakkomProjectFinancial(from,to),prevProject=p?pakkomProjectFinancial(pakkomWeekShift(from,-7),pakkomWeekShift(to,-7)):null;
    const finance=p?metric('ЧП без штрафов',pakkomValue(pakkomAmount(p.net,true),p.net,'profit')):metric('ЧП после НДС',pakkomValue(pakkomAmount(s.profit,true),s.profit,'profit'));
    const split=pakkomExpenseSplit(from,to),afterFines=pakkomProfitAfterFines(p);
    const adjustments=p?((split&&!split.scope?pakkomCostCells(split).map(([name,key,n])=>metric(name,pakkomValue(pakkomAmount(n),key==='penalties'||key==='logistics'?-n:n,key))).join(''):'')+
      metric('ЧП со штрафами',pakkomValue(pakkomAmount(afterFines,true),afterFines,'profit'))):'';
    cards+='<dl>'+finance+adjustments+metric('Заказы, шт.',num(s.ordersQty))+metric('Сумма заказов',money(s.ordersRub))+metric('Реклама',money(s.ads))+metric('CPO',pakkomValue(pakkomAmount(cpo),cpoDelta===null?null:-cpoDelta,'cpo'))+'</dl>';
    const basis=from!==monday||to!==sunday?'К тем же дням прошлой недели':'К предыдущей неделе';
    cards+='<small>'+basis+' · ЧП '+pakkomChange(pakkomDifference(p?p.net:s.profit,p?prevProject?.net:lastWeek?.profit),'profit')+' · заказы '+pakkomChange(pakkomDifference(s.ordersQty,lastWeek?.ordersQty),'ordersQty')+' · CPO '+pakkomChange(cpoDelta,'cpo')+' · реклама '+pakkomChange(pakkomDifference(s.ads,lastWeek?.ads),'ads')+'</small>';
    if(p&&p.missing)cards+='<small>Неполная неделя</small>';

   }else cards+='<small>Нет полного набора ежедневных отчётов.</small>';
   cards+='</button>';
  }
  grid.innerHTML=cards;
  pakkomMountProfitStrip(grid);
  grid.querySelectorAll('button[data-week]').forEach(button=>{button.onclick=()=>{
   const {week,from,to}=button.dataset;
   if(typeof setRangeV17==='function'){setRangeV17(from,to,week);return;}
   state.week=week;state.from=from;state.to=to;state.expanded=null;
   const select=document.getElementById('fWeek');if(select)select.value=week;
   renderWeekly();
  };});
 }
 function renderPreviousPakkomWeeks(){`;
 let html=source.replace('</head>',()=>css+'</head>').replace(anchor,()=>render);
 for(const [name,id,daily] of [['renderKpis','kpis',false],['renderDaily','dailyKpis',true]]){
  const decl='function '+name+'(){';
  if(html.includes(decl)){
   const original='pakkomOriginal'+name;
   html=html.replace(decl,()=>decl+original+'();pakkomDecorateKpis('+JSON.stringify(id)+','+daily+');'+(daily?'pakkomRenderDailyStorno();':'pjMount();')+'}function '+original+'(){');
  }
 }
 return html;
}

/* A new owner release can only advance with confirmed costs, VAT and profit. */
function applyPakkomCostedOwnerPeriodV1(source,update){
 // The owner confirmed on 08.12 that the five excluded clothing items are not project goods.
 // Correct only the status text of this already sealed release; retain its financial payload.
 if(update.id==='owner-daily-20261207-0ecae7942c5b7787d509'){
  const expected={
   '2026-12-04':'Данные за 04.12 предварительные: принадлежность пяти новых товаров одежды ещё не подтверждена.',
   '2026-12-05':'Данные за 05.12 предварительные: принадлежность пяти новых товаров одежды ещё не подтверждена.',
   '2026-12-06':'Данные за 06.12 предварительные: принадлежность пяти новых товаров одежды ещё не подтверждена.',
   '2026-12-07':'Данные за 07.12 предварительные: полнота оперативной выгрузки заказов не подтверждена; продажи и выплаты взяты из полной финансовой детализации WB. Принадлежность пяти новых товаров одежды ещё не подтверждена.'
  };
  const notes=update.dailyPublicationNote;
  if(update.expectedThrough==='03.12.2026'&&update.through==='07.12.2026'&&notes&&Object.keys(notes).length===4&&Object.entries(expected).every(([day,value])=>notes[day]===value)){
   update={...update,dailyPublicationNote:{
    '2026-12-07':'Данные за 07.12 предварительные: полнота оперативной выгрузки заказов не подтверждена; продажи и выплаты взяты из полной финансовой детализации WB.'
   }};
  }
 }
 for(const [,entries] of update.days){
  for(const row of entries){
   const [buyouts,sales,returns]=row.slice(3,6);
   if((buyouts||sales||returns)&&![row[11],row[12],row[13],row[14]].every(Number.isFinite)){
    throw Error('Финансовый выпуск остановлен: нет подтверждённых ставок для проданного или возвращённого товара.');
   }
  }
 }
 let html=applyPakkomFinancialPeriodV1(source,update,'owner');
 if(update.projectExpensesAppend){
  const e=update.projectExpensesAppend,through=update.through.split('.').reverse().join('-'),previous=update.previousFinancialThrough.split('.').reverse().join('-');
  if(e.schema!=='pakkom-project-expenses-append-v1'||e.previousThrough!==previous||e.verifiedThrough!==through||!e.days||JSON.stringify(Object.keys(e.days).sort())!==JSON.stringify(update.days.map(x=>x[0]))||Object.values(e.days).some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite)))throw Error('Invalid appended expense register');
  const open='<script id="data" type="application/json">',close='</scr'+'ipt>';
  const a=html.indexOf(open),b=html.indexOf(close,a+open.length);
  if(a<0||b<0)throw Error('Missing owner data');
  const data=JSON.parse(html.slice(a+open.length,b)),prior=data.projectExpenses;
  if(!prior||prior.verifiedThrough!==previous||!prior.days||Object.keys(e.days).some(day=>Object.hasOwn(prior.days,day)))throw Error('Unexpected prior expense coverage');
  data.projectExpenses={...prior,verifiedThrough:through,days:{...prior.days,...e.days},penaltiesExcluded:true};
  if(update.projectStornoAppend){
   const dates=update.days.map(x=>x[0]), st=update.projectStornoAppend,old=data.projectStorno?.days||{};
   if(JSON.stringify(Object.keys(st).sort())!==JSON.stringify(dates)||Object.values(st).some(v=>!Number.isFinite(v)||v<0)||dates.some(d=>Object.hasOwn(old,d)))throw Error('Invalid appended storno register');
   data.projectStorno={verifiedFrom:data.projectStorno?.verifiedFrom||dates[0],verifiedThrough:through,days:{...old,...st}};
  }
  if(update.dailyPublicationNote){
   const dates=update.days.map(x=>x[0]), notes=update.dailyPublicationNote;
   if(Object.entries(notes).some(([day,value])=>!dates.includes(day)||typeof value!=='string'||value.length>500||Object.hasOwn(data.dailyPublicationNotes||{},day)))throw Error('Invalid daily note');
   data.dailyPublicationNotes={...data.dailyPublicationNotes,...notes};
  }
  if(update.excelChecks){
   for(const [iso,check] of Object.entries(update.excelChecks)){
    const rs=data.daily.filter(r=>r.iso===iso);
    const sum=k=>rs.reduce((a,r)=>a+r[k],0);
    const actual=[sum('ordersQty'),sum('buyoutsQty'),sum('revenue'),sum('profit')-e.days[iso][1]];
    if(!Array.isArray(check)||check.length!==actual.length||actual.some((v,j)=>!Number.isFinite(v)||!Number.isFinite(check[j])||Math.abs(v-check[j])>.011))throw Error('Excel reconciliation mismatch: '+iso);
   }
  }
  return html.slice(0,a+open.length)+JSON.stringify(data).replace(/</g,'\\u003c')+html.slice(b);
 }
 if(!update.projectExpenses)return html;
 const e=update.projectExpenses;
 if(e.schema!=='pakkom-project-expenses-v1'||JSON.stringify(e.columns)!=='["AO","AK"]'||JSON.stringify(e.excluded)!=='["BF"]'||!e.days||typeof e.days!=='object')throw Error('Invalid project expense register');
 const through=update.through.split('.').reverse().join('-');
 if(e.verifiedThrough!==through||!/^\d{4}-\d{2}-\d{2}$/.test(e.verifiedFrom)||e.verifiedFrom>through)throw Error('Invalid project expense coverage');
 const expected=[];
 for(let d=new Date(e.verifiedFrom+'T00:00:00Z');d.toISOString().slice(0,10)<=through;d.setUTCDate(d.getUTCDate()+1))expected.push(d.toISOString().slice(0,10));
 if(JSON.stringify(Object.keys(e.days).sort())!==JSON.stringify(expected)||expected.some(d=>!Array.isArray(e.days[d])||e.days[d].length!==2||!e.days[d].every(Number.isFinite))||update.days.some(([iso])=>!Object.hasOwn(e.days,iso)))throw Error('Missing or invalid project expenses');
 const open='<script id="data" type="application/json">',close='</scr'+'ipt>';
 const a=html.indexOf(open),b=html.indexOf(close,a+open.length);
 if(a<0||b<0)throw Error('Missing owner data');
 const data=JSON.parse(html.slice(a+open.length,b));
 data.projectExpenses=e;
 return html.slice(0,a+open.length)+JSON.stringify(data).replace(/</g,'\\u003c')+html.slice(b);
}

/* A supplementary sealed weekly register; never edit SKU rows or distribute historical expenses. */
function applyPakkomNovemberWeeksV1(source,update){
 const open='<script id="data" type="application/json">',close='</scr'+'ipt>';
 const a=source.indexOf(open),b=source.indexOf(close,a+open.length);
 if(a<0||b<0)throw Error('Missing owner data');
 const data=JSON.parse(source.slice(a+open.length,b));
 if(update.schema!=='pakkom-november-week-expenses-v1'||update.expectedThrough!==data.through||update.through!==data.through||data.financialThrough!==data.through)throw Error('Unexpected November expense register date');
 if(update.scopeFrom!=='2026-11-01'||update.scopeTo!==data.through.split('.').reverse().join('-')||update.scopeTo<'2026-11-01'||update.scopeTo>'2026-11-30'||JSON.stringify(update.columns)!=='["AO","AK"]'||JSON.stringify(update.excluded)!=='["BF"]'||!Array.isArray(update.weeks)||!update.weeks.length)throw Error('Invalid November expense scope');
 if(data.novemberWeekExpenses){if(data.novemberWeekExpenses.id===update.id)return source;throw Error('Unexpected duplicate November weekly expense register');}
 const next=s=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};
 let cursor=update.scopeFrom;
 for(const w of update.weeks){
  if(w.from!==cursor||w.to<w.from||w.to>update.scopeTo||![w.profit,w.penalties,w.logistics].every(Number.isFinite)||typeof w.source!=='string')throw Error('Invalid November week');
  const d=new Date(w.from+'T00:00:00Z'),sunday=new Date(d);
  sunday.setUTCDate(d.getUTCDate()+(7-d.getUTCDay())%7);
  const last=sunday.toISOString().slice(0,10);
  if(w.to!==(last>update.scopeTo?update.scopeTo:last))throw Error('Incorrect November week boundary');
  let p=0,l=0,covered=0,days=0;
  for(let day=w.from;day<=w.to;day=next(day)){
   days++;const e=data.projectExpenses?.days?.[day];
   if(Array.isArray(e)&&e.length===2&&e.every(Number.isFinite)){p+=e[0];l+=e[1];covered++;}
  }
  if(covered&&covered!==days)throw Error('Overlapping partial expense source');
  if(covered===days&&(Math.abs(p-w.penalties)>.011||Math.abs(l-w.logistics)>.011))throw Error('Weekly and daily expense source mismatch');
  if(!covered&&!w.source.startsWith('weekly:'))throw Error('Unconfirmed weekly source');
  cursor=next(w.to);
 }
 if(cursor!==next(update.scopeTo))throw Error('Incomplete November weekly coverage');
 data.novemberWeekExpenses=update;
 return source.slice(0,a+open.length)+JSON.stringify(data).replace(/</g,'\\u003c')+source.slice(b);
}

function applyPakkomExpenseBreakdownV1(source,update){
 const open='<script id="data" type="application/json">',close='</scr'+'ipt>';
 const a=source.indexOf(open),b=source.indexOf(close,a+open.length);
 if(a<0||b<0)throw Error('Missing expense view source');
 const data=JSON.parse(source.slice(a+open.length,b));
 if(update.schema!=='pakkom-expense-breakdown-v1'||data.through!==update.through||data.financialThrough!==update.through)throw Error('Expense breakdown source mismatch');
 const entries=Object.entries(update.days||{});
 if(!entries.length||entries.some(([d,v])=>!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>update.through.split('.').reverse().join('-')||!Array.isArray(v)||v.length!==4||!v.every(x=>Number.isFinite(x)&&x>=0)))throw Error('Invalid expense breakdown');
 const prior=data.projectExpenseBreakdown?.days||{};
 if(entries.some(([d,v])=>Object.hasOwn(prior,d)&&JSON.stringify(prior[d])!==JSON.stringify(v)))throw Error('Expense breakdown overlaps with different values');
 data.projectExpenseBreakdown={days:Object.fromEntries(Object.entries({...prior,...update.days}).sort())};
 return source.slice(0,a+open.length)+JSON.stringify(data).replace(/</g,'\u003c')+source.slice(b);
}

function applyPrivatePurchases(source,update){
 const open='<script id="data" type="application/json">',a=source.indexOf(open),b=source.indexOf('</scr'+'ipt>',a);
 if(a<0||b<0||!update.events?.length)throw Error('Missing private purchase data');
 const data=JSON.parse(source.slice(a+open.length,b));
 data.privatePurchases=update;
 return source.slice(0,a+open.length)+JSON.stringify(data).replace(/</g,'\\u003c')+source.slice(b);
}
