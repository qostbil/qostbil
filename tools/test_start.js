// The loading picture on index.html must agree with js/campus.js about day and night, and its files must exist. Run: node tools/test_start.js
const fs = require('fs'), assert = require('assert');
const script = fs.readFileSync('index.html', 'utf8').match(/<div class="campus-start">.*?<script>([\s\S]*?)<\/script>/)[1];
const sunPosition = new Function(fs.readFileSync('js/campus.js', 'utf8').match(/function sunPosition[\s\S]*?\n}\n/)[0] + 'return sunPosition;')();
const pick = (time, w, h) => {
    const img = {}, box = { firstChild: img, classList: { add() {} } }, D = class extends Date { static now() { return time; } };
    new Function('Date', 'innerWidth', 'innerHeight', 'document', script)(D, w, h, { documentElement: { lang: 'ru' }, currentScript: { parentNode: box } });
    return img.src;
};
// near sunrise and sunset the short formula in the page may be some 20 minutes off, hence 4.5 degrees
const seen = new Set();
for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 20 * 60000) {
    const src = pick(t, 1440, 900), alt = sunPosition(new Date(t), 53.22, 63.64).alt;
    if (Math.abs(alt) > 4.5) assert.equal(src.includes('-day-'), alt > 0, `${new Date(t).toISOString()} ${src} sun ${alt}`);
    seen.add(src).add(pick(t, 390, 844));
}
assert.equal(seen.size, 16);
for (const s of seen) assert(s.startsWith('../images/start/') && fs.existsSync(s.slice(3)), s);
console.log('ok');
