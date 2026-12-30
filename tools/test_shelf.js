// python3 -m http.server 8123 & node tools/test_shelf.js : the booklets of about.html open, turn, close, are thrown; the phone gets the still version   (needs playwright)
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const browser = await chromium.launch(), errors = [];
  const open = async (url, opts) => {
    const page = await (await browser.newContext(opts)).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:8123/' + url);
    return page;
  };
  const title = page => page.textContent('.reader-text h2'), isOpen = page => page.evaluate(() => document.getElementById('reader').open);
  const book = (page, href) => page.locator(`.shelf-books .book[href="${href}"]`);
  await Promise.all([
    (async () => {                                              // computer
      const page = await open('about.html', { viewport: { width: 1440, height: 900 } });
      await page.waitForTimeout(2500);
      await book(page, 'life.html').click({ force: true });
      assert.equal(await title(page), 'Мектеп өмірі');
      await page.keyboard.press('ArrowRight');
      assert.equal(await title(page), 'Мектеп формасы');
      await page.waitForFunction(() => +document.querySelector('.book[href="#uniform"]').parentElement.style.getPropertyValue('--open') > .85);
      await page.keyboard.press('Escape');
      assert(!await isOpen(page));
      await page.waitForTimeout(1500);
      const at = await book(page, 'life.html').locator('.cover').boundingBox();
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2); await page.mouse.down();
      await page.mouse.move(at.x + 300, at.y + 200, { steps: 6 }); await page.mouse.up();
      assert(!await isOpen(page), 'a throw does not open the booklet');
      await page.mouse.move(700, 880); await page.mouse.wheel(0, 500);
      await page.waitForFunction(() => scrollY > 300);           // the shelf does not hold the page
    })(),
    (async () => {                                              // phone, and a section of the same page
      const page = await open('about.html', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      assert(!await page.isVisible('#shelf-row'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
      await book(page, '#history').tap();
      assert.equal(await title(page), 'Тарих');
      await page.tap('.reader-text .ink-btn');
      assert(!await isOpen(page));
      await page.waitForFunction(() => Math.abs(document.getElementById('history').getBoundingClientRect().top) < 120);
    })(),
    (async () => {                                              // without the script: plain links
      const page = await open('ru/about.html', { javaScriptEnabled: false });
      await book(page, 'contacts.html').click();
      assert(page.url().endsWith('/ru/contacts.html'));
    })(),
    (async () => {                                              // no motion: in a row, opens at once
      const page = await open('about.html', { reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
      assert.equal(await page.getAttribute('#shelf-row', 'aria-pressed'), 'true');
      await book(page, '#values').click();
      assert.equal(await title(page), 'Құндылықтар');
    })(),
  ]);
  assert.deepEqual(errors, []);
  await browser.close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
