'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {assemble,block,read,scripts}=require('./lightweight-loaders-v2.cjs');
const {applyPakkomSelectedPeriodV1,pakkomPeriodModelV1}=require('../selected-period-v1');
function execute(html){
 const nodes=new Map();
 function elem(id=''){
  return {id,value:'',dataset:{},hidden:false,innerHTML:'',textContent:'',style:{},setAttribute(){},addEventListener(){},removeEventListener(){},scrollIntoView(){},
  classList:{contains:()=>false,toggle(){},add(){},remove(){}},querySelector(s){return s==='summary'?{}:null;},querySelectorAll(){return [];},
  after(n){nodes.set(n.id,n);},closest(){return this;},
  };
 }
 for(const m of html.matchAll(/\bid="([^"]+)"/g))nodes.set(m[1],elem(m[1]));
 nodes.get('data').textContent=JSON.stringify(block(html,'data'));
 const doc={documentElement:elem(),getElementById:id=>nodes.get(id)||null,createElement:()=>elem(),querySelector:()=>null,querySelectorAll:()=>[]};
 const context={document:doc,console,window:{addEventListener(){}},setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem(){}}};
 vm.createContext(context);
 for(const script of scripts(html))vm.runInContext(script,context,{timeout:20000});
 return {nodes,doc,run:src=>vm.runInContext(src,context)};
}
function shown(h,k){return h.match(new RegExp('data-picked="'+k+'">([^<]+)'))?.[1].replace(/\s/g,'');}
function dayTests(page,owner){
 const {nodes,doc,run}=page;
 const from=owner?'dateFrom':'baseFrom',to=owner?'dateTo':'baseTo';
 const panel=nodes.get('pakkomPeriodV1');
 nodes.get('pakkomLastDayV1').onclick();
 assert.equal(nodes.get(from).value,'2026-12-08');assert.equal(nodes.get(to).value,'2026-12-08');assert.equal(run('state.to'),'2026-12-08');
 assert.equal(shown(panel.innerHTML,'quantity'),'415');assert.equal(shown(panel.innerHTML,'orders'),'100894,01₽');assert.equal(shown(panel.innerHTML,'buyouts'),'2912');
 assert.equal(shown(panel.innerHTML,'ads'),'94137,00₽');assert.equal(shown(panel.innerHTML,'drr'),'—');assert.equal(shown(panel.innerHTML,'cpo'),'—');
 assert(panel.innerHTML.includes('Реклама по артикулам · 91 SKU'));assert(panel.innerHTML.includes('1553343543'));assert.equal(doc.documentElement.dataset.pakkomDay,'true');assert.equal(doc.documentElement.dataset.pakkomPartial,'true');
 assert.equal(run("signalEngineV11.evaluate('NMID:1553343543').priority"),4);
 if(owner){assert.equal(shown(panel.innerHTML,'storno'),'0,00₽');assert(shown(panel.innerHTML,'afterFines').includes('8521,53'));assert(panel.innerHTML.includes('ЧП товара'));}
 else {assert(!panel.innerHTML.includes('ЧП товара'));assert.equal(shown(panel.innerHTML,'afterFines'),undefined);}
 nodes.get(from).value='2026-12-07';nodes.get(to).value='2026-12-07';nodes.get('applyRangeV17').onclick();
 assert.equal(shown(panel.innerHTML,'quantity'),'2895');assert.equal(shown(panel.innerHTML,'ads'),'89383,00₽');
 nodes.get(from).value='2026-12-05';nodes.get(to).value='2026-12-06';nodes.get('applyRangeV17').onclick();
 assert.equal(doc.documentElement.dataset.pakkomPartial,'false');assert.notEqual(shown(panel.innerHTML,'drr'),'—');assert.equal(run('signalEngineV11.asOf'),'2026-12-06');
 nodes.get(from).value='2026-12-08';nodes.get(to).value='2026-12-06';nodes.get('applyRangeV17').onclick();
 assert.equal(run('state.from'),'2026-12-05');assert.equal(nodes.get('rangeErrorV17').hidden,false);
}
(async()=>{
 const result=await assemble('index.html');
 const publicData=block(result.html,'data');
 const m=pakkomPeriodModelV1(publicData,'2026-12-08','2026-12-08',r=>r.nmId||r.sku);
 assert.equal(m.advertised.reduce((n,x)=>n+x.ads,0),m.sums.ads);assert.equal(m.advertised.length,91);assert.equal(m.advertised[0].ads,4582);
 const radar=execute(result.html);dayTests(radar,false);
 const d={daily:publicData.daily.filter(r=>r.iso>='2026-12-01').map(r=>({...r,profit:1})),weeks:publicData.weeks,dailyPublicationNotes:Object.fromEntries(publicData.radarProvisionalDays.map(x=>[x,'partial']))};
 const scaffold='<html><head></head><body><div class="date-range-controls-v17"><input id="dateFrom"><input id="dateTo"><button id="applyRangeV17"></button><select id="fWeek"></select><div id="rangeSummaryV17"></div><div id="rangeErrorV17"></div><button id="monthRangeV17"></button><button id="last7RangeV17"></button><button id="allRangeV17"></button></div><div id="kpis"></div><div id="dailyKpis"></div><script id="data" type="application/json">'+JSON.stringify(d)+'</script><script>const DATA=JSON.parse(document.getElementById("data").textContent),state={from:"",to:"",week:"all"};const $=id=>document.getElementById(id),esc=v=>String(v),canonicalSkuKey=r=>r.nmId;function agg(rows){return {ads:0};}function renderAll(){} function pakkomProfitSummaryModel(mode){if(mode!=="selected")throw Error("Wrong scope");return {net:155458.97,penalties:163980.50,storno:0,afterFines:-8521.53};}\n'+read('management-src/date-range-ui-v17.js')+'\nconst SIGNAL_SITE_MODE_V11="owner";const signalEngineV11=createPakkomSignalsV11(DATA.daily,canonicalSkuKey);\n'+read('management-signals-v11.js')+'\ninitRangeV17("month");</script></body></html>';
 const owner=execute(applyPakkomSelectedPeriodV1(scaffold));dayTests(owner,true);
 console.log('PASS: selected day, adjacent day, complete range, invalid range, 91 SKU with advertising, partial KPI guard and private scope.');
})().catch(err=>{console.error(err);process.exitCode=1;});
