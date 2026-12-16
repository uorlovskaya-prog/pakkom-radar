/* Shared owner and Radar controls. The historical ledger and encrypted payload stay untouched. */
(function installSkuFilters(){
 if(typeof document.querySelector!=='function'||typeof signalEngineV11==='undefined'||!$('fCpo'))return;
 const radar=SIGNAL_SITE_MODE_V11==='radar';
 const names={below:'Ниже нормы',normal:'Норма',control:'Контроль',maximum:'Максимум',critical:'Критично',none:'Без рекламы'};
 const status={urgent:'Срочно',check:'Проверить',watch:'Наблюдать',steady:'Стабильно',scale:'Масштабировать',fresh:'Новинка',zero:'Нет заказов'};
 const motion={down2:'Падение 2 дня',down5:'Устойчивое падение 5 дней',down11:'Длительное падение >10 дней',zero3:'Нет заказов 3 дня',zero7:'Нет заказов 7 дней',up2:'Рост 2 дня',up5:'Устойчивый рост 5 дней',up11:'Длительный рост >10 дней',flat:'Без сигнала'};
 const rawCpo=pakkomCpoLevelV1;
 function level(m){
  const z=rawCpo(m),code=({above:'critical',noorders:'critical',verylow:'below'})[z.code]||z.code;
  const reason=z.code==='noorders'?'Расход без заказов':code==='critical'?'CPO выше максимума':'';
  return {...z,code,label:names[code]||'—',reason,action:reason||z.action};
 }
 pakkomCpoLevelV1=level;
 if(!radar&&typeof zone==='function'){const oldZone=zone;zone=m=>({...oldZone(m),...level(m)})}
 Object.assign(cpoNamesV11,names,{unknown:'—'});
 const engine=signalEngineV11,old=engine.evaluate,series=new Map(),cache=new Map();
 const end=Date.parse(engine.asOf),dates=new Set(DATA.daily.map(r=>r.iso));
 const day=i=>new Date(end-i*86400000).toISOString().slice(0,10);
 const days=Array.from({length:39},(_,i)=>day(i));
 for(const r of DATA.daily){
  const key=canonicalSkuKey(r);
  if(!series.has(key))series.set(key,{first:r.iso,q:new Map()});
  const t=series.get(key);
  if(r.iso<t.first)t.first=r.iso;
  t.q.set(r.iso,Number.isFinite(r.ordersQty)?(t.q.get(r.iso)??0)+r.ordersQty:NaN);
 }
 function movement(key){
  const t=series.get(key);
  if(!t)return {id:'flat',fresh:true};
  const v=days.map(d=>dates.has(d)&&d>=t.first?(t.q.get(d)??0):NaN);
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const fresh=t.first>days[13];
  for(const n of [7,3])if(sum(v.slice(0,n))===0)return {id:'zero'+n,fresh};
  for(const [n,p,need] of [[11,.25,8],[5,.30,4],[2,.35,0]]){
   const now=v.slice(0,n),ref=now.map((_,i)=>n===2?v[i+2]:n===5?(v[i+7]+v[i+14])/2:(v[i+14]+v[i+21])/2);
   const a=sum(now),b=sum(ref);
   if(!(b>0&&Number.isFinite(a))||n===2&&(b<6||Math.abs(a-b)<3)||n===5&&(b<10||Math.abs(a-b)<5))continue;
   const delta=a/b-1,sign=Math.sign(delta);
   if(Math.abs(delta)+1e-9<p||now.filter((x,i)=>sign*(x-ref[i])>0).length<need)continue;
   return {id:(sign>0?'up':'down')+n,delta,fresh:false,a,b,n};
  }
  return {id:'flat',fresh};
 }
 function describe(d){return motion[d.id]+(d.delta==null?'':' · '+(d.delta>0?'+':'')+decimalV11.format(d.delta*100)+'%')}
 engine.evaluate=key=>{
  if(cache.has(key))return cache.get(key);
  const s=old(key),d=movement(key),id=d.id,zero=id.startsWith('zero'),down=id.startsWith('down'),up=id.startsWith('up');
  const z=s.c7.cur.complete?level({...s.c7.cur,cpoStd:s.cpoStd,cpoMax:s.cpoMax}):{code:'unknown'};
  const priority=z.code==='critical'||s.adsNoOrders||id==='down11'?1:down||zero||['maximum','control'].includes(z.code)?2:up?3:4;
  const actions=[zero?'Проверь остатки и доступность карточки.':down?'Проверь остатки, доставку и конверсию.':up?'Проверь запас и маржу перед увеличением бюджета.':'Проверь динамику заказов.'];
  if(z.reason||s.adsNoOrders)actions.unshift(s.adsNoOrders?'За 3 дня есть расход без заказов. Проверь кампанию.':z.reason+'. Проверь кампанию.');
  else if(z.action)actions.push(z.action);
  const out={...s,d,priority,actions,labels:[describe(d)],cpoCode:z.code,stopped:id==='zero3',inactive:id==='zero7',urgentFall:id==='down2',sustainedFall:id==='down5',longFall:id==='down11',criticalFall:false,systemFall:false,demandFall:down,strongGrowth:id==='up2',systemGrowth:up&&id!=='up2',lostPace:down?(d.b-d.a)/d.n:0};
  cache.set(key,out);return out;
 };
 const chosen=new Set();
 function model(g){
  const s=engine.evaluate(g.key),d=s.d,m=g.m,z=level(m);
  const st=d.id.startsWith('zero')?'zero':z.code==='critical'||d.id==='down11'||m.profit<0||m.roi<0||m.ordersQty>=20&&Number.isFinite(m.buyout)&&m.buyout<.4?'urgent':
   d.id==='down5'||z.code==='maximum'?'check':d.id==='down2'||z.code==='control'||z.code==='unknown'?'watch':d.fresh?'fresh':
   m.ordersQty>=10&&m.roi>=.5&&m.buyout>=.7?'scale':Number.isFinite(m.roi)&&m.roi<.3||Number.isFinite(m.buyout)&&m.buyout<.6?'watch':'steady';
  return {st,z,d,m,g,s};
 }
 const accept=(x,skip='')=>(skip==='st'||!state.status||state.status==='all'||state.status===x.st)&&(skip==='z'||state.cpo==='all'||state.cpo===x.z.code)&&(skip==='d'||!chosen.size||chosen.has(x.d.id))&&(state.profit!=='negative'||x.m.profit<0)&&(state.profit!=='positive'||x.m.profit>0);
 const selected=g=>accept(model(g));
 state.status='all';state.quick='all';state.cpo='all';
 if(radar){pass=selected;statusBase=g=>{const st=model(g).st;return {status:st,label:status[st]}}}
 else passes=selected;
 const cpo=$('fCpo'),wrap=cpo.parentElement;
 function field(id,title){
  const node=document.createElement('div');node.className=wrap.className;
  node.innerHTML='<label for="'+id+'">'+title+'</label><select id="'+id+'"></select>';wrap.before(node);return $(id);
 }
 const st=$('fStatus')||field('fStatus','Статус SKU');
 wrap.before(st.parentElement);
 st.parentElement.querySelector('label').textContent='Статус SKU';
 const dyn=field('fDynamics','Сигналы и риски');
 const css=document.createElement('style');css.textContent=`
 #fDynamics{width:218px}#fStatus{width:166px}#fCpo{width:147px}
 .sku-choices{display:flex!important;gap:5px!important;flex-wrap:wrap!important;align-items:center;padding:6px 0}
 .sku-filter{font-weight:600;font-family:inherit;font-size:12px;line-height:1.35;background:#16263d;color:#dbe8f9;border:1px solid #2e4563;border-radius:6px;padding:4px 7px;cursor:pointer;white-space:normal}
 .sku-filter:hover,.sku-filter[aria-pressed=true]{background:#205cc4;color:white!important;border-color:#79acff}
 .sku-filter b{margin-left:5px;color:#fff}
 #skuTable .sku-filter{font-size:11.5px;padding:3px 5px;width:auto;max-width:100%;margin:1px 0}
 #skuTable .sku-tag{white-space:normal;overflow:visible;line-height:1.35}
 .sku-filter small{display:block;font-size:11px;color:#f6c3be}
 .sku-info{font-size:12px;color:#acbdd6;margin:4px 0 7px}
 #skuTable .sku-tag .sku-filter{display:block;margin:auto;overflow-wrap:normal}
 #skuTable th[data-k="status"]{width:8%}#skuTable th[data-k="signal"]{width:11%}
 #skuTable td .sku-filter[data-pick="z"]{display:block;margin:3px auto 0}
 #skuTable .sku-tag{min-width:108px}
 #kpis.sku-choices{margin:0}
 `;document.head.append(css);
 const tone=id=>/^(critical|urgent|down11|zero)/.test(id)?'#ff9898':/^(up|scale|below|normal)/.test(id)?'#78e5be':/^(down|watch|check|control|maximum)/.test(id)?'#ffd385':'#c3d6f1';
 const button=(type,id,label,active,count,why)=>'<button type="button" class="sku-filter" data-pick="'+type+'" data-id="'+id+'" style="color:'+tone(id)+'" aria-pressed="'+active+'">'+esc(label)+(count==null?'':'<b>'+count+'</b>')+(why?'<small>'+esc(why)+'</small>':'')+'</button>';
 const quick=document.querySelector('.quickbar')||document.querySelector('[data-q="all"]')?.parentElement;
 const ownerQueue=radar?null:document.querySelector('[data-sig]')?.parentElement;
 const info=document.createElement('div');info.className='sku-info';wrap.parentElement.after(info);
 const list=()=>groups(radar?baseRows():$('daily')?.classList.contains('on')?managementDailyScopeV9():base()).map(model);
 function options(el,labels,xs,type,value,all){
  const set=xs.filter(x=>accept(x,type)),key=x=>type==='st'?x.st:type==='z'?x.z.code:x.d.id;
  el.innerHTML='<option value="all">'+all+' · '+set.length+'</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+esc(v)+' · '+set.filter(x=>key(x)===k).length+'</option>').join('');
  el.value=value||'all';
 }
 function controls(){
  const xs=list(),matching=xs.filter(x=>accept(x)),pool=xs.filter(x=>accept(x,'d'));
  options(st,status,xs,'st',state.status,'Все');options(cpo,names,xs,'z',state.cpo,'Все');
  options(dyn,motion,xs,'d',chosen.size===1?[...chosen][0]:'all',chosen.size>1?'Выбрано '+chosen.size:'Все');
  info.textContent=matching.length+' из '+xs.length+' SKU · Сигналы на '+sdV11(engine.asOf)+' · CPO за выбранный период';
  const chips=Object.entries(motion).map(([id,label])=>button('d',id,label,chosen.has(id),pool.filter(x=>x.d.id===id).length)).join('');
  if(quick){quick.className='sku-choices';quick.innerHTML=button('d','all','Все сигналы',!chosen.size,pool.length)+chips}
  const queues=radar?$('queues'):ownerQueue||$('signalQueue');
  if(queues&&queues!==quick){
   if(radar)queues.closest('.card').style.display='none';
   else {queues.className='sku-choices';queues.innerHTML=chips}
  }
  if(radar){const k=$('kpis');k.className='sku-choices';k.innerHTML=Object.entries(status).map(([id,label])=>button('st',id,label,state.status===id,xs.filter(x=>accept(x,'st')&&x.st===id).length)).join('')}
  const summary=$('managementFilterSelection');if(summary)summary.textContent='';
  const msg=$('prioritySummaryV11');if(msg)msg.textContent='Сигналы на '+sdV11(engine.asOf)+' · С учётом фильтров. В списке приоритетов CPO показан за 7 дней.';
 }
 function change(){state.expanded=null;state.quick='all';renderAll()}
 cpo.onchange=()=>{state.cpo=cpo.value;change()};
 st.onchange=()=>{state.status=st.value;change()};
 dyn.onchange=()=>{chosen.clear();if(dyn.value!=='all')chosen.add(dyn.value);change()};
 document.addEventListener('click',e=>{
  if(e.target.closest('#reset,#resetFilters')||e.target.closest('button')?.textContent.trim()==='Сброс'){chosen.clear();state.status='all';return}
  const b=e.target.closest('[data-pick]');if(!b)return;
  e.stopPropagation();e.preventDefault();
  const {pick,id}=b.dataset;
  if(pick==='d'){if(id==='all')chosen.clear();else if(chosen.has(id))chosen.delete(id);else chosen.add(id)}
  else {const k=pick==='st'?'status':'cpo';state[k]=state[k]===id?'all':id}
  change();
 },true);
 function decorate(){
  const table=$('skuTable');if(!table)return;
  const rows=[...table.querySelectorAll('tr.skurow')];
  const headers=[...table.querySelectorAll('tr:first-child > th')].map(h=>h.textContent.trim());
  let a=headers.findIndex(x=>/^Статус( SKU)?$/.test(x)),b=headers.findIndex(x=>/^Сигнал/.test(x)),c=headers.findIndex(x=>/статус реклам|статус cpo|cpo статус/i.test(x));
  const map=new Map(getGroups().map(g=>[String(g.key),model(g)]));
  for(const row of rows){
   const x=map.get(row.dataset.k||row.dataset.key);if(!x)continue;
   const {st:id,z,d}=x;
   const left=row.cells[a<0?0:a],right=row.cells[b<0?1:b];
   if(!left||!right)continue;
   left.classList.add('sku-tag');right.classList.add('sku-tag');
   left.innerHTML=button('st',id,status[id],state.status===id);
   right.innerHTML=button('d',d.id,describe(d),chosen.has(d.id));
   const number=radar?row.cells[headers.findIndex(h=>/^CPO/i.test(h))]:null;
   const dest=c>=0&&c<row.cells.length&&c!==a&&c!==b?row.cells[c]:number||left;
   dest.querySelector('[data-pick="z"],.sku-missing')?.remove();
   const tag=z.code==='unknown'?'<span class="sku-missing" title="Нет норматива CPO">CPO —</span>':button('z',z.code,'CPO · '+z.label,state.cpo===z.code,null,z.reason);
   if(dest===left||dest===number)dest.insertAdjacentHTML('beforeend',tag);else dest.innerHTML=tag;
  }
  if(a>=0)table.querySelectorAll('th')[a].textContent='Статус SKU';
 }
 const orig=renderAll;
 if(!radar&&typeof renderManagementSelectionV9==='function')renderManagementSelectionV9=()=>{};
 if(typeof renderPrioritiesV11==='function'){
  const prior=renderPrioritiesV11;
  renderPrioritiesV11=()=>{prior();const msg=$('prioritySummaryV11');if(msg)msg.textContent='Сигналы на '+sdV11(engine.asOf)+' · С учётом фильтров. В списке приоритетов CPO показан за 7 дней.'};
 }
 renderAll=function(...args){const result=orig.apply(this,args);controls();decorate();return result};
 const tab=$('skuTable');
 if(tab)new MutationObserver(()=>{controls();decorate()}).observe(tab,{childList:true});
 priorityCandidatesV11=()=>list().filter(x=>accept(x)&&x.s.priority<4).sort((a,b)=>a.s.priority-b.s.priority||b.s.lostPace-a.s.lostPace);
 openSignalSkuV11=key=>{
  if(!radar&&$('daily')?.classList.contains('on'))document.querySelector('[data-tab="weekly"]')?.click();
  state.expanded=key;renderAll();
  [...document.querySelectorAll('tr.skurow')].find(t=>(t.dataset.key||t.dataset.k)===key)?.scrollIntoView({block:'center'});
 };
 signalSummaryV11=s=>s.d.delta==null?motion[s.d.id]:s.d.a+' заказов, база '+decimalV11.format(s.d.b);
 signalEvidenceV11=g=>{
  const s=engine.evaluate(g.key);
  return '<details class="signal-evidence-v11"><summary>'+esc(describe(s.d))+' · '+sdV11(engine.asOf)+'</summary><p>'+esc(signalSummaryV11(s))+'</p><p>'+esc(s.actions.join(' '))+'</p></details>';
 };
 const legend=document.querySelector('.cpo-legend-v1');
 if(legend)legend.innerHTML='<summary>Как читать статусы рекламы</summary><p>Ниже нормы — меньше 90% стандарта. Норма — 90–110% стандарта. Контроль — выше нормы. Максимум — от 90% предела до самого предела. Критично — выше предела или расход без заказов. Без рекламы — расход равен нулю. Максимум и превышение проверяются первыми.</p>';
 const rules=document.querySelector('.signal-rules-v11');
 if(rules)rules.innerHTML='<summary>Как определяются сигналы</summary><p>Нет заказов 7 или 3 дня имеет приоритет. Динамика за 2 дня сравнивается с предыдущими двумя (от 35%, база от 6, разница от 3 заказов). За 5 дней — с теми же днями двух прошлых недель (от 30%, 4 из 5 дней, база от 10, разница от 5). За 11 дней — с теми же днями 2 и 3 недели назад (от 25%, 8 из 11 дней). Показываем самый длинный подтверждённый сигнал. Можно выбрать несколько кнопок.</p>';
 renderAll();
})();
