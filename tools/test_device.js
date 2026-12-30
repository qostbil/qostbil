// node tools/test_device.js : which device gets which version, and that every page with the 3D asks js/device.js first
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync('js/device.js', 'utf8');
const phone = (width, height, coarse, search = '') => {
    const window = {};
    new Function('window', 'matchMedia', 'screen', 'location', src)(window, () => ({ matches: coarse }), { width, height }, { search });
    return window.BIL_PHONE;
};
assert.equal(phone(390, 844, true), true);
assert.equal(phone(844, 390, true), true);                      // held sideways
assert.equal(phone(820, 1180, true), true);                     // tablet
assert.equal(phone(1440, 900, false), false);
assert.equal(phone(1440, 900, false, '?version=phone'), true);
assert.equal(phone(390, 844, true, '?off=drone&version=computer'), false);
for (const dir of ['', 'ru/', 'en/']) for (const f of fs.readdirSync('./' + dir).filter(f => f.endsWith('.html'))) {
    const page = fs.readFileSync(dir + f, 'utf8'), at = page.indexOf('js/device.js');
    if (page.includes('js/campus.js')) assert(at > 0 && at < page.indexOf('vendor/three.min.js'), dir + f);
}
console.log('ok');
