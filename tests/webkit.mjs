import assert from 'node:assert/strict';
import {devices, webkit} from 'playwright-core';
import {assertEndpoint} from './endpoints.mjs';
import {serve} from './site.mjs';

const midpoints = {
  twins: ['30%', '30%'],
  renewals: ['83.3%', '75.0%'],
  apple: ['44.13%', '55.53%'],
  amazon: ['6.41%', '21.23%'],
  berkeley: ['47.37%', '57.58%']
};

const {server, url} = await serve();
let browser;
try {
  browser = await webkit.launch();
  const context = await browser.newContext({
    ...devices['iPhone 13'], reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  const errors = [];
  await context.route('**/*', route => {
    if (route.request().url().startsWith(url)) return route.continue();
    errors.push('Unexpected request');
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.setDefaultTimeout(15000);
  console.log('WebKit', browser.version(), '· iPhone 13 emulation');

  for (const [id, expected] of Object.entries(midpoints)) {
    await page.goto(url + '#' + id);
    await page.locator('main[data-id="' + id + '"] [data-do=skip]').tap();
    assert.ok(await page.evaluate(() => matchMedia('(pointer: coarse)').matches));
    const slider = page.locator('#share');
    await slider.evaluate(el => el.scrollIntoView({block: 'center'}));
    const track = await slider.boundingBox();
    const left = track.x + 5, right = track.x + track.width - 5;
    const middle = track.x + track.width / 2, y = track.y + track.height / 2;
    const checkTrack = async value => {
      const shift = (await slider.boundingBox()).y - track.y;
      assert.ok(Math.abs(shift) <= 1, id + ' moved ' + shift + ' px at ' + value);
      assert.equal(await slider.inputValue(), String(value));
      assert.equal(await page.locator('#value').textContent(), value + '%');
    };
    for (const value of [100, 0]) {
      await page.touchscreen.tap(value ? right : left, y);
      await checkTrack(value);
      await assertEndpoint(page, id, value);
    }

    // WebKit's touchscreen API offers taps only. Drive the native range with
    // a held pointer so the browser generates actual intermediate input events.
    await slider.evaluate(el => {
      window.samples = [];
      el.addEventListener('input', e => {
        if (e.isTrusted) window.samples.push(el.valueAsNumber);
      });
    });
    await page.mouse.move(left, y);
    await page.mouse.down();
    // One uninterrupted sweep past 100 input events in the opening chapter.
    const steps = id === 'twins' ? 40 : 8;
    for (const value of [50, 100, 50, 0, 50, 100]) {
      await page.mouse.move(value === 50 ? middle : value ? right : left, y, {steps});
      await checkTrack(value);
      if (value === 50) {
        const rates = await page.locator('.big').evaluateAll(nodes => nodes.map(el => el.firstChild.textContent));
        assert.deepEqual(rates, expected, id + ' midpoint');
        if (id === 'twins') assert.equal(await page.locator('.tag').count(), 0);
      }
    }
    await page.mouse.up();
    assert.deepEqual(errors, []);
    await assertEndpoint(page, id, 100);
    const count = await page.evaluate(() => window.samples.length);
    assert.ok(count > (id === 'twins' ? 100 : 20), id + ' did not receive a full drag');

    // Pause at 50% without releasing, then finish at 0% and reopen that URL.
    await page.mouse.down();
    await page.mouse.move(middle, y, {steps: 10});
    await page.waitForFunction(hash => location.hash === hash, '#' + id + '/50');
    await checkTrack(50);
    await page.mouse.move(left, y, {steps: 10});
    await page.mouse.up();
    await assertEndpoint(page, id, 0);
    await page.reload();
    await slider.waitFor();
    await assertEndpoint(page, id, 0);
    assert.deepEqual(errors, []);
    console.log(id, '· taps,', count, 'drag inputs, midpoint, release and reload passed');
  }
} finally {
  await browser?.close();
  server.close();
}
