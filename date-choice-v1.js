/* Extend the existing date picker only; no data or table rendering is replaced. */
function applyPakkomDateChoiceV1(source){
 const marker='/* PAKKOM_DAY_CHOICE_V1 */';
 if(source.includes(marker)||!source.includes('/* PAKKOM_DATE_RANGE_V17:'))return source;
 const start=" if(preset==='custom')return setRangeV17(state.from,state.to,'custom',render);";
 const init=" for(const id of [ids.from,ids.to])";
 const redraw=' syncRangeV17();if(render)renderAll();return true;';
 if(![start,init,redraw].every(anchor=>source.split(anchor).length===2))return source;
 return source.replace(start,()=>marker+'\n'+start+String.raw`
 if(preset.startsWith('day:')){
  const day=preset.slice(4);
  if(!rangeDatesV17.includes(day))return false;
  return setRangeV17(day,day,preset,render);
 }`)
 .replace(redraw,()=>String.raw` syncRangeV17();
 if(render){
  if(from===to&&SIGNAL_SITE_MODE_V11==='owner'&&typeof pakkomProfitMode!=='undefined')pakkomProfitMode='selected';
  renderAll();
 }
 return true;`)
 .replace(init,()=>String.raw` const dayOptions=rangeDatesV17.slice().reverse().map(d=>'<option value="day:'+d+'">'+rangeDateLabelV17(d)+'</option>').join('');
 $(ids.preset).insertAdjacentHTML('beforeend','<optgroup label="Отдельный день">'+dayOptions+'</optgroup>');
`+init);
}
if(typeof module!=='undefined'&&module.exports)module.exports={applyPakkomDateChoiceV1};
