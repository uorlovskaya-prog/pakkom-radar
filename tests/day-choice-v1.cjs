'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {assemble,block,read,scripts}=require('./lightweight-loaders-v2.cjs');
const {applyPakkomDateChoiceV1}=require('../date-choice-v1');
function execute(html){
 const nodes=new Map();
 function elem(){return {value:'',dataset:{},hidden:false,innerHTML:'',textContent:'',style:{},setAttribute(){},addEventListener(){},removeEventListener(){},scrollIntoView(){},insertAdjacentHTML(pos,markup){assert.equal(pos,'beforeend');this.innerHTML+=markup;},
  classList:{contains:()=>false,toggle(){},add(){},remove(){}},querySelector(){return null;},querySelectorAll(){return [];}
 };}
 for(const m of html.matchAll(/\bid="([^"]+)"/g))nodes.set(m[1],elem());
 nodes.get('data').textContent=JSON.stringify(block(html,'data'));
 const doc={getElementById:id=>nodes.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[]};
 const context={document:doc,console,window:{addEventListener(){}},setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem(){}}};
 vm.createContext(context);
 for(const script of scripts(html))vm.runInContext(script,context,{timeout:20000});
 return {nodes,run:src=>vm.runInContext(src,context)};
}
const same=(run,code,result)=>assert.deepEqual(JSON.parse(run('JSON.stringify('+code+')')),result);
(async()=>{
 const rollback=process.env.PAKKOM_ROLLBACK_ROOT;
 const before=rollback&&await assemble('index.html',p=>fs.readFileSync(path.join(rollback,p),'utf8'));
 const after=await assemble('index.html');
 const raw=block(after.html,'data');
 if(before)assert.deepEqual(block(before.html,'data'),raw,'Published data changed');
 const {nodes,run}=execute(after.html);
 const previous=before&&execute(before.html);
 const oldCols=JSON.parse((previous||{run}).run('JSON.stringify(COLS)'));
 same(run,'COLS',oldCols);assert(oldCols.some(([k])=>k==='subcategory'));assert(oldCols.some(([k])=>k==='sku'));
 const f=nodes.get('fBase');
 assert(f.innerHTML.includes('<optgroup label="Отдельный день">'));
 assert(f.innerHTML.includes('value="day:2026-12-08">08.12.2026'));
 for(const date of ['2026-12-08','2026-12-07','2026-11-25']){
  f.onchange({target:{value:'day:'+date}});
  assert.equal(nodes.get('baseFrom').value,date);assert.equal(nodes.get('baseTo').value,date);
  assert.equal(f.value,'day:'+date);
  const rows=raw.daily.filter(r=>r.iso===date);
  const expect=k=>rows.reduce((s,r)=>s+(Number(r[k])||0),0);
  const totals=JSON.parse(run("JSON.stringify(agg(getGroups().flatMap(g=>g.rows)))"));
  for(const k of ['ordersQty','ordersRub','ads','buyoutsQty'])assert(Math.abs(totals[k]-expect(k))<.001);
  assert(nodes.get('kpis').innerHTML.includes('Реклама'));
  assert(nodes.get('skuTable').innerHTML.includes('Подкатегория'));
  assert(nodes.get('skuTable').innerHTML.includes('SKU'));
 }
 f.onchange({target:{value:'day:2026-12-08'}});

 const keys=JSON.parse(run('JSON.stringify(getGroups().map(g=>g.key))'));
 const sample=raw.daily.find(r=>r.iso==='2026-12-08'&&r.nmId&&r.subcategory);
 run("state.search="+JSON.stringify(sample.nmId)+";renderAll()");
 assert.equal(run('getGroups().length'),1);assert(nodes.get('skuTable').innerHTML.includes(sample.subcategory));
 run("state.search='';renderAll()");same(run,'getGroups().map(g=>g.key)',keys);
 f.onchange({target:{value:'day:2030-01-01'}});assert.equal(run('state.to'),'2026-12-08');
 nodes.get('monthRangeV17').onclick();const latest=raw.daily.map(r=>r.iso).sort().at(-1);same(run,'[state.from,state.to]',[latest.slice(0,7)+'-01',latest]);
 assert(!nodes.get('kpis').innerHTML.includes('по выбранным SKU за день'));
 assert.equal((await assemble('management.html')).html.includes('function applyPakkomDateChoiceV1'),true);
 // Exercise the same shared range handlers with an owner's date controls and independent profit mode.
 const d={daily:[{iso:'2026-12-07',profit:500},{iso:'2026-12-08',profit:-80}],weeks:[]};
 const owner=applyPakkomDateChoiceV1('<html><body><select id="fWeek"></select><input id="dateFrom"><input id="dateTo"><button id="applyRangeV17"></button><div id="rangeSummaryV17"></div><div id="rangeErrorV17"></div><button id="monthRangeV17"></button><button id="last7RangeV17"></button><button id="allRangeV17"></button><script id="data" type="application/json">'+JSON.stringify(d)+'</script><script>const DATA=JSON.parse(document.getElementById("data").textContent),state={from:"",to:"",week:"all",cat:"saved",sub:"saved-sub"},SIGNAL_SITE_MODE_V11="owner";const $=id=>document.getElementById(id);let pakkomProfitMode="month",rendered=0;function renderAll(){rendered=DATA.daily.filter(r=>r.iso>=state.from&&r.iso<=state.to).reduce((a,r)=>a+r.profit,0);}\n'+read('management-src/date-range-ui-v17.js')+'\ninitRangeV17("month");</script></body></html>');
 assert.equal(applyPakkomDateChoiceV1(owner),owner);
 const o=execute(owner);
 assert.equal(o.run('pakkomProfitMode'),'month');
 o.nodes.get('fWeek').onchange({target:{value:'day:2026-12-08'}});
 same(o.run,'[state.from,state.to,rendered,pakkomProfitMode,state.cat,state.sub]',['2026-12-08','2026-12-08',-80,'selected','saved','saved-sub']);
 o.nodes.get('dateFrom').value='2026-12-07';o.nodes.get('dateTo').value='2026-12-07';o.nodes.get('applyRangeV17').onclick();
 same(o.run,'[state.from,state.to,rendered,pakkomProfitMode]',['2026-12-07','2026-12-07',500,'selected']);
 console.log('PASS: existing columns, subcategories, search and presets; one-day sums on three dates, project profit follows a single owner day, original data unchanged');
})().catch(err=>{console.error(err);process.exitCode=1;});
