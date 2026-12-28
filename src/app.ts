import {chapters} from './content.js';
import {chart,bp,pct,signed,num} from './chart.js';
import {ids,initial,parse,fragment,weights,rate,scenario,decompose,target,sum,
  type Id,type State,type Pair,type Mode} from './model.js';

const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const data:Record<Id,Pair>=JSON.parse($('#facts').textContent!);
for(const pair of Object.values(data)) {
  decompose(pair);
  for(const rows of pair) { rows.forEach(Object.freeze); Object.freeze(rows); }
  Object.freeze(pair);
}
Object.freeze(data);
const main=$('main'), dialog=$<HTMLDialogElement>('dialog');
const arrow='<span aria-hidden="true">→</span>';
let state=initial(), guess:number|undefined, timer=0;
function notify(text:string) {
  $('#notice').textContent=text;
  clearTimeout(timer);
  timer=window.setTimeout(()=>$('#notice').textContent='',3500);
}
function updateHash() {
  history.replaceState(null,'',fragment(state));
}
function navigate(next:State, push=false) {
  if(dialog.open) dialog.close();
  state=next;
  guess=undefined;
  if(push && location.hash!==fragment(next)) history.pushState(null,'',fragment(next));
  render();
  $('h1').focus({preventScroll:true});
  scrollTo(0,0);
}
function fromURL() {
  clearTimeout(timer);
  $('#notice').textContent='';
  const s=parse(location.hash);
  navigate(s??initial());
  if(!s) { updateHash(); notify('Invalid scenario. The original example is shown.'); }
}
function prompt() {
  const c=chapters[state.id];
  return `<div class="over">Your prediction</div><h2>${c.ask}</h2><p>${c.note}</p>
    <div class="options">${c.guesses.map((opt,i)=>`<button data-do="answer" data-index="${i}"><span>${String.fromCharCode(65+i)}</span>${opt}${arrow}</button>`).join('')}</div>
    <button class="text" data-do="skip">Skip to the reveal ${arrow}</button>`;
}
function attribution(pair:Pair) {
  const r=decompose(pair);
  return `<div class="breakdown"><div class="over">Observed gain · ${bp(r.change)}</div>
    <h2><em>${bp(r.mix)}</em> from sales mix</h2>
    <p>Higher margins within each line contributed <strong>${bp(r.within)}</strong>.</p>
    <div class="parts">${r.parts.map((part,i)=>`<button data-do="line" data-index="${i}"><span>${pair[0][i].segment}</span> <b>${bp(part.within,1)} ↗</b></button>`).join('')}</div></div>`;
}
function finding() {
  const id=state.id, pair=data[id];
  if(id==='twins') return `<div class="over">The $10 shift</div><h2>Four points down for A. One for B.</h2>
    <p>A’s line margins are 40 points apart. B’s are only 10 points apart. Moving 10% of sales to the lower-margin line hits A four times as hard.</p>`;
  if(id==='renewals') return `<div class="over">Simpson’s paradox</div><h2>Both rose. The total fell.</h2>
    <p>Renewals dropped from <strong>100/120 to 74/120</strong>. Basic grew from 20 to 100 subscriptions due. Its lower rate carried more weight.</p>`;
  if(id==='berkeley') return `<div class="over">Pooled department mix</div><h2>38.73% vs. 43.00%</h2>
    <p>At common weights, the female rate is higher. A larger share of female applicants chose selective departments. The difference runs both ways across departments.</p>`;
  return attribution(pair);
}
function control() {
  const {id}=state, c=chapters[id];
  const button=(mode:string,text:string)=>`<button data-do="${mode}">${text}</button>`;
  return `<div class="controls">
    <div id="outcome" role="status"></div>
    <label for="share">${c.share} <output id="value" for="share"></output></label>
    <input type="range" id="share" min="0" max="100" step="1">
    <div class="presets">
      ${id==='twins'?button('shift','Move $10'):button('fixed',id==='berkeley'?'Use male mix':id==='renewals'?'Use Year 1 mix':'Use FY2023 mix')}
      ${id==='amazon'?button('aws','Freeze AWS'):id==='berkeley'?button('pooled','Pool departments'):''}
      ${button('actual',c.type.startsWith('Fictional')?'Original mix':'Actuals')}
    </div>
  </div>`;
}
function outcome() {
  const {id,mode}=state, pair=data[id], w=scenario(pair,state);
  const [a,b]=pair.map((rows,i)=>rate(rows,w[i]));
  const d=decompose(pair);
  if(id==='twins') return mode==='actual'?'Both start at 30%. Try changing the sales mix.':
    `Change from 30% · A ${signed((a-.3)*100,1)} pts, B ${signed((b-.3)*100,1)} pts`;
  if(id==='renewals') return mode==='actual'?'At the Year 1 mix, the new rate would be 88.3%.':
    `Year 2 at this mix · ${pct(b,1)} (${signed((b-a)*100,1)} pts vs. Year 1)`;
  if(id==='berkeley') return `${mode==='actual'?'Observed':'Adjusted'} gap · Female minus male ${signed((b-a)*100,2)} pts`;
  if(mode==='actual') return id==='apple'?
    `At FY2023 weights, ${bp(10000*(d.frozen-a))} of the gain survives.`:
    `Freezing only AWS leaves ${bp(10000*(rate(pair[1],scenario(pair,{...state,mode:'aws'})[1])-a))} of the gain.`;
  return `At this mix · ${pct(b)} (${bp(10000*(b-a))} vs. FY2023)`;
}
function draw(moving=false) {
  if (moving || $("figure").children.length) $(".investigation").classList.add("moved");
  const {id,mode}=state, pair=data[id], w=scenario(pair,state);
  $('figure').innerHTML=chart(pair,w,state);
  if (!state.open) return;
  const slider=$<HTMLInputElement>('#share'), v=w[1][target(id)];
  if(!moving) slider.value=String(Math.round(v*100));
  slider.setAttribute('aria-valuetext',pct(v,2));
  $('#value').textContent=pct(v,mode==='edit'||id==='twins'?0:2);
  $('#outcome').textContent=outcome();
  document.querySelectorAll<HTMLButtonElement>('.presets button').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.do===mode || (b.dataset.do==='shift' && mode==='edit' && state.value===60)));
  });
  updateHash();
}
function detail() {
  const {id}=state, pair=data[id], c=chapters[id];
  const fin=id==='apple'||id==='amazon';
  const r=decompose(pair);
  return `<h3>How to read the result</h3><p>${c.method}</p>
    ${fin?`<h3>Fixed weights and symmetric attribution</h3>
    <p>Apply FY2024 margins to FY2023 sales shares and the result is <strong>${pct(r.frozen)}</strong>, up ${bp((r.frozen-rate(pair[0]))*10000,3)}. This answers a hypothetical question.</p>
    <p>To split the observed change evenly between calculation orders, multiply each share change by its average margin and each margin change by its average share. Summing gives ${bp(r.mix,3)} from mix and ${bp(r.within,3)} within lines, or ${bp(r.change,3)} overall. One basis point (bp) is 0.01 percentage points. Rounding happens last.</p>
    ${id==='amazon'?'<p>Freezing AWS alone keeps the FY2024 ratio of North America to International sales. Both improved their operating margins, so the AWS share shift explains only part of the gain.</p>':''}`:''}
    <p>${id==='berkeley'?'The slider changes Department A’s share for both groups. Remaining departments keep their relative pooled shares.':id==='twins'?'The slider changes the same sales share at both companies.':'The slider changes only the second period. Other lines keep their relative shares in that period.'} Within-line rates stay fixed. The slider moves in whole percentage points. Presets use exact weights.</p>`;
}
function render() {
  const {id,open}=state,c=chapters[id], n=ids.indexOf(id), next=ids[(n+1)%ids.length];
  const reply=guess===undefined?'':`<div class="reply">${guess===c.answer?'Correct.':'Your pick was “'+c.guesses[guess]+'”.'} ${guess===c.answer?'': 'Answer · '+c.guesses[c.answer]+'.'}</div>`;
  main.dataset.id=id;
  main.innerHTML=`<div class="kicker"><div class="over"><b>Case 0${n+1} / 05</b><span></span>${c.type}</div>
    ${id==='twins'?'<a href="#apple">Try Apple '+arrow+'</a>':`<a href="#${next}">Next case ${arrow}</a>`}</div>
    <h1 tabindex="-1">${id==='renewals'&&!open?'Two plans, two gains.':c.title}</h1><p class="intro">${c.intro}</p>
    <div class="investigation ${open?'revealed':''}">
      <figure></figure>
      <section class="readout" aria-label="${open?'Findings and controls':'Prediction'}" tabindex="-1">
        ${open?reply+finding()+control():prompt()}
      </section>
    </div>
    <div class="utility">
      <button data-do="numbers"><span aria-hidden="true">▦</span> View the numbers</button>
      <button data-do="sources">${id==='apple'?'Apple 10-K':id==='amazon'?'Amazon 10-K':id==='berkeley'?'UCBAdmissions':'Example notes'} ↗</button>
      <button data-do="copy">Copy scenario <span aria-hidden="true">⧉</span></button>
    </div>
    ${open?`<div class="explain">${detail()}<a href="#${next}">Next · ${chapters[next].short} ${arrow}</a></div>`:''}`;
  draw();
}
function table() {
  const {id}=state, pair=data[id], c=chapters[id];
  const row=(name:string,n:number,d:number,total:number)=>`<tr><th scope="row">${name}</th><td>${num(n,Number.isInteger(n)?0:1)}</td><td>${num(d,0)}</td><td>${pct(n/d)}</td><td>${pct(d/total)}</td></tr>`;
  return pair.map((rows,i)=>{
    const total=sum(rows.map(x=>x.d));
    return `<table><caption>${c.labels[i]} · ${c.units}</caption><thead><tr><th>${id==='berkeley'?'Dept.':'Line'}</th><th>${c.numerator}</th><th>${c.denominator}</th><th>Rate</th><th>Share</th></tr></thead>
      <tbody>${rows.map(x=>row(x.segment,x.n,x.d,total)).join('')}</tbody>
      <tfoot>${row('Total',sum(rows.map(x=>x.n)),total,total)}</tfoot></table>`;
  }).join('');
}
function drawer(title:string,content:string) {
  $('#drawer').innerHTML=`<h2 id="drawer-title">${title}</h2>${content}`;
  dialog.showModal();
  dialog.scrollTop=0;
}
function source() {
  const c=chapters[state.id];
  return `<p>${c.source}</p>${c.links.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}
    ${c.links.length?`<p>Accessed December 28, 2026. ${state.id==='berkeley'?'Only aggregate counts are used. The mirror specifies no definitive license for the numeric data.':'Only reported financial facts are used. The filing remains with its original rights holders.'}</p>`:''}`;
}
function line(i:number) {
  const pair=data[state.id], a=pair[0][i], b=pair[1][i], e=decompose(pair).parts[i];
  drawer(a.segment,`<p>Margin moved from ${pct(a.n/a.d)} to ${pct(b.n/b.d)}. Sales share moved from ${pct(weights(pair[0])[i])} to ${pct(weights(pair[1])[i])}.</p>
    <h3>${bp(e.within,3)} within the line</h3><p>Change in margin × average share × 10,000.</p>
    <h3>${bp(e.mix,3)} from share</h3><p>Change in share × average margin × 10,000.</p>${source()}${table()}`);
}
async function copy() {
  const link=location.href.split('#')[0]+fragment(state);
  try { await navigator.clipboard.writeText(link); notify('Scenario link copied'); }
  catch {
    drawer('Copy scenario','<p>Copy this link to reopen the same mix.</p><input aria-label="Scenario link" readonly>');
    const input=$<HTMLInputElement>('#drawer input');
    input.value=link; input.select();
  }
}
document.addEventListener('click',e=>{
  const button=(e.target as Element).closest<HTMLButtonElement>('button[data-do]');
  if(!button) return;
  const action=button.dataset.do!, index=Number(button.dataset.index);
  switch(action) {
    case 'answer': case 'skip':
      guess=action==='answer'?index:undefined;
      state={...state,open:true,mode:state.id==='twins'?'edit':state.id==='berkeley'?'pooled':'actual',value:60};
      render(); $('.readout').focus({preventScroll:true}); break;
    case 'restart': navigate(initial(state.id)); updateHash(); break;
    case 'actual': case 'shift': case 'fixed': case 'aws': case 'pooled':
      state.mode=action==='shift'?'edit':action as Mode;
      if(action==='shift') state.value=60;
      draw(); break;
    case 'cases':
      drawer('Choose a case',ids.map((key,i)=>`<button class="chapter" data-do="case" data-index="${i}"><b>0${i+1}</b>${key==='renewals'?'Subscription renewals.':chapters[key].title}${arrow}</button>`).join('')); break;
    case 'case': navigate(initial(ids[index]),true); break;
    case 'sources': drawer('Sources & method',source()+detail()); break;
    case 'numbers': drawer('Original numbers',table()+source()); break;
    case 'line': line(index); break;
    case 'close': dialog.close(); break;
    case 'copy': void copy(); break;
  }
});
main.addEventListener('input',e=>{
  const input=e.target as HTMLInputElement;
  if(input.id!=='share') return;
  state.mode='edit'; state.value=input.valueAsNumber;
  draw(true);
});
window.addEventListener('hashchange',fromURL);
fromURL();
