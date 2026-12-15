const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('date-choice-v1.js','utf8'),c);
const daily=[7965,2035].map((ads,i)=>({sku:'Реклама домашних костюмов',iso:'2026-11-'+(26+i),ads,profit:-ads*100/122,vat:-ads*22/122}));
daily.push({sku:'1',iso:'2026-11-15',nmId:'2095532418',ads:0,profit:22,vat:4});
const html='<script id="data" type="application/json">'+JSON.stringify({daily})+'</script>';
const fixed=c.applyTiGerCatalog(html);
assert.equal(c.applyTiGerCatalog(fixed),fixed);
const rows=JSON.parse(fixed.split('>')[1].split('<')[0]).daily;
assert.equal(rows.length,9);assert.equal(new Set(rows.map(r=>r.nmId)).size,6);
assert(rows.every(r=>r.category==='Пижамы'&&r.subcategory==='Пижамы'));
for(const key of ['profit','vat','ads']){
 const total=rs=>rs.reduce((sum,r)=>sum+r[key],0);
 assert(Math.abs(total(rows)-total(daily))<1e-8);
}
