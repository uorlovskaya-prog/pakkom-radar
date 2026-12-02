'use strict';

const D = JSON.parse(document.getElementById('dashboardData').textContent);
const N = new Intl.NumberFormat('ru-RU');
const A = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const W = new Intl.DateTimeFormat('ru-RU', {weekday: 'short', timeZone: 'UTC'});
const F = n => N.format(n);
const P = n => A.format(n);
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pad = n => String(n).padStart(2,'0');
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
  metric('Дней с выработкой',F(days.size)+' из '+F(D.calendarDays)),
  metric('Среднее за день',P(D.totalQty/days.size)+' уп.','По дням с выработкой'),
  metric('Среднее на фасовщицу в день',P(D.totalQty/D.dayPersonCount)+' уп.','По всем дням с записями у фасовщиц')
].join('');

const daily = document.getElementById('daily');
const timesheet = document.getElementById('timesheet');
const tabDaily=document.getElementById('tab-daily'), tabTimesheet=document.getElementById('tab-timesheet');
const tabs=[tabDaily,tabTimesheet];
let opened=0, matrixReady=false;
const detail = x => `
  <div class="details-head"><div><h3 id="detail-title-${x.n}">${label(x.n)} · ${F(x.total)} уп.</h3>
  <p>${x.people.length} — число фасовщиц с записью за этот день.</p></div>
  <button type="button" class="secondary" data-close="${x.n}" aria-label="Свернуть подробности за ${label(x.n)}">Свернуть</button></div>
  <table class="breakdown" aria-label="Выработка фасовщиц за ${label(x.n)}"><thead><tr>
  <th scope="col">Фасовщица</th><th scope="col" class="num">Сделано, уп.</th><th scope="col" class="num">Доля за день</th>
  </tr></thead><tbody>${x.people.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td class="num">${F(p.qty)}</td><td class="num">${P(p.qty/x.total*100)}%</td></tr>`).join('')}</tbody></table>`;
const dayRows = [];
for(const d of calendar){
  const x = days.get(d);
  if(!x){
    const g=gaps.find(a=>a[0]===d);
    if(g)dayRows.push(`<tr class="empty"><th scope="row">${gapLabel(g)}</th><td colspan="4">Нет данных в журнале</td></tr>`);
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
  <div class="section-head"><h2>Сводка по дням</h2><p>Нажми на число фасовщиц, чтобы увидеть выработку каждой и её долю за день.</p></div>
  <div class="table-wrap" tabindex="0" role="region" aria-label="Дневная сводка">
  <table class="daily-table" aria-label="Дневная сводка выработки"><thead><tr>
  <th scope="col">Дата</th><th scope="col" class="num">Сделано, уп.</th><th scope="col" class="num">SKU, видов</th>
  <th scope="col" class="num">Фасовщиц<br>с записью</th><th scope="col" class="num">Среднее,<br>уп. на фасовщицу</th>
  </tr></thead><tbody>${dayRows.join('')}</tbody><tfoot><tr>
  <th scope="row">Итого</th><td class="num">${F(D.totalQty)}</td><td class="num">—</td>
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
daily.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.toggle){
    const n=Number(b.dataset.toggle);
    setOpen(opened===n?0:n);
  }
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
  if(btn){show(false,true);setOpen(Number(btn.dataset.day),true);}
});
function show(matrix,update){
  if(matrix&&!matrixReady)renderMatrix();
  daily.hidden=matrix;timesheet.hidden=!matrix;
  for(const [i,t] of tabs.entries()){
    const on=Boolean(i)===matrix;
    t.tabIndex=on?0:-1;t.setAttribute('aria-selected',on?'true':'false');
  }
  const hash=matrix?'#timesheet':'';
  if(update && location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
  for(const link of document.querySelectorAll('[data-month-link]')){
    if(!link.dataset.base)link.dataset.base=link.getAttribute('href');
    link.setAttribute('href',link.dataset.base+hash);
  }
}
tabDaily.addEventListener('click',()=>show(false,true));
tabTimesheet.addEventListener('click',()=>show(true,true));
document.querySelector('[role="tablist"]').addEventListener('keydown',e=>{
  const t=tabs.indexOf(e.target);
  if(t<0||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?1:1-t;
  show(next===1,true);tabs[next].focus();
});
window.addEventListener('hashchange',()=>show(location.hash==='#timesheet',false));
show(location.hash==='#timesheet',false);
