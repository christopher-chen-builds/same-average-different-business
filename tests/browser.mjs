import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import axe from 'axe-core';
import {ids,parse} from '../dist/model.js';

const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const assets=['index.html','style.css','mark.svg','model.js','app.js','content.js','chart.js'];
const requests=new Set(), problems=[], links=new Set();
const server=createServer((req,res)=>{
  const path=req.url==='/study/'?'index.html':req.url.replace(/^\/study\//,'');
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
      assert.ok((await text('.reply')).length>0);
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
    assert.equal(await text('#value'),'0%');
    await loc('#share').press('End');
    assert.equal(await text('#value'),'100%');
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
  assert.equal(links.size,7);
  console.log('Source links',Array.from(links));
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
