// Draws images/views/<id>.jpg for the list of views (VIEWS in js/campus.js): summer, 13:00.
// Run from the repository root after a view changes: python3 -m http.server 8123 & node tools/view_thumbs.js   (needs playwright)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 620 } });
  await page.goto('http://localhost:8123/index.html?off=drone&version=computer');
  await page.addStyleTag({ content: '.campus { height: 320px !important; min-height: 0 !important; margin: 0 !important; } .campus > *:not(#campus-canvas), .campus::before, .site-header { display: none !important; }' });
  await page.evaluate(() => {
    document.querySelector('[data-season="summer"]').click();
    const s = document.getElementById('time-slider'); s.value = 13; s.dispatchEvent(new Event('input'));
  });
  for (const { id } of await page.evaluate(() => BILCampus.VIEWS)) {
    await page.evaluate(id => BILCampus._jump(id), id);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `images/views/${id}.jpg`, type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: 480, height: 320 } });
  }
  await browser.close();
})();
