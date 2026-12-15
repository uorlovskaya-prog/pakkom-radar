/* Radar only. Operational data are public; public KPIs approved 14 Dec 2026. Owner data and prior sealed releases stay separate. */
function pakkomRadarBlockV2(source){
 const startMarker='<script id="data" type="application/json">', endMarker='</scr'+'ipt>';
 const start=source.indexOf(startMarker)+startMarker.length,end=source.indexOf(endMarker,start);
 if(start<startMarker.length||end<start)throw Error('Missing Radar data');
 return {start,end,data:JSON.parse(source.slice(start,end))};
}
function pakkomRadarWriteV2(source,block,data){return source.slice(0,block.start)+JSON.stringify(data).replace(/</g,'\\u003c')+source.slice(block.end)}
function applyPakkomRadarExcelV2(source,update,financePath){
 const block=pakkomRadarBlockV2(source),d=block.data;
 if(update.schema!=='pakkom-radar-excel-v2'||d.through!==update.expectedThrough||d.financialThrough!==update.expectedThrough||!/^data\/radar-profit-\d{8}\.json$/.test(financePath)||!/^[a-f0-9]{64}$/.test(update.sourceSha256))throw Error('Radar update mismatch');
 const iso=s=>s.split('.').reverse().join('-'),last=iso(update.through),first=update.from;
 const shift=(s,k)=>{const a=new Date(s+'T00:00:00Z');a.setUTCDate(a.getUTCDate()+k);return a.toISOString().slice(0,10)};
 const monday=s=>shift(s,-(new Date(s+'T00:00:00Z').getUTCDay()+6)%7);
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
 const nmid=v=>String(v||'').replace(/\.0$/,'');
 const byId=new Map(),byName=new Map(),oldRows=new Map();
 for(const row of [...d.daily].sort((a,b)=>a.iso.localeCompare(b.iso))){
  const id=nmid(row.nmId);if(id)byId.set(id,row);
  const key=norm(row.sku);if(!byName.has(key))byName.set(key,new Map());byName.get(key).set(id||'NAME:'+key,row);
  oldRows.set(row.iso+'|'+(id?'NMID:'+id:'NAME:'+key),row);
 }
 const resolve=(sku,id)=>{if(id&&byId.has(id))return byId.get(id);const hits=byName.get(norm(sku));return hits?.size===1?[...hits.values()][0]:null;};
 const publicFields=['date','iso','week','sku','nmId','skuKey','category','subcategory','ordersQty','ordersRub','ordersNetRub','salesQty','returnsQty','buyoutsQty','reportBuyoutsQty','ads','cpoStd','cpoMax','cpo','drr','financialComplete','roi','profitPerBuyout'];
 const historical=d.daily.filter(r=>r.iso<first).map(r=>Object.fromEntries(publicFields.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])));
 const newRows=[],weeks=new Map(),unknown=new Set();let cursor=first;
 for(const [date,values,checks] of update.days){
  if(date!==cursor||date>last||!Array.isArray(values)||!values.length||checks.length!==7)throw Error('Incomplete Radar dates');
  const sums=Array(7).fill(0),seen=new Set();
  for(const [j,row] of values.entries()){
   if(row.length!==8||!Number.isSafeInteger(row[0])||!row.slice(1).every(Number.isFinite))throw Error('Invalid public Radar row');
   const c=update.catalog[row[0]];if(!Array.isArray(c)||c.length!==6)throw Error('Missing Radar catalog');
   const [sku,id0,forcedCat,forcedSub,cpoStd,cpoMax]=c,id=nmid(id0),key=id?'NMID:'+id:'NAME:'+norm(sku);
   if(!sku||seen.has(key))throw Error('Duplicate Radar daily row');seen.add(key);
   const [ordersQty,ordersRub,ordersNetRub,salesQty,returnsQty,buyoutsQty,ads]=row.slice(1);
   if(![ordersQty,salesQty,returnsQty,buyoutsQty].every(Number.isSafeInteger)||salesQty-returnsQty!==buyoutsQty||Math.abs(ordersRub*.7-ordersNetRub)>.011)throw Error('Radar quantity or order basis mismatch');
   for(let k=0;k<7;k++)sums[k]+=row[k+1];
   const previous=resolve(sku,id),category=forcedCat||previous?.category||'Не определено',subcategory=forcedSub||previous?.subcategory||'Не определено';
   if(!forcedCat&&!previous)unknown.add(id||sku);
   const old=oldRows.get(date+'|'+key);
   newRows.push({date:date.split('-').reverse().join('.'),iso:date,week:monday(date),sku,nmId:id,skuKey:key,category,subcategory,ordersQty,ordersRub,ordersNetRub,salesQty,returnsQty,buyoutsQty,reportBuyoutsQty:old?.reportBuyoutsQty??null,ads,cpoStd,cpoMax,cpo:ordersQty?ads/ordersQty:null,drr:ordersRub?ads/ordersRub:null,financialComplete:true,radarRowId:date+'|'+j});
  }
  if(sums.some((x,k)=>!Number.isFinite(checks[k])||Math.abs(x-checks[k])>.011))throw Error('Public Radar Excel totals mismatch: '+date);
  weeks.set(monday(date),date);cursor=shift(cursor,1);
 }
 if(shift(cursor,-1)!==last||!newRows.length)throw Error('Missing Radar end date');
 d.daily=historical.concat(newRows);d.weeks=(d.weeks||[]).filter(w=>!weeks.has(w.key));
 for(const [key,end] of weeks){const short=s=>s.slice(8)+'.'+s.slice(5,7);d.weeks.push({key,start:key,end,label:short(key)+'–'+short(end)})}
 d.weeks.sort((a,b)=>a.key.localeCompare(b.key));
 // Keep this public release on a strict operational allowlist. No owner financial fields or aggregates are copied.
 const out={through:update.through,financialThrough:update.through,weeks:d.weeks,daily:d.daily,ordersAmountBasis:'with_commission',ordersCommissionRate:.3,ordersSourceBasis:'after_commission',note:'Заказы с комиссией — оценка по согласованной модели. Выкупы — нетто. ЧП и маржинальность за выбранный период.',radarReleaseId:update.id,radarSourceSha256:update.sourceSha256,radarFinanceFrom:first,radarFinancePath:financePath,radarUnclassifiedCount:unknown.size};
 return pakkomRadarWriteV2(source,block,out);
}
// Keep previously published operations and each sealed finance release intact.
function appendPakkomRadarExcelV2(source,update,financePath){
 const block=pakkomRadarBlockV2(source),prior=block.data;
 const last=prior.through.split('.').reverse().join('-'),next=new Date(last+'T00:00:00Z');
 next.setUTCDate(next.getUTCDate()+1);
 if(update.from!==next.toISOString().slice(0,10)||prior.daily.some(r=>r.iso>=update.from))throw Error('Radar append must be contiguous');
 const result=pakkomRadarBlockV2(applyPakkomRadarExcelV2(source,update,financePath)).data;
 const priorSeal={id:prior.radarReleaseId,through:prior.through,from:prior.radarFinanceFrom,sourceSha256:prior.radarSourceSha256,path:prior.radarFinancePath};
 const newSeal={id:result.radarReleaseId,through:result.through,from:update.from,sourceSha256:result.radarSourceSha256,path:financePath};
 result.daily=prior.daily.concat(result.daily.filter(r=>r.iso>=update.from));
 result.radarFinanceReleases=[...(prior.radarFinanceReleases||[priorSeal]),newSeal];
 result.radarFinanceFrom=prior.radarFinanceFrom;
 const dates=update.days.map(([iso])=>iso);
 let provisionalDays=update.provisional===true?dates:[];
 if(Object.hasOwn(update,'provisionalDays')){
  const selected=update.provisionalDays;
  if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(day=>!dates.includes(day))||update.provisional!==(selected.length>0))throw Error('Invalid Radar provisional dates');
  provisionalDays=selected;
 }
 result.radarProvisionalDays=[...(prior.radarProvisionalDays||[]),...provisionalDays];
 if(update.publicationNotes){
  const notes=update.publicationNotes;
  if(typeof notes!=='object'||Array.isArray(notes)||Object.entries(notes).some(([day,value])=>!dates.includes(day)||typeof value!=='string'||value.length>500||Object.hasOwn(prior.radarPublicationNotes||{},day)))throw Error('Invalid Radar publication note');
  result.radarPublicationNotes={...(prior.radarPublicationNotes||{}),...notes};
 }else if(prior.radarPublicationNotes)result.radarPublicationNotes=prior.radarPublicationNotes;
 return pakkomRadarWriteV2(source,block,result);
}
// Use recent complete dates from the sealed Radar register, not the current date filter.
function pakkomRadarScenarioDates(data){
 const end=String(data.financialThrough||data.through||'').split('.').reverse().join('-');
 const pending=new Set(data.radarProvisionalDays||[]),eligible=new Map();
 for(const r of data.daily||[]){
  if(r.iso>end||pending.has(r.iso))continue;
  eligible.set(r.iso,(eligible.get(r.iso)??true)&&r.financialComplete===true&&!!r.radarRowId);
 }
 return [...eligible.entries()].filter(([,ok])=>ok).map(([iso])=>iso).sort().slice(-14);
}
function pakkomRadarScenario80(rows,dates,finance){
 if(dates.length!==14||!rows.length)return null;
 let profit=0,orders=0,buyouts=0,ads=0;
 for(const r of rows){
  const value=finance.get(r.radarRowId);
  if(!Number.isFinite(value?.[0])||![r.ordersQty,r.buyoutsQty,r.ads].every(Number.isFinite))return null;
  profit+=value[0];orders+=r.ordersQty;buyouts+=r.buyoutsQty;ads+=r.ads;
 }
 if(!(orders>0&&buyouts>0))return null;
 // Daily model: the advertising component net of its effect on model VAT stays fixed.
 const advertisingNet=ads*(100/122);
 return (profit+advertisingNet)/buyouts*(orders*.8)-advertisingNet;
}
function applyPakkomRadarViewV2(source,feed){
 if(feed){
  const block=pakkomRadarBlockV2(source),data=block.data,rows=data.daily.filter(r=>r.radarRowId);
  if(feed.through!==data.through||feed.metrics.length!==rows.length)throw Error('Radar KPI coverage mismatch');
  data.radarMetrics=rows.map((r,i)=>{
   const [key,id,p,m,roi]=feed.metrics[i];
   if(key!==r.radarRowId||id!==(r.nmId||r.sku)||!Number.isFinite(p)||![m,roi].every(x=>x===null||(Number.isFinite(x)&&x!==0)))throw Error('Invalid Radar KPI '+key);
   return [p,m,roi];
  });
  const early=data.daily.filter(r=>!r.radarRowId);
  if(early.length!==feed.history.length)throw Error('Missing historical KPIs');
  data.radarHistory=early.map((r,i)=>{
   const [day,id,p,m,roi]=feed.history[i];
   if(day!==r.iso||id!==(r.nmId||r.sku)||!Number.isFinite(p)||![m,roi].every(x=>x===null||(Number.isFinite(x)&&x!==0)))throw Error('Historical KPI mismatch '+day);
   return [p,m,roi];
  });
  source=pakkomRadarWriteV2(source,block,data);
 }
 let html=source;
 function once(a,b){if(html.split(a).length!==2)throw Error('Radar view anchor mismatch: '+a.slice(0,100));html=html.replace(a,()=>b)}
 // Keep operational columns and show two financial outcomes in the SKU table.
 once("['ordersRub','Заказы с комиссией WB, ₽'],['ordersQty','Заказы шт.']","['ordersQty','Заказы, шт.'],['ordersRub','Заказы, ₽ (оценка)']");
 once("['ads','Реклама'],['cpo','CPO'],['roi','ROI'],['profitPerBuyout','ЧП / 1 выкуп']","['ads','Реклама, ₽'],['drr','ДРР, %'],['cpo','CPO / норма'],['profitPerBuyout','ЧП на 1 выкуп, ₽'],['margin','ЧП, %']");
 once("'buyout','ads','cpo','roi','profitPerBuyout'","'buyout','ads','drr','cpo','profitPerBuyout','margin'");
 once('function agg(rows){','function pakkomLegacyAggV2(rows){');
 once('function historicalStatusV11(g){',`function agg(rows){
  const s=pakkomLegacyAggV2(rows);

  s.profit=null;s.margin=null;

  const values=rows.map(r=>r.radarRowId?radarFinanceRowsV2.get(r.radarRowId):radarHistory.get(r));
  if(!values.every(Boolean)){s.roi=null;s.profitPerBuyout=null;return s;}
  const profit=values.reduce((a,r)=>a+r[0],0);
  const ratio=k=>{
   const weight=values.reduce((a,r)=>r[k]===null?a:a+r[0]/r[k],0);
   return weight>1e-7?profit/weight:null;
  };
  s.profit=profit;s.margin=ratio(1);s.roi=ratio(2);s.profitPerBuyout=s.buyoutsQty>0?profit/s.buyoutsQty:null;
  return s;
 }
 function historicalStatusV11(g){`);
 const kpis=html.match(/function renderKpis\(\)\{[^\n]+/)[0];
 once(kpis,`function renderKpis(){
  const gs=groups(baseRows());
  const defs=[['urgentfall','Срочное падение',2,'bad'],['systemfall','Системное падение',7,'warn'],['stronggrowth','Сильный рост',2,'good'],['systemgrowth','Системный рост',7,'cyan']];
  $('kpis').innerHTML=defs.map(([key,label,n,tone])=>{
   const count=gs.filter(g=>signalMatchesV11(signal(g),key)).length;
   return '<button type="button" class="kpi" data-move="'+key+'" aria-pressed="'+(state.quick===key)+'"><span>'+label+' · '+n+' '+(n===2?'дня':'дней')+'</span><b class="'+tone+'">'+count+' SKU</b></button>';
  }).join('');
  document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>setQuick(state.quick===b.dataset.move?'all':b.dataset.move));
 }`);
 once('<td class="num">${money(m.ads)}</td>','<td class="num">${money(m.ads)}</td><td class="num">${pct(m.drr)}</td>');
 once('state.from=from;state.to=to;state.expanded=null;','state.from=from;state.to=to;');
 once('function renderTable(){const gs=getGroups();', 'function renderTable(){const gs=getGroups();if(gs.length===1&&state.search&&state.search!==lastRadarSearch){state.expanded=gs[0].key}lastRadarSearch=state.search;');
 once('const all=groups(DATA.daily.filter(filtersOk)),defs','const all=groups(baseRows()),defs');
 once('${signalEvidenceV11(g)}','${signalEvidenceV11(g).replace(/Расход: [^<]+?Стандарт:/,"Стандарт:")}');
 once('<td class="num">${money(m.ordersRub)}</td><td class="num">${num(m.ordersQty)}</td>','<td class="num">${num(m.ordersQty)}</td><td class="num">${money(m.ordersRub)}</td>');
 once('<td class="num">${pct(m.roi)}</td><td class="num">${money(m.profitPerBuyout)}</td>','${radarFinanceCellsV6(m)}');
 once("<span class=\"cpo-dot-v1 cpo-${pakkomCpoLevelV1(m).code}\"></span>${money(m.cpo)}",'${money(m.cpo)} / ${money(m.cpoStd)}');
 once('<div class="box"><h3>Динамика за базовый период</h3>','<div class="box radar-dynamics-v4"><h3>Динамика · ${rangeLabelV17()}</h3>');
 once('<div class="box"><h3>Сигналы</h3>','<div class="box radar-signals-v4"><h3>Сигналы</h3>${radarFinanceCardV3(g)}');
 once("const count=all.filter(g=>signalMatchesV11(signal(g),q)).length;return `<button class=\"q ${state.quick===q?'on':''}\" data-q=\"${q}\"><b>${label}</b><span>${count} SKU</span></button>`","const count=all.filter(g=>signalMatchesV11(signal(g),q)).length;return `<button class=\"q ${state.quick===q?'on':''}\" data-q=\"${q}\" title=\"${esc(label)} · ${count} SKU\"><b>${esc(radarShortSignalV4(q,label))}</b><span>${count}</span></button>`");
 for(const [key,original,short] of [
  ['criticalfall','Критическое падение','Крит. падение'],['sustainedfall','Устойчивое падение 5д','Падение 5д'],['longfall','Длительное снижение','Долгое снижение'],
  ['urgentfall','Срочное падение 2д','Падение 2д'],['systemfall','Систематическое падение 7д','Падение 7д'],
  ['stronggrowth','Сильный рост 2д','Рост 2д'],['systemgrowth','Систематический рост 7д','Рост 7д'],['scale','Кандидат на рост','К росту']
 ])once('<button class="quick" data-q="'+key+'">'+original+'</button>','<button class="quick" data-q="'+key+'" title="'+original+'">'+short+'</button>');
 once('<button id="last7RangeV17"', '<button id="lastDayRadar" type="button">Последний день</button><button id="last7RangeV17"');
 once("$('last7RangeV17').onclick", "$('lastDayRadar').onclick=()=>setRangeV17(rangeLastV17,rangeLastV17); $('last7RangeV17').onclick");
 once("const rows=DATA.daily.filter(r=>rowKey(r)===g.key&&r.iso>=state.from&&r.iso<=state.to).sort((a,b)=>b.iso.localeCompare(a.iso));let d=",`const byDay=new Map();for(const r of DATA.daily.filter(r=>rowKey(r)===g.key&&r.iso>=state.from&&r.iso<=state.to)){if(!byDay.has(r.iso))byDay.set(r.iso,[]);byDay.get(r.iso).push(r)}const rows=[...byDay].sort((a,b)=>a[0].localeCompare(b[0])).map(([iso,rs])=>({...agg(rs),iso,date:rs[0].date}));let d=`);
 once('<th>Дата</th><th>Заказы с комиссией WB, ₽</th><th>Заказы</th><th>Выкуп</th><th>Реклама</th><th>CPO</th><th>Статус рекламы</th><th>ROI</th><th>ЧП / 1 выкуп</th>','<th>Дата</th><th>Заказы, шт.</th><th>Заказы, ₽</th><th>Выкуп, шт.</th><th>Реклама, ₽</th><th>ДРР</th><th>CPO, ₽</th><th>Статус рекламы</th>');
 once('<td class="num">${money(r.ordersRub)}</td><td class="num">${num(r.ordersQty)}</td>','<td class="num">${num(r.ordersQty)}</td><td class="num">${money(r.ordersRub)}</td>');
 once('<td class="num">${money(r.ads)}</td><td class="num">${money(r.cpo)}</td>','<td class="num">${money(r.ads)}</td><td class="num">${pct(r.drr)}</td><td class="num">${money(r.cpo)}</td>');
 once('<td class="num">${pct(r.roi)}</td><td class="num">${money(r.profitPerBuyout)}</td>','');
 once("<div class=\"summary\"><div class=\"sum\"><div class=\"sl\">Δ последние 2 дня</div><div class=\"sv\">${pct(sig.c2.dO)}</div></div><div class=\"sum\"><div class=\"sl\">Предыдущие 2 дня</div><div class=\"sv\">${num(sig.c2.prev.ordersQty)} заказов</div></div><div class=\"sum\"><div class=\"sl\">Δ последние 7 дней</div><div class=\"sv\">${pct(sig.c7.dO)}</div></div><div class=\"sum\"><div class=\"sl\">Предыдущие 7 дней</div><div class=\"sv\">${num(sig.c7.prev.ordersQty)} заказов</div></div><div class=\"sum\"><div class=\"sl\">Δ CPO 2 дня</div><div class=\"sv\">${pct(sig.c2.dCpo)}</div></div><div class=\"sum\"><div class=\"sl\">Рекомендация","<div class=\"summary radar-signal-summary-v5\">${radarOrderMovesV5(sig)}<div class=\"sum\"><div class=\"sl\">Рекомендация");
 once("$('through').textContent=DATA.through;initRangeV17('all');","$('through').textContent=DATA.through;initRangeV17('last7');");
 once("};initRangeV17('all');$('fCat')","};initRangeV17('last7');$('fCat')");
 once('function renderAll(){renderKpis();renderQueues();renderTable();renderPrioritiesV11()}','function renderAll(){renderKpis();renderQueues();renderTable();renderPrioritiesV11();renderRadarFinanceNoticeV2()}');
 once('<header><div class="meta">Данные по <b id="through"></b></div></header>','<header><div class="meta">Данные по <b id="through"></b></div></header><p class="hint" id="radarFinanceNoticeV2" role="status" aria-live="polite"></p>');
 once('</head>',`<style id="radar-finance-v2-css">
 /* Radar-only layout: compact header, single-line signal controls and matched table widths. */
 .wrap>header{gap:8px;padding:0 0 4px;margin-bottom:4px;min-height:0}
 #radarFinanceNoticeV2{font-size:14px;margin:0 0 5px;line-height:1.3}
 .date-range-controls-v17,.filters{gap:5px;padding:5px 6px;margin-bottom:5px;width:fit-content;max-width:100%;box-sizing:border-box}
 .date-range-controls-v17{position:relative}
 .date-range-controls-v17 .fg,.filters .fg{gap:2px}
 .date-range-controls-v17 .fg input{box-sizing:border-box;width:125px}
 .date-range-controls-v17 select{width:172px}
 .date-range-controls-v17 button,.date-range-controls-v17 input,.date-range-controls-v17 select,.filters button,.filters input,.filters select{padding:4px 6px;min-height:24px;white-space:nowrap}
 .filters select{width:clamp(99px,11vw,155px)}#fSearch{min-width:0;width:clamp(148px,16vw,220px)}
 #rangeSummaryV17{position:static;font-size:13px;font-weight:650;line-height:1.5;color:inherit}
 #kpis{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
 #kpis button{display:flex;align-items:center;justify-content:space-between;gap:4px;text-align:left;min-height:44px;font-size:13px;white-space:normal}
 #kpis b{font-size:16px;white-space:nowrap}#kpis [aria-pressed=true]{border-color:#65a6ff}
 @media(max-width:980px){#kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:600px){#kpis button{align-items:flex-start;flex-direction:column}}
 #skuTable .radar-basis{font-size:13px;margin:6px 0;white-space:normal} #skuTable .radar-basis summary{cursor:pointer}
 #skuTable .radar-period{font-size:14px;font-weight:650;margin-bottom:6px}
 #skuTable .radar-scenario-v4{background:#10283a;border-color:#376584;white-space:normal}
 #skuTable .radar-scenario-v4 p b{font-size:20px;color:#99ddff}
 #skuTable .radar-scenario-v4 summary{font-size:13px}
 #skuTable .radar-dynamics-v4 .scroll{overflow:auto;scrollbar-width:auto}
 #skuTable .radar-dynamics-v4 tr:first-child th{position:sticky;top:0;z-index:1}
 #skuTable th[data-k="ads"]{width:7%} #skuTable th[data-k="ads"].sortable{color:#99ddff}
 @media(max-width:800px){#skuTable .radar-signals-v4{grid-row:1}}

 .quickbar,#queues{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;overflow-x:auto;padding:5px 6px;scrollbar-width:thin}
 .quickbar{margin-bottom:5px}
 .quickbar>.quick,#queues>.q{flex:0 0 auto;white-space:nowrap;display:inline-flex;align-items:center;gap:4px;line-height:1.2;font-size:10px;padding:3px 5px;min-height:23px}
 #queues>.q b{display:inline;margin:0;font-weight:750}#queues>.q span{font-size:9px;min-width:1ch;text-align:right}#queues>.q.on span{color:inherit}
 #skuTable{table-layout:fixed;width:100%;min-width:1210px}
 #skuTable th[data-k="status"]{width:5%}#skuTable th[data-k="signal"]{width:7%}#skuTable th[data-k="subcategory"]{width:7%}#skuTable th[data-k="sku"]{width:14%}
 #skuTable th[data-k="ordersQty"],#skuTable th[data-k="avgOrdersDay"],#skuTable th[data-k="buyoutsQty"],#skuTable th[data-k="buyout"],#skuTable th[data-k="drr"]{width:5%}
 #skuTable th[data-k="ordersRub"]{width:7%}#skuTable th[data-k="cpo"],#skuTable th[data-k="profitPerBuyout"]{width:9%}
 #skuTable th[data-k="margin"]{width:6%}#skuTable th[data-k="urgentDelta"],#skuTable th[data-k="systemDelta"]{width:5%}
 #skuTable>tbody>tr.skurow>td.num{white-space:nowrap;font-variant-numeric:tabular-nums}
 #skuTable .detailrow>td>.detail{box-sizing:border-box;width:min(100%,calc(100vw - 32px))}
 #skuTable .detailtop{grid-template-columns:minmax(0,1.9fr) minmax(290px,1fr);gap:8px}
 #skuTable .radar-dynamics-v4>.scroll{overflow:auto}
 #skuTable .radar-dynamics-v4 table{min-width:610px;table-layout:fixed;border-collapse:collapse;width:100%}
 #skuTable .radar-dynamics-v4 th,#skuTable .radar-dynamics-v4 td{padding:5px 6px;font-variant-numeric:tabular-nums;line-height:1.35;vertical-align:middle}
 #skuTable .radar-dynamics-v4 th,#skuTable .radar-dynamics-v4 td:first-child,#skuTable .radar-dynamics-v4 td.num{white-space:nowrap}
 #skuTable .radar-dynamics-v4 th:nth-child(1){width:15%}#skuTable .radar-dynamics-v4 th:nth-child(2){width:11%}#skuTable .radar-dynamics-v4 th:nth-child(3){width:14%}
 #skuTable .radar-dynamics-v4 th:nth-child(4){width:10%}#skuTable .radar-dynamics-v4 th:nth-child(5){width:13%}#skuTable .radar-dynamics-v4 th:nth-child(6){width:8%}
 #skuTable .radar-dynamics-v4 th:nth-child(7){width:10%}#skuTable .radar-dynamics-v4 th:nth-child(8){width:19%}
 .radar-economics-v3{margin:7px;min-width:0}
 .radar-actual-v4{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0 0 5px}
 .radar-actual-v4>div{border:1px solid var(--bd);border-radius:6px;padding:5px;min-width:0}.radar-actual-v4 dt{font-size:10px;color:var(--mut);margin-bottom:3px}
 .radar-actual-v4 dd{font-size:13px;font-weight:800;white-space:nowrap;margin:0;font-variant-numeric:tabular-nums}
 .radar-scenario-v4{padding:6px;border:1px solid var(--bd);border-radius:6px}.radar-scenario-v4 p{margin:2px 0}
 .radar-scenario-v4 details{margin-top:4px;font-size:11px;color:var(--mut)}.radar-scenario-v4 summary{cursor:pointer}
 .radar-signal-summary-v5{grid-template-columns:minmax(0,1fr)!important}
 #skuTable .radar-signal-summary-v5 .sl{font-size:14px}
 #skuTable .radar-move-v5{margin-top:8px;line-height:1.4;white-space:normal;font-variant-numeric:tabular-nums}
 #skuTable .radar-move-v5 b,#skuTable .radar-move-v5 b span{font-size:18px;font-weight:750}
 #skuTable .radar-move-v5 small{display:block;color:inherit;font-size:14px;margin-top:3px}
 #skuTable .radar-move-v5+.radar-move-v5{border-top:1px solid var(--bd);padding-top:8px}
 #skuTable .radar-actual-v4 dt{font-size:13px;white-space:normal}
 #skuTable .radar-actual-v4 dd,#skuTable .radar-scenario-v4 p b{font-size:16px;white-space:normal;overflow-wrap:anywhere}
 #skuTable .radar-scenario-v4{font-size:14px}
  @media(max-width:800px){#skuTable .detailtop{grid-template-columns:minmax(0,1fr)}}
 </style></head>`);
 const code=[pakkomRadarScenarioDates,pakkomRadarScenario80].map(fn=>fn.toString()).join('\n')+String.raw`
 // Aggregate signed daily percentages with their own weights. Null means zero base in this feed.
 const radarFinanceRowsV2=new Map(DATA.daily.filter(r=>r.radarRowId).map((r,i)=>[r.radarRowId,DATA.radarMetrics[i]]));
 const radarHistory=new Map(DATA.daily.filter(r=>!r.radarRowId).map((r,i)=>[r,DATA.radarHistory[i]]));
 let radarScenarioIndexV3=null,lastRadarSearch='';
 function radarShortSignalV4(q,label){
  return ({criticalfall:'Крит. падение',sustainedfall:'Падение 5д',longfall:'Долгое снижение',cporisk:'CPO выше нормы 7д'})[q]||label;
 }
 function radarFinanceMetricHintV5(){
  return 'За выбранный период. Если нет базы для расчёта, показатель не определён.';
 }
 const unitFormat=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 function radarUnitMoney(value){return unitFormat.format(value)+' ₽'}
 function radarFinanceCellsV6(m){
  const cell='<td class="num" title="'+esc(radarFinanceMetricHintV5())+'">';
  return cell+radarFinanceMetricV5(m.profitPerBuyout,radarUnitMoney)+'</td>'+cell+radarFinanceMetricV5(m.margin,pct)+'</td>';
 }
 function radarFinanceMetricV5(value,format){
  return Number.isFinite(value)?format(value):'—';
 }
 function radarOrderMovesV5(sig){
  const confirmedDates=new Set(DATA.radarProvisionalDays||[]);
  const short=d=>d.slice(8)+'.'+d.slice(5,7);
  const label=r=>short(r.from)+'–'+short(r.to);
  const item=(n,pair)=>{
   if(!pair?.valid||!pair.cur?.from||!pair.prev?.from)return '<div class="radar-move-v5">'+n+' · мало данных</div>';
   const r=pair.dO,dir=r===null?'Нет базы для сравнения':r===0?'Без изменений':(r>0?'Рост +':'Снижение ')+pct(r);
   const css=r===null||r===0?'':r<0?'bad':'good';
   const prelim=[...confirmedDates].some(d=>d>=pair.prev.from&&d<=pair.cur.to);
   return '<div class="radar-move-v5"><b>'+n+' · <span class="'+css+'">'+dir+'</span></b><small>'+
    label(pair.cur)+': '+num(pair.cur.ordersQty)+' шт. · '+label(pair.prev)+': '+num(pair.prev.ordersQty)+' шт.'+(prelim?' · есть предварительные дни':'')+'</small></div>';
  };
  return '<div class="sum"><div class="sl">Изменение заказов</div>'+item('2 дня',sig.c2)+item('7 дней',sig.c7)+'</div>';
 }
 function radarFinanceCardV3(g){
  const m=g.m;
  const fact='<dl class="radar-actual-v4"><div><dt>ЧП на 1 выкуп</dt><dd>'+radarFinanceMetricV5(m.profitPerBuyout,radarUnitMoney)+
    '</dd></div><div><dt>ЧП, %</dt><dd>'+radarFinanceMetricV5(m.margin,pct)+'</dd></div><div><dt>ROI</dt><dd>'+radarFinanceMetricV5(m.roi,pct)+'</dd></div></dl>';
  const open='<section class="radar-economics-v3" aria-label="Экономика товара за выбранный период"><div class="radar-period">Факт · '+rangeDateLabelV17(state.from)+' – '+rangeDateLabelV17(state.to)+'</div>'+fact;
  const lack=[m.buyoutsQty<=0?'нет чистых выкупов':'',m.margin===null?'нет положительной выручки':'',m.roi===null?'нет положительной себестоимости':''].filter(Boolean);
  const rangeHint=(lack.length?'<p class="hint">Прочерк за выбранный период — '+lack.join(', ')+'.</p>':'')+'<details class="radar-basis"><summary>Как получены показатели</summary><p>ЧП товара после рекламы и НДС, до штрафов и отдельной логистики. ЧП на выкуп = ЧП / выкупы за вычетом возвратов. ЧП, % = ЧП / выручка. ROI = ЧП / закупочная себестоимость.</p></details>';
  if(!radarScenarioIndexV3){
   const dates=pakkomRadarScenarioDates(DATA), chosen=new Set(dates), bySku=new Map();
   for(const r of DATA.daily){
    if(!chosen.has(r.iso))continue;
    const k=rowKey(r);if(!bySku.has(k))bySku.set(k,[]);bySku.get(k).push(r);
   }
   radarScenarioIndexV3={dates,bySku};
  }
  const {dates,bySku}=radarScenarioIndexV3;
  const result=pakkomRadarScenario80(bySku.get(g.key)||[],dates,radarFinanceRowsV2);
  const label=d=>d.split('-').reverse().join('.');
  const skipped=dates.length===14&&Date.parse(dates.at(-1))-Date.parse(dates[0])>13*86400000;
  const basis=dates.length===14
   ? '14 последних дней с полной отчётностью ('+label(dates[0])+'–'+label(dates.at(-1))+'). '+(skipped?'Предварительные дни пропущены. ':'')
   : 'Пока нет 14 дней с полной отчётностью. ';
  const detail=basis+(result===null&&dates.length===14?'Для этого SKU нет достаточной базы заказов или выкупов. ':'')+
   'При выкупе 80% сохраняются фактический рекламный бюджет и экономика выкупленной единицы до рекламы. Это сценарий, не фактическая прибыль.';
  return open+'<div class="radar-scenario-v4"><b>Прогноз · Чистая прибыль при 80% выкупа</b><p><b>'+(result===null?'Недостаточно данных':money(result))+'</b></p>'+
   '<details><summary>Как рассчитан прогноз</summary><p>'+esc(detail)+'</p></details></div>'+rangeHint+'</section>';
 }
 function renderRadarFinanceNoticeV2(){
  const note=document.getElementById('radarFinanceNoticeV2');if(!note)return;
  const days=(DATA.radarProvisionalDays||[]).filter(d=>d>=state.from&&d<=state.to);
  const pending=days.length?' '+days.map(d=>(DATA.radarPublicationNotes||{})[d]||('Реклама и ЧП за '+d.split('-').reverse().join('.')+' предварительные: включены только сопоставленные кампании.')).join(' '):'';

  note.textContent='Сигналы на '+DATA.through+'. ЧП и ROI — за выбранные даты. Прогноз при выкупе 80% — по 14 последним полным дням.'+pending;
  const from=document.getElementById('baseFrom'),to=document.getElementById('baseTo');
  if(from&&to)from.onchange=to.onchange=()=>{if(from.value&&to.value)applyRangeInputsV17()};
 }
 `;
 once('\ninit();\n</script>',code+'\ninit();\n</script>');
 return html;
}
if(typeof module!=='undefined'&&module.exports)module.exports={applyPakkomRadarExcelV2,appendPakkomRadarExcelV2,applyPakkomRadarViewV2,pakkomRadarScenarioDates,pakkomRadarScenario80};
