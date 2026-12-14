/* Radar only. Operational data are public; financial calculations remain in a separate encrypted release. */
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
 const out={through:update.through,financialThrough:update.through,weeks:d.weeks,daily:d.daily,ordersAmountBasis:'with_commission',ordersCommissionRate:.3,ordersSourceBasis:'after_commission',note:'Заказы с комиссией — оценка по согласованной модели. Выкупы — нетто. ЧП и маржинальность доступны отдельно.',radarReleaseId:update.id,radarSourceSha256:update.sourceSha256,radarFinanceFrom:first,radarFinancePath:financePath,radarUnclassifiedCount:unknown.size};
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
function applyPakkomRadarViewV2(source){
 let html=source;
 function once(a,b){if(html.split(a).length!==2)throw Error('Radar view anchor mismatch: '+a.slice(0,100));html=html.replace(a,()=>b)}
 // Keep operational columns and show two financial outcomes in the SKU table.
 once("['ordersRub','Заказы с комиссией WB, ₽'],['ordersQty','Заказы шт.']","['ordersQty','Заказы, шт.'],['ordersRub','Заказы, ₽ (оценка)']");
 once("['ads','Реклама'],['cpo','CPO'],['roi','ROI'],['profitPerBuyout','ЧП / 1 выкуп']","['ads','Реклама'],['drr','ДРР, %'],['cpo','CPO / норма'],['profitPerBuyout','ЧП на 1 выкуп, ₽'],['margin','ЧП, %']");
 once("'buyout','ads','cpo','roi','profitPerBuyout'","'buyout','ads','drr','cpo','profitPerBuyout','margin'");
 once('function agg(rows){','function pakkomLegacyAggV2(rows){');
 once('function historicalStatusV11(g){',`function agg(rows){
  const s=pakkomLegacyAggV2(rows);
  const modern=rows.some(r=>r.radarRowId),legacy=rows.some(r=>!r.radarRowId);
  s.profit=null;s.margin=null;
  if(!radarFinanceOpenV2){s.roi=null;s.profitPerBuyout=null;return s;}
  if(!modern)return s;
  const values=rows.map(r=>radarFinanceRowsV2.get(r.radarRowId));
  if(legacy||!values.every(Boolean)){s.roi=null;s.profitPerBuyout=null;return s;}
  const [profit,turnover,cost]=values.reduce((a,r)=>a.map((v,i)=>v+r[i]),[0,0,0]);
  s.profit=profit;s.margin=turnover>0?profit/turnover:null;s.roi=cost>0?profit/cost:null;s.profitPerBuyout=s.buyoutsQty>0?profit/s.buyoutsQty:null;
  return s;
 }
 function historicalStatusV11(g){`);
 once("kpi('CPO',money(m.cpo),'базовый период')","kpi('Реклама',money(m.ads),'за выбранный период'),kpi('CPO',money(m.cpo),'базовый период')");
 once("kpi('ROI',pct(m.roi),'базовый период')","kpi('ДРР',pct(m.drr),'реклама / оценка заказов'),kpi('ЧП товаров',money(m.profit),'без штрафов, до отдельной логистики'),kpi('ЧП, %',pct(m.margin),'ЧП / выручка'),kpi('ЧП на 1 выкуп',money(m.profitPerBuyout),'за выбранный период')");
 once('<td class="num">${money(m.ordersRub)}</td><td class="num">${num(m.ordersQty)}</td>','<td class="num">${num(m.ordersQty)}</td><td class="num">${money(m.ordersRub)}</td>');
 once('<td class="num">${money(m.ads)}</td><td class="num" title=','<td class="num">${money(m.ads)}</td><td class="num">${pct(m.drr)}</td><td class="num" title=');
 once('<td class="num">${pct(m.roi)}</td><td class="num">${money(m.profitPerBuyout)}</td>','<td class="num">${money(m.profitPerBuyout)}</td><td class="num">${pct(m.margin)}</td>');
 once('></span>${money(m.cpo)}</td>','></span>${money(m.cpo)} / ${money(m.cpoStd)}</td>');
 once('<div class="detail">${signalEvidenceV11(g)}','<div class="detail">${radarFinanceCardV3(g)}${signalEvidenceV11(g)}');
 once("const rows=DATA.daily.filter(r=>rowKey(r)===g.key&&r.iso>=state.from&&r.iso<=state.to).sort((a,b)=>b.iso.localeCompare(a.iso));let d=",`const byDay=new Map();for(const r of DATA.daily.filter(r=>rowKey(r)===g.key&&r.iso>=state.from&&r.iso<=state.to)){if(!byDay.has(r.iso))byDay.set(r.iso,[]);byDay.get(r.iso).push(r)}const rows=[...byDay].sort((a,b)=>b[0].localeCompare(a[0])).map(([iso,rs])=>({...agg(rs),iso,date:rs[0].date}));let d=`);
 once('<th>Дата</th><th>Заказы с комиссией WB, ₽</th><th>Заказы</th><th>Выкуп</th><th>Реклама</th><th>CPO</th><th>Статус рекламы</th><th>ROI</th><th>ЧП / 1 выкуп</th>','<th>Дата</th><th>Заказы, шт.</th><th>Заказы, ₽</th><th>Выкуп, шт.</th><th>Реклама</th><th>ДРР</th><th>CPO</th><th>Статус рекламы</th><th>ЧП, ₽</th><th>ЧП, %</th><th>ROI</th><th>ЧП / 1 выкуп</th>');
 once('<td class="num">${money(r.ordersRub)}</td><td class="num">${num(r.ordersQty)}</td>','<td class="num">${num(r.ordersQty)}</td><td class="num">${money(r.ordersRub)}</td>');
 once('<td class="num">${money(r.ads)}</td><td class="num">${money(r.cpo)}</td>','<td class="num">${money(r.ads)}</td><td class="num">${pct(r.drr)}</td><td class="num">${money(r.cpo)}</td>');
 once('<td class="num">${pct(r.roi)}</td><td class="num">${money(r.profitPerBuyout)}</td>','<td class="num">${money(r.profit)}</td><td class="num">${pct(r.margin)}</td><td class="num">${pct(r.roi)}</td><td class="num">${money(r.profitPerBuyout)}</td>');
 once('function renderAll(){renderKpis();renderQueues();renderTable();renderPrioritiesV11()}','function renderAll(){renderKpis();renderQueues();renderTable();renderPrioritiesV11();renderRadarFinanceNoticeV2()}');
 once('<header><div class="meta">Данные по <b id="through"></b></div></header>','<header><div class="meta">Данные по <b id="through"></b></div><button type="button" id="radarFinanceButtonV2">Финансовые показатели</button></header><p class="hint" id="radarFinanceNoticeV2" role="status" aria-live="polite"></p><dialog id="radarFinanceDialogV2"><form id="radarFinanceFormV2"><h3>Финансовые показатели Radar</h3><p>Введи отдельный код доступа. Пароль личного сайта владельца здесь не нужен.</p><label for="radarFinancePasswordV2">Код доступа</label><input id="radarFinancePasswordV2" type="password" autocomplete="current-password" required><p class="hint" id="radarFinanceMessageV2" aria-live="polite"></p><div class="radar-finance-buttons"><button type="button" id="radarFinanceCancelV2">Отмена</button><button type="submit" id="radarFinanceSubmitV2">Открыть</button></div></form></dialog>');
 once('</head>',`<style id="radar-finance-v2-css">
 #skuTable{table-layout:auto;min-width:1530px}#skuTable th[data-k]{width:auto}#skuTable th[data-k="sku"]{min-width:190px}#skuTable th[data-k="status"],#skuTable th[data-k="signal"]{min-width:100px}
 .detail .box:first-child table{min-width:900px;table-layout:auto}.detail .box:first-child .scroll{overflow:auto}
 .radar-economics-v3{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:8px;margin:0 0 8px}
 .radar-economics-v3 h3{margin:0 0 6px;font-size:13px}.radar-economics-v3 p{margin:4px 0}
 .radar-economics-v3 details{margin-top:5px;font-size:12px;color:var(--mut,#9cacc0)}.radar-economics-v3 summary{cursor:pointer}
 #radarFinanceButtonV2{white-space:nowrap}#radarFinanceNoticeV2{margin:0 0 7px;line-height:1.35}
 #radarFinanceDialogV2{background:var(--p,#122039);color:var(--tx,#e7eef8);border:1px solid var(--bd,#35506d);border-radius:10px;padding:20px;max-width:min(420px,calc(100vw - 32px));font:inherit}
 #radarFinanceDialogV2::backdrop{background:#0009}#radarFinanceDialogV2 input{display:block;width:100%;margin-top:5px;box-sizing:border-box}#radarFinanceDialogV2 h3{margin:0 0 8px}#radarFinanceDialogV2 p{white-space:normal;line-height:1.45} .radar-finance-buttons{display:flex;justify-content:flex-end;gap:8px}
 </style></head>`);
 const code=[pakkomRadarScenarioDates,pakkomRadarScenario80].map(fn=>fn.toString()).join('\n')+String.raw`
 let radarFinanceOpenV2=false,radarFinanceRowsV2=new Map();
 let radarScenarioIndexV3=null;
 function radarFinanceCardV3(g){
  if(!radarFinanceOpenV2)return '';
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
  return '<section class="radar-economics-v3" aria-label="Экономика товара">'+
   '<div class="box"><h3>Факт за выбранный период</h3><p>Выкуп <b>'+pct(g.m.buyout)+'</b> · ЧП на 1 выкуп <b>'+money(g.m.profitPerBuyout)+
   '</b></p><p>ЧП, % <b>'+pct(g.m.margin)+'</b> · ROI <b>'+pct(g.m.roi)+'</b></p></div>'+
   '<div class="box"><h3>Чистая прибыль при 80% выкупа</h3><p><b>'+money(result)+'</b></p>'+
   '<details><summary>Как рассчитано</summary><p>'+esc(detail)+'</p></details></div></section>';
 }
 function renderRadarFinanceNoticeV2(){
  const note=document.getElementById('radarFinanceNoticeV2');if(!note)return;
  const days=(DATA.radarProvisionalDays||[]).filter(d=>d>=state.from&&d<=state.to);
  const pending=days.length?' '+days.map(d=>(DATA.radarPublicationNotes||{})[d]||('Реклама и ЧП за '+d.split('-').reverse().join('.')+' предварительные: включены только сопоставленные кампании.')).join(' '):'';
  if(!radarFinanceOpenV2){note.textContent='Для актуальной ЧП, ЧП %, ROI и оценки прибыльности открой финансовые показатели. Операционные статусы доступны без кода.'+pending;return;}
  const start=DATA.radarFinanceFrom,short=start.split('-').reverse().join('.');
  note.textContent=(state.from<start?'За даты до '+short+' сохранены прежние ROI и ЧП на выкуп. Точные ЧП и ЧП % для смешанного периода не подтверждены. Выбери период с '+short+'.':'ЧП товаров — после рекламы и НДС, без штрафов и до отдельной логистики. ЧП % = ЧП / выручка; ROI = ЧП / себестоимость. Суммы заказов — оценка.')+pending;
 }
 function radarBytesV2(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
 async function radarHashV2(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')}
 async function radarDecodeFinanceV2(env,password,release){
  if(env.schema!=='pakkom-radar-finance-envelope-v2'||env.id!==release.id||env.through!==release.through||env.account?.kdf!=='PBKDF2-SHA256'||env.account.iterations!==600000)throw Error('Release mismatch');
  const enc=new TextEncoder(),sub=crypto.subtle,a=env.account,p=env.payload;
  const material=await sub.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
  const wrapping=await sub.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:radarBytesV2(a.salt),iterations:a.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
  const pkcs8=await sub.decrypt({name:'AES-GCM',iv:radarBytesV2(a.iv),additionalData:enc.encode('pakkom-radar-finance-key-v2')},wrapping,radarBytesV2(a.privateKeyCiphertext));
  let rsa;try{rsa=await sub.importKey('pkcs8',pkcs8,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt'])}finally{new Uint8Array(pkcs8).fill(0)}
  const raw=await sub.decrypt({name:'RSA-OAEP'},rsa,radarBytesV2(p.wrappedKey));let aes;try{aes=await sub.importKey('raw',raw,'AES-GCM',false,['decrypt'])}finally{new Uint8Array(raw).fill(0)}
  const compressed=await sub.decrypt({name:'AES-GCM',iv:radarBytesV2(p.iv),additionalData:enc.encode('pakkom-radar-finance-v2')},aes,radarBytesV2(p.ciphertext));
  const plain=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  try{if(await radarHashV2(plain)!==p.sha256)throw Error('Checksum mismatch');return JSON.parse(new TextDecoder().decode(plain))}finally{new Uint8Array(plain).fill(0);new Uint8Array(compressed).fill(0)}
 }
 function radarValidateFinanceV2(f,release){
  if(f.schema!=='pakkom-radar-profit-v2'||f.id!==release.id||f.sourceSha256!==release.sourceSha256||f.through!==release.through||f.from!==release.from)throw Error('Financial source mismatch');
  const end=release.through.split('.').reverse().join('-');
  const expect=new Set(DATA.daily.filter(r=>r.radarRowId&&r.iso>=release.from&&r.iso<=end).map(r=>r.radarRowId)),out=new Map();
  for(const [iso,rows,checks] of f.days){
   const sums=[0,0,0];if(!Array.isArray(rows)||checks.length!==3)throw Error('Invalid financial date');
   for(const [i,row] of rows.entries()){
    const k=iso+'|'+i;if(!expect.has(k)||out.has(k)||row.length!==3||!row.every(Number.isFinite))throw Error('Financial row mismatch');
    out.set(k,row);for(let j=0;j<3;j++)sums[j]+=row[j];
   }
   if(sums.some((v,i)=>!Number.isFinite(checks[i])||Math.abs(v-checks[i])>.011))throw Error('Financial totals mismatch');
  }
  if(out.size!==expect.size)throw Error('Incomplete financial data');return out;
 }
 function radarBindFinanceV2(){
  const btn=document.getElementById('radarFinanceButtonV2'),dialog=document.getElementById('radarFinanceDialogV2'),form=document.getElementById('radarFinanceFormV2'),password=document.getElementById('radarFinancePasswordV2'),msg=document.getElementById('radarFinanceMessageV2'),submit=document.getElementById('radarFinanceSubmitV2');
  let pending=false;
  btn.onclick=()=>{if(radarFinanceOpenV2){radarFinanceOpenV2=false;radarFinanceRowsV2.clear();btn.textContent='Финансовые показатели';renderAll();return}msg.textContent='';password.value='';dialog.showModal();password.focus()};
  document.getElementById('radarFinanceCancelV2').onclick=()=>{if(!pending)dialog.close()};
  dialog.addEventListener('cancel',e=>{if(pending)e.preventDefault()});
  form.onsubmit=async e=>{e.preventDefault();if(pending)return;pending=true;submit.disabled=true;msg.textContent='Проверяю доступ и данные…';let secret=password.value;password.value='';
   try{
    const releases=DATA.radarFinanceReleases||[{id:DATA.radarReleaseId,through:DATA.through,from:DATA.radarFinanceFrom,sourceSha256:DATA.radarSourceSha256,path:DATA.radarFinancePath}];
    const parts=await Promise.all(releases.map(async release=>{
     const res=await fetch(release.path,{cache:'no-store',credentials:'omit',redirect:'error'});if(!res.ok)throw Error('Unavailable finance file');
     return radarValidateFinanceV2(await radarDecodeFinanceV2(await res.json(),secret,release),release);
    }));
    secret='';
    const combined=new Map();
    for(const part of parts)for(const [id,row] of part){if(combined.has(id))throw Error('Duplicate financial row');combined.set(id,row);}
    if(combined.size!==DATA.daily.filter(r=>r.radarRowId).length)throw Error('Incomplete finance chain');
    radarFinanceRowsV2=combined;radarFinanceOpenV2=true;btn.textContent='Закрыть финансовые показатели';dialog.close();
    renderAll();
   }catch(error){radarFinanceOpenV2=false;radarFinanceRowsV2.clear();btn.textContent='Финансовые показатели';msg.textContent='Не удалось открыть. Проверь код доступа или обнови страницу.';}
   finally{secret='';submit.disabled=false;pending=false;}
  };
 }
 `;
 once('\ninit();\n</script>',code+'\ninit();\nradarBindFinanceV2();\n</script>');
 return html;
}
if(typeof module!=='undefined'&&module.exports)module.exports={applyPakkomRadarExcelV2,appendPakkomRadarExcelV2,applyPakkomRadarViewV2,pakkomRadarScenarioDates,pakkomRadarScenario80};
