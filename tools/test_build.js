// python3 -m http.server 8123 & node tools/test_build.js : the time line of build.html takes the school apart and puts it together again, plays, opens a stage; readable without 3D   (needs playwright)
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const errors = [];
  const open = async (url, { gl = true, ...opts } = {}) => {
    const browser = await chromium.launch({ args: gl ? ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] : ['--disable-gpu', '--disable-3d-apis'] });
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, ...opts });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message + e.stack.split('\n').slice(1, 6).join()));
    page.on('console', m => { if (/THREE\.(WebGLProgram|BufferGeometry)/.test(m.text())) errors.push(m.text().slice(0, 300)); });
    await page.route(/supabase|open-meteo/, r => r.abort());
    await page.goto('http://localhost:8123/' + url);
    if (gl) await page.waitForSelector('.is-live', { state: 'attached' });
    return { page, end: () => browser.close() };
  };
  const at = (page, B) => page.evaluate(B => new Promise(done => {
    BILBuild.set(B);
    let n = 3;
    const next = () => { if (n--) return requestAnimationFrame(next); const s = BILCampus.stage(); done({ crews: BILBuild._state().crews.join(), school: s.shells[0].visible, dorm: s.shells[4].visible, trees: s.around[0].visible, rooms: s.walk.floors.filter(g => g.visible).length, name: document.querySelector('.build-text:not([hidden]) h2').textContent }); };
    next();
  }), B);
  await Promise.all([
    (async () => {                                              // the same moment looks the same from both sides, and today is whole
      const { page, end } = await open('build.html');
      const today = await at(page, 8), empty = await at(page, 0), frame = await at(page, 3.5), walls = await at(page, 4.3), inside = await at(page, 5.85);
      assert(today.school && today.dorm && today.trees && !today.rooms);
      assert(!empty.school && !empty.dorm && !empty.trees && !+empty.crews.replace(/,/g, ''));
      assert(!frame.school && frame.crews !== walls.crews);
      assert(inside.rooms === 8 && !inside.trees);
      assert.deepStrictEqual(await at(page, 3.5), frame);
      assert.deepStrictEqual(await at(page, 8), today);
      await page.evaluate(() => { const r = document.getElementById('build-time'); r.value = 2.5; r.dispatchEvent(new Event('input')); });     // by hand
      await page.waitForFunction(() => Math.abs(BILBuild._state().B - 2.5) < .01 && location.hash === '#foundation');
      await page.click('#build-play');                          // and by itself
      await page.waitForFunction(() => BILBuild._state().B > 2.55);
      await page.click('#build-play');
      assert(!await page.evaluate(() => BILBuild._state().playing));
      await end();
    })(),
    (async () => {                                              // a link to a stage, in English, on a phone without motion; the names can be pressed
      const { page, end } = await open('en/build.html?version=phone#frame', { reducedMotion: 'reduce' });
      await page.waitForFunction(() => BILBuild._state().stage === 3);
      assert.strictEqual((await at(page, 1.5)).name.trim(), 'The building site');
      await page.click('[data-stage="yard"]');
      await page.waitForFunction(() => BILBuild._state().stage === 6);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await end();
    })(),
    (async () => {
      const { page, end } = await open('build.html', { gl: false });
      assert(await page.isVisible('.no-webgl-msg') && await page.locator('.build-text:visible').count() === 9 && !await page.isVisible('.build-dock'));
      await end();
    })()
  ]);
  assert.deepStrictEqual(errors, []);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
