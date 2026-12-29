// python3 -m http.server 8123 & node tools/test_tour.js : the journey opens, moves by button, list, link and by itself; readable without 3D   (needs playwright)
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const errors = [];
  const open = async (url, { gl = true, ...opts } = {}) => {
    const browser = await chromium.launch({ args: gl ? ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] : ['--disable-gpu', '--disable-3d-apis'] });
    const page = await browser.newPage({ viewport: { width: 360, height: 560 }, ...opts });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/supabase|open-meteo/, r => r.abort());
    await page.goto('http://localhost:8123/' + url);
    if (gl) await page.waitForSelector('.is-live', { state: 'attached' });
    return { page, at: id => page.waitForFunction(id => { const s = BILTour._state(); return BILTour.STOPS[s.current].id === id && !s.tween && Math.abs(s.seen - scrollY) < 3; }, id), end: () => browser.close() };
  };
  await Promise.all([
    (async () => {                                              // buttons, the list, autoplay
      const { page, at, end } = await open('tour.html');
      assert.strictEqual(await page.evaluate(() => scrollY), 0);
      await page.click('[data-tour-go]');
      await at('mission');
      await page.click('#tour-play');
      assert.strictEqual(await page.getAttribute('#tour-play', 'aria-pressed'), 'false');
      await page.click('#tour-menu');
      await page.click('#tour-list a[href="#finish"]');
      await at('finish');
      assert(await page.isDisabled('#tour-next'));
      await page.click('#tour-prev');
      await at('night');
      assert.strictEqual(new URL(page.url()).hash, '#night');
      await end();
    })(),
    (async () => {                                              // a link to one stop, in English, without motion
      const { page, at, end } = await open('en/tour.html#dorm', { reducedMotion: 'reduce' });
      await at('dorm');
      assert.strictEqual(await page.evaluate(() => BILTour._state().side), 'dorm');
      assert.strictEqual(await page.textContent('#tour-place'), 'Dormitory, floor 1');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await end();
    })(),
    (async () => {
      const { page, end } = await open('tour.html', { gl: false });
      assert(await page.isVisible('.no-webgl-msg') && await page.isVisible('#family h2') && !await page.isVisible('.tour-dock'));
      await end();
    })()
  ]);
  assert.deepStrictEqual(errors, []);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
