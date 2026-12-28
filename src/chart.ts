import {rate,weights,type Pair,type Weights,type State} from './model.js';
import {chapters} from './content.js';

export const num=(n:number,digits=2)=>n.toLocaleString('en-US',{maximumFractionDigits:digits,minimumFractionDigits:digits}).replace('-','−');
export const pct=(r:number,digits=2)=>num(100*r,digits)+'%';
export const signed=(n:number,digits=0)=>(n>0?'+':'')+num(n,digits);
export const bp=(n:number,digits=0)=>signed(n,digits)+' bp';
const colors=['#244fc4','#ed753b','#21786d','#8357a1','#a64c61','#665b41'];
const tones=['#dae3fc','#fbe0ce','#c4e4db','#e5daf2','#f2d7df','#e4dece'];

function mosaic(pair:Pair,j:number,w:Weights,s:State) {
  const rows=pair[j], c=chapters[s.id], h=s.id==='amazon'?45:100;
  const hidden=s.id==='renewals' && !s.open && j===1;
  const r=rate(rows,w), edited=w.some((v,i)=>Math.abs(v-weights(rows)[i])>1e-10);
  const precision=s.id==='twins'?(edited && Math.abs(r*100-Math.round(r*100))>1e-9?1:0):s.id==='renewals'?1:2;
  const title=hidden?'?':pct(r,precision);
  const original=pct(rate(rows),s.id==='twins'?0:precision);
  const desc=rows.map(({segment,n,d},i)=>segment+' has '+pct(w[i])+' share at '+pct(n/d)+' rate').join('. ');
  let start=0;
  const tiles=rows.map(({n,d},i)=>{
    const x=start, width=w[i]*100, v=100*n/d;
    start+=width;
    if (width===0) return '';
    return `<g class="piece piece-${i}">
      <rect x="${x}" y="0" width="${width}" height="${h}" fill="${tones[i]}"/>
      <rect class="ink" style="--start:${v>0 && r>0?r*100/v:0}" x="${x}" y="${h-Math.max(0,v)}" width="${width}" height="${Math.abs(v)}" fill="${v<0?'url(#loss'+j+')':colors[i]}"/>
      ${x>0?`<path d="M${x} 0V${h}" stroke="var(--paper)" stroke-width="3" vector-effect="non-scaling-stroke"/>`:''}
    </g>`;
  }).join('');
  const labels=rows.map(({segment,n,d},i)=>`<div class="key piece-${i}"><span><i style="--swatch:${colors[i]}"></i>${segment}</span><b class="share">${hidden?'?':pct(w[i],s.id==='twins'?0:1)}</b><b>${pct(n/d,s.id==='twins'||s.id==='renewals'?0:1)}</b></div>`).join('');
  return `<section class="panel">
    <div class="period">${c.labels[j]}${edited?'<span class="tag">What if</span>':''}</div>
    <div class="big">${title}<small>${edited?'was '+original:''}</small></div>
    <div class="canvas ${hidden?'hidden':''}">
      <svg aria-label="${hidden?'Combined rate hidden until reveal':c.labels[j]+', '+title+'. '+desc}" role="img" viewBox="0 0 100 ${h+(s.id==='amazon'?4:0)}" preserveAspectRatio="none">
        <defs><pattern id="loss${j}" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="1.4" height="1.4" fill="#ffd1c7"/><rect width=".75" height="1.4" fill="#9e2c1c"/></pattern></defs>
        ${tiles}
        <path stroke="var(--paper)" stroke-width="1.1" opacity=".65" vector-effect="non-scaling-stroke" d="${Array.from({length:9},(_,i)=>`M${(i+1)*10} 0V${h} M0 ${h*(i+1)/10}H100`).join(' ')}"/>
        ${s.id==='amazon'?`<path d="M0 ${h}H100" stroke="currentColor" vector-effect="non-scaling-stroke"/>`:''}
      </svg>
      ${hidden?'<span>Reveal to compare</span>':''}
    </div>
    <div class="keys"><div class="key guide"><span>${s.id==='berkeley'?'Dept.':s.id==='renewals'?'Plan':'Line'}</span><span class="share">Share</span><span>${s.id==='apple'||s.id==='amazon'||s.id==='twins'?'Margin':'Rate'}</span></div>${labels}</div>
  </section>`;
}

export function chart(pair:Pair,w:[Weights,Weights],s:State) {
  const c=chapters[s.id], fiction=c.type.startsWith('Fictional');
  const legend=s.id==='amazon'?'Height shows operating margin on a 0–45% scale. Stripes below zero mark a loss.':
    'Solid height shows each '+(s.id==='berkeley'?'department’s':s.id==='renewals'?'plan’s':'line’s')+' '+c.metric.toLowerCase()+'.';
  return `<div class="fighead"><span>${c.metric}</span><span class="status ${s.mode!=='actual'?'hypo':''}">${s.mode!=='actual'?'Hypothetical mix':fiction?'Original example':'Observed data'}</span></div>
    <div class="pair">${mosaic(pair,0,w[0],s)}${mosaic(pair,1,w[1],s)}</div>
    <figcaption>Width shows share of ${s.id==='berkeley'?'applications':s.id==='renewals'?'subscriptions due':'sales'}. ${legend}</figcaption>`;
}
