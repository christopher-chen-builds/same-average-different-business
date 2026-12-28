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
