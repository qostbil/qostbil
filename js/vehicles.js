// Cars, city bus and lorry, built from curves instead of boxes. Metres, wheels on y=0, facing +Z.
// BILVehicles.car(kind, paint, mats) / bus(mats) / lorry(paint, mats) -> THREE.Group; userData.wheels turn about X.
// mats needs headlight, taillight and carGlass. Lamps stay separate meshes: the night halos in campus.js follow them.
(function () {
'use strict';
const BLACK = 0x0c0d0f, PLASTIC = 0x1d1f22, SEAM = 0x07080a, CHROME = 0xc9ced4, RIM = 0xaab0b8, PLATE = 0xf4f4f0;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const mirrorX = f => (u, v) => { const p = f(u, v); return [-p[0], p[1], p[2]]; };

// [[z, value], ...] with z falling from nose to tail, eased between points
function along(pts, z) {
    let i = 0;
    while (i < pts.length - 2 && z < pts[i + 1][0]) i++;
    const [a, b] = [pts[i], pts[i + 1]];
    return lerp(a[1], b[1], smooth((a[0] - z) / (a[0] - b[0])));
}

// deck = height of bonnet, belt line and boot; screen/rear = [z at the belt, z at the roof]
const CARS = {
    sedan: { L: 4.7, W: 1.83, H: 1.45, wb: 2.72, r: 0.33, sill: 0.2, screen: [1.02, 0.22], rear: [-1.72, -0.98], pillars: [-0.36], quarter: 0.86,
             deck: [[2.35, 0.72], [1.95, 0.83], [1.0, 0.95], [-1.6, 1.0], [-2.1, 1.02], [-2.35, 0.98]] },
    hatch: { L: 4.1, W: 1.76, H: 1.49, wb: 2.56, r: 0.32, sill: 0.2, screen: [0.98, 0.3], rear: [-1.93, -1.5], pillars: [-0.34], quarter: 0.8,
             deck: [[2.05, 0.74], [1.7, 0.86], [0.95, 0.97], [-1.9, 1.03], [-2.05, 1.0]] },
    suv: { L: 4.6, W: 1.9, H: 1.7, wb: 2.7, r: 0.37, sill: 0.27, screen: [1.05, 0.4], rear: [-2.12, -1.72], pillars: [-0.32, -1.28], quarter: 0.93, clad: true,
           deck: [[2.3, 0.9], [1.95, 1.0], [1.0, 1.1], [-2.1, 1.15], [-2.3, 1.1]] }
};
CARS.sportage = Object.assign({ badge: true }, CARS.suv);                            // the white Kia at the guard post; not in traffic
// Strokes of the KIA letters: [x0, y0, x1, y1] in letter heights, centred
const KIA = [[-1.5, 0, -1.5, 1], [-1.4, 0.35, -0.75, 1], [-1.2, 0.55, -0.65, 0], [-0.25, 0, -0.25, 1], [0.15, 0, 0.75, 1], [0.75, 1, 1.35, 0]];

// Parts of one vehicle by material: paint and glass take the campus materials, detail is coloured per vertex
class Shape {
    constructor() { this.b = {}; }
    // Patch f(u, v) -> [x, y, z]. Always turned to face away from `from`, so callers need not care about winding
    patch(part, nu, nv, f, hex, from) {
        const pos = [], idx = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
        let out = 0;
        const [fx, fy, fz] = from || [0, 0.6, 0];
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
            const k = j * (nu + 1) + i, m = k + nu + 1;
            idx.push(k, k + 1, m + 1, k, m + 1, m);
            a.fromArray(pos, k * 3); b.fromArray(pos, m * 3 + 3); c.fromArray(pos, m * 3);
            n.fromArray(pos, k * 3 + 3).sub(c).cross(b.clone().sub(a));             // diagonals of the quad: works for degenerate edges too
            out += n.dot(a.add(b).multiplyScalar(0.5).sub(c.set(fx, fy, fz)));
        }
        if (out < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        this.add(part, g, hex);
    }
    both(part, nu, nv, f, hex, from) { this.patch(part, nu, nv, f, hex, from); this.patch(part, nu, nv, mirrorX(f), hex, from); }
    add(part, geo, hex) {
        const b = this.b[part] = this.b[part] || { pos: [], nor: [], col: [] }, g = geo.index ? geo.toNonIndexed() : geo;
        const c = new THREE.Color(hex == null ? 0xffffff : hex).convertSRGBToLinear();
        b.pos.push(...g.attributes.position.array);
        b.nor.push(...g.attributes.normal.array);
        for (let i = 0; i < g.attributes.position.count; i++) b.col.push(c.r, c.g, c.b);
    }
    box(part, w, h, d, x, y, z, hex) { this.add(part, new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex); }
    // A lamp's origin sits just in front of its glass, so the night halo there is not hidden by the bodywork
    build() {
        const out = {};
        for (const k in this.b) {
            const g = out[k] = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(this.b[k].pos, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(this.b[k].nor, 3));
            if (k === 'detail') g.setAttribute('color', new THREE.Float32BufferAttribute(this.b[k].col, 3));
            if (/^(head|tail)/.test(k)) {
                g.computeBoundingBox();
                const at = g.userData.at = g.boundingBox.getCenter(new THREE.Vector3());
                at.z = k.startsWith('head') ? g.boundingBox.max.z + 0.05 : g.boundingBox.min.z - 0.05;
                g.translate(-at.x, -at.y, -at.z);
            }
        }
        return out;
    }
}

// Upright body with rounded corners in plan: cabin of a car, whole bus, lorry cab.
// p runs over the right half: 0-1 front, 1-2 front corner, 2-3 side, 3-4 rear corner, 4-5 rear; v = 0 bottom .. 1 top
function shell(o) {
    const at = (p, v, off = 0, inset = 0) => {
        const w = o.hw(v) - inset + off, zf = o.zf(v) - inset + off, zr = o.zr(v) + inset - off, r = o.rc;
        const q = Math.min(4, Math.floor(p)), t = p - q, a = t * Math.PI / 2;
        const [x, z] = q === 0 ? [t * (w - r), zf] : q === 1 ? [w - r + r * Math.sin(a), zf - r + r * Math.cos(a)]
            : q === 2 ? [w, lerp(zf - r, zr + r, t)] : q === 3 ? [w - r + r * Math.cos(a), zr + r - r * Math.sin(a)] : [(1 - t) * (w - r), zr];
        const nearFront = smooth((z - (zf + zr) / 2) / ((zf - zr) / 2)), nearRear = smooth(((zf + zr) / 2 - z) / ((zf - zr) / 2));
        return [x, o.y(z, v), z - (nearFront * o.bow - nearRear * o.bow * 0.6) * (x / w) ** 2];
    };
    return {
        at,
        // p for a place z along the side at height v
        side: (z, v) => 2 + Math.max(0, Math.min(1, (o.zf(v) - o.rc - z) / (o.zf(v) - o.zr(v) - 2 * o.rc))),
        // Rounded edge and slightly domed roof
        roof(s, part, R, dome, hex, from) {
            const ps = [0, .5, 1, 1.33, 1.67, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.33, 3.67, 4, 4.5, 5];
            s.both(part, ps.length - 1, 7, (u, t) => {
                const p = ps[Math.round(u * (ps.length - 1))], k = Math.round(t * 7);
                if (k <= 4) { const a = k / 4 * Math.PI / 2, e = at(p, 1, 0, R * (1 - Math.cos(a))); e[1] += R * Math.sin(a); return e; }
                const e = at(p, 1, 0, R), m = 1 - (k - 4) / 3;
                return [e[0] * m, e[1] + R + dome * (1 - m * m), e[2]];
            }, hex, from);
        }
    };
}

let wheelCache = {};
function wheelGeometry(r, w, lorry) {
    const key = [r, w, lorry].join();
    if (wheelCache[key]) return wheelCache[key];
    const s = new Shape(), turn = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 18).rotateZ(-Math.PI / 2);
    const rim = r * (lorry ? 0.6 : 0.68), h = w / 2;
    s.add('detail', turn([[rim, -h], [r * 0.95, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.95, h], [rim, h]]), 0x141416);
    for (const side of [-1, 1]) {                                                    // same face both sides, so one wheel fits left and right
        const face = x => side * x;
        const disc = (rad, x, hex) => s.add('detail', new THREE.CircleGeometry(rad, 18).rotateY(side * Math.PI / 2).translate(face(x), 0, 0), hex);
        disc(rim, h * 0.55, lorry ? RIM : 0x202226);
        s.add('detail', new THREE.RingGeometry(rim * 0.88, rim * 1.02, 18).rotateY(side * Math.PI / 2).translate(face(h * 0.98), 0, 0), RIM);
        if (lorry) { disc(rim * 0.45, h * 0.9, 0x55595f); continue; }
        for (let i = 0; i < 5; i++) s.add('detail', new THREE.BoxGeometry(0.03, rim * 0.9, rim * 0.24).translate(face(h * 0.88), rim * 0.47, 0).rotateX(i * Math.PI * 0.4), RIM);
        disc(rim * 0.2, h * 1.05, CHROME);
    }
    return wheelCache[key] = s.build().detail;
}

function buildCar(M) {
    const s = new Shape(), half = M.L / 2, R = M.r + 0.055, axles = [M.wb / 2 + 0.05, -M.wb / 2 + 0.05], rc = 0.2;
    const from = [0, 0.6, 0];
    const deck = z => along(M.deck, z), shoulder = z => deck(z) - 0.1;
    const bow = (x, z) => z - Math.sign(z) * 0.17 * x * x * smooth((Math.abs(z) - half + 1.1) / 1.1);     // nose and tail curve in plan
    // Half width at height y: tucked in at the sill, widest at the door handles, a crease below the windows
    const width = (y, z) => {
        const t = (y - M.sill) / (shoulder(z) - M.sill);
        return M.W / 2 * (1 - 0.055 * (1 - smooth(t / 0.45)) - 0.035 * smooth((t - 0.72) / 0.28) - 0.03 * smooth((Math.abs(z) - half + 1) / 1));
    };
    const arch = z => { let y = M.sill; for (const a of axles) if (Math.abs(z - a) < R) y = Math.max(y, M.r + Math.sqrt(R * R - (z - a) ** 2)); return y; };
    const corner = z => { const q = Math.max(0, (Math.abs(z) - half + rc) / rc); return 1 - Math.sqrt(Math.max(0, 1 - q * q)); };

    // Stations along the car: dense at the wheel arches and the rounded ends
    const zs = new Set([1.1, 0.7, 0.3, -0.1, -0.5, -0.9]);
    for (let i = 0; i <= 5; i++) { const q = Math.sin(i / 5 * Math.PI / 2); zs.add(half - rc + rc * q); zs.add(-half + rc - rc * q); }
    for (const a of axles) for (let i = 0; i <= 10; i++) zs.add(a + R * 0.9999 * Math.cos(i / 10 * Math.PI));
    for (const a of axles) { zs.add(a + R + 0.002); zs.add(a - R - 0.002); }
    const Z = [...zs].sort((a, b) => b - a), SIDE = 8, TOP = 6;
    // One cross-section, from the sill up the side and over to the middle
    const section = (z, k) => {
        const c = corner(z), sh = shoulder(z), y0 = arch(z);
        if (k <= SIDE) { const y = lerp(y0, sh - c * 0.05, k / SIDE); return [width(y, z) - rc * c, y]; }
        const a = (k - SIDE) / TOP * Math.PI / 2, w = width(sh, z) - rc * c;
        return [w * Math.pow(Math.max(0, Math.cos(a)), 0.55), sh - c * 0.05 + (deck(z) - sh) * Math.pow(Math.sin(a), 0.8)];
    };
    s.both('paint', Z.length - 1, SIDE + TOP, (u, v) => {
        const z = Z[Math.round(u * (Z.length - 1))], [x, y] = section(z, Math.round(v * (SIDE + TOP)));
        return [x, y, bow(x, z)];
    }, null, from);
    for (const end of [half, -half]) s.patch('paint', 8, SIDE + TOP, (u, v) => {
        const [x, y] = section(end, Math.round(v * (SIDE + TOP))), px = lerp(-x, x, u);
        return [px, y, bow(px, end)];
    }, null, from);

    // Point on the skin: a = metres from the centre line around the corner and along the side (end = 1 nose, -1 tail)
    const skin = (end, a, y, off) => {
        const X = width(y, end * half), flat = X - rc, th = Math.min(Math.PI / 2, Math.max(0, (a - flat) / rc));
        const z = end * (half - rc + (rc + off) * Math.cos(th) - Math.max(0, a - flat - rc * Math.PI / 2));
        const x = a < flat ? a : flat + (width(y, z) - X) + (rc + off) * Math.sin(th);
        return [x, y, bow(x, z)];
    };
    const face = (part, end, a0, a1, y0, y1, hex, off = 0.008, n = 8) => {           // y0/y1: number, or [at a0, at a1]
        const y = (e, u) => Array.isArray(e) ? lerp(e[0], e[1], u) : e;
        return (u, v) => skin(end, lerp(a0, a1, u), lerp(y(y0, u), y(y1, u), v), off);
    };
    const pair = (part, end, a0, a1, y0, y1, hex, off) => s.both(part, 8, 1, face(part, end, a0, a1, y0, y1, hex, off), hex, from);
    const nose = deck(half), tail = deck(-half), b = M.sill, suv = M.clad;
    // Nose: grille, lower intake, lamps in dark housings, plate
    pair('detail', 1, 0, 0.4, nose - 0.26, nose - 0.13, BLACK);
    if (!M.badge) pair('detail', 1, 0, 0.38, nose - 0.2, nose - 0.19, CHROME, 0.014);
    pair('detail', 1, 0, 0.62, b + 0.06, b + 0.19, BLACK);
    pair('detail', 1, 0, 0.98, b - 0.01, b + 0.05, PLASTIC, 0.014);
    pair('detail', 1, 0.42, 1.08, [nose - 0.27, nose - 0.17], [nose - 0.14, nose - 0.08], 0x15171b);
    pair('detail', 1, 0.7, 0.86, b + 0.09, b + 0.17, BLACK);
    // Tail: dark lower bumper, plate recess, lamps around the corner
    pair('detail', -1, 0, 0.98, b - 0.01, b + (suv ? 0.2 : 0.12), PLASTIC);
    pair('detail', -1, 0, 0.7, tail - 0.4, tail - 0.392, SEAM);
    for (const [end, y] of [[1, b + 0.2], [-1, tail - 0.36]]) {
        pair('detail', end, 0, 0.275, y - 0.012, y + 0.124, BLACK, 0.012);
        pair('detail', end, 0, 0.26, y, y + 0.112, PLATE, 0.02);
    }
    [1, -1].forEach(side => {
        const flip = f => side > 0 ? f : mirrorX(f);
        s.patch('head' + side, 8, 1, flip(face('', 1, 0.47, 1.0, [nose - 0.225, nose - 0.15], [nose - 0.16, nose - 0.1], 0, 0.016)), null, from);
        s.patch('tail' + side, 8, 1, flip(face('', -1, suv ? 0.5 : 0.42, 1.12, tail - 0.25, tail - 0.11, 0, 0.012)), null, from);
    });

    if (M.badge) for (const [end, y0, h, hex] of [[1, nose - 0.24, 0.09, 0xffffff], [-1, tail - 0.2, 0.09, BLACK]]) for (const [x0, a0, x1, a1] of KIA) {
        const d = 0.1 / Math.hypot(x1 - x0, a1 - a0), ox = (a1 - a0) * d, oy = (x0 - x1) * d;      // half the stroke width, sideways
        s.patch('detail', 1, 1, (u, v) => {
            const x = end * h * (lerp(x0, x1, u) + lerp(-ox, ox, v)), p = skin(end, Math.abs(x), y0 + h * (lerp(a0, a1, u) + lerp(-oy, oy, v)), 0.02);
            return [x, p[1], p[2]];
        }, hex, from);
    }

    // Sides: door gaps, handles, sill, cladding around the arches of an SUV
    const onSide = (z, y, off) => [width(y, z) + off, y, bow(width(y, z), z)];
    const strip = (z0, z1, y0, y1, hex, off) => s.both('detail', 4, 3, (u, v) => { const z = lerp(z0, z1, u); return onSide(z, lerp(y0, typeof y1 === 'function' ? y1(z) : y1, v), off); }, hex, from);
    const back = axles[1] + R + 0.09, front = axles[0] - R - 0.09;
    for (const z of [front, M.pillars[0], back]) strip(z - 0.007, z + 0.007, b + 0.1, z => shoulder(z) + 0.01, SEAM, 0.005);
    strip(axles[1] + R, axles[0] - R, b - 0.01, b + (suv ? 0.16 : 0.07), PLASTIC, 0.008);
    for (const z of [M.pillars[0] + 0.1, back + 0.12]) strip(z, z + 0.17, shoulder(z) - 0.1, shoulder(z) - 0.07, suv ? CHROME : PLASTIC, 0.025);
    for (const a of axles) s.both('detail', 16, 1, (u, v) => {
        const t = lerp(-0.1, Math.PI + 0.1, u), q = R + (v ? (suv ? 0.075 : 0.018) : -0.01), z = a + q * Math.cos(t), y = Math.max(b, M.r + q * Math.sin(t));
        return onSide(z, y, 0.012);
    }, suv ? PLASTIC : BLACK, from);
    for (const a of axles) s.both('detail', 10, 1, (u, v) => {                       // wheel housings, facing down at the tyre
        const t = u * Math.PI, z = a + R * Math.cos(t), y = Math.max(b, M.r + R * Math.sin(t));
        return [lerp(width(y, z), 0.6, v), y, bow(width(y, z), z)];
    }, BLACK, [0, 50, a]);
    s.box('detail', M.W - 0.52, 0.58, M.L - 0.9, 0, b + 0.28, 0, BLACK);               // darkness behind the wheels
    s.box('detail', M.W - 0.2, 0.03, M.wb - 2 * R, 0, b + 0.01, 0.05, BLACK);

    // Cabin
    const [sb, st] = M.screen, [rb, rt] = M.rear, mid = (st + rt) / 2, len = (st - rt) / 2 + 0.3, ER = 0.06, V = 0.9;
    const cab = shell({
        rc: 0.16, bow: 0.12, hw: v => lerp(M.W / 2 - 0.05, M.W / 2 - 0.2, v), zf: v => lerp(sb, st, v), zr: v => lerp(rb, rt, v),
        y: (z, v) => lerp(shoulder(z) + 0.02, M.H - ER - 0.03 - 0.07 * ((z - mid) / len) ** 2, v)
    });
    const wall = (part, p0, p1, v0, v1, hex, off, nu = 4, nv = 4) => s.both(part, nu, nv, (u, v) => { const h = lerp(v0, v1, v); return cab.at(lerp(typeof p0 === 'function' ? p0(h) : p0, typeof p1 === 'function' ? p1(h) : p1, u), h, off); }, hex, from);
    wall('glass', 0, 5, 0, 1, null, 0, 30);
    cab.roof(s, 'paint', ER, 0.02, null, from);
    wall('paint', 0, 5, V, 1, null, 0.01, 30, 1);                                    // roof edge above the windows
    wall('paint', 1.35, 2.03, 0, 1, null, 0.01, 6);                                 // A pillar
    wall('paint', 2 + M.quarter, 4.08, 0, 1, null, 0.01, 8);                         // rear quarter
    M.pillars.forEach(z => wall('detail', v => cab.side(z + 0.05, v), v => cab.side(z - 0.05, v), 0, V, BLACK, 0.006, 1));
    wall('detail', 2.03, 2 + M.quarter, 0, 0.08, suv ? CHROME : BLACK, 0.008, 6, 1);  // window line
    wall('detail', 0, 1.35, 0, 0.07, BLACK, 0.008, 6, 1);                            // wiper tray
    // Mirrors, SUV roof rails, hatch spoiler
    for (const x of [-1, 1]) {
        s.add('paint', new THREE.SphereGeometry(1, 10, 6).scale(0.11, 0.075, 0.06).translate(x * (M.W / 2 + 0.05), shoulder(sb) + 0.13, sb - 0.42));
        s.box('detail', 0.14, 0.03, 0.05, x * (M.W / 2 - 0.02), shoulder(sb) + 0.07, sb - 0.42, BLACK);
        if (suv) s.box('detail', 0.035, 0.035, st - rt - 0.4, x * (M.W / 2 - 0.29), M.H - 0.035, mid, CHROME);
    }
    if (rt - rb < 0.5) s.box('paint', M.W - 0.55, 0.03, 0.22, 0, M.H - 0.1, rt - 0.02);
    return { geo: s.build(), wheels: axles.flatMap(z => [-1, 1].map(x => [x * (M.W / 2 - 0.12), M.r, z])), wheel: wheelGeometry(M.r, 0.215) };
}

function buildBus() {
    const s = new Shape(), from = [0, 1.6, 0], half = 5.6, axles = [2.95, -2.75], r = 0.48, Y0 = 0.32, Y1 = 2.95;
    const body = shell({ rc: 0.28, bow: 0.1, hw: v => 1.26 - 0.05 * smooth((v - 0.5) * 2), zf: v => half - 0.16 * smooth((v - 0.35) / 0.65), zr: () => -half, y: (z, v) => lerp(Y0, Y1, v) });
    const h = y => (y - Y0) / (Y1 - Y0);
    const wall = (part, p0, p1, y0, y1, hex, off, nu = 8, nv = 4) => s.both(part, nu, nv, (u, v) => body.at(lerp(p0, p1, u), h(lerp(y0, y1, v)), off), hex, from);
    const panel = (side, part, z0, z1, y0, y1, hex, off) => {
        const f = (u, v) => { const k = h(lerp(y0, y1, v)); return body.at(body.side(lerp(z0, z1, u), k), k, off); };
        for (const x of side ? [side] : [1, -1]) s.patch(part, 1, 3, x > 0 ? f : mirrorX(f), hex, from);
    };
    wall('paint', 0, 5, Y0, Y1, null, 0, 40, 6);
    body.roof(s, 'paint', 0.14, 0.04, null, from);
    s.box('paint', 1.7, 0.22, 2.6, 0, 3.2, -1.2);                                     // air conditioner
    // Qostanay city livery: black sides with green stripes in a white frame
    wall('detail', 1.9, 3.1, 0.56, 2.76, BLACK, 0.006);
    wall('detail', 1.9, 3.1, 1.27, 1.45, 0x0b8a3a, 0.02);
    panel(0, 'detail', 5.0, 0.4, 2.62, 2.8, 0x0b8a3a, 0.02);
    wall('detail', 0, 5, Y0 - 0.02, 0.5, PLASTIC, 0.008, 40, 1);
    wall('glass', 1.9, 3.1, 1.45, 2.6, null, 0.01, 8);                               // window band
    wall('glass', 0, 1.9, 1.2, 2.55, null, 0.012, 12);                               // windscreen
    wall('detail', 0, 1.1, 2.55, 2.88, BLACK, 0.012, 8, 1);                          // destination display
    wall('detail', 0, 0.62, 2.63, 2.8, 0xf59e0b, 0.018, 4, 1);
    wall('glass', 4.2, 5, 1.6, 2.5, null, 0.01, 4);
    for (const z of [3.9, 2.35, 0.8, -0.75, -2.3, -3.85]) panel(0, 'detail', z + 0.05, z - 0.05, 1.33, 2.62, BLACK, 0.016);
    for (const z of [4.45, 0.2, -4.35]) {                                            // doors on the kerb side
        panel(-1, 'detail', z + 0.66, z - 0.66, 0.38, 2.68, BLACK, 0.02);
        for (const k of [0.32, -0.32]) panel(-1, 'glass', z + k + 0.27, z + k - 0.27, 0.55, 2.55, null, 0.028);
    }
    for (const a of axles) s.both('detail', 14, 1, (u, v) => { const t = u * Math.PI, k = h(Math.max(Y0, r + v * 0.6 * Math.sin(t))); return body.at(body.side(a + v * 0.6 * Math.cos(t), k), k, 0.012); }, 0xf4f5f6, from);
    s.both('detail', 1, 1, (u, v) => [lerp(0, 0.27, u), lerp(0.55, 0.67, v), half + 0.03], PLATE, from);
    for (const x of [-1, 1]) {
        s.box('detail', 0.16, 0.42, 0.1, x * 1.42, 2.25, half - 0.05, BLACK);
        s.box('detail', 0.3, 0.05, 0.05, x * 1.3, 2.46, half - 0.05, BLACK);
        const flip = f => x > 0 ? f : mirrorX(f);
        s.patch('head' + x, 6, 1, flip((u, v) => body.at(lerp(0.62, 1.5, u), h(lerp(0.6, 0.78, v)), 0.014)), null, from);
        s.patch('tail' + x, 4, 1, flip((u, v) => body.at(lerp(3.6, 4.15, u), h(lerp(1.15, 1.5, v)), 0.014)), null, from);
    }
    return { geo: s.build(), wheels: axles.flatMap(z => [-1, 1].map(x => [x * 1.13, r, z])), wheel: wheelGeometry(r, 0.3, true) };
}

function buildLorry() {
    const s = new Shape(), from = [0, 1.7, 3.1], axles = [3.1, -2.6], r = 0.48, Y0 = 0.55, Y1 = 2.75;
    const cab = shell({ rc: 0.2, bow: 0.12, hw: v => 1.2 - 0.09 * smooth((v - 0.4) / 0.6), zf: v => 4.3 - 0.3 * smooth((v - 0.4) / 0.6), zr: () => 2.25, y: (z, v) => lerp(Y0, Y1, v) });
    const h = y => (y - Y0) / (Y1 - Y0);
    const wall = (part, p0, p1, y0, y1, hex, off, nu = 8, nv = 4) => s.both(part, nu, nv, (u, v) => cab.at(lerp(p0, p1, u), h(lerp(y0, y1, v)), off), hex, from);
    wall('paint', 0, 5, Y0, Y1, null, 0, 30, 6);
    cab.roof(s, 'paint', 0.12, 0.03, null, from);
    wall('glass', 0, 1.35, 1.6, 2.6, null, 0.01, 10);
    wall('glass', 2.05, 2.75, 1.65, 2.5, null, 0.01);
    wall('detail', 0, 0.8, 1.05, 1.4, BLACK, 0.012);
    wall('detail', 0, 2, Y0 - 0.02, 0.72, PLASTIC, 0.02, 12, 1);
    for (const a of [axles[0]]) s.both('detail', 14, 1, (u, v) => { const t = u * Math.PI, k = h(Math.max(Y0, r + v * 0.6 * Math.sin(t))); return cab.at(cab.side(a + v * 0.6 * Math.cos(t), k), k, 0.012); }, BLACK, from);
    s.box('detail', 2.46, 2.45, 6.2, 0, 2.2, -1.1, 0xe8eaec);                         // box body with dark frame
    for (const x of [-1, 1]) for (const z of [1.98, -4.18]) s.box('detail', 0.06, 2.5, 0.08, x * 1.225, 2.2, z, 0x8a9098);
    for (const y of [0.98, 3.42]) s.box('detail', 2.52, 0.08, 6.26, 0, y, -1.1, 0x8a9098);
    s.box('detail', 0.02, 2.3, 0.02, 0, 2.2, -4.21, SEAM);
    s.box('detail', 0.9, 0.24, 7.6, 0, 0.78, -0.4, BLACK);
    s.box('detail', 2.3, 0.14, 0.08, 0, 0.55, -4.1, PLASTIC);
    s.box('detail', 0.5, 0.45, 1.1, 0.9, 0.7, 0.9, 0x7d838b);                         // fuel tank
    for (const x of [-1, 1]) {
        s.box('detail', 0.14, 0.45, 0.08, x * 1.36, 2.05, 3.85, BLACK);
        s.box('detail', 0.3, 0.04, 0.04, x * 1.24, 2.26, 3.85, BLACK);
        const flip = f => x > 0 ? f : mirrorX(f);
        s.patch('head' + x, 6, 1, flip((u, v) => cab.at(lerp(0.75, 1.5, u), h(lerp(0.82, 1.0, v)), 0.016)), null, from);
        s.patch('tail' + x, 1, 1, (u, v) => [x * lerp(0.8, 1.1, u), lerp(0.6, 0.74, v), -4.2], null, from);
    }
    return { geo: s.build(), wheels: axles.flatMap(z => [-1, 1].map(x => [x * 1.04, r, z])), wheel: wheelGeometry(r, 0.3, true) };
}

const cache = {};
let detail;
function assemble(key, build, paint, mats) {
    const { geo, wheels, wheel } = cache[key] = cache[key] || build(), g = new THREE.Group();
    detail = detail || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
    for (const k in geo) {
        const lamp = /^(head|tail)/.exec(k);
        const m = new THREE.Mesh(geo[k], lamp ? mats[lamp[0] + 'light'] : k === 'paint' ? paint : k === 'glass' ? mats.carGlass : detail);
        if (lamp) m.position.copy(geo[k].userData.at);
        m.castShadow = !lamp;
        g.add(m);
    }
    g.userData.wheelRadius = wheels[0][1];
    g.userData.wheels = wheels.map(p => { const m = new THREE.Mesh(wheel, detail); m.position.set(...p); m.castShadow = true; g.add(m); return m; });
    return g;
}

window.BILVehicles = {
    kinds: Object.keys(CARS),
    car: (kind, paint, mats) => assemble(kind, () => buildCar(CARS[kind]), paint, mats),
    bus: mats => assemble('bus', buildBus, mats.carWhite, mats),
    lorry: (paint, mats) => assemble('lorry', buildLorry, paint, mats)
};
})();
