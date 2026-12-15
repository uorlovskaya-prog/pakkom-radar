// Final display layer, after the sealed updates and their original checks.
function applyTiGerCatalog(source){
 const start='<script id="data" type="application/json">',a=source.indexOf(start);
 if(a<0)return source;
 const b=source.indexOf('</scr'+'ipt>',a+start.length);
 if(b<0)return source;
 const data=JSON.parse(source.slice(a+start.length,b));
 if(!Array.isArray(data.daily))return source;
 const names={
 '2095532418':'Костюм домашний пижама со штанами хлопковый · арт. 1 · 2095532418',
 '2245311243':'домашний костюм хлоп роза','2245311244':'домашний костюм хлоп бордо',
 '2245311245':'домашний костюм вис лимон','2245311246':'домашний костюм вис черный','2245311247':'домашний костюм вис шоколад'};
 const allocations={'2026-11-26':[1992,1000,1000,1985,1988],'2026-11-27':[1008,0,0,15,1012]};
 let index=0;
 const metrics=[],rows=[];
 for(const r of data.daily){
  const kpi=r.radarRowId&&data.radarMetrics?data.radarMetrics[index++]:null;
  const parts=allocations[r.iso];
  if(parts&&r.sku==='Реклама домашних костюмов'&&!r.nmId&&r.ads===parts.reduce((x,y)=>x+y,0)&&!r.ordersQty&&!r.buyoutsQty){
   for(const [i,ads] of parts.entries()){
    if(!ads)continue;
    const nmId=String(2245311243+i),ratio=ads/r.ads;
    const x={...r,nmId,skuKey:'NMID:'+nmId,sku:names[nmId],ads,category:'Пижамы',subcategory:'Пижамы'};
    if(kpi){
     x.radarRowId=r.radarRowId+'|'+nmId;
     metrics.push([kpi[0]*ratio,null,null]);
    }else{
     for(const key of ['vat','profit','profitAfterAds'])if(Number.isFinite(r[key]))x[key]=r[key]*ratio;
    }
    rows.push(x);
   }
  }else{
   if(Object.hasOwn(names,r.nmId)){
    r.category='Пижамы';r.subcategory='Пижамы';
    if(String(r.nmId)==='2095532418')r.sku=names[r.nmId];
   }
   rows.push(r);if(kpi)metrics.push(kpi);
  }
 }
 if(data.radarMetrics){
  if(index!==data.radarMetrics.length)throw Error('Missing SKU metrics');
  data.radarMetrics=metrics;
 }
 data.daily=rows;
 return (source.slice(0,a+start.length)+JSON.stringify(data).replace(/</g,'\\u003c')+source.slice(b))
 .replace('function matchesSkuSearch(row,query){return SKU_IDENTITY.matches(row,query)}',()=>String.raw`function matchesSkuSearch(row,query){
  if(row.category==='Пижамы'){
   const rest=String(query).toLowerCase().replace(/(^|\s)пижам[а-яё]*(?=\s|$)/gu,' ').trim();
   if(!rest)return true;
   return SKU_IDENTITY.matches(row,rest);
  }
  return SKU_IDENTITY.matches(row,query)
 }`);
}
/* Apply the inclusive From/To range to existing dashboard components. */
function applyPakkomDateChoiceV1(source){
 const marker='/* PAKKOM_ACTIVE_RANGE_V1 */';
 if(source.includes(marker)||!source.includes('/* PAKKOM_DATE_RANGE_V17:'))return source;
 const redraw=' syncRangeV17();if(render)renderAll();return true;';
 const auto='$(id).onchange=applyRangeInputsV17;';
 const label=" $('rangeSummaryV17').textContent='Показано: '+rangeLabelV17()+' включительно · Данные доступны: '+rangeLabelV17(rangeFirstV17,rangeLastV17);";
 if(![redraw,auto,label].every(a=>source.split(a).length===2))return source;
 source=applyTiGerCatalog(source);
 // Only reorder complete day rows inside the owner's expanded SKU, never the source series.
 source=source.replace('function detail(g){',()=>String.raw`
function detail(g){
 const markup=ownerSkuDetailMarkup(g);
 const dateKey=row=>{
  const m=row.match(/^<tr\b[^>]*>\s*<td\b[^>]*>\s*(\d{2})\.(\d{2})\.(\d{4})\s*<\/td>/i);
  return m?m[3]+m[2]+m[1]:null;
 };
 return markup.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi,table=>{
  const rowPattern=/<tr\b[^>]*>[\s\S]*?<\/tr>/gi;
  const rows=(table.match(rowPattern)||[]).filter(dateKey);
  if(rows.length<2)return table;
  rows.sort((a,b)=>dateKey(b).localeCompare(dateKey(a)));
  let i=0;
  return table.replace(rowPattern,row=>dateKey(row)?rows[i++]:row);
 });
}
function ownerSkuDetailMarkup(g){`);
 return source.replace(label,()=>marker+String.raw`
 $('rangeSummaryV17').textContent='Показатели за '+rangeLabelV17()+' включительно';
 $('rangeSummaryV17').hidden=false;`)
 .replace(redraw,()=>String.raw` syncRangeV17();
 if(render){
  if(SIGNAL_SITE_MODE_V11==='owner'&&typeof pakkomProfitMode!=='undefined')pakkomProfitMode='selected';
  renderAll();
 }
 return true;`)
 // Typing the first bound must not apply or overwrite the second. Enter and Apply remain active.
 .replace(auto,'$(id).onchange=null;')
 // Financial/detail renders use applied dates even when the fields contain an unsubmitted draft.
 .replaceAll("const from=$('dateFrom').value,to=$('dateTo').value;",'const from=state.from,to=state.to;')
 .replaceAll("const from=$('dateFrom').value,to=$('dateTo').value,",'const from=state.from,to=state.to,');
}
if(typeof module!=='undefined'&&module.exports)module.exports={applyPakkomDateChoiceV1};
