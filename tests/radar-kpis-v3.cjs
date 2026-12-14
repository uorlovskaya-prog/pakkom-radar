'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {pakkomRadarScenarioDates,pakkomRadarScenario80,applyPakkomRadarViewV2}=require('../radar-release-v2.js');
function check(){
 const rows=Array.from({length:18},(_,i)=>({iso:`2026-12-${String(i+1).padStart(2,'0')}`,sku:'A',nmId:'1',radarRowId:'r'+i,financialComplete:true,ordersQty:10,buyoutsQty:5,ads:122}));
 const data={daily:[...rows].reverse(),through:'18.12.2026',financialThrough:'17.12.2026',radarProvisionalDays:['2026-12-05','2026-12-12']};
 const dates=pakkomRadarScenarioDates(data);
 assert.equal(dates.length,14);assert.equal(dates[0],'2026-12-02');assert.equal(dates.at(-1),'2026-12-17');
 for(const d of ['2026-12-05','2026-12-12','2026-12-18'])assert(!dates.includes(d));
 const finance=new Map(rows.map(r=>[r.radarRowId,[150,1000,250]]));
 const picked=rows.filter(r=>dates.includes(r.iso));
 assert.equal(pakkomRadarScenario80(picked,dates,finance),4200); // 50 ₽ per buyout before ads; 112 modeled buyouts; 1400 ₽ ads after VAT.
 assert.equal(pakkomRadarScenario80(picked.slice(),dates.slice(1),finance),null);
 assert.equal(pakkomRadarScenario80(picked.map(r=>({...r,buyoutsQty:0})),dates,finance),null);
 assert.equal(pakkomRadarScenario80(picked,dates,new Map()),null);
 const html=applyPakkomRadarViewV2(fs.readFileSync(require('node:path').join(__dirname,'../index-base-20261105.html'),'utf8'));
 assert.match(html,/\['profitPerBuyout','ЧП на 1 выкуп, ₽'\],\['margin','ЧП, %'\]/);
 const cols=html.match(/const COLS=\[.+?\];/)[0];assert(!cols.includes("['roi'"));
 assert.match(html,/\$\{radarFinanceCardV3\(g\)\}/);
 assert.match(html,/<div class="box radar-signals-v4"><h3>Сигналы<\/h3>\$\{radarFinanceCardV3\(g\)\}/);
 assert.match(html,/\.quickbar,#queues\{[^}]*flex-wrap:nowrap/);
 const dynamics=html.match(/function detail\(g,sig\)\{[^\n]*?let d='(<table>.*?)';/)[1];
 assert.equal((dynamics.match(/<th>/g)||[]).length,8);
 assert.doesNotMatch(dynamics,/ЧП|ROI/);

 const agg=html.match(/function agg\(rows\)\{\n[\s\S]*?\n \}\n function historicalStatusV11/)[0].split('\n function historicalStatusV11')[0];
 const code=html.slice(html.lastIndexOf('function pakkomRadarScenarioDates('),html.lastIndexOf('\ninit();\nradarBindFinanceV2();'));
 const c={DATA:data,money:n=>Number.isFinite(n)?n+' ₽':'—',pct:n=>Number.isFinite(n)?(n*100)+'%':'—',rowKey:r=>r.nmId,esc:s=>s,finance,rows,
  pakkomLegacyAggV2:r=>({ordersQty:r.reduce((a,x)=>a+x.ordersQty,0),buyoutsQty:r.reduce((a,x)=>a+x.buyoutsQty,0),buyout:.5,roi:7,profitPerBuyout:12})};
 vm.createContext(c);vm.runInContext(agg+'\n'+code,c);
 const selected=(a,b)=>rows.filter(r=>r.iso>=a&&r.iso<=b);
 c.chosen=selected('2026-12-06','2026-12-10');
 assert.match(vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c),/после ввода кода/);
 assert.equal(vm.runInContext('agg(chosen).profitPerBuyout',c),null);
 vm.runInContext('radarFinanceOpenV2=true;radarFinanceRowsV2=finance;',c);
 assert.equal(vm.runInContext('agg(chosen).profitPerBuyout',c),30);
 assert.equal(vm.runInContext('agg(chosen).margin',c),.15);
 const sample=vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c);
 assert.match(sample,/Чистая прибыль при 80% выкупа/);assert.match(sample,/4200 ₽/);
 assert.match(sample,/Предварительные дни пропущены/);assert.match(sample,/<dt>ROI<\/dt><dd>60%/);assert.match(sample,/<dt>ЧП на 1 выкуп<\/dt><dd>30 ₽/);assert.match(sample,/<dt>ЧП, %<\/dt><dd>15%/);
 c.chosen=selected('2026-12-13','2026-12-15');
 assert.match(vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c),/4200 ₽/);
 vm.runInContext('radarFinanceOpenV2=false;',c);
 assert.match(vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c),/после ввода кода/);
 console.log('PASS Radar financial access, actual unit profit and margin, ROI in detail, fixed 80% scenario, incomplete dates skipped');
}
if(require.main===module)check();
module.exports=check;
