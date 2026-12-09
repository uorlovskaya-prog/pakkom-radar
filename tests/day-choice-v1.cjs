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
 const f=nodes.get('fBase'),from=nodes.get('baseFrom'),to=nodes.get('baseTo'),apply=nodes.get('applyRangeV17');
 assert(!f.innerHTML.includes('Отдельный день'));assert.equal(from.onchange,null);assert.equal(to.onchange,null);
 function checkRange(a,b){
  from.value=a;to.value=b;apply.onclick();
  same(run,'[state.from,state.to]',[a,b]);assert.equal(f.value,'custom');
  const rows=raw.daily.filter(r=>r.iso>=a&&r.iso<=b);
  const expect=k=>rows.reduce((s,r)=>s+(Number(r[k])||0),0);
  const totals=JSON.parse(run("JSON.stringify(agg(getGroups().flatMap(g=>g.rows)))"));
  for(const k of ['ordersQty','ordersRub','ads','buyoutsQty'])assert(Math.abs(totals[k]-expect(k))<.001);
  assert(nodes.get('kpis').innerHTML.includes('Реклама'));
  assert(nodes.get('skuTable').innerHTML.includes('Подкатегория'));
  assert(nodes.get('skuTable').innerHTML.includes('SKU'));
  assert.equal(nodes.get('rangeSummaryV17').hidden,false);
  assert(nodes.get('rangeSummaryV17').textContent.includes(a.split('-').reverse().join('.')));
 }
 checkRange('2026-12-02','2026-12-08');checkRange('2026-11-25','2026-12-03');checkRange('2026-12-08','2026-12-08');
 from.value='2026-12-01';run('renderAll()');assert.equal(run('state.from'),'2026-12-08');from.value='2026-12-08';
 const keys=JSON.parse(run('JSON.stringify(getGroups().map(g=>g.key))'));
 const sample=raw.daily.find(r=>r.iso==='2026-12-08'&&r.nmId&&r.subcategory);
 run("state.search="+JSON.stringify(sample.nmId)+";renderAll()");
 assert.equal(run('getGroups().length'),1);assert(nodes.get('skuTable').innerHTML.includes(sample.subcategory));
 run("state.search='';renderAll()");same(run,'getGroups().map(g=>g.key)',keys);
 from.value='2026-12-08';to.value='2026-12-01';apply.onclick();same(run,'[state.from,state.to]',['2026-12-08','2026-12-08']);assert.equal(nodes.get('rangeErrorV17').hidden,false);
 nodes.get('monthRangeV17').onclick();const latest=raw.daily.map(r=>r.iso).sort().at(-1);same(run,'[state.from,state.to]',[latest.slice(0,7)+'-01',latest]);
 assert(nodes.get('kpis').innerHTML.includes('за выбранный период'));
 assert.equal((await assemble('management.html')).html.includes('function applyPakkomDateChoiceV1'),true);
 // Exercise the same shared range handlers with an owner's date controls and independent profit mode.
 const d={daily:[{iso:'2026-12-06',profit:30},{iso:'2026-12-07',profit:500},{iso:'2026-12-08',profit:-80}],weeks:[{key:'test-week',start:'2026-12-06',end:'2026-12-08'}]};
 const owner=applyPakkomDateChoiceV1('<html><body><select id="fWeek"></select><input id="dateFrom"><input id="dateTo"><button id="applyRangeV17"></button><div id="rangeSummaryV17"></div><div id="rangeErrorV17"></div><button id="monthRangeV17"></button><button id="last7RangeV17"></button><button id="allRangeV17"></button><script id="data" type="application/json">'+JSON.stringify(d)+'</script><script>const DATA=JSON.parse(document.getElementById("data").textContent),state={from:"",to:"",week:"all",cat:"saved",sub:"saved-sub"},SIGNAL_SITE_MODE_V11="owner";const $=id=>document.getElementById(id);let pakkomProfitMode="month",rendered=0;function base(){return DATA.daily}function managementDailyScopeV9(){const from=$(\'dateFrom\').value,to=$(\'dateTo\').value;return base().filter(r=>r.iso>=from&&r.iso<=to)}function renderAll(){rendered=DATA.daily.filter(r=>r.iso>=state.from&&r.iso<=state.to).reduce((a,r)=>a+r.profit,0);}\n'+read('management-src/date-range-ui-v17.js')+'\ninitRangeV17("month");</script></body></html>');
 assert.equal(applyPakkomDateChoiceV1(owner),owner);
 const o=execute(owner);
 assert.equal(o.run('pakkomProfitMode'),'month');
 o.nodes.get('fWeek').onchange({target:{value:'test-week'}});
 same(o.run,'[state.from,state.to,rendered,pakkomProfitMode,state.cat,state.sub]',['2026-12-06','2026-12-08',450,'selected','saved','saved-sub']);
 o.run('pakkomProfitMode="month"');
 o.nodes.get('dateFrom').value='2026-12-07';
 assert.equal(o.run('managementDailyScopeV9().length'),3);
 o.nodes.get('dateTo').value='2026-12-08';o.nodes.get('applyRangeV17').onclick();
 same(o.run,'[state.from,state.to,rendered,pakkomProfitMode]',['2026-12-07','2026-12-08',420,'selected']);
 o.nodes.get('dateFrom').value='2026-12-07';o.nodes.get('dateTo').value='2026-12-07';o.nodes.get('applyRangeV17').onclick();
 same(o.run,'[state.from,state.to,rendered,pakkomProfitMode]',['2026-12-07','2026-12-07',500,'selected']);
 console.log('PASS: existing columns, subcategories, search and presets; totals for an arbitrary range, week and single day; project profit follows the applied dates, original data unchanged');
})().catch(err=>{console.error(err);process.exitCode=1;});
