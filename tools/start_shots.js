// Draws the pictures shown while the 3D loads: images/start/<season>-<day|night>-<wide|tall>.webp
// They are the view the live scene opens on (START_VIEW in js/campus.js), so the one dissolves into the other. Redraw them when that view or the look of the lyceum changes.
// Run from the repository root: python3 -m http.server 8123 & node tools/start_shots.js [name part]   (needs playwright; python3 with Pillow)
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const TIMES = {     // Qostanay time (UTC+5)
    'winter-day': '2027-01-15T11:00', 'winter-night': '2027-01-15T18:00',
    'spring-day': '2027-05-05T10:00', 'spring-night': '2027-05-05T20:50',
    'summer-day': '2027-07-10T09:30', 'summer-night': '2027-07-10T21:20',
    'autumn-day': '2027-10-05T11:00', 'autumn-night': '2027-10-05T18:35'
};
const SIZES = { wide: [1760, 800, 2200], tall: [450, 1070, 1000] };     // window width and height, width of the finished picture
(async () => {
    fs.mkdirSync('images/start', { recursive: true });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'start-'));
    const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
    for (const [time, at] of Object.entries(TIMES)) for (const [size, [width, height, out]] of Object.entries(SIZES)) {
        const name = `${time}-${size}`;
        if (!name.includes(process.argv[2] || '')) continue;
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
        await page.addInitScript(t => { const D = Date; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return t; } }; }, Date.parse(at + '+05:00'));
        await page.route(/open-meteo/, r => r.abort());
        await page.goto('http://localhost:8123/index.html?off=drone');
        await page.addStyleTag({ content: `.campus { height: ${height}px !important; min-height: 0 !important; margin: 0 !important; } .campus > *:not(#campus-canvas), .campus::before, #campus-canvas::after, .site-header, .section-dark { display: none !important; }` });
        await page.evaluate(() => { Object.assign(BILCampus.VIEWS[0], BILCampus.START_VIEW); BILCampus._jump('overview'); });
        await page.waitForTimeout(9000);
        const png = path.join(tmp, name + '.png');
        await page.screenshot({ path: png, clip: { x: 0, y: 0, width, height }, timeout: 120000 });
        await page.close();
        execFileSync('python3', ['-c', 'import sys; from PIL import Image; i = Image.open(sys.argv[1]).convert("RGB"); w = int(sys.argv[3]); i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).save(sys.argv[2], quality=74, method=6)', png, `images/start/${name}.webp`, String(out)]);
        console.log(name);
    }
    await browser.close();
})();
