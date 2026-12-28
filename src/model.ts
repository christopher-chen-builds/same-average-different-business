export const ids = ['twins', 'renewals', 'apple', 'amazon', 'berkeley'] as const;
export type Id = typeof ids[number];
export type Line = Readonly<{segment:string, n:number, d:number}>;
export type Series = readonly Line[];
export type Pair = readonly [Series, Series];
export type Weights = readonly number[];
export type Mode = 'actual' | 'fixed' | 'aws' | 'pooled' | 'edit';
export type State = {id:Id, open:boolean, mode:Mode, value:number};

export function sum(values:Weights) {
  return values.reduce((s,x)=>s+x,0);
}

function validateRows(rows:Series) {
  if (!rows.length || rows.some(x => !Number.isFinite(x.d) || x.d<=0 || !Number.isFinite(x.n)))
    throw Error('Missing or invalid observation');
}

function validateWeights(w:Weights) {
  if (!w.length || w.some(v=>!Number.isFinite(v) || v<0 || v>1) || Math.abs(sum(w)-1)>1e-10)
    throw Error('Invalid weights');
}

export function weights(rows:Series) {
  validateRows(rows);
  const total = sum(rows.map(x=>x.d));
  return rows.map(x=>x.d/total);
}

export function rate(rows:Series, w:Weights=weights(rows)) {
  validateRows(rows);
  validateWeights(w);
  if (rows.length !== w.length) throw Error('Unmatched weights');
  return sum(rows.map(({n,d},i)=>w[i]*(n/d)));
}

// Only edited vectors are redistributed. Preserve relative shares of all other lines.
export function edit(w:Weights, i:number, share:number) {
  validateWeights(w);
  if (!Number.isFinite(share) || share<0 || share>1 || !Number.isInteger(i) ||
      !(w[i]>=0 && w[i]<1)) throw Error('Invalid share');
  const rest = sum(w.filter((_,j)=>j!==i));
  return w.map((v,j)=>j===i ? share : (1-share)*v/rest);
}

export function decompose([a,b]:Pair) {
  const p=weights(a), q=weights(b);
  if (a.length!==b.length || a.some((x,i)=>x.segment!==b[i].segment))
    throw Error('Unmatched lines');
  const parts=a.map(({n,d},i)=>{
    const r=n/d, s=b[i].n/b[i].d;
    return {mix:(q[i]-p[i])*(s+r)*5000, within:(s-r)*(q[i]+p[i])*5000};
  });
  const mix=sum(parts.map(x=>x.mix)), within=sum(parts.map(x=>x.within));
  const change=(rate(b)-rate(a))*10000;
  if (Math.abs(mix+within-change)>1e-8) throw Error('Attribution failed');
  return {parts, mix, within, change, frozen:rate(b,p)};
}

export function target(id:Id) { return id==='apple'?1:id==='amazon'?2:0; }

function preset(id:Id,mode:string):mode is Exclude<Mode,'edit'> {
  return mode==='actual' || (mode==='fixed' && id!=='twins') ||
    (mode==='pooled' && id==='berkeley') || (mode==='aws' && id==='amazon');
}

export function scenario([a,b]:Pair, {id,mode,value}:State):[Weights,Weights] {
  if (mode==='edit' ? !Number.isInteger(value) || value<0 || value>100 : !preset(id,mode))
    throw Error('Invalid scenario');
  const p=weights(a), q=weights(b), i=target(id);
  if (mode==='actual') return [p,q];
  if (mode==='fixed') return [p,p];
  if (mode==='aws') return [p,edit(q,i,p[i])];
  if (id==='berkeley') {
    const pooled=weights(a.map((x,j)=>({...x,d:x.d+b[j].d})));
    const w=mode==='pooled'?pooled:edit(pooled,i,value/100);
    return [w,w];
  }
  return [id==='twins'?edit(p,i,value/100):p,edit(q,i,value/100)];
}

export const initial=(id:Id='twins'):State=>({id,open:false,mode:'actual',value:0});
export function fragment(s:State) {
  return '#'+s.id+(!s.open?'':'/'+(s.mode==='edit'?s.value:s.mode));
}
export function parse(hash:string):State|null {
  if (!hash) return initial();
  if (hash.length>30 || !hash.startsWith('#')) return null;
  const [key,mode,...extra]=hash.slice(1).split('/');
  const id=ids.find(x=>x===key);
  if (!id || extra.length) return null;
  if (mode===undefined) return initial(id);
  const state={...initial(id),open:true};
  if (preset(id,mode)) return {...state,mode};
  if (/^(0|[1-9][0-9]?|100)$/.test(mode)) return {...state,mode:'edit',value:Number(mode)};
  return null;
}
