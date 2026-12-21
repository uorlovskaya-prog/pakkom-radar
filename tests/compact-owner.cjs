'use strict';
// Synthetic owner table. No account or real financial payload is needed.
module.exports=function checkCompactOwner(read){
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
 const {spawnSync}=require('node:child_process');
 const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable'].find(p=>fs.existsSync(p));
 if(!chrome)return;
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'owner-table-'));
 try{
 const fixture=`<script>window.onerror=(msg,url,line)=>{document.documentElement.dataset.failure||=msg+' '+line}</script><style>body{background:#0d1727;color:white;font:12px Arial}table{border-collapse:collapse;min-width:2200px}th,td{border:1px solid #304156;text-align:right}th{font-size:10px;text-transform:uppercase}td:nth-child(3){text-align:left}</style><div><div><label></label><select id="fCpo"></select></div></div><div id="skuTable"></div><script>
const $=id=>document.getElementById(id),SIGNAL_SITE_MODE_V11='owner',signalEngineV11={asOf:'2026-12-17',evaluate:()=>({c7:{cur:{complete:true}}})},cpoNamesV11={},DATA={daily:[]},state={},esc=s=>s,sdV11=s=>s,decimalV11=new Intl.NumberFormat('ru',{maximumFractionDigits:1}),base=()=>[],groups=()=>getGroups(),getGroups=()=>[{key:'A',m:{}}];
function pakkomCpoLevelV1(){return {code:'critical'}}
function renderAll(){
 $('skuTable').innerHTML='<table><thead><tr>'+['Сигнал','Подкатегория','SKU','Заказы с комиссией WB, ₽','Заказы шт.','Реклама факт','ДРР','CPO факт','CPO стандарт','CPO Max','Статус','Выкуплено','Выручка','ЧП после НДС','ЧП, %','ROI','ЧП на выкуп'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody><tr class="skurow" data-k="A">'+['','Наборы посуды','Тестовый набор · 1000000000','1 234 567 ₽','5 308','115 218 ₽','5,2%','22 ₽','37 ₽','97 ₽','','4 457','1 818 123 ₽','+232 244 ₽','12,6%','45,7%','52,1 ₽'].map(t=>'<td>'+t+'</td>').join('')+'</tr><tr><td colspan="17">Детализация</td></tr></tbody></table>'}
</script>`;
 const page=path.join(directory,'table.html');
 fs.writeFileSync(page,'<!doctype html><meta charset="utf-8">'+fixture+'<script>'+read('sku-status-v1.js')+'</script>'+ `<script>
 window.addEventListener('load',()=>{
 const results=[];
 for(const width of [1440,1769,1920]){
  document.getElementById('skuTable').style.width=width+'px';
  const t=document.querySelector('table'),r=t.rows[1];
  results.push([width,t.offsetWidth,r.offsetHeight,r.cells.length,r.cells[10].textContent,r.cells[11]?.textContent,t.rows[2].cells[0].colSpan]);
 }
 document.querySelector('[data-pick=z]').click();
 document.querySelector('[data-pick=st]').click();
 document.body.textContent='LAYOUT'+JSON.stringify([results,state.cpo,state.status,document.querySelectorAll('th[data-owner-cpo]').length])+'END';
 });
 </script>`);
 const run=spawnSync(chrome,['--headless','--disable-gpu','--user-data-dir='+directory,'--dump-dom',require('node:url').pathToFileURL(page).href],{encoding:'utf8',timeout:20000});
 assert.equal(run.status,0,run.stderr?.slice(-500));
 const match=run.stdout.match(/LAYOUT(\[.*?\])END/);
 assert(match,'Owner layout did not render '+run.stdout.slice(0,250)+' '+run.stdout.slice(-230));
 const [results,cpo,status,count]=JSON.parse(match[1]);
 for(const [width,actual,height,n,st,z,colspan] of results){
  assert(actual<=width+1&&height<=42,JSON.stringify({width,actual,height}));
  assert.deepEqual([n,st,z,colspan],[18,'Срочно','Критично',18]);
 }
 assert.deepEqual([cpo,status,count],['critical','urgent',1]);
 console.log('PASS compact owner rows',JSON.stringify(results));
 }finally{fs.rmSync(directory,{recursive:true,force:true})}
};
