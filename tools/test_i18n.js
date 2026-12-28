// node tools/test_i18n.js : every Kazakh text the scripts show has a Russian and an English one (js/i18n.js)
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const load = lang => { global.window = {}; global.document = { documentElement: { lang } }; delete require.cache[require.resolve('../js/i18n.js')]; require('../js/i18n.js'); return window; };

const { BIL_TEXTS } = load('kk');
const campus = read('js/campus.js'), shown = new Set();
const strings = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]).filter(t => /[Ѐ-ӿ]/.test(t));
const add = s => strings(s).forEach(t => shown.add(t));
for (const list of ['INFO = {', 'VIEWS = [', 'YARD = [']) { const i = campus.indexOf('const ' + list); assert(i > 0, list); add(campus.slice(i, campus.indexOf('\n' + (list.endsWith('{') ? '}' : ']') + ';', i))); }
for (const m of campus.matchAll(/T\((?:[^()]|\([^()]*\))*\)|name: 'Дәліз'|name: 'Баспалдақ'/g)) add(m[0]);
add(read('js/walk-ui.js'));
add(read('supabase/functions/walk-ai/index.ts'));
require('../js/room-names.js');
require('../js/dormitory.js');
Object.values(window.BIL_ROOM_NAMES).forEach(n => n.split(' · ').filter(t => /[Ѐ-ӿ]/.test(t)).forEach(t => shown.add(t)));
shown.delete('-қабат'); shown.delete('-қабат · ');
assert.deepStrictEqual([...shown].filter(t => !BIL_TEXTS[t]), [], 'add these to js/i18n.js');
for (const [kk, t] of Object.entries(BIL_TEXTS)) assert(t.length === 2 && t[0] && t[1] && !/[Ѐ-ӿ]/.test(t[1]), kk);

const say = lang => load(lang).BIL_T('4-қабат · 407 · Информатика кабинеті');
assert.deepStrictEqual(['kk', 'ru', 'en'].map(say), ['4-қабат · 407 · Информатика кабинеті', '4 этаж · 407 · Кабинет информатики', 'Floor 4 · 407 · Computer science classroom']);
assert.strictEqual(load('en').BIL_T('T117'), 'T117');
console.log('ok', shown.size);
