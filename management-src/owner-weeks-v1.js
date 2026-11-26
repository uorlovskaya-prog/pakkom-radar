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
 .project-expenses-summary{margin:10px 0;padding:12px;border:1px solid var(--line,var(--bd,#263b58));border-radius:10px;background:var(--card,var(--p2,#13223a))}
 .project-expenses-summary .expense-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px;margin-top:8px}
 .project-expenses-summary .expense-grid span{display:block;font-size:12px;color:var(--mut,#8fa2bc)}
 .project-expenses-summary .expense-grid b{display:block;font-size:19px;margin-top:3px;font-variant-numeric-nums:tabular-nums}
 .project-expenses-summary small{display:block;margin-top:8px;color:var(--mut,#8fa2bc)}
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
   if(from<weekly.scopeFrom||to>'2026-11-30'||from>to)return null;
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
   if(!result.missing&&baseComplete)result.net=result.profit-result.penalties-result.logistics;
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
   if(!result.missing)result.net=result.profit-result.penalties-result.logistics;
  }
  if(!result.covered){result.penalties=null;result.logistics=null;}
  return result;
 }
 function pakkomProjectExpenseSummary(gridId,grid,from,to,comparable){
  const weekly=DATA.novemberWeekExpenses;
  const p=pakkomProjectFinancial(from,to);
  const monthEnd=weekly?(pakkomWeekCalendar.at(-1)<'2026-11-30'?pakkomWeekCalendar.at(-1):'2026-11-30'):null;
  const month=weekly?pakkomProjectFinancial(weekly.scopeFrom,monthEnd):null;
  if(!p&&!month)return;
  const previous=comparable&&p?pakkomProjectFinancial(pakkomWeekShift(from,-7),pakkomWeekShift(to,-7)):null;
  const delta=pakkomDifference(p?.net,previous?.net);
  const old=grid.parentElement?.querySelector('[data-pakkom-project-expenses="'+gridId+'"]');
  if(old)old.remove();
  const el=document.createElement('div');el.className='project-expenses-summary';el.setAttribute('data-pakkom-project-expenses',gridId);
  const part=(label,n,tone,positive=false)=>'<div><span>'+label+'</span><b data-owner-tone="'+pakkomTone(tone)+'">'+pakkomAmount(n,positive)+'</b></div>';
  const block=(title,m,change)=>'<strong>'+title+'</strong><div class="expense-grid">'+part('ЧП до штрафов и логистики',m.profit,m.profit,true)+part('Штрафы нетто · AO',m.penalties,m.penalties===null?null:-m.penalties)+part('Логистика нетто · AK',m.logistics,m.logistics===null?null:-m.logistics)+part('ИТОГОВАЯ ЧП',m.net,m.net,true)+'</div><small>Проект целиком, без распределения на SKU. BF не учитывается. '+(m.missing?'Расходы подтверждены за '+m.covered+' дн.; не закрыты за '+m.missing+' дн. Недельные суммы не распределяются по дням.':'Все расходы периода подтверждены.')+(Number.isFinite(change)?' · ЧП к сопоставимому периоду прошлой недели '+pakkomChange(change,'profit'):'')+'</small>';
  const dateLabel=s=>s.slice(8)+'.'+s.slice(5,7);
  const selectedTitle='Чистая прибыль проекта · '+dateLabel(from)+'–'+dateLabel(to);
  const same=weekly&&from===weekly.scopeFrom&&to===monthEnd;
  el.innerHTML=(month?block('НОЯБРЬ · 01–'+monthEnd.slice(8)+'.11.2026',month,null):'')+(p&&!same?(month?'<div style="height:12px"></div>':'')+block(selectedTitle,p,delta):'');
  grid.after(el);
 }
 function pakkomDecorateKpis(gridId,daily){
  const grid=document.getElementById(gridId);
  if(!grid||!pakkomWeekCalendar.length)return;
  const cards=[...grid.querySelectorAll('.kpi')].map(card=>({card,title:(card.querySelector('.l')?.textContent||'').trim().toLowerCase(),value:card.querySelector('.v')}));
  if(!cards.length)return;
  const range=daily?[document.getElementById('dateFrom')?.value,document.getElementById('dateTo')?.value]:[state.from,state.to];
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
   if(/^(чп|чистая прибыль)(?:$|\s)/.test(title)&&!/[/%]|на выкуп|на заказ|в день|марж|план|прогноз|изменение/.test(title)){
    const business=title.includes('бизнес'),profit=business?DATA.business?.profit:s.profit;
    value.textContent=pakkomAmount(profit,true);value.dataset.ownerTone=pakkomTone(profit);
    if(DATA.projectExpenses){const label=card.querySelector('.l');if(label)label.textContent=business?'ЧП бизнеса до штрафов и логистики':'ЧП до штрафов и логистики';}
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
  if(!daily)pakkomProjectExpenseSummary(gridId,grid,from,to,comparable);
 }
 function renderWeeks(){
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
    const finance=p?metric('ЧП итоговая · проект',pakkomValue(pakkomAmount(p.net,true),p.net,'profit'))+metric('ЧП до расходов · проект',pakkomValue(pakkomAmount(p.profit,true),p.profit,'base-profit'))+metric('Штрафы нетто',pakkomValue(pakkomAmount(p.penalties),p.penalties===null?null:-p.penalties,'penalties'))+metric('Логистика нетто',pakkomValue(pakkomAmount(p.logistics),p.logistics===null?null:-p.logistics,'logistics')):metric('ЧП после НДС',pakkomValue(pakkomAmount(s.profit,true),s.profit,'profit'));
    cards+='<dl>'+finance+metric('Заказы, шт.',num(s.ordersQty))+metric('Сумма заказов',money(s.ordersRub))+metric('Реклама',money(s.ads))+metric('CPO',pakkomValue(pakkomAmount(cpo),cpoDelta===null?null:-cpoDelta,'cpo'))+'</dl>';
    const basis=from!==monday||to!==sunday?'К тем же дням прошлой недели':'К предыдущей неделе';
    cards+='<small>'+basis+' · ЧП '+pakkomChange(pakkomDifference(p?p.net:s.profit,p?prevProject?.net:lastWeek?.profit),'profit')+' · заказы '+pakkomChange(pakkomDifference(s.ordersQty,lastWeek?.ordersQty),'ordersQty')+' · CPO '+pakkomChange(cpoDelta,'cpo')+' · реклама '+pakkomChange(pakkomDifference(s.ads,lastWeek?.ads),'ads')+'</small>';
    if(p&&p.missing)cards+='<small>AK/AO: сверено '+p.covered+' дн.; нет данных за '+p.missing+' дн.</small>';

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
 let html=source.replace('</head>',()=>css+'</head>').replace(anchor,()=>render);
 for(const [name,id,daily] of [['renderKpis','kpis',false],['renderDaily','dailyKpis',true]]){
  const decl='function '+name+'(){';
  if(html.includes(decl)){
   const original='pakkomOriginal'+name;
   html=html.replace(decl,()=>decl+original+'();pakkomDecorateKpis('+JSON.stringify(id)+','+daily+');}function '+original+'(){');
  }
 }
 return html;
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
 let html=applyPakkomFinancialPeriodV1(source,update,'owner');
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
