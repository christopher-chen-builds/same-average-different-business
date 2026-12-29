import assert from 'node:assert/strict';

// Expected headlines at the left and right ends of each chapter's slider.
const endpoints = {
  twins: [['50%', '35%'], ['10%', '25%']],
  renewals: [['83.3%', '55.0%'], ['83.3%', '95.0%']],
  apple: [['44.13%', '37.18%'], ['44.13%', '73.88%']],
  amazon: [['6.41%', '5.42%'], ['6.41%', '37.04%']],
  berkeley: [['32.67%', '32.76%'], ['62.06%', '82.41%']]
};

export async function assertEndpoint(page, id, value) {
  const rates = await page.locator('.big').evaluateAll(nodes => nodes.map(el => el.firstChild.textContent));
  assert.deepEqual(rates, endpoints[id][value / 100], id + ' at ' + value + '%');
  assert.equal(new URL(page.url()).hash, '#' + id + '/' + value);
  assert.equal(await page.locator('#value').textContent(), value + '%');
}

export async function checkTouchEndpoints(browser, url) {
  const phone = await browser.newContext({
    viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true,
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    await phone.route('**/*', route => route.request().url().startsWith(url) ? route.continue() : route.abort());
    const page = await phone.newPage();
    page.setDefaultTimeout(5000);
    const slider = page.locator('#share');
    for (const id of Object.keys(endpoints)) {
      await page.goto(url + '#' + id);
      await page.locator('main[data-id="' + id + '"] [data-do="skip"]').tap();
      await slider.evaluate(el => el.scrollIntoView({block: 'center'}));
      // Locate the track once. Re-measuring before each tap would hide a moving target.
      const track = await slider.boundingBox();
      for (const value of [0, 100, 0, 100]) {
        const x = track.x + (value ? track.width - 5 : 5);
        await page.touchscreen.tap(x, track.y + track.height / 2);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
        await assertEndpoint(page, id, value);
        const shift = (await slider.boundingBox()).y - track.y;
        assert.ok(Math.abs(shift) <= 1, id + ' slider moved ' + shift + ' px');
      }
    }
    console.log('Fixed-position touch taps reached both endpoints twice in all five cases.');
  } finally {
    await phone.close();
  }
}
