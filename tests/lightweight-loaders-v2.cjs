'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto,createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const root=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:process.cwd();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const origin='https://uorlovskaya-prog.github.io/pakkom-radar/';
const scripts=html=>[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m=>!m[0].startsWith('<script id=')).map(m=>m[1]);
function block(html,id){const re=new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>');const m=html.match(re);assert(m,'Missing '+id);return JSON.parse(m[1]);}
class Parser{parseFromString(text){return {getElementById(id){const m=text.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'));return m?{textContent:m[1]}:null;}};}}
const fileOf=url=>new URL(String(url),origin).pathname.replace('/pakkom-radar/','');
function response(text){return {ok:true,text:async()=>text,json:async()=>JSON.parse(text)};}
async function assemble(filename,lookup=read){
 const source=lookup(filename);let output='',failure='';
 const document={baseURI:origin+filename,body:{set innerHTML(v){failure=v;}},getElementById(id){const m=source.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'));return m?{textContent:m[1]}:null;},open(){},write(html){output+=html;},close(){}};
 const c={crypto:webcrypto,TextDecoder,Uint8Array,Blob,Response,DecompressionStream,atob,document,URL,DOMParser:Parser,location:{href:origin+filename},fetch:async u=>response(lookup(fileOf(u))),console};
 vm.createContext(c);for(const script of scripts(source))await vm.runInContext(script,c);
 assert(!failure,'Loader failed: '+failure);assert(output,'Loader produced no page');
 for(const script of scripts(output))new vm.Script(script);
 return {html:output,context:c};
}
function storage(){let record=null;return {open(){const req={};queueMicrotask(()=>{req.result={close(){},transaction(){const tx={};tx.objectStore=()=>({get(){const q={};queueMicrotask(()=>{q.result=record;q.onsuccess?.();tx.oncomplete?.();});return q;},put(value){record=value;queueMicrotask(()=>tx.oncomplete?.());},delete(){record=null;queueMicrotask(()=>tx.oncomplete?.());}});return tx;}};req.onsuccess?.();});return req;},get value(){return record;}};}
async function cryptoRegression(owner){
 const sub=webcrypto.subtle,enc=new TextEncoder(),b64=x=>Buffer.from(x).toString('base64'),rand=n=>webcrypto.getRandomValues(new Uint8Array(n));
 const keys=await sub.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
 const secret='synthetic-regression-test-only',salt=rand(16),iv=rand(12);
 const material=await sub.importKey('raw',enc.encode(secret),'PBKDF2',false,['deriveKey']);
 const wrapping=await sub.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt']);
 const account={kdf:'PBKDF2-SHA256',iterations:600000,salt:b64(salt),iv:b64(iv),publicKey:b64(await sub.exportKey('spki',keys.publicKey)),privateKeyCiphertext:b64(await sub.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('pakkom-management-key-v1')},wrapping,await sub.exportKey('pkcs8',keys.privateKey)))};
 async function seal(text){const raw=rand(32),iv=rand(12),aes=await sub.importKey('raw',raw,'AES-GCM',false,['encrypt']);return {iv:b64(iv),wrappedKey:b64(await sub.encrypt({name:'RSA-OAEP'},keys.publicKey,raw)),ciphertext:b64(await sub.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('pakkom-management-dashboard-v1')},aes,gzipSync(text))),sha256:createHash('sha256').update(text).digest('hex')};}
 const row=day=>({iso:'2026-11-'+day,date:day+'.11.2026',sku:'Synthetic product',category:day==='05'?null:'Посуда',subcategory:day==='06'?'  ':day==='07'?null:'Тарелки',nmId:'999999999',ordersQty:2,ordersRub:70,ordersNetRub:70,ads:7,profit:10,buyoutsQty:1,cost:20,packing:3,vat:2,revenue:50});
 const baseData={through:'04.11.2026',daily:[row('04')],business:{ordersRub:70,ads:7},skuTotals:{ordersRub:70,ads:7,drr:.1},weeks:[],controlDaily:{}};
 const frame='<html><body><script id="data" type="application/json">'+JSON.stringify(baseData)+'</script><p>Synthetic private content</p></body></html>';
 const update=(from,to,days)=>({schema:'pakkom-report-data-update-v1',id:'synthetic-'+to,expectedThrough:from+'.11.2026',through:to+'.11.2026',replacements:[],insertions:days.map(row),dailyChecks:days.map(d=>({iso:'2026-11-'+d,rows:1,sums:{ordersQty:2,ordersNetRub:70,ordersRub:70,ads:7}})),weeks:[],business:{},controlDaily:{}});
 const baseRelease={schema:'pakkom-management-sealed-v1',through:'05.11.2026',account,basePayload:await seal(frame),previousUpdates:[],payloadFormat:'pakkom-management-data-update-v1',payload:await seal(JSON.stringify(update('04','05',['05'])))};
 const embedded=r=>'<script id="pakkom-sealed-release" type="application/json">'+JSON.stringify(r)+'</script>';
 let external={through:'08.11.2026',payload:await seal(JSON.stringify(update('05','08',['06','07','08'])))};
 const config=block(read('management.html'),'pakkom-management-loader');
 const syntheticUpdate='data/synthetic-management-update.json';
 const syntheticManagement=read('management.html').replace(JSON.stringify(config),JSON.stringify({base:config.base,update:syntheticUpdate}));
 const mockFiles=()=>({'management.html':syntheticManagement,[config.base]:embedded(baseRelease),[syntheticUpdate]:JSON.stringify(external)});
 const shared=storage();
 async function context(){
  const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',checked:true,hidden:false,disabled:false,setAttribute(){},removeAttribute(){},focus(){}});return elements.get(id);};
  const merge=owner.context.pakkomMergeReleaseV2;el('pakkom-sealed-release').textContent=JSON.stringify(merge(embedded(baseRelease),external));
  const c={console,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,Response,DecompressionStream,atob,setTimeout,clearTimeout,URL,DOMParser:Parser,document:{getElementById:el},window:{addEventListener(){}},indexedDB:shared,location:{protocol:'https:',href:origin+'management.html'},fetch:async u=>response(mockFiles()[fileOf(u)]),applyPakkomManagementFiltersV9:s=>s,applyPakkomSkuIdentityNgV1:s=>s,applyPakkomAdAttributionV1:s=>s,applyPakkomProfitPercentSortV1:s=>s,applyPakkomReportDataUpdateV1:require(path.join(root,'management-src/report-data-update-v1.js')).applyPakkomReportDataUpdateV1};
  vm.createContext(c);const accessScript=scripts(owner.html).find(s=>s.includes('PAKKOM_MANAGEMENT_ACCESS_V10'));vm.runInContext(accessScript.slice(accessScript.indexOf('function pakkomReleaseBlockV2')),c);
  for(let i=0;i<200&&el('open').disabled;i++)await new Promise(r=>setTimeout(r,10));
  return {c,el};
 }
 const first=await context(),el=first.el;
 el('password').value='wrong';await el('login').onsubmit({preventDefault(){}});assert(!el('board').srcdoc,'Wrong password accepted');assert(el('message').textContent.includes('Не удалось подтвердить пароль'));
 el('password').value=secret;await el('login').onsubmit({preventDefault(){}});assert.equal(el('gate').hidden,true,'Valid login failed');assert.equal(el('password').value,'');
 assert(shared.value?.key&&shared.value.key.extractable===false,'Remembered key must be non-extractable');
 let d=block(el('board').srcdoc,'data');assert.equal(d.through,'08.11.2026');assert.equal(d.daily.length,5);assert(d.daily.every(r=>r.ordersRub===100&&r.ordersNetRub===70&&r.drr===.07));
 // Startup must fill both lists before the first KPI and SKU render.
 for(const field of ['category','subcategory']){
  const labels=[...new Set(d.daily.map(r=>r[field]))].sort((a,b)=>a.localeCompare(b,'ru'));
  assert(labels.includes('Не определено')&&labels.length===2);
 }
 assert.equal(d.daily.reduce((sum,r)=>sum+r.profit,0),50);
 const restored=await context();assert.equal(restored.el('gate').hidden,true,'Remembered login failed');
 await el('refresh').onclick();assert.equal(el('status').textContent,'У вас актуальная версия');
 external={through:'09.11.2026',payload:await seal(JSON.stringify(update('05','09',['06','07','08','09'])))};
 await el('refresh').onclick();assert.equal(el('status').textContent,'Обновлено');d=block(el('board').srcdoc,'data');assert.equal(d.through,'09.11.2026');assert.equal(d.daily.length,6);assert(d.daily.every(r=>r.ordersRub===100),'Repeated commission conversion');
 const stable=el('board').srcdoc;external={...external,payload:{...external.payload,sha256:'0'.repeat(64)}};
 await el('refresh').onclick();assert.equal(el('board').srcdoc,stable,'Corrupt update replaced valid data');assert.equal(el('status').className,'error');
 const failedRestore=await context();assert(!failedRestore.el('board').srcdoc,'Damaged report opened on restore');assert(shared.value?.key,'Report error erased remembered key');assert(failedRestore.el('message').textContent.includes('Ключ сохранён'));
 const locked=failedRestore.el;locked('password').value=secret;await locked('login').onsubmit({preventDefault(){}});assert(!locked('board').srcdoc,'Corrupt data bypassed after correct password');assert(locked('message').textContent.includes('Пароль принят. Не удалось загрузить отчёт'));assert(shared.value?.key,'Valid password recovery key lost');
 external={through:'09.11.2026',payload:await seal(JSON.stringify(update('05','09',['06','07','08','09'])))};
 const recovered=await context();assert.equal(recovered.el('gate').hidden,true,'Preserved key did not restore after report repair');
 await recovered.el('lock').onclick();assert.equal(shared.value,null,'Sign-out did not remove saved key');
 console.log('PASS: synthetic encrypted login, remembered login, refresh, commission idempotence, corruption refusal and logout');
}
async function main(){
 const radar=await assemble('index.html'),owner=await assemble('management.html');
 const d=block(radar.html,'data'),r=block(owner.html,'pakkom-sealed-release');
 const config=block(read('management.html'),'pakkom-management-loader'),base=block(read(config.base),'pakkom-sealed-release');
 const updatePaths=Array.isArray(config.updates)?config.updates:[config.update],sealeds=updatePaths.map(p=>JSON.parse(read(p)));
 assert.equal(d.through,r.through);assert.equal(d.daily.map(r=>r.iso).sort().at(-1),r.through.split('.').reverse().join('-'));
 assert.deepEqual(r.account,base.account);assert.deepEqual(r.basePayload,base.basePayload);
 const expectedRelease=owner.context.pakkomMergeReleaseV2(read(config.base),sealeds);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(JSON.stringify(expectedRelease)));
 assert.equal(new Set([...(r.previousUpdates||[]),r.payload].map(p=>p.sha256)).size,(r.previousUpdates||[]).length+1,'Duplicate encrypted update in chain');
 assert(!owner.html.includes('"daily":'),'Plain private financial data in owner page');
 for(const marker of ['PAKKOM_MANAGEMENT_ACCESS_V10','PAKKOM_MANAGEMENT_FILTERS_V9','PAKKOM_REPORT_DATA_UPDATE_V1'])assert(owner.html.includes(marker),marker);
 assert(radar.html.includes('PAKKOM_SKU_IDENTITY_GUARD_V4'));
 assert.equal(r.signalsVersion,11);assert(radar.html.includes(read('management-src/signals-ui-v11.js')));
 const identity={DATA:d};vm.createContext(identity);vm.runInContext(read('sku-identity-v4.js'),identity);
 assert.equal(d.daily.find(r=>r.iso==='2026-09-06'&&r.nmId==='1530939126')?.ordersQty,3);
 const dailyControl={"2026-09-01":[1663,39814603],"2026-09-02":[2052,48188104],"2026-09-03":[1972,47568421],"2026-09-04":[1862,45403100],"2026-09-05":[1776,44742496],"2026-09-06":[2316,57073356],"2026-09-07":[2314,56359083],"2026-09-08":[2080,51858271],"2026-09-09":[2395,59584026],"2026-09-10":[2431,58074828],"2026-09-11":[2117,50611821],"2026-09-12":[2077,51112175],"2026-09-13":[2189,54097251],"2026-09-14":[2659,66351428],"2026-09-15":[2848,70642849],"2026-09-16":[2684,67216335],"2026-09-17":[2560,66143927],"2026-09-18":[2497,62330495],"2026-09-19":[2056,51047156],"2026-09-20":[2292,58513135],"2026-09-21":[2488,61660424],"2026-09-22":[2422,60149799],"2026-09-23":[2684,66406205],"2026-09-24":[2763,68324318],"2026-09-25":[2997,74272282],"2026-09-26":[2750,68524704],"2026-09-27":[2994,72828445],"2026-09-28":[3246,81047634],"2026-09-29":[3609,91795828],"2026-09-30":[3749,90199420],"2026-10-01":[3415,83996076],"2026-10-02":[2898,72111671],"2026-10-03":[2797,70603159],"2026-10-04":[3281,81893547],"2026-10-05":[3292,81503736],"2026-10-06":[3463,83472964],"2026-10-07":[2892,69969672],"2026-10-08":[2583,63180471],"2026-10-09":[2894,69591231],"2026-10-10":[2749,67754622],"2026-10-11":[3114,75786516],"2026-10-12":[3368,82797898],"2026-10-13":[3414,81179395],"2026-10-14":[2761,64951723],"2026-10-15":[3449,80126328],"2026-10-16":[2994,69718277],"2026-10-17":[2663,62405723],"2026-10-18":[3181,75224733],"2026-10-19":[3691,85242539],"2026-10-20":[3821,88125955],"2026-10-21":[3551,81301725],"2026-10-22":[3437,76066042],"2026-10-23":[3307,75047618],"2026-10-24":[3206,72960962],"2026-10-25":[3262,76807009],"2026-10-26":[4111,93562605],"2026-10-27":[4157,95074323],"2026-10-28":[3948,88716266],"2026-10-29":[3992,90672618],"2026-10-30":[3341,76152819],"2026-10-31":[3181,74457251],"2026-11-01":[3662,85845752],"2026-11-02":[3856,88971532],"2026-11-03":[3624,83610343],"2026-11-04":[2735,63356255],"2026-11-05":[2948,66339757],"2026-11-06":[3539,81042341],"2026-11-07":[3460,80631867],"2026-11-08":[3649,86101409],"2026-11-09":[4058,95225942],"2026-11-10":[3693,86393146],"2026-11-11":[4535,104281613],"2026-11-12":[4316,100023457],"2026-11-13":[3743,88489827],"2026-11-14":[3764,88661868],"2026-11-15":[4082,95035769],"2026-11-16":[4290,99486445],"2026-11-17":[4086,95025947],"2026-11-18":[4582,106440697],"2026-11-19":[4161,99542876],"2026-11-20":[3599,87223440],"2026-11-21":[3172,79329812],"2026-11-22":[3794,94997833],"2026-11-23":[3987,99135846],"2026-11-24":[3354,82665925],"2026-11-25":[3652,88738504],"2026-11-26":[3703,91700257],"2026-11-27":[3198,82209412],"2026-11-28":[2886,75826137],"2026-11-29":[2986,78231510],"2026-11-30":[3892,100455266],"2026-12-01":[3802,99941089],"2026-12-02":[3647,98107009],"2026-12-03":[3633,97345293],"2026-12-04":[3214,84048079],"2026-12-05":[3279,85285809],"2026-12-06":[3664,95960411],"2026-12-07":[4441,112526080],"2026-12-08":[4037,101848549],"2026-12-09":[4345,112933576],"2026-12-10":[4470,115737155],"2026-12-11":[3947,101137652],"2026-12-12":[3826,98317670],"2026-12-13":[4443,113931087],"2026-12-14":[5159,129986323]};
 dailyControl['2026-12-15']=[5513,141207722];
 dailyControl['2026-12-16']=[5367,134337696];
 dailyControl['2026-12-17']=[5422,133103711];
 dailyControl['2026-12-18']=[5219,130802203];
 dailyControl['2026-12-19']=[4964,125185109];
 dailyControl['2026-12-20']=[5504,136054035];
 dailyControl['2026-12-21']=[6137,154647579];
 dailyControl['2026-12-24']=[5703,140385387];
 dailyControl['2026-12-25']=[3407,86311011];
 assert(!d.radarPublicationNotes['2026-12-24']);
 assert(d.radarPublicationNotes['2026-12-25'].includes('заказы'));
 dailyControl['2026-12-23']=[5867,146524731];
 dailyControl['2026-12-22']=[6186,154191450];
 for(const [date,n,ads,salesQty,returnsQty] of [['2026-12-18',278,77532,4087,3],['2026-12-19',274,70347,3623,3],['2026-12-20',275,83638,4356,2],['2026-12-21',274,83713,4875,4],['2026-12-22',279,94343,4974,16],['2026-12-23',278,92313,5500,9],['2026-12-24',275,82650,5624,13],['2026-12-25',276,74432,5339,1]]){
  const rs=d.daily.filter(x=>x.iso===date);
  assert.equal(rs.length,n);assert.equal(new Set(rs.map(x=>x.nmId||x.sku)).size,n);
  for(const [key,val] of Object.entries({ads,salesQty,returnsQty,buyoutsQty:salesQty-returnsQty}))assert.equal(rs.reduce((t,x)=>t+x[key],0),val);
 }
 const rows17=d.daily.filter(x=>x.iso==='2026-12-17');
 assert.equal(new Set(rows17.map(r=>r.nmId)).size,277);
 assert.equal(rows17.length,277);
 for(const [k,v] of Object.entries({ads:83232,salesQty:3688,returnsQty:5,buyoutsQty:3683}))assert.equal(rows17.reduce((t,r)=>t+r[k],0),v);
 const rows16=d.daily.filter(x=>x.iso==='2026-12-16');
 assert.equal(new Set(rows16.map(r=>r.nmId)).size,270);
 assert.equal(rows16.length,270);
 for(const [k,v] of Object.entries({ads:101128,salesQty:3940,returnsQty:2,buyoutsQty:3938}))assert.equal(rows16.reduce((t,r)=>t+r[k],0),v);
 const cups=rows16.find(r=>r.nmId==='2582053488');
 assert.deepEqual([cups.ordersQty,cups.ads,cups.cpo,cups.cpoStd,cups.cpoMax],[32,2000,62.5,12,12.95]);
 assert.equal(rows16.find(r=>r.nmId==='2219529418').ordersQty,57);
 const rows15=d.daily.filter(x=>x.iso==='2026-12-15');
 for(const [k,v] of Object.entries({ads:97691,salesQty:3681,returnsQty:5,buyoutsQty:3676}))assert.equal(rows15.reduce((t,r)=>t+r[k],0),v);
 for(const [date,[units,kopecks]] of Object.entries(dailyControl)){
  const rows=d.daily.filter(x=>x.iso===date);
  assert.equal(rows.reduce((n,r)=>n+r.ordersQty,0),units,date+' WB units');
  assert.equal(rows.reduce((n,r)=>n+Math.round(r.ordersNetRub*100),0),kopecks,date+' WB kopecks');
 }
 assert.equal(d.daily.filter(r=>r.iso==='2026-12-10'&&/^224531124[3-7]$/.test(r.nmId)).reduce((n,r)=>n+r.ordersQty,0),4);
 assert.equal(d.radarHistory.length,d.daily.filter(x=>!x.radarRowId).length);
 assert.equal(d.radarMetrics.length,d.daily.filter(x=>x.radarRowId).length);
 assert(!config.updates.some(x=>x.includes('preliminary')), 'Incomplete owner payload');
 assert(!d.daily.some(r=>r.adsPending||!Number.isFinite(r.ads)), 'Missing advertising data');
 assert.deepEqual(d.radarProvisionalDays.filter(x=>x>='2026-12-15'),['2026-12-25'],'Only orders for 25 December await reconciliation');
 assert(!radar.html.includes('verifiedAggBefore15')&&!owner.html.includes('verifiedAggBefore15'));
 const confirmed=d.daily.filter(r=>r.iso>='2026-12-01'&&r.iso<='2026-12-14');
 assert.equal(confirmed.reduce((s,r)=>s+r.ordersQty,0),55907);
 assert.equal(confirmed.reduce((s,r)=>s+r.ads,0),1216846);
 const originalData=JSON.stringify(d),keys=d.daily.map(x=>x.iso+'|'+identity.canonicalSkuKey(x));
 assert.equal(new Set(keys).size,keys.length,'Duplicate normalized date/SKU');
 const sample=[{sku:'тест 20х30 2 шт НГ белые',nmId:'1'},{sku:' ТЕСТ 20x30 2шт белые '},{sku:'тест 20х30 6 шт белые',nmId:'2'},{sku:'тест 20х30 2 шт синие',nmId:'3'},{sku:'тест 20х40 2 шт белые',nmId:'4'}];
 const canonical=identity.createSkuIdentity(sample);assert.equal(canonical.key(sample[0]),canonical.key(sample[1]));
 for(let i=2;i<sample.length;i++)assert.notEqual(canonical.key(sample[0]),canonical.key(sample[i]));
 assert.throws(()=>identity.createSkuIdentity([{sku:'один товар',nmId:'1'},{sku:'один товар',nmId:'2'},{sku:'один товар'}]));
 for(const x of d.daily){const key=identity.canonicalSkuKey(x);if(key.startsWith('NMID:'))assert(identity.matchesSkuSearch(x,key.slice(5)),'ID search lost history');}
 const reversed=identity.createSkuIdentity([...d.daily].reverse());for(const x of d.daily)assert.equal(identity.canonicalSkuKey(x),reversed.key(x));
 assert.equal(JSON.stringify(d),originalData,'Identity changed source data');

 for(const x of d.daily)if(Number.isFinite(x.ordersNetRub)){assert(Math.abs(x.ordersRub-x.ordersNetRub/.70)<1e-6);if(x.ordersRub)assert(Math.abs(x.drr-(Number(x.ads)||0)/x.ordersRub)<1e-9);}
 for(const [iso,qty,net,buyouts,ads] of [['2026-11-06',3539,810423.41,3161,68674],['2026-11-07',3460,806318.67,2956,74198],['2026-11-08',3649,861014.09,3185,73643],['2026-11-09',4058,952259.42,3494,74440],['2026-11-10',3693,863931.46,3294,80439],['2026-11-11',4535,1042816.13,3347,83061],['2026-11-12',4316,1000234.57,3268,90170],['2026-11-13',3743,884898.27,3691,90686],['2026-11-14',3764,886618.68,3128,74162],['2026-11-15',4082,950357.69,3112,84622],['2026-11-16',4290,994864.45,3599,92471],['2026-11-17',4086,950259.47,3346,80481],['2026-11-18',4582,1064406.97,3192,90240],['2026-11-19',4161,995428.76,3193,98642],['2026-11-20',3599,872234.4,3715,74665],['2026-11-21',3172,793298.12,3511,76530],['2026-11-22',3794,949978.33,3675,87660],['2026-11-23',3987,991358.46,4037,86540],['2026-11-24',3354,826659.25,3243,77004],['2026-11-25',3652,887385.04,3244,77787]]){
  const rows=d.daily.filter(r=>r.iso===iso),sum=k=>rows.reduce((s,r)=>s+(Number(r[k])||0),0);
  for(const [k,v] of Object.entries({ordersQty:qty,ordersNetRub:net,ordersRub:net/.7,buyoutsQty:buyouts,ads}))assert(Math.abs(sum(k)-v)<1e-5,iso+' '+k);
 }
 assert.equal(d.financialThrough,r.through);
 assert.equal(d.radarFinanceFrom,'2026-11-09');
 const financeReleases=d.radarFinanceReleases;
 assert(Array.isArray(financeReleases)&&financeReleases.length>=2);
 assert.equal(financeReleases[0].through,'01.12.2026');
 assert.equal(financeReleases.at(-1).through,r.through);
 const radarAccounts=financeReleases.map(release=>{
  const e=JSON.parse(read(release.path));assert.equal(e.schema,'pakkom-radar-finance-envelope-v2');
  assert.equal(e.through,release.through);assert.equal(e.id,release.id);
  assert.deepEqual(Object.keys(e.payload).sort(),['ciphertext','iv','sha256','wrappedKey']);
  return e.account;
 });
 for(const a of radarAccounts){assert.deepEqual(a,radarAccounts[0]);assert.notEqual(a.publicKey,r.account.publicKey);}
 for(const row of d.daily.filter(x=>x.radarRowId)){
  const sources=financeReleases.filter(release=>row.iso>=release.from&&row.iso<=release.through.split('.').reverse().join('-'));
  assert.equal(sources.length,1,'Missing or overlapping Radar financial coverage for '+row.iso);
 }
 assert(d.radarProvisionalDays.includes('2026-12-02'));
 const day=d.daily.filter(x=>x.iso==='2026-12-02');
 assert.equal(day.length,260);
 for(const [k,v] of Object.entries({ordersQty:3647,ordersNetRub:981070.09,buyoutsQty:2750,ads:84009})){
  assert(Math.abs(day.reduce((acc,row)=>acc+row[k],0)-v)<.001,'December 2 '+k);
 }
 const november=d.daily.filter(x=>x.iso.startsWith('2026-11-')&&x.iso<='2026-11-25');
 const sum=(rs,k)=>rs.reduce((s,x)=>s+Number(x[k]||0),0);
 for(const [k,v] of Object.entries({ordersQty:94341,ordersRub:31808545.757142857,buyoutsQty:83416,ads:2100676}))assert(Math.abs(sum(november,k)-v)<.001,'November '+k);
 assert.equal(sum(november.filter(x=>x.iso==='2026-11-18'),'reportBuyoutsQty'),3192);
 assert.equal(d.estimatesV1,undefined);
 for (const html of [radar.html,owner.html]) for (const marker of ['PAKKOM_ESTIMATE_MOUNT_V1','pakkomOperationsNotice','Показать прежнюю оценку','pakkomEstimatesV1']) assert(!html.includes(marker),marker);
 assert(!config.updates.some(x=>x.includes('estimate')));
 const verified = d.daily.filter(x=>x.iso >= '2026-11-12');
 for(const x of verified){
  assert.equal(x.salesQty-x.returnsQty,x.buyoutsQty);
  for(const k of ['cost','payout','profit','vat','packing','revenue','wbRealized'])assert(!(k in x),'Private field in public release: '+k);
 }
 const latest=await owner.context.pakkomLatestReleaseV2(new URL(origin+'management.html'));
 assert.deepEqual(JSON.parse(JSON.stringify(latest)),r);
 console.log('PASS: both lightweight loaders execute; reporting date '+r.through+'; sealed account/base/history unchanged; historic controls and appended day match');
 await cryptoRegression(owner);
 // Exercise the owner-only status columns in Chrome with a synthetic SKU.
 require('./compact-owner.cjs')(read);
 require('./owner-storno-v2.cjs');
 require('./radar-kpis-v3.cjs')();
 const ownerWeeks=require('./owner-weeks-v1.cjs');ownerWeeks();ownerWeeks.november();ownerWeeks.profitStrip();ownerWeeks.monthOverview();
 if(process.argv.includes('--live')){
  // Wait for this exact checked commit to reach Pages; never claim a Git commit is a deployment.
  const dependencies=[
   ...read('index.html').matchAll(/fetch\(['"]([^'"]+)['"]/g),
   ...read('management.html').matchAll(/fetch\(['"]([^'"]+)['"]/g)
  ].map(m=>m[1]);
  const files=[...new Set(['index.html','management.html',...dependencies,config.base,...updatePaths,...financeReleases.map(x=>x.path)])];
  let published=null,last='';
  for(let attempt=0;attempt<24;attempt++){
   try{
    const texts=await Promise.all(files.map(async f=>{const q=await fetch(origin+f+'?_loader_check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});assert(q.ok,f+' HTTP '+q.status);const text=await q.text();assert.equal(createHash('sha256').update(text).digest('hex'),createHash('sha256').update(read(f)).digest('hex'),'Published bytes differ: '+f);return [f,text];}));
    published=new Map(texts);break;
   }catch(e){last=e.message;if(attempt<23)await new Promise(resolve=>setTimeout(resolve,10000));}
  }
  assert(published,'Published Pages check failed: '+last);
  const get=p=>{assert(published.has(p),'Unfetched public resource '+p);return published.get(p);};
  const liveRadar=await assemble('index.html',get),liveOwner=await assemble('management.html',get);
  assert.equal(block(liveRadar.html,'data').through,block(liveOwner.html,'pakkom-sealed-release').through);
  console.log('PASS: both permanent Pages URLs and their base/JSON dependencies return the exact verified bytes and execute through '+r.through);
 }
}
module.exports={assemble,block,read,scripts,cryptoRegression};
if(require.main===module)main().catch(e=>{console.error(e.stack||e.message);process.exitCode=1;});
