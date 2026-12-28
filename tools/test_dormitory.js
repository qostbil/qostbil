// node tools/test_dormitory.js : the dormitory's floors hold together (js/dormitory.js)
const assert = require('assert');
global.window = {};
require('../js/dormitory.js');
const { BIL_FLOORS: F, BIL_ROOM_NAMES: names, BILDorm } = window;
const hit = ([x, z, w, d], [a, b, c, e], gap = 0.01) => x + w > a + gap && a + c > x + gap && z + d > b + gap && b + e > z + gap;
const count = (f, re) => F[f].dormitory.rooms.filter(r => re.test(names[r.id])).length;

for (const f of [1, 2, 3, 4, 5]) {
    const { walls, windows, doors, rooms } = F[f].dormitory;
    const numbers = rooms.flatMap(r => r.no.split('+')).filter(Boolean).map(Number).sort((a, b) => a - b);
    assert.deepStrictEqual(numbers, Array.from({ length: 46 }, (_, i) => i + 1), 'floor ' + f);
    assert.strictEqual(new Set(rooms.map(r => r.id)).size, rooms.length);
    rooms.forEach(r => assert(/^[A-Za-z0-9-]{1,40}$/.test(r.id), r.id));             // the database takes only such places
    [...windows, ...doors].forEach(o => walls.forEach(w => assert(!hit(o, w), `floor ${f}: wall ${w} in opening ${o}`)));
    // furniture stands inside its room and in no wall
    rooms.forEach(r => BILDorm.furnish(r.id).forEach(it => {
        const box = [it.x - it.w / 2, it.z - it.d / 2, it.w, it.d];
        walls.forEach(w => assert(!hit(box, w, 0.02), `${r.id} ${r.no}: ${JSON.stringify(it)} in wall ${w}`));
        assert(it.y - it.h / 2 > -0.001 && it.y + it.h / 2 < 2.5, r.id + JSON.stringify(it));
        assert(it.x > r.x - 6.5 && it.x < r.x + 6.5);
    }));
}
assert.strictEqual(count(1, /Тұрғын/), 0);
assert.deepStrictEqual([2, 3, 4, 5].map(f => count(f, /Тұрғын/)), [29, 29, 29, 26]);
const bed = BILDorm.furnish('D3-12').filter(i => i.solid);
assert.strictEqual(bed.length, 12);                                                    // 4 beds, 4 wardrobes, 4 nightstands
console.log('ok');
