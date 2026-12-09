/* Apply the inclusive From/To range to existing dashboard components. */
function applyPakkomDateChoiceV1(source){
 const marker='/* PAKKOM_ACTIVE_RANGE_V1 */';
 if(source.includes(marker)||!source.includes('/* PAKKOM_DATE_RANGE_V17:'))return source;
 const redraw=' syncRangeV17();if(render)renderAll();return true;';
 const auto='$(id).onchange=applyRangeInputsV17;';
 const label=" $('rangeSummaryV17').textContent='Показано: '+rangeLabelV17()+' включительно · Данные доступны: '+rangeLabelV17(rangeFirstV17,rangeLastV17);";
 if(![redraw,auto,label].every(a=>source.split(a).length===2))return source;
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
