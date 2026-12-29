// node tools/test_interior.js : light on a floor plan: walls stop it, it fades away from lamps and windows
const assert = require('assert');
global.window = {};
global.THREE = { Color: class {} };
require('../js/interior.js');
// two rooms of 6 x 6 m side by side, a wall between them; a lamp and a window in the west room, a table in its corner
const plan = { nx: 12.25 / 0.25 + 8, nz: 24 + 8 };
const got = window.BILInterior.count(plan, { walls: [[6, 0, 0.25, 6]], lamps: [[3, 3]], windows: [[0, 2, 0.2, 2, 1.8, -1, 0]], things: [[4, 4, 1, 1]] });
const at = (a, x, z) => a[(Math.floor(z / 0.25) + 4) * plan.nx + Math.floor(x / 0.25) + 4];
assert(at(got.lamp, 3, 3) > 2 * at(got.lamp, 5.4, 5.4));
assert(at(got.sky, 1, 3) > 2 * at(got.sky, 5, 3));
assert(at(got.lamp, 5.5, 3) > 0 && at(got.lamp, 7, 3) === 0 && at(got.sky, 7, 3) === 0);
assert(at(got.near, 5.8, 3) > 0.2 && at(got.near, 3, 3) === 0);
assert(at(got.under, 4.5, 4.5) > 0.9 && at(got.under, 2, 2) === 0);
console.log('ok');
