'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('management-src/owner-weeks-v2.js','utf8');
const sandbox={DATA:{daily:[]},document:{createElement:()=>node()}};
function node(){
 return {children:[],dataset:{},textContent:'',className:'',parentElement:null,
  append(...children){for(const x of children){if(x.parentElement){const list=x.parentElement.children;list.splice(list.indexOf(x),1);}x.parentElement=this;this.children.push(x);}},
  after(...children){const p=this.parentElement;for(const x of children){if(x.parentElement){const list=x.parentElement.children;list.splice(list.indexOf(x),1);}x.parentElement=p;}p.children.splice(p.children.indexOf(this)+1,0,...children);},
  querySelector(sel){return this.children.find(x=>x.className===sel.slice(1));}
 };
}
function card(label,value){
 const n=node();n.className='kpi';
 for(const [cls,textContent] of [['l',label],['v',value],['d','']]){const e=node();Object.assign(e,{className:cls,textContent});n.append(e);}
 return n;
}
const items=g=>g.children.map(card=>({card,title:card.querySelector('.l').textContent.toLowerCase(),value:card.querySelector('.v')}));
vm.createContext(sandbox);vm.runInContext(code,sandbox);
const patched=sandbox.applyPakkomOwnerWeeksV1('<head></head><script>function renderWeeks(){}</script>');
vm.runInContext(patched.match(/<script>([\s\S]*?)<\/script>/)[1],sandbox);
const g=node(),roi=card('ROI','21,3 %');
g.append(card('Заказы, шт.','4 041'),card('Сумма заказов с комиссией','1 456 346,50 ₽'),card('Выкуплено','2 912'),card('Реклама факт','94 137 ₽'),card('CPO факт','23,30 ₽'),card('Количество SKU','237'),card('ЧП до логистики, без штрафов','155 638,97 ₽'),roi);
const totals={profit:155638.97,margin:.065,roi:.213,buyoutsQty:2912};
sandbox.pakkomPlaceRangeProfitKpis(g,items(g),totals);
const labels=()=>g.children.map(n=>n.querySelector('.l').textContent);
assert.deepEqual(labels().slice(-5),['Чистая прибыль','ЧП, %','ROI','ЧП на 1 выкуп','Количество SKU']);
assert.deepEqual(g.children.slice(-5,-1).map(n=>n.querySelector('.v').textContent.replace(/\s/g,'')),['155638,97₽','6,5%','21,3%','53,45₽']);
assert(g.children.includes(roi));
const count=g.children.length;
sandbox.pakkomPlaceRangeProfitKpis(g,items(g),{profit:0,buyoutsQty:0,revenue:1,margin:0});
assert.equal(g.children.length,count);
assert.equal(g.children.at(-2).querySelector('.v').textContent,'—');
const second=node();second.append(card('ЧП, ₽','400 ₽'),card('SKU','5'),card('Маржа','2%'),card('ЧП на выкуп','10 ₽'));
sandbox.pakkomPlaceRangeProfitKpis(second,items(second),{profit:400,roi:.25,cost:1600,revenue:20000,buyoutsQty:40});
assert.deepEqual(second.children.map(x=>x.querySelector('.l').textContent),['Чистая прибыль','ЧП, %','ROI','ЧП на 1 выкуп','SKU']);
console.log('PASS: existing order KPI cards preserved, range profit cards ordered with no duplicates, undefined per-buyout marked missing.');
