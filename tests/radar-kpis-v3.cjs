'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {pakkomRadarScenarioDates,pakkomRadarScenario80,applyPakkomRadarViewV2}=require('../radar-release-v2.js');
function check(){
 const rows=Array.from({length:18},(_,i)=>({iso:`2026-12-${String(i+1).padStart(2,'0')}`,sku:'A',nmId:'1',radarRowId:'r'+i,financialComplete:true,ordersQty:10,buyoutsQty:5,ads:122}));
 const data={daily:[...rows].reverse(),through:'18.12.2026',financialThrough:'17.12.2026',radarFinanceFrom:'2026-12-01',radarProvisionalDays:['2026-12-05','2026-12-12']};
 data.radarMetrics=data.daily.map(()=>[150,.15,.6]);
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
 assert.match(html,/initRangeV17\('last7'\)/);
 assert.match(html,/\$\{radarOrderMovesV5\(sig\)\}/);
 assert.doesNotMatch(html,/Δ CPO 2 дня|<div class="sl">Предыдущие 7 дней/);
 const mainRow=html.match(/function renderTable\(\).*?class="skurow"[\s\S]*?<\/tr>/)[0];
 assert.doesNotMatch(mainRow,/cpo-dot-v1/);


 assert.equal((mainRow.match(/<td[ >]/g)||[]).length+2,(cols.match(/\['/g)||[]).length,'Each header has a matching value, with two financial cells');
 assert.match(cols,/Реклама, ₽/);assert.match(dynamics,/Реклама, ₽/);
 assert.match(mainRow,/money\(m.ads\).*pct\(m.drr\).*money\(m.cpo\).*radarFinanceCellsV6/);
 assert.doesNotMatch(html.match(/function renderKpis[\s\S]*?function setQuick/)[0],/money\(|m.drr|m.ads/);
 data.daily.unshift({iso:'2026-11-30',buyoutsQty:5,ordersQty:6,nmId:'1'});
 data.radarHistory=[[50,.05,.2]];
 const agg=html.match(/function agg\(rows\)\{\n[\s\S]*?\n \}\n function historicalStatusV11/)[0].split('\n function historicalStatusV11')[0];
 const code=html.slice(html.lastIndexOf('function pakkomRadarScenarioDates('),html.lastIndexOf('\ninit();\n</script>'));
 const c={DATA:data,state:{from:'2026-12-10',to:'2026-12-17'},num:n=>String(n),rangeDateLabelV17:x=>x,money:n=>Number.isFinite(n)?n+' ₽':'—',pct:n=>Number.isFinite(n)?String(Math.round(n*1000)/10)+'%':'—',rowKey:r=>r.nmId,esc:s=>s,finance,rows,
  pakkomLegacyAggV2:r=>({ordersQty:r.reduce((a,x)=>a+x.ordersQty,0),buyoutsQty:r.reduce((a,x)=>a+x.buyoutsQty,0),buyout:.5,roi:7,profitPerBuyout:12})};
 vm.createContext(c);vm.runInContext(agg+'\n'+code,c);
 const mixed=vm.runInContext('agg(DATA.daily.slice(0,2))',c);
 assert.equal(mixed.profitPerBuyout,20);assert.equal(mixed.roi,.4);assert.equal(mixed.margin,.1);
 const selected=(a,b)=>rows.filter(r=>r.iso>=a&&r.iso<=b);
 c.chosen=selected('2026-12-06','2026-12-10');
 assert.doesNotMatch(html,/Под кодом|Открыть финансы|type="password"/);
 assert.match(html,/radar-move-v5 b span\{font-size:18px/);
 c.sig={c2:{valid:true,dO:-.365,cur:{from:'2026-12-11',to:'2026-12-12',ordersQty:395},prev:{from:'2026-12-09',to:'2026-12-10',ordersQty:622}},c7:{valid:true,dO:1.154,cur:{from:'2026-12-06',to:'2026-12-12',ordersQty:1508},prev:{from:'2026-11-29',to:'2026-12-05',ordersQty:700}}};
 const moves=vm.runInContext('radarOrderMovesV5(sig)',c);
 assert.match(moves,/Снижение -36.5%/);assert.match(moves,/Рост \+115.4%/);
 assert.match(moves,/11.12–12.12: 395 шт. · 09.12–10.12: 622 шт./);
 assert.match(moves,/06.12–12.12: 1508 шт. · 29.11–05.12: 700 шт./);
 assert.equal(vm.runInContext('agg(chosen).profitPerBuyout',c),30);
 assert.equal(vm.runInContext('agg(chosen).margin',c),.15);
 const sample=vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c);
 assert.match(sample,/Чистая прибыль при 80% выкупа/);assert.match(sample,/4200 ₽/);
 assert.match(sample,/Предварительные дни пропущены/);assert.match(sample,/<dt>ROI<\/dt><dd>60%/);assert.match(sample,/<dt>ЧП на 1 выкуп<\/dt><dd>30,00 ₽/);assert.match(sample,/<dt>ЧП, %<\/dt><dd>15%/);
 c.chosen=selected('2026-12-13','2026-12-15');
 assert.match(vm.runInContext("radarFinanceCardV3({key:'1',m:agg(chosen)})",c),/4200 ₽/);
 console.log('PASS Radar financial access, actual unit profit and margin, ROI in detail, fixed 80% scenario, incomplete dates skipped');
}
if(require.main===module)check();
module.exports=check;
