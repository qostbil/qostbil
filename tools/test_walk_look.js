// node tools/test_walk_look.js : data from the AI is cleaned before it is drawn
const assert = require('assert');
global.window = {};
require('../js/walk-look.js');
const { clean, parts } = window.BILLook, room = { x0: 10, z0: 20, x1: 16, z1: 29 };

assert.deepStrictEqual(clean(null, room), { wall: null, floor: null, ceiling: null, keep_furniture: true, items: [] });
const bad = clean({ wall: 'red;}', floor: '#A0b1C2', items: [{ type: 'script' }, null, { type: 'box', x: 1e9, z: -5, y: NaN, w: 'x', h: 99, d: 1, color: 'url(x)' }] }, room);
assert.strictEqual(bad.wall, null);
assert.strictEqual(bad.floor, '#A0b1C2');
assert.deepStrictEqual(bad.items, [{ type: 'box', color: '#c49a6c', turn: 0, x: 6, z: 0, y: 0, w: 0.02, d: 1, h: 5 }]);
assert.strictEqual(clean({ items: Array(999).fill({ type: 'box' }) }, room).items.length, 400);

assert.strictEqual(clean({ items: [{ type: 'sign', art: 'map' }, { type: 'glass' }] }, room).items.length, 0);     // pictures and glass are the site's own

const back = turn => parts([{ type: 'chair', x: 0, y: 0, z: 0, w: 0.4, d: 0.4, h: 0.9, turn, color: '#ffffff' }])[1];
assert(back(0).z < 0 && back(90).x < 0 && back(180).z > 0 && back(270).x > 0);     // the back is behind the person

// the looks the site comes with pass the same check unchanged
require('../js/room-looks.js');
require('../js/room-art.js');
const size = { T406: [6, 28.5], T413: [6, 9], T110: [21, 17.5], T155: [3, 2.5], T106: [2, 5.5], T121: [14, 2], T206: [18.5, 5.5], T207: [23.5, 11.5], T208: [22, 11.5] };
for (const [id, look] of Object.entries(window.BIL_ROOM_LOOKS)) {
    const got = clean(look, { x0: 0, z0: 0, x1: size[id][0], z1: size[id][1] }, true);
    assert.strictEqual(got.items.length, look.items.length, id);
    look.items.forEach(it => assert(it.type !== 'sign' || window.BIL_ROOM_ART[it.art], it.art));
    got.items.forEach((it, i) => assert.deepStrictEqual([it.x, it.y, it.z, it.color], ['x', 'y', 'z', 'color'].map(k => look.items[i][k])));
}
console.log('ok');
