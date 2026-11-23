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
 const raw=[0,1,20,1,1,0,0,1,60,60,30,10,1,2,17,10,1,0,0];
 const period={days:[['sample',[raw],[]]]};c.applyPakkomFinancialPeriodV1=(_s,u)=>u;
 assert.equal(c.applyPakkomCostedOwnerPeriodV1('',period),period);
 for(const f of [11,12,13,14]){const row=raw.slice();row[f]=null;assert.throws(()=>c.applyPakkomCostedOwnerPeriodV1('',{days:[['sample',[row],[]]]}),/остановлен/);}
 const guard=spawnSync('python3',['tests/validate-owner-release.py'],{encoding:'utf8'});assert.equal(guard.status,0,guard.stderr);
};
