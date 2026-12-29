import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import axe from 'axe-core';
import {assertEndpoint,checkTouchEndpoints} from './endpoints.mjs';
import {ids,parse} from '../dist/model.js';

const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const assets=['index.html','style.css','mark.svg','model.js','app.js','content.js','chart.js'];
const requests=new Set(), problems=[], links=new Set();
const server=createServer((req,res)=>{
  const [pathname]=req.url.split('?');
  const path=pathname==='/study/'?'index.html':pathname.replace(/^\/study\//,'');
  if (!assets.includes(path)) return res.writeHead(404).end();
  requests.add(path);
  res.setHeader('Content-Type',types[path.split('.').pop()]+'; charset=utf-8');
  res.end(readFileSync('dist/'+path));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const url=origin+'/study/';
let browser;
try {
  browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  console.log('Chrome',browser.version(),'· static subdirectory /study/');
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',
    permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const u=route.request().url();
    if (!u.startsWith(url)) { problems.push('Unexpected request '+new URL(u).origin); return route.abort(); }
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>problems.push(err.message));
  page.on('console',msg=>{if(['warning','error'].includes(msg.type())) problems.push(msg.text());});
  page.on('response',res=>{if(!res.ok()) problems.push(String(res.status())+' '+res.url());});
  const loc=s=>page.locator(s);
  const click=action=>loc('[data-do="'+action+'"]').first().click();
  const text=s=>loc(s).first().innerText();
  async function go(hash) {
    await page.goto(url+'#'+hash);
    const state=parse('#'+hash);
    await loc('main[data-id="'+(state?.id??'twins')+'"] '+(state?.open?'#share':'.options')).waitFor();
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  }
  async function fit(label) {
    const overflow=await page.evaluate(()=>{
      const elements=[document.documentElement,...document.querySelectorAll('main,nav,.panel,.big,.key,.readout,dialog[open],table,.presets,.brand,.period,.utility,button')];
      return elements.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.dataset.do||el.tagName);
    });
    assert.deepEqual(overflow,[],label+' overflows: '+overflow.join(', '));
  }
  async function accessibility(label) {
    if (!await page.evaluate(()=>!!window.axe)) await page.evaluate(axe.source);
    const report=await page.evaluate(async()=>{
      const {violations}=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])]);
    });
    assert.deepEqual(report,[],label+' '+JSON.stringify(report));
  }
  await go('twins');
  await accessibility('entry');
  await loc('.kicker a').click();
  await loc('[data-id=apple]').waitFor();
  await loc('.brand').click();
  await loc('[data-id=twins]').waitFor();
  await click('cases');
  await accessibility('case picker');
  await page.keyboard.press('Escape');
  assert.equal(await loc('dialog').isVisible(),false);

  for(const [i,id] of ids.entries()) {
    await click('cases');
    await loc('.chapter').nth(i).click();
    await loc('main[data-id="'+id+'"]').waitFor();
    assert.equal(await loc('#share,.reply,.revealed').count(),0);
    await click('sources');
    for (const link of await loc('dialog a').evaluateAll(nodes=>nodes.map(el=>el.href))) {
      const u=new URL(link);
      assert.equal(u.protocol,'https:'); links.add(link);
    }
    await click('close');
    await click('numbers');
    assert.equal(await loc('dialog table').count(),2);
    const original=await text('#drawer');
    if(id==='amazon') assert.match(original,/−2,656/);
    if(id==='berkeley') {assert.match(original,/2,691/); assert.match(original,/1,835/);}
    await accessibility(id+' numbers');
    await page.keyboard.press('Escape');
    for(let n=0;n<3;n++) {
      await loc('.options button').nth(n).press('Enter');
      const answer=[0,2,1,0,1][i];
      assert.equal((await text('.reply')).startsWith('Correct.'),n===answer);
      assert.equal(await loc('.options').count(),0);
      await click('restart');
    }
    await click('skip');
    await accessibility(id+' reveal');
    assert.equal(await loc('svg[role=img]').count(),2);
    assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    for(const part of await loc('.parts button').all()) {
      await part.click(); assert.match(await text('#drawer'),/within the line/);
      await click('close');
    }
    for(const preset of await loc('.presets button').all()) {
      await preset.click(); assert.equal(await preset.getAttribute('aria-pressed'),'true');
      assert.ok(parse(new URL(page.url()).hash));
      if(await preset.getAttribute('data-do')==='aws') assert.match(await text('#value'),/15.79%/);
    }
    await loc('#share').press('Home');
    await assertEndpoint(page,id,0);
    await loc('#share').press('End');
    await assertEndpoint(page,id,100);
    await loc('#share').press('ArrowLeft');
    assert.equal(await text('#value'),'99%');
    await click('copy');
    const copied=await page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(copied,url+'#'+id+'/99');
    await page.reload();
    assert.equal(await text('#value'),'99%');
    await click('numbers');
    assert.equal(await text('#drawer'),original);
    await click('close');
    await click('actual');
    assert.ok(!(await loc('.tag').count()));
    for (const hash of await loc('main a').evaluateAll(els=>els.map(a=>a.hash))) assert.ok(parse(hash));
    await loc('.explain a').click();
    await loc('main[data-id="'+ids[(i+1)%5]+'"]').waitFor();
    console.log(id,'· predictions, skip, sources, numbers, presets, attribution links, scenario copy, reload and reset passed');
  }
  await checkTouchEndpoints(browser,url);
  assert.equal(links.size,7);
  console.log('Source links',Array.from(links));
  // Verify what the reader sees, including intermediate weights and history traversal.
  const headlines=()=>loc('.big').evaluateAll(nodes=>nodes.map(el=>el.firstChild.textContent));
  const checkpoints=[
    ['twins/0',['50%','35%'],/gains four times/,/\+20.0 pts/],
    ['twins/50',['30%','30%'],/Same margin/,/Both start/],
    ['twins/60',['26%','29%'],/Four points down/,/−4.0 pts/],
    ['renewals/actual',['83.3%','61.7%'],/total fell/,/88.3%/],
    ['renewals/fixed',['83.3%','88.3%'],/Six more/,/\+5.0 pts/],
    ['renewals/70',['83.3%','83.0%'],/trails/,/−0.3 pts/],
    ['renewals/71',['83.3%','83.4%'],/pulls ahead/,/\+0.1 pts/],
    ['apple/actual',['44.13%','46.21%'],/84 bp/,/58.2%/],
    ['apple/fixed',['44.13%','45.34%'],/84 bp/,/120.7 bp/],
    ['amazon/actual',['6.41%','10.75%'],/31 bp/,/33.8 bp/],
    ['amazon/aws',['6.41%','10.41%'],/31 bp/,/400.2 bp/],
    ['amazon/fixed',['6.41%','10.41%'],/31 bp/,/399.7 bp/],
    ['berkeley/actual',['44.52%','30.35%'],/44.52% vs. 30.35%/,/−14.16 pts/],
    ['berkeley/pooled',['38.73%','43.00%'],/38.73% vs. 43.00%/,/\+4.26 pts/],
    ['berkeley/fixed',['44.52%','51.62%'],/44.52% vs. 51.62%/,/\+7.10 pts/],
    ['berkeley/100',['62.06%','82.41%'],/62.06% vs. 82.41%/,/\+20.35 pts/]
  ];
  for(const [hash,rates,title,delta] of checkpoints) {
    await go(hash);
    assert.deepEqual(await headlines(),rates,hash);
    assert.match(await text('.readout h2'),title);
    assert.match(await text('#outcome'),delta);
    assert.equal(new URL(page.url()).hash,'#'+hash);
  }
  await go('renewals');
  assert.deepEqual(await headlines(),['83.3%','?']);
  assert.equal(await loc('.canvas.hidden').count(),1);
  await click('skip');
  assert.equal(await loc('.canvas.hidden').count(),0);
  await click('fixed');
  assert.match(await text('h1'),/plan mix changed/);
  assert.match(await text('.readout h2'),/Six more/);
  await loc('#share').press('Home');
  assert.match(await text('.readout h2'),/trails/);
  await loc('#share').press('End');
  assert.match(await text('.readout h2'),/pulls ahead/);
  await click('actual');
  assert.match(await text('.readout h2'),/total fell/);
  assert.match(await text('h1'),/worse overall/);
  await page.goto(url+'?ref=entry#apple/37');
  await click('copy');
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),url+'#apple/37');
  await click('cases');
  await loc('.chapter').nth(3).click();
  await click('skip'); await click('aws');
  await page.goBack();
  await loc('main[data-id="apple"] #share').waitFor();
  assert.equal(await text('#value'),'37%');
  assert.deepEqual(await headlines(),['44.13%','50.76%']);
  await page.goForward();
  await loc('main[data-id="amazon"] #share').waitFor();
  assert.equal(await text('#value'),'15.79%');
  assert.match(await text('#outcome'),/400.2 bp/);
  await click('restart');
  assert.equal(new URL(page.url()).hash,'#amazon');
  assert.equal(await loc('#share').count(),0);
  console.log('Partial reveal, 16 scenario readouts, live changes, back/forward and restart passed.');
  await go('apple/%3Cimg%3E');
  assert.match(await text('#notice'),/Invalid scenario/);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await go('apple');
  await click('skip');
  assert.ok(await page.evaluate(()=>document.getAnimations().length>0));
  await page.emulateMedia({reducedMotion:'reduce'});

  for(const [width,height] of [[320,844],[390,844],[768,1024],[1440,900],[720,450],[1024,768]]) {
    await page.setViewportSize({width,height});
    for(const id of ids) {
      await go(id); await fit(width+' '+id+' question');
      await click('skip'); await fit(width+' '+id+' reveal');
      await loc('#share').press('End'); await fit(width+' '+id+' extreme');
      await click('numbers'); await fit(width+' '+id+' numbers');
      await click('close');
      if(width===390) await accessibility(id+' mobile');
    }
    console.log(width+' × '+height,'· all five cases fit');
  }
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:2});
  assert.equal(await page.evaluate(()=>visualViewport.scale),2);
  await fit('2x zoom');
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
  assert.deepEqual(problems,[]);
  assert.deepEqual([...requests].sort(),assets.filter(s=>s!=='mark.svg' || requests.has(s)).sort());
  console.log('No unexpected requests, HTTP failures, console warnings, errors or automated WCAG violations.');
  if(process.argv.includes('--capture')) {
    for(const [name,width,height,id,reveal] of [
      ['desktop',1440,900,'apple',true],['mobile',390,844,'twins',false],['share',1200,630,'renewals',true]]) {
      await page.setViewportSize({width,height}); await go(id);
      if(reveal) await click('skip');
      await page.mouse.move(1,1);
      await page.evaluate(async()=>{scrollTo(0,0); await document.fonts.ready;});
      await fit(name);
      const bounds=await loc('.investigation').boundingBox();
      assert.ok(bounds.y+bounds.height<=height,name+' clipped');
      await page.screenshot({path:'docs/'+name+'.png'});
      console.log(name,width,height,page.url().split('#')[1]);
    }
  }
  assert.deepEqual(problems,[]);
} finally {
  await browser?.close();
  server.close();
}
