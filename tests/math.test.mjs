import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {decompose,rate,weights,edit,initial,scenario,fragment,parse,ids} from '../dist/model.js';
const cases=JSON.parse(readFileSync('dist/index.html','utf8').match(/id="facts">(.+?)<\/script>/)[1]);
const sql=JSON.parse(execFileSync('python3',['-c',`from scripts.build import load
import json
print(json.dumps([dict(r) for r in load()[1].execute("select * from reconciliation")]))`]));
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,`${x} differs from ${y}`);
function result(id, mode, value=0) {
  const pair=cases[id], w=scenario(pair,{id,mode,value});
  return pair.map((r,i)=>rate(r,w[i]));
}
test('All attributions and fixed rates match executable SQL',()=>{
  assert.equal(sql.length,5);
  for(const row of sql) {
    const r=decompose(cases[row.case_id]);
    near(r.change,row.change_bp); near(r.within,row.within_bp);
    near(r.mix,row.mix_bp); near(r.frozen,row.fixed_rate);
  }
});
for (const [id,change,mix,within] of [['apple',207.522,83.973,123.549],['amazon',434.050,30.755,403.295]]) {
  test(id+' independently rounded control values in basis points',()=>{
    const r=decompose(cases[id]);
    near(r.change,change,.002); near(r.mix,mix,.002); near(r.within,within,.002);
    near(r.change,r.mix+r.within);
    near(result(id,'fixed')[1],r.frozen);
  });
}
test('Equal sales and concentration',()=>{
  const [a,b]=result('twins','edit',60);
  near(a,.26); near(b,.29);
  for(const n of result('twins','actual')) near(n,.30);
});
test('Renewal reversal and starting shares',()=>{
  const [a,b]=cases.renewals;
  a.forEach((r,i)=>near(b[i].n/b[i].d-r.n/r.d,.05));
  near(rate(a),100/120); near(rate(b),74/120);
  near(result('renewals','fixed')[1],106/120);
  near(decompose([a,a]).mix,0);
  near(decompose([a,b.map((r,i)=>({...r,d:a[i].d}))]).mix,0);
});
test('Historical totals and common pooled department shares',()=>{
  const [a,b]=result('berkeley','actual'), [p,q]=result('berkeley','pooled');
  near(a,1198/2691); near(b,557/1835); near(p,.387318582689); near(q,.429955380461);
});
test('Signed profits and proportional redistribution',()=>{
  const [a,b]=cases.amazon;
  assert.equal(a[1].n,-2656);
  const [,w]=scenario(cases.amazon,{id:'amazon',mode:'aws'});
  near(w[2],90757/574785); near(w[0]/w[1],387497/142906);
  near(rate(b,edit(weights(b),2,1)),39834/107556);
  near(rate(a,edit(weights(a),1,1)),-2656/131200);
});
test('All endpoints and integer shares round trip without changing inputs',()=>{
  const copy=JSON.stringify(cases);
  for(const id of ids) for(let value=0;value<=100;value++) {
    const s={...initial(id),mode:'edit',open:true,value};
    assert.deepEqual(parse(fragment(s)),s);
    assert.ok(result(id,'edit',value).every(Number.isFinite));
  }
  assert.equal(JSON.stringify(cases),copy);
});
test('Reject malformed assumptions, denominators and fragments',()=>{
  for(const d of [0,NaN,null,undefined,-1,Infinity]) assert.throws(()=>weights([{n:1,d}]));
  for(const w of [-1,NaN,1.001]) assert.throws(()=>edit([.5,.5],1,w));
  for(const h of ['#/','foo','#apple/010','#apple/101','#amazon/-1','#apple/pooled',
    '#apple/1/x','#twins/fixed','#amazon/%30','#berkeley/aws','#apple/<svg>','#apple/'+'0'.repeat(1000)])
    assert.equal(parse(h),null);
});

test('Fixed shares and symmetric attribution answer different questions',()=>{
  const apple=decompose(cases.apple);
  const kept=(apple.frozen-rate(cases.apple[0]))*10000;
  near(kept,120.743253247);
  near(kept/apple.change,.5818334413);
  near(apple.change-kept,86.778770556);
  const gain=mode=>{
    const [a,b]=result('amazon',mode);
    return (b-a)*10000;
  };
  near(gain('aws'),400.234706493);
  near(gain('fixed'),399.714654363);
  near(gain('actual')-gain('aws'),33.815700967);
  near(gain('aws')-gain('fixed'),.520052130);
});

test('Reference distributions survive partial shifts and both bounds',()=>{
  for(const v of [0,1,37,50,99,100]) {
    const t=v/100;
    const [a,b]=result('twins','edit',v);
    near(a,.5-.4*t); near(b,.35-.1*t);
    near(result('renewals','edit',v)[1],.55+.4*t);
    near(result('apple','edit',v)[1],(1-t)*109633/294866+t*71050/96169);
    near(result('amazon','edit',v)[1],(1-t)*(24967+3792)/(387497+142906)+t*39834/107556);
    const [p,q]=scenario(cases.berkeley,{id:'berkeley',mode:'edit',value:v});
    assert.deepEqual(p,q);
    near(p[0],t);
    [585,918,792,584,714].forEach((n,i)=>near(p[i+1],(1-t)*n/(4526-933)));
  }
  const [a,b]=result('berkeley','fixed');
  near(a,1198/2691); near(b,.516156838337);
});

test('Explicit weights cannot bypass denominator, vector or scenario checks',()=>{
  for(const d of [0,NaN,undefined,-1]) assert.throws(()=>rate([{n:1,d}],[1]));
  for(const w of [[.2,.2],[1.1,-.1],[.5,NaN],[.5,Infinity]]) {
    assert.throws(()=>edit(w,0,.5));
    assert.throws(()=>rate(cases.twins[0],w));
  }
  for(const value of [-1,100.1,1.5,NaN,Infinity]) assert.throws(()=>result('apple','edit',value));
  for(const [id,mode] of [['twins','fixed'],['apple','aws'],['amazon','pooled'],['berkeley','aws']])
    assert.throws(()=>result(id,mode));
});

test('Question, reveal and exact preset fragments preserve their own state',()=>{
  for(const id of ids) {
    assert.deepEqual(parse(fragment(initial(id))),initial(id));
    for(const mode of ['actual','fixed','aws','pooled']) {
      const allowed=mode==='actual'||(mode==='fixed'&&id!=='twins')||
        (mode==='aws'&&id==='amazon')||(mode==='pooled'&&id==='berkeley');
      const s={...initial(id),mode,open:true};
      assert.deepEqual(parse(fragment(s)),allowed?s:null);
    }
  }
});
