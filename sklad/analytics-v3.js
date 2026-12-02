'use strict';

const D = JSON.parse(document.getElementById('dashboardData').textContent);
const N = new Intl.NumberFormat('ru-RU');
const A = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const W = new Intl.DateTimeFormat('ru-RU', {weekday: 'short', timeZone: 'UTC'});
const F = n => N.format(n);
const P = n => A.format(n);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pad = n => String(n).padStart(2,'0');
const asset = new URL('./detail-v3/',document.currentScript.src);
const queue = new Map();
function readDetail(name){
  if(queue.has(name))return queue.get(name);
  const req=fetch(new URL(pad(D.monthNumber)+'-'+name+'.json',asset)).then(r=>{
    if(!r.ok)throw new Error('Article detail unavailable');
    return r.json();
  }).catch(e=>{queue.delete(name);throw e;});
  queue.set(name,req);return req;
}
const label = d => pad(d)+'.'+pad(D.monthNumber);
const weekday = d => W.format(new Date(Date.UTC(D.year,D.monthNumber-1,d)));
const days = new Map(D.days.map(([n,sku,unidentified,rows])=>{
  const people = rows.map(([i,qty])=>({name:D.people[i],qty,i}));
  const total = people.reduce((s,p)=>s+p.qty,0);
  people.sort((a,b)=>b.qty-a.qty||a.name.localeCompare(b.name,'ru'));
  return [n,{n,sku,unidentified,people,total}];
}));
const staff = D.people.map((name,i)=>({name,i,entries:new Map(),total:0}));
for (const day of days.values()) for (const p of day.people){
  const person=staff[p.i];person.entries.set(day.n,p.qty);person.total+=p.qty;
}
const calendar = Array.from({length:D.calendarDays},(_,i)=>i+1);
const timeDates = [...days.keys()];
const gaps=[];
for(const d of calendar) if(!days.has(d)){
  if(gaps.at(-1)?.[1]===d-1)gaps.at(-1)[1]=d;
  else gaps.push([d,d]);
}
const gapLabel=([a,b])=>a===b ? label(a) : pad(a)+'–'+label(b);
const current = document.getElementById('coverage');
if(gaps.length){
  current.textContent='Нет данных за '+gaps.map(gapLabel).join(', ')+'. Эти даты не считаются нулевой выработкой.';
  current.hidden=false;
}
const metric=(title,val,hint='')=>`<div class="metric"><span>${title}</span><strong>${val}</strong>${hint?'<small>'+hint+'</small>':''}</div>`;
document.getElementById('metrics').innerHTML=[
  metric('Сделано за месяц',F(D.totalQty)+' уп.'),
  metric('Фасовщиц с выработкой',F(D.people.length),'По именам в журнале'),
  metric('Дней с выработкой',F(days.size)+' из '+F(D.calendarDays)),
  metric('Среднее за день',P(D.totalQty/days.size)+' уп.','По дням с выработкой'),
  metric('Среднее на фасовщицу в день',P(D.totalQty/D.dayPersonCount)+' уп.','По всем дням с записями у фасовщиц')
].join('');

