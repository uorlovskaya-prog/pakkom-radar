const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
module.exports=function(){
 const code=fs.readFileSync('management-src/owner-weeks-v1.js','utf8');
 const date=(index)=>new Date(Date.UTC(2025,0,6+index)).toISOString().slice(0,10);
 const rows=Array.from({length:56},(_,i)=>({iso:date(i),ordersQty:2,ordersRub:60,ads:10,profit:i+1}));
 const DATA={daily:rows},state={week:date(49),from:date(49),to:date(55)};
 const grid={innerHTML:'',querySelectorAll(){return this.buttons=[...this.innerHTML.matchAll(/data-week="([^"]+)" data-from="([^"]+)" data-to="([^"]+)"/g)].map(m=>({dataset:{week:m[1],from:m[2],to:m[3]}}));}};
 const c={DATA,state,document:{getElementById:id=>id==='weekGrid'?grid:null},base:()=>rows.filter(r=>r.iso>=state.from&&r.iso<=state.to),groups:r=>[{rows:r}],passes:()=>true,
  agg:rs=>({...Object.fromEntries(['ordersQty','ordersRub','ads','profit'].map(k=>[k,rs.reduce((s,r)=>s+r[k],0)])),cpo:5}),
  money:String,num:String,setRangeV17:(from,to,week)=>Object.assign(state,{from,to,week})};
 vm.createContext(c);vm.runInContext(code,c);
 const source='<head></head><script>function renderWeeks(){}</script>';
 const patched=c.applyPakkomOwnerWeeksV1(source);assert.equal(c.applyPakkomOwnerWeeksV1(patched),patched);
 vm.runInContext(patched.match(/<script>([\s\S]*?)<\/script>/)[1],c);
 const before={...state};c.renderWeeks();assert.deepEqual(state,before);
 assert.equal(grid.buttons.length,6);assert.deepEqual(grid.buttons.map(b=>b.dataset.week),[49,42,35,28,21,14].map(date));
 assert(grid.innerHTML.includes('371,00'));assert(grid.innerHTML.includes('К предыдущей неделе'));
 grid.buttons[4].onclick();assert.equal(state.from,date(21));c.renderWeeks();assert.equal(grid.buttons.length,6);
 assert(grid.innerHTML.includes('data-from="'+date(21)+'" data-to="'+date(27)+'" aria-pressed="true"'));
 const scope=state;
 const latest=()=>grid.innerHTML.split('</button>')[0];
 const tone=(html,metric)=>html.match(new RegExp('data-owner-metric="'+metric+'" data-owner-tone="([^"]+)"'))?.[1];
 const checkLatest=(expected)=>{
  c.renderWeeks();const card=latest();
  for(const [metric,t] of Object.entries(expected))assert.equal(tone(card,metric),t,metric);
  assert.equal(tone(card,'ads-change'),'neutral');
  assert.equal(grid.buttons.length,6);
 };
 const setWeek=(offset,ordersQty,ads,profit)=>rows.slice(offset,offset+7).forEach(r=>Object.assign(r,{ordersQty,ads,profit}));
 Object.assign(scope,{week:date(49),from:date(49),to:date(55)});
 setWeek(42,20,40,12);setWeek(49,10,30,5);
 checkLatest({profit:'positive','profit-change':'negative','ordersQty-change':'negative',cpo:'negative','cpo-change':'negative'});
 assert(latest().includes('3,00 ₽'));assert(latest().includes('+50'));
 setWeek(42,10,30,-8);setWeek(49,12,24,-4);
 checkLatest({profit:'negative','profit-change':'positive','ordersQty-change':'positive',cpo:'positive','cpo-change':'positive'});
 setWeek(42,12,24,0);setWeek(49,12,24,0);
 checkLatest({profit:'neutral','profit-change':'neutral','ordersQty-change':'neutral',cpo:'neutral','cpo-change':'neutral'});
 setWeek(42,0,0,0);setWeek(49,10,25,5);
 checkLatest({'profit-change':'neutral','ordersQty-change':'neutral',cpo:'neutral','cpo-change':'neutral'});
 setWeek(42,10,20.001,1);setWeek(49,10,20.003,1);
 checkLatest({cpo:'negative','cpo-change':'negative'});assert(latest().includes('2,00 ₽'));
 setWeek(49,0,25,1);checkLatest({cpo:'neutral','cpo-change':'neutral'});
 const originalDocument=c.document;
 const visible=()=>rows.filter(r=>r.iso>=scope.from&&r.iso<=scope.to);
 c.getGroups=()=>[{rows:visible()}];c.managementDailyScopeV9=visible;
 c.zone=()=>({code:'normal',label:'Норма'});
 function card(title,description,status=false){
  const value={dataset:{},classList:{contains:n=>status&&n==='good'}};
  const note={textContent:description,append(t){this.textContent+=t;}};
  return {value,note,lines:[],textContent:title+' '+description,querySelector:s=>s==='.l'?{textContent:title}:s==='.v'?value:note,append(x){this.lines.push(x);}};
 }
 function kpis(id,daily){
  const cards=[card('ЧП после НДС',''),card('Заказы','14 шт.'),card('CPO факт','реклама / заказ',true),card('Реклама ФАКТ','')];
  c.document={getElementById:k=>k===id?{querySelectorAll:()=>cards}:k==='dateFrom'?{value:scope.from}:k==='dateTo'?{value:scope.to}:null,createElement:()=>({})};
  c.pakkomDecorateKpis(id,daily);
  return cards;
 }
 setWeek(42,20,40,12);setWeek(49,10,30,5);
 for(const [id,daily] of [['kpis',false],['dailyKpis',true]]){
  const [profit,orders,cpo,ads]=kpis(id,daily);
  assert.equal(profit.value.dataset.ownerTone,'positive');assert.equal(tone(profit.lines[0].innerHTML,'profit-change'),'negative');
  assert.equal(tone(orders.lines[0].innerHTML,'ordersQty-change'),'negative');
  assert.equal(cpo.value.dataset.ownerTone,'negative');assert.equal(tone(cpo.lines[0].innerHTML,'cpo-change'),'negative');
  assert.equal(cpo.value.textContent,'3,00 ₽');assert(cpo.note.textContent.includes('Норма'));
  assert.equal(ads.lines.length,0);
 }
 Object.assign(scope,{from:date(41),to:date(53)});
 for(const card of kpis('kpis',false))assert.equal(card.lines.length,0,'Week comparison outside a comparable week');
 c.document=originalDocument;
 const expenseDays=Object.fromEntries(rows.map(r=>[r.iso,[1,2]]));
 DATA.projectExpenses={days:expenseDays};
 Object.assign(scope,{from:date(49),to:date(55),week:date(49)});
 setWeek(49,10,25,100);
 const project=c.pakkomProjectFinancial(date(49),date(55));
 assert.equal(project.net,679);assert.equal(project.penalties,7);assert.equal(project.logistics,14);
 c.renderWeeks();assert(latest().includes('679,00'));assert(latest().includes('Штрафы нетто'));assert(latest().includes('Логистика нетто'));
 delete expenseDays[date(49)];assert.equal(c.pakkomProjectFinancial(date(49),date(55)).net,null);
 c.renderWeeks();assert(latest().includes('нет данных за 1 дн.'));
 delete DATA.projectExpenses;
 const raw=[0,1,20,1,1,0,0,1,60,60,30,10,1,2,17,10,1,0,0];
 const period={days:[['sample',[raw],[]]]};c.applyPakkomFinancialPeriodV1=(_s,u)=>u;
 assert.equal(c.applyPakkomCostedOwnerPeriodV1('',period),period);
 for(const f of [11,12,13,14]){const row=raw.slice();row[f]=null;assert.throws(()=>c.applyPakkomCostedOwnerPeriodV1('',{days:[['sample',[row],[]]]}),/остановлен/);}
 const guard=spawnSync('python3',['tests/validate-owner-release.py'],{encoding:'utf8'});assert.equal(guard.status,0,guard.stderr);
};

// Supplementary November totals do not mutate the underlying financial rows.
module.exports.november=function(){
 const code=fs.readFileSync('management-src/owner-weeks-v1.js','utf8'), c={};
 vm.createContext(c);vm.runInContext(code,c);
 const from='2026-11-01',to='2026-11-08',through='08.11.2026';
 const date=i=>'2026-11-'+String(i).padStart(2,'0');
 const daily=Array.from({length:8},(_,i)=>({iso:date(i+1),profit:100,sku:'sample'}));
 const data={through,financialThrough:through,daily,projectExpenses:{days:{}}};
 const input='<head></head><script id="data" type="application/json">'+JSON.stringify(data)+'</script><script>function renderWeeks(){}</script>';
 const update={schema:'pakkom-november-week-expenses-v1',id:'synthetic',expectedThrough:through,through,columns:['AO','AK'],excluded:['BF'],scopeFrom:from,scopeTo:to,weeks:[{from,to:from,profit:100,penalties:1,logistics:2,source:'weekly:test'},{from:date(2),to,profit:700,penalties:7,logistics:14,source:'weekly:test'}]};
 const out=c.applyPakkomNovemberWeeksV1(input,update);
 assert.equal(c.applyPakkomNovemberWeeksV1(out,update),out);
 const m=JSON.parse(out.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual(m.daily,daily);assert.deepEqual(m.projectExpenses,data.projectExpenses);
 assert.throws(()=>c.applyPakkomNovemberWeeksV1(input,{...update,weeks:update.weeks.slice(1)}));
 c.DATA=m; const patched=c.applyPakkomOwnerWeeksV1('<head></head><script>function renderWeeks(){}</script>');
 vm.runInContext(patched.match(/<script>([\s\S]*?)<\/script>/)[1],c);
 assert.equal(c.pakkomProjectFinancial(from,to).net,776);
 assert.equal(c.pakkomProjectFinancial(date(2),to).net,679);
 assert.equal(c.pakkomProjectFinancial(date(2),date(3)).net,null);
 assert.equal(c.pakkomProjectFinancial('2026-10-01','2026-10-31'),null);
};
