/* Shared period summary. This module contains no report data. */
function pakkomPeriodModelV1(data,from,to,keyOf){
 const partial=[...new Set([...(data.radarProvisionalDays||[]),...Object.keys(data.dailyPublicationNotes||{})])].sort();
 const affected=partial.filter(x=>x>=from&&x<=to);
 const rows=data.daily.filter(r=>r.iso>=from&&r.iso<=to),skus=new Map();
 const sums={ordersQty:0,ordersRub:0,buyoutsQty:0,ads:0};
 for(const r of rows){
  const key=keyOf(r);
  let s=skus.get(key);
  if(!s){s={key,nmId:r.nmId,sku:r.sku,ads:0,buyoutsQty:0,profit:0,hasProfit:true};skus.set(key,s);}
  for(const k of Object.keys(sums))sums[k]+=Number.isFinite(r[k])?r[k]:0;
  s.ads+=Number.isFinite(r.ads)?r.ads:0;
  s.buyoutsQty+=Number.isFinite(r.buyoutsQty)?r.buyoutsQty:0;
  if(Number.isFinite(r.profit))s.profit+=r.profit;else s.hasProfit=false;
 }
 const advertised=[...skus.values()].filter(s=>s.ads>0).sort((a,b)=>b.ads-a.ads||a.sku.localeCompare(b.sku,'ru'));
 return {sums,affected,skuCount:skus.size,advertised,days:new Set(rows.map(r=>r.iso)).size};
}
function pakkomPeriodUiV1(){
 const isOwner=()=>SIGNAL_SITE_MODE_V11==='owner';
 const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0});
 const rub=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:2,maximumFractionDigits:2});
 const pct=new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:1});
 let open=false,detailsOpen=null;
 function cut(){const partial=[...(DATA.radarProvisionalDays||[]),...Object.keys(DATA.dailyPublicationNotes||{})];const end=state.to,from=state.from;return {single:from===end,partial:[...new Set(partial)].sort(),incomplete:partial.some(d=>d>=from&&d<=end)};}
 let cacheKey='',engine=null;
 function signals(){
  const {single,partial,incomplete}=cut(),end=state.to;
  const key=[end,single,incomplete].join('|');
  if(key!==cacheKey){
   cacheKey=key;
   // Keep the selected endpoint on the engine calendar, but mark incomplete days
   // as missing. Disabled views use no genuine observations.
   const rows=single||incomplete?[]:DATA.daily.filter(r=>r.iso<=end&&!partial.includes(r.iso));
   const usable=rows.length&&rows.some(r=>r.iso===end);
   engine=usable?createPakkomSignalsV11(rows,canonicalSkuKey):null;
  }
  return engine;
 }
 const span={from:'',to:'',ordersQty:0,ads:0,cpo:null};
 const pair={cur:span,prev:span,valid:false,dO:null,dAds:null,dCpo:null};
 const neutral={priority:4,labels:[],actions:['Нет сигнала по выбранному периоду.'],c2:pair,c7:pair,c5:{...pair,baselines:[]},long:{valid:false,priorWeeks:[]},cpoCode:'unknown',complete:false};
 function sync(){
  const el=document.getElementById('rangeSummaryV17');
  if(!el)return;
  const from=state.from,to=state.to;
  const {single,incomplete}=cut();
  const root=document.documentElement;
  root.dataset.pakkomDay=String(single);
  root.dataset.pakkomPartial=String(incomplete);
  const oldQueues=document.getElementById('queues')?.closest('.card');
  if(oldQueues)oldQueues.dataset.pakkomRolling='true';
  for(const grid of [document.getElementById('kpis'),document.getElementById('dailyKpis')]){
   if(grid){grid.dataset.pakkomLegacyKpis='true';if(!single&&!incomplete)grid.setAttribute('aria-label','Показатели по фильтрам');}
  }
  let panel=document.getElementById('pakkomPeriodV1');
  if(!panel){
   panel=document.createElement('section');panel.id='pakkomPeriodV1';panel.className='card';panel.setAttribute('aria-label','Итоги выбранного периода');
   (el.closest('.date-range-controls-v17,.periodbar')||document.getElementById('applyRangeV17')?.parentElement||el).after(panel);
   const button=document.createElement('button');button.type='button';button.id='pakkomLastDayV1';button.textContent='Последний день';
   button.onclick=()=>setRangeV17(rangeLastV17,rangeLastV17);
   document.getElementById('applyRangeV17')?.after(button);
  }
  const m=pakkomPeriodModelV1(DATA,from,to,canonicalSkuKey);
  const date=d=>d.split('-').reverse().join('.');
  const amount=v=>Number.isFinite(v)?rub.format(v):'—';
  const suffix=m.affected.length?' · в выгрузке':'';
  const card=(k,label,value)=>'<div class="picked-kpi"><span>'+label+'</span><b data-picked="'+k+'">'+value+'</b></div>';
  const list=[
   card('quantity','Заказы, шт.'+suffix,fmt.format(m.sums.ordersQty)),
   card('orders','Заказы с комиссией WB'+suffix,amount(m.sums.ordersRub)),
   card('buyouts','Выкупы нетто, шт.',fmt.format(m.sums.buyoutsQty)),
   card('ads','Реклама',amount(m.sums.ads)),
   card('drr','ДРР',m.affected.length||!m.sums.ordersRub?'—':pct.format(m.sums.ads/m.sums.ordersRub)),
   card('cpo','CPO',m.affected.length||!m.sums.ordersQty?'—':amount(m.sums.ads/m.sums.ordersQty))
  ];
  if(isOwner()&&typeof pakkomProfitSummaryModel==='function'){
   const f=pakkomProfitSummaryModel('selected');
   list.push(card('profit','ЧП без штрафов',amount(f.net)),card('fines','Штрафы нетто',amount(f.penalties)),card('storno','Сторно',amount(f.storno)),card('afterFines','ЧП с учётом штрафов',amount(f.afterFines)));
  }
  const status=m.affected.length?'Заказы и их сумма неполные за '+m.affected.map(date).join(', ')+'. ДРР, CPO и сигналы падения не показываем: по неполной выгрузке нельзя судить о падении спроса.':single?'Сигналы на 2–7 дней вынесены из однодневной сводки.':'Сигналы за несколько дней рассчитаны на конец выбранного периода.';
  const finance=isOwner()&&m.advertised.every(s=>s.hasProfit);
  const items=(open?m.advertised:m.advertised.slice(0,10)).map(s=>'<tr><td>'+esc(s.sku)+'<span class="picked-id">'+esc(s.nmId||'')+'</span></td><td>'+amount(s.ads)+'</td><td>'+fmt.format(s.buyoutsQty)+'</td>'+(finance?'<td class="'+(s.profit<0?'picked-negative':'')+'">'+amount(s.profit)+'</td>':'')+'</tr>').join('');
  panel.innerHTML='<header><h2>Итоги '+(single?'за '+date(from):date(from)+' — '+date(to))+'</h2><span class="hint">Весь проект · фильтры SKU ниже не меняют сводку</span></header>'+
   '<div class="picked-grid">'+list.join('')+'</div><p class="hint picked-status">'+status+'</p>'+
   '<details '+((detailsOpen??single)?'open':'')+'><summary>Реклама по артикулам · '+fmt.format(m.advertised.length)+' SKU</summary>'+
   (items?'<div class="picked-scroll"><table class="picked-table"><thead><tr><th>Артикул / nmID</th><th>Расход ↓</th><th>Выкупы, шт.</th>'+(finance?'<th>ЧП товара до отдельной логистики и штрафов</th>':'')+'</tr></thead><tbody>'+items+'</tbody></table></div>':'<p class="hint">Нет рекламных расходов за выбранные даты.</p>')+
   (m.advertised.length>10?'<button type="button" data-picked-toggle>'+(open?'Показать первые 10':'Показать все '+fmt.format(m.advertised.length))+'</button>':'')+'</details>';
  panel.querySelector('summary').onclick=()=>{detailsOpen=!panel.querySelector('details').open;};
  const b=panel.querySelector('[data-picked-toggle]');
  if(b)b.onclick=()=>{detailsOpen=true;open=!open;sync();panel.querySelector('[data-picked-toggle]')?.focus();};
  const signalText=document.querySelector('[data-pakkom-rolling] .cardhead .hint');
  if(signalText)signalText.textContent='Сигналы на '+date(to)+' · по SKU выбранного периода';
 }
 function resetInvalidFilters(){
  const {single,incomplete}=cut();
  if(!single&&!incomplete)return;
  if(incomplete||!['all','negative','noads','normal','control','critical'].includes(state.quick))state.quick='all';
  if(incomplete){
   state.cpo='all';
   if(!isOwner())state.status='all';
   for(const id of ['fCpo','fStatus']){const el=document.getElementById(id);if(el)el.value='all';}
  }
  document.querySelectorAll('.quick').forEach(el=>el.classList.toggle('on',el.dataset.q===state.quick));
 }
 return {sync,resetInvalidFilters,cut,signals:{get asOf(){return state.to;},evaluate(k){return signals()?.evaluate(k)||{...neutral,asOf:state.to};}}};
}
function applyPakkomSelectedPeriodV1(source){
 if(!source.includes('function syncRangeV17(){')||source.includes('id="pakkom-period-style-v1"'))return source;
 const css=`<style id="pakkom-period-style-v1">
 #pakkomPeriodV1{margin:8px 0 12px;padding:12px;border:1px solid var(--bd,var(--line,#263b58));border-radius:8px;background:var(--p,var(--card,#13223a))}
 #pakkomPeriodV1 header{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;margin:0 0 8px;padding:0}
 #pakkomPeriodV1 h2{margin:0;font-size:17px}
 .picked-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:7px}
 .picked-kpi{padding:7px 9px;border:1px solid var(--bd,var(--line,#263b58));border-radius:6px;min-width:0}
 .picked-kpi span,.picked-id{display:block;color:var(--mut,#90a7bf);font-size:12px}
 .picked-kpi b{font-size:15px;display:block;margin-top:3px;font-variant-numeric:tabular-nums}
 .picked-status{margin:8px 0}
 #pakkomPeriodV1 summary{cursor:pointer;font-weight:650;padding:4px 0}
 #pakkomPeriodV1 button{margin-top:8px}
 .picked-scroll{overflow:auto}
 #pakkomPeriodV1 .picked-table{width:100%;table-layout:auto;min-width:0;border-collapse:collapse}
 #pakkomPeriodV1 th,#pakkomPeriodV1 td{position:static;width:auto;min-width:0;padding:5px 8px;font-size:12px;border-bottom:1px solid var(--bd,var(--line,#263b58));text-align:right}
 #pakkomPeriodV1 th:first-child,#pakkomPeriodV1 td:first-child{text-align:left;white-space:normal}
 #pakkomPeriodV1 td:not(:first-child){white-space:nowrap;font-variant-numeric:tabular-nums}
 #pakkomPeriodV1 .picked-negative{color:#ff858e}
 html[data-pakkom-day=true] :is(#prioritiesV11,[data-pakkom-rolling],.signal-rules-v11,.signal-evidence-v11,.signal-column-v11,[data-pakkom-legacy-kpis],[data-sig],.quick:is([data-q$=fall],[data-q$=growth],[data-q=stopped],[data-q=inactive],[data-q=cpoworse],[data-q=cporisk],[data-q=urgent],[data-q=scale])),
 html[data-pakkom-partial=true] :is(#prioritiesV11,[data-pakkom-rolling],.signal-rules-v11,.signal-evidence-v11,.signal-column-v11,[data-pakkom-legacy-kpis],[data-sig],#fCpo,#fStatus,.quick:not([data-q=all]):not([data-q=negative]):not([data-q=noads])){display:none!important}
 .sig-urgent{color:#ff8c95!important}
 </style>`;
 const helpers=[pakkomPeriodModelV1,pakkomPeriodUiV1].map(f=>f.toString()).join('\n');
 let html=source.replace('</head>',()=>css+'</head>');
 html=html.replace('function syncRangeV17(){',()=>helpers+'\nconst pakkomPickedV1=pakkomPeriodUiV1();\nfunction syncRangeV17(){');
 html=html.replace('const signalEngineV11=createPakkomSignalsV11(DATA.daily,canonicalSkuKey);','const signalEngineV11={get asOf(){return pakkomPickedV1.signals.asOf;},evaluate(k){return pakkomPickedV1.signals.evaluate(k);}};');
 html=html.replace(" $('rangeErrorV17').textContent='';$('rangeErrorV17').hidden=true;"," $('rangeErrorV17').textContent='';$('rangeErrorV17').hidden=true;\n pakkomPickedV1.resetInvalidFilters();pakkomPickedV1.sync();");
 html=html.replace("const rs=DATA.daily.filter(r=>(state.cat==='all'","const rs=DATA.daily.filter(r=>r.iso>=state.from&&r.iso<=state.to&&(state.cat==='all'");
 html=html.replace('const all=groups(DATA.daily.filter(filtersOk)),defs','const all=groups(baseRows()),defs');
 html=html.replace("if(!baseRows().some(r=>canonicalSkuKey(r)===key)){state.base='all';state.from=rangeFirstV17;state.to=rangeLastV17}","if(!baseRows().some(r=>canonicalSkuKey(r)===key))return;");
 html=html.replace("if(!base().some(r=>canonicalSkuKey(r)===key)){state.week='history';state.from=rangeFirstV17;state.to=rangeLastV17}","if(!base().some(r=>canonicalSkuKey(r)===key))return;");
 html=html.replace('Категория и поиск учитываются; выбранные даты и фильтр CPO не скрывают риски здесь.','Показаны только SKU выбранного периода с учётом категории и поиска.');
 html=html.replace('Сигналы последних дней считаются независимо от базового периода','Сигналы на конец выбранного периода');
 html=html.replace('Все сравнения заканчиваются последней датой отчёта.','Сравнения заканчиваются последней датой выбранного периода.');
 html=html.replace("function statusBase(g){const s=signal(g)","function statusBase(g){if(pakkomPickedV1.cut().incomplete)return {status:'control',label:'Заказы неполные'};const s=signal(g)");
 if(html.includes('function agg(rows){')){
 html=html.replace('function agg(rows){','function pakkomOriginalPickedAggV1(rows){');
 html=html.replace('function syncRangeV17(){',`function agg(rows){
  const m=pakkomOriginalPickedAggV1(rows);
  if(pakkomPickedV1.cut().incomplete){m.cpo=null;m.drr=null;m.buyout=null;}
  return m;
 }
 function syncRangeV17(){`);
 }
 return html;
}
if(typeof module!=='undefined'&&module.exports)module.exports={applyPakkomSelectedPeriodV1,pakkomPeriodModelV1};