const daily = document.getElementById('daily');
const timesheet = document.getElementById('timesheet');
const month=document.getElementById('month');
const tabs=['month','daily','timesheet'].map(k=>document.getElementById('tab-'+k));
const panels={month,daily,timesheet};
let opened=0, matrixReady=false, dayFilter=0;
const rank=[...staff].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ru'));
const byAverage=[...staff].sort((a,b)=>b.total/b.entries.size-a.total/a.entries.size||b.entries.size-a.entries.size||a.name.localeCompare(b.name,'ru'));
const avgFor=p=>P(p.total/p.entries.size)+' уп./день';
function renderMonth(){
 const top=rank[0], average=byAverage[0], coverage=D.normAudit;
 month.innerHTML=`
  <div class="section-head"><h2>Итоги месяца</h2><p>Объём и среднее считаются только по записям выбранного месяца.</p></div>
  <div class="leader-grid">
   <div class="leader-card"><h3>Больше всех за месяц</h3><strong>${esc(top.name)}</strong><p>${F(top.total)} уп. · ${top.entries.size} дн. · ${avgFor(top)} · ${P(top.total/D.totalQty*100)}% объёма месяца</p></div>
   <div class="leader-card"><h3>Самое высокое среднее за свой день</h3><strong>${esc(average.name)}</strong><p>${avgFor(average)} · ${average.entries.size} дн. с записями · ${F(average.total)} уп. за месяц</p></div>
  </div>
  <p class="footnote">Рейтинг — по объёму, не по скорости. Фактически отработанные часы и сложность заданий здесь не учитываются.</p>
  <div class="table-wrap month-table" tabindex="0" role="region" aria-label="Итоги месяца по фасовщицам">
  <table class="breakdown" aria-label="Итоги месяца по фасовщицам"><thead><tr>
   <th scope="col">Фасовщица</th><th scope="col" class="num">Дней</th><th scope="col" class="num">Сделано, уп.</th>
   <th scope="col" class="num">В среднем за день</th><th scope="col" class="num">Доля за месяц</th>
  </tr></thead><tbody>${rank.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td class="num">${F(p.entries.size)}</td><td class="num">${F(p.total)}</td><td class="num">${P(p.total/p.entries.size)}</td><td class="num">${P(p.total/D.totalQty*100)}%</td></tr>`).join('')}</tbody></table>
  </div>
  <details class="norm-panel"><summary>Нормы и проверка</summary>
   <dl class="audit-grid"><div><dt>Разных артикулов WB за месяц</dt><dd>${F(D.articleKinds)}</dd></div>
   <div><dt>Отдельные позиции без WB</dt><dd>${F(D.articleKindsWithoutWB)}</dd></div>
   <div><dt>Упаковок без нормы</dt><dd>${F(coverage.missingQty)}</dd></div>
   <div><dt>${coverage.missingQty?'Часы по позициям с нормой':'Всего нормо-часов'}</dt><dd>${P(coverage.secondsCovered/3600)}</dd></div></dl>
   <p class="footnote">Нормы взяты из отчёта за соответствующий месяц. Нормо-часы не равны рабочим часам.${coverage.missingQty?' Позиции без нормы включены в количество упаковок, но не в нормо-часы.':''}</p>
   <p class="footnote">Суммы упаковок отдельно сверены по датам, фасовщицам и артикулам.</p>
  </details>`;
}
renderMonth();
const detail = x => `
  <div class="details-head"><div><h3 id="detail-title-${x.n}">${label(x.n)} · ${F(x.total)} уп.</h3>
  <p>${x.people.length} — число фасовщиц с записью за этот день.</p></div>
  <button type="button" class="secondary" data-close="${x.n}" aria-label="Свернуть подробности за ${label(x.n)}">Свернуть</button></div>
  <table class="breakdown" aria-label="Выработка фасовщиц за ${label(x.n)}"><thead><tr>
  <th scope="col">Фасовщица</th><th scope="col" class="num">Сделано, уп.</th><th scope="col" class="num">Доля за день</th>
  <th scope="col"><span class="sr-only">Артикулы</span></th>
  </tr></thead><tbody>${x.people.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td class="num">${F(p.qty)}</td><td class="num">${P(p.qty/x.total*100)}%</td>
  <td class="num"><button type="button" class="article-toggle" data-articles="${x.n},${p.i}" aria-expanded="false" aria-controls="articles-${x.n}-${p.i}" aria-label="Артикулы · ${esc(p.name)} · ${label(x.n)}">Артикулы</button></td></tr>
  <tr hidden id="articles-${x.n}-${p.i}" class="article-row"><td colspan="4"><div class="article-body" id="article-body-${x.n}-${p.i}"></div></td></tr>`).join('')}</tbody></table>`;
const dayRows = [];
for(const d of calendar){
  const x = days.get(d);
  if(!x){
    const g=gaps.find(a=>a[0]===d);
    if(g)dayRows.push(`<tr class="empty" data-no-data><th scope="row">${gapLabel(g)}</th><td colspan="4">Нет данных в журнале</td></tr>`);
    continue;
  }
  dayRows.push(`<tr id="day-${d}" class="day-row"><th scope="row" class="col-date">${label(d)} <span class="weekday">${weekday(d)}</span></th>
    <td class="num"><strong>${F(x.total)}</strong></td>
    <td class="num">${F(x.sku)}${x.unidentified?`<small class="unknown">ещё ${F(x.unidentified)} без WB</small>`:''}</td>
    <td class="num"><button type="button" class="expand" id="toggle-${d}" data-toggle="${d}" aria-controls="details-${d}" aria-expanded="false" aria-label="${label(d)} — фасовщиц с записью: ${x.people.length}">${F(x.people.length)}<span class="chevron" aria-hidden="true"></span></button></td>
    <td class="num">${P(x.total/x.people.length)}</td>
    </tr><tr id="details-${d}" class="detail-row" hidden><td colspan="5"><div class="detail-card" id="detail-body-${d}"></div></td></tr>`);
}
daily.innerHTML = `
  <div class="section-head daily-heading"><div><h2>Сводка по дням</h2><p>Нажми на число фасовщиц, чтобы увидеть выработку, долю за день и артикулы.</p></div>
  <label class="picker">День <select id="day-select"><option value="0">Весь месяц</option>${calendar.map(d=>`<option value="${d}">${label(d)}${days.has(d)?'':' · нет записей'}</option>`).join('')}</select></label></div>
  <p class="missing-day" id="missing-day" hidden></p>
  <div class="table-wrap" tabindex="0" role="region" aria-label="Дневная сводка">
  <table class="daily-table" aria-label="Дневная сводка выработки"><thead><tr>
  <th scope="col">Дата</th><th scope="col" class="num">Сделано, уп.</th><th scope="col" class="num">SKU, видов</th>
  <th scope="col" class="num">Фасовщиц<br>с записью</th><th scope="col" class="num">Среднее,<br>уп. на фасовщицу</th>
  </tr></thead><tbody>${dayRows.join('')}</tbody><tfoot id="daily-total"><tr>
  <th scope="row">Итого за месяц</th><td class="num">${F(D.totalQty)}</td><td class="num">—</td>
  <td class="num">${F(D.people.length)}<small>имён за месяц</small></td><td class="num">${P(D.totalQty/D.dayPersonCount)}</td>
  </tr></tfoot></table></div>
  <p class="footnote">SKU — разные артикулы WB за день. Позиции без WB показаны отдельно. Число фасовщиц — по именам с выработкой, без подтверждения по табелю рабочего времени.</p>`;

function setOpen(n,focusing=false){
  if(opened){
    document.getElementById('toggle-'+opened).setAttribute('aria-expanded','false');
    document.getElementById('details-'+opened).hidden=true;
  }
  opened=n;
  if(!n)return;
  const body=document.getElementById('detail-body-'+n), button=document.getElementById('toggle-'+n);
  if(!body.hasChildNodes())body.innerHTML=detail(days.get(n));
  button.setAttribute('aria-expanded','true');
  document.getElementById('details-'+n).hidden=false;
  if(focusing){button.focus({preventScroll:true});document.getElementById('day-'+n).scrollIntoView({block:'start'});}
}
const select=document.getElementById('day-select');
function filterDay(n){
  dayFilter=n;
  if(opened&&n&&opened!==n)setOpen(0);
  select.value=String(n);
  for(const d of timeDates)document.getElementById('day-'+d).hidden=n!==0&&d!==n;
  for(const g of daily.querySelectorAll('[data-no-data]'))g.hidden=n!==0;
  document.getElementById('daily-total').hidden=n!==0;
  const missing=document.getElementById('missing-day');
  missing.hidden=!n||days.has(n);
  if(!missing.hidden)missing.textContent='За '+label(n)+' нет записей.';
}
select.addEventListener('change',()=>filterDay(Number(select.value)));
async function toggleArticles(b){
  const [day,person]=b.dataset.articles.split(',').map(Number);
  const row=document.getElementById('articles-'+day+'-'+person);
  const body=document.getElementById('article-body-'+day+'-'+person);
  const show=row.hidden;
  row.hidden=!show;b.setAttribute('aria-expanded',String(show));
  if(!show||body.dataset.ready)return;
  body.textContent='Загружаю артикулы…';
  try{
   const [products,chunk]=await Promise.all([readDetail('catalog'),readDetail(pad(Math.floor((day-1)/5)))]);
   const entries=chunk[day]?.[person];
   const expected=days.get(day).people.find(p=>p.i===person).qty;
   if(!Array.isArray(entries)||!entries.length||entries.reduce((s,r)=>s+r[1],0)!==expected)throw new Error('Article totals do not match');
   body.innerHTML=`<table class="articles" aria-label="Детализация по артикулам"><thead><tr>
   <th scope="col">Позиция</th><th scope="col">Артикул WB</th><th scope="col" class="num">Сделано, уп.</th><th scope="col" class="num">Норма, сек./уп.</th>
   </tr></thead><tbody>${entries.map(([i,q,r])=>{const [w,n]=products[i];return `<tr><th scope="row">${esc(n)}</th><td>${esc(w||'Без WB')}</td><td class="num">${F(q)}</td><td class="num">${r===null?'—':r===-1?'Разная':F(r)}</td></tr>`;}).join('')}</tbody></table>`;
   body.dataset.ready='true';
  }catch{body.textContent='Не удалось загрузить артикулы. Сверни список и открой ещё раз.';}
}
daily.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.toggle){
    const n=Number(b.dataset.toggle);
    setOpen(opened===n?0:n);
  }
  if(b?.dataset.articles)void toggleArticles(b);
  if(b?.dataset.close){
    const n=Number(b.dataset.close);
    setOpen(0);
    document.getElementById('toggle-'+n).focus();
  }
});
daily.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&opened&&e.target.closest('.detail-row')){
    const n=opened;setOpen(0);
    document.getElementById('toggle-'+n).focus();
  }
});

