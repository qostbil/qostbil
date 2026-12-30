// python3 -m http.server 8123 & node tools/test_tour.js : the journey opens, opens a subject by icon, moves by button, link and by itself, the lyceum builds itself; readable without 3D   (needs playwright)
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
    return { page, at: id => page.waitForFunction(id => { const s = BILTour._state(); return s.id === id && !s.tween && Math.abs(s.seen - scrollY) < 3; }, id), end: () => browser.close() };
  };
  await Promise.all([
    (async () => {                                              // one subject from its icon, on to the next one, back to the gallery
      const { page, at, end } = await open('tour.html');
      const seen = () => page.evaluate(() => [...document.querySelectorAll('.stop:not([hidden])')].map(s => s.id).join());
      assert.strictEqual(await seen(), 'start');
      assert(!await page.isVisible('.tour-dock'));
      await page.click('.tour-grid a[href="#food"]');
      await at('food');
      assert.strictEqual(await seen(), 'start,food,lunch');
      await page.click('#tour-play');                           // by itself to the last stop, and no further
      await page.waitForFunction(() => BILTour._state().id === 'lunch' && !BILTour._state().playing);
      await page.click('#lunch a[href="#robots"]');
      await at('robots');
      assert.strictEqual(new URL(page.url()).hash, '#robots');
      await page.click('.tour-dock a[href="#start"]');
      await at('start');
      await page.goBack();
      await at('robots');
      await end();
    })(),
    (async () => {                                              // the lyceum builds itself, and is whole again elsewhere
      const { page, at, end } = await open('tour.html#growth');
      await at('growth');
      assert(await page.evaluate(() => BILTour._state().building));
      const yard = () => page.evaluate(() => { const { around, pupils } = BILCampus.stage(); return [around, pupils].map(l => l.length > 9 && l.filter(o => o.visible).length / l.length); });
      assert.deepStrictEqual(await yard(), [0, 0]);              // no trees, pitch, warehouse or pupils in the history
      await page.click('.tour-dock a[href="#start"]');
      await at('start');
      assert.deepStrictEqual(await page.evaluate(() => { const { shells, walk } = BILCampus.stage(); let gone = 0; shells.forEach(g => g.traverse(o => { if (o.isMesh && !o.visible) gone++; })); return [BILTour._state().building, gone, walk.floors.filter(g => g.visible).length]; }), [false, 0, 0]);
      assert.deepStrictEqual(await yard(), [1, 1]);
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
