'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const one='2026-10-01',two='2026-10-02';
const c={DATA:{
 daily:[{iso:one,profit:1000},{iso:two,profit:800}],
 projectExpenses:{penaltiesExcluded:true,verifiedThrough:two,days:{[one]:[100,20],[two]:[200,0]}},
 projectStorno:{verifiedFrom:'2026-09-29',verifiedThrough:two,days:{[one]:350,[two]:0}}
},state:{from:one,to:one}};
vm.createContext(c);
vm.runInContext(fs.readFileSync('management-src/owner-weeks-v2.js','utf8'),c);
const h=c.applyPakkomOwnerWeeksV1('<head></head><script>function renderWeeks(){}function renderDaily(){}</script>');
vm.runInContext(h.match(/<script>([\s\S]*?)<\/script>/)[1],c);
assert(h.includes('data-profit-value="storno"')&&h.includes('data-profit-value="afterFines"'));
assert(h.includes('pakkomRenderDailyStorno();'));
const before=JSON.stringify(c.DATA);
const r=c.pakkomProfitSummaryModel('selected'), month=c.pakkomProfitSummaryModel('month');
assert.equal(r.storno,350);
assert.equal(r.net.toFixed(2),'980.00');
assert.equal(r.afterFines.toFixed(2),'880.00');
assert.equal(month.afterFines.toFixed(2),'1480.00');
c.state={from:two,to:two};
assert.equal(c.pakkomProfitSummaryModel('selected').storno,0);
assert.equal(c.pakkomProfitSummaryModel('selected').afterFines.toFixed(2),'600.00');
assert.equal(c.pakkomStornoWindow('2026-09-01','2026-09-28'),null);
assert.equal(c.pakkomProfitAfterFines({profit:100,penalties:0,logistics:0,missing:1}),null);
assert.equal(JSON.stringify(c.DATA),before);
console.log('PASS: storno and profit after penalties, without counting reversals twice');
assert.doesNotMatch(h,/к удержанию|к возврату|Итог по штрафам|Итог по логистике|Начислено за логистику|Расходы учтены|Начислено штрафов/);
const day='2026-12-13';
c.DATA.daily.push({iso:day,profit:153036.85});
c.DATA.projectExpenses.days[day]=[-429126.38,0];
c.DATA.projectExpenseBreakdown={days:{[day]:[148825.02,577951.40,0,0]}};
c.state={from:day,to:day};
const nodes={},el={querySelector:id=>nodes[id]??={dataset:{},classList:{toggle(){}}}};
const december={DATA:c.DATA,state:c.state};vm.createContext(december);vm.runInContext(h.match(/<script>([\s\S]*?)<\/script>/)[1],december);
december.pakkomUpdateProfitStrip(el);
const value=k=>nodes['[data-profit-value="'+k+'"]'].textContent.replace(/\s/g,'');
assert.equal(value('penalties'),'148825,02₽');
assert.equal(value('storno'),'577951,40₽');
assert.equal(value('logistics'),'0,00₽');
assert.equal(value('logisticStorno'),'0,00₽');
assert.equal(value('net'),'153036,85₽');
assert.equal(value('afterFines'),'582163,23₽');
assert(nodes['[data-profit-note]'].hidden);