function renderMatrix(){
  timesheet.innerHTML=`
    <div class="section-head"><h2>Табель по фасовщицам</h2><p>Упаковки по каждой фасовщице и дате. «—» означает, что записи нет. Прокручивай таблицу вправо, чтобы увидеть остальные даты.</p></div>
    <div class="table-wrap matrix-wrap" tabindex="0" role="region" aria-label="Прокручиваемый табель по фасовщицам">
    <table class="matrix" aria-label="Выработка каждой фасовщицы по датам">
    <thead><tr><th scope="col" class="person">Фасовщица</th><th scope="col" class="num">Итого</th><th scope="col" class="num">Дней</th><th scope="col" class="num">Среднее</th>
    ${timeDates.map(d=>`<th scope="col" class="num"><button type="button" class="date-link" data-day="${d}" aria-label="Открыть подробности за ${label(d)}">${label(d)}</button></th>`).join('')}
    </tr></thead>
    <tbody>${staff.map(p=>`<tr><th scope="row" class="person">${esc(p.name)}</th><td class="num strong">${F(p.total)}</td><td class="num">${F(p.entries.size)}</td><td class="num">${P(p.total/p.entries.size)}</td>
    ${timeDates.map(d=>p.entries.has(d)?`<td class="num">${F(p.entries.get(d))}</td>`:'<td class="num muted">—</td>').join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row" class="person">Всего</th><td class="num">${F(D.totalQty)}</td><td class="num">—</td><td class="num">—</td>
    ${timeDates.map(d=>`<td class="num">${F(days.get(d).total)}</td>`).join('')}</tr></tfoot>
    </table></div>
    <p class="footnote">Дней — сколько дат с выработкой у фасовщицы. Среднее — её упаковки за месяц, делённые на это число. Имена сохранены как в журнале.</p>`;
  matrixReady=true;
}
timesheet.addEventListener('click',e=>{
  const btn=e.target.closest('[data-day]');
  if(btn){
    const n=Number(btn.dataset.day);
    show('daily',true);
    if(dayFilter&&dayFilter!==n)filterDay(n);
    setOpen(n,true);
  }
});
function show(mode,update){
  if(mode==='timesheet'&&!matrixReady)renderMatrix();
  for(const [key,p] of Object.entries(panels))p.hidden=key!==mode;
  for(const t of tabs){
    const on=t.getAttribute('aria-controls')===mode;
    t.tabIndex=on?0:-1;t.setAttribute('aria-selected',on?'true':'false');
  }
  const hash=mode==='daily'?'':'#'+mode;
  if(update&&location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
  for(const link of document.querySelectorAll('[data-month-link]')){
    if(!link.dataset.base)link.dataset.base=link.getAttribute('href');
    link.setAttribute('href',link.dataset.base+hash);
  }
}
for(const t of tabs)t.addEventListener('click',()=>show(t.getAttribute('aria-controls'),true));
document.querySelector('[role="tablist"]').addEventListener('keydown',e=>{
  const i=tabs.indexOf(e.target);
  if(i<0||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  show(tabs[next].getAttribute('aria-controls'),true);tabs[next].focus();
});
function syncHash(){const k=location.hash.slice(1);show(k==='month'||k==='timesheet'?k:'daily',false);}
window.addEventListener('hashchange',syncHash);
syncHash();
