// Lyceum pupil: navy suit, white shirt, red tie (uniform as in images/gallery/olympiad-winners.jpg).
// BILStudent.make(i, detail) -> THREE.Group, 1.75 m tall, feet at y=0, facing +Z.
// userData.legs/arms/knees are joints to rotate about X. Geometry is shared between pupils of one variant.
(function () {
'use strict';
const C = { suit: 0x1f2f52, lapel: 0x283b64, seam: 0x121d36, trousers: 0x1a2747, shirt: 0xf4f6fa, collar: 0xffffff, tie: 0xc4202c, knot: 0xa51823,
            shoe: 0x17171a, sole: 0x2b2b2f, button: 0x0d1428, bag: 0x343a46, bagTrim: 0x4d5565, white: 0xfbfbfb, pupil: 0x130d0a, frame: 0x15161a };
// Look of each pupil: skin, hair colour, fringe height, sweep (side the fringe goes to), eyes, glasses, backpack
const LOOKS = [
    { skin: 0xe3b48f, lip: 0xb9705f, hair: 0x1b1614, top: 0.020, sweep: 1, iris: 0x3b2417, bag: true },
    { skin: 0xd6a27b, lip: 0xa8604f, hair: 0x14110f, top: 0.014, sweep: -1, iris: 0x2e1c12, glasses: true },
    { skin: 0xebc3a2, lip: 0xc07a69, hair: 0x5b4029, top: 0.022, sweep: -1, iris: 0x4f6b72, bag: true },
    { skin: 0xcb9670, lip: 0x9c5847, hair: 0x100e0d, top: 0.005, sweep: 1, iris: 0x2e1c12 },
    { skin: 0xe6ba96, lip: 0xba7362, hair: 0x2a1d15, top: 0.017, sweep: 1, iris: 0x3b2417, glasses: true, bag: true },
    { skin: 0xdcaa84, lip: 0xae6756, hair: 0x181412, top: 0.016, sweep: -1, iris: 0x2e1c12, bag: true }
];

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// Rings: [y, rx, rz, cz]. Monotone-ish smooth interpolation by y.
function ringAt(rings, y) {
    let i = 0;
    while (i < rings.length - 2 && (rings[i + 1][0] - y) * (rings[1][0] - rings[0][0]) < 0) i++;
    const p0 = rings[Math.max(0, i - 1)], p1 = rings[i], p2 = rings[i + 1], p3 = rings[Math.min(rings.length - 1, i + 2)];
    const t = Math.max(0, Math.min(1, (y - p1[0]) / (p2[0] - p1[0])));
    return [1, 2, 3].map(k => {
        const a = p0[k] || 0, b = p1[k] || 0, c = p2[k] || 0, d = p3[k] || 0;
        const v = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        return Math.max(Math.min(b, c) - 0.004, Math.min(Math.max(b, c) + 0.004, v));
    });
}

// Collects coloured parts into one geometry
class Builder {
    constructor(q) { this.q = q; this.pos = []; this.nor = []; this.col = []; }
    n(full, min) { return Math.max(min || 3, Math.round(full * this.q)); }
    add(geo, hex, mat) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        if (mat) g.applyMatrix4(mat);
        const c = new THREE.Color(hex).convertSRGBToLinear(), p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
            this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
            this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
            this.col.push(c.r, c.g, c.b);
        }
    }
    // Grid surface from f(u, v) -> [x, y, z]; wrap joins u=0 and u=1 so the seam shades smoothly
    grid(nu, nv, f, hex, wrap) {
        const pos = [], idx = [], row = wrap ? nu : nu + 1;
        for (let j = 0; j <= nv; j++) for (let i = 0; i < row; i++) pos.push(...f(i / nu, j / nv));
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
            const a = j * row + i, b = j * row + (i + 1) % row, c = a + row, d = b + row;
            idx.push(a, b, d, a, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        this.add(g, hex);
    }
    // Tube of super-ellipse rings, bottom to top, with flat ends
    loft(rings, hex, o) {
        o = Object.assign({ nu: 24, nv: 14, p: 2 }, o);
        const nv = this.n(o.nv, rings.length - 1), y0 = rings[0][0], y1 = rings[rings.length - 1][0];
        const nu = this.n(o.nu, 8), at = (u, y, k) => {
            const [rx, rz, cz] = ringAt(rings, y), a = u * Math.PI * 2;
            return [k * rx * spow(Math.sin(a), 2 / o.p), y, cz + k * rz * spow(Math.cos(a), 2 / o.p)];
        };
        this.grid(nu, nv, (u, v) => at(u, lerp(y0, y1, v), 1), hex, true);
        this.grid(nu, 1, (u, v) => at(u, y0, v || 0.001), hex, true);
        this.grid(nu, 1, (u, v) => at(u, y1, 1 - v || 0.001), hex, true);
    }
    ball(x, y, z, rx, ry, rz, hex, seg) {
        const s = this.n(seg || 14, 6), m = new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z);
        this.add(new THREE.SphereGeometry(1, s, Math.max(4, Math.round(s * 0.7))), hex, m);
    }
    tube(pts, r, hex, closed) {
        const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!closed);
        this.add(new THREE.TubeGeometry(curve, this.n(pts.length * 5, pts.length), r, this.n(8, 4), !!closed), hex);
    }
    build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        return g;
    }
}

// ---- Torso ----
const TORSO = [[0.80, 0.182, 0.136], [0.90, 0.176, 0.126], [1.06, 0.160, 0.106], [1.20, 0.178, 0.117], [1.31, 0.196, 0.116], [1.375, 0.200, 0.102], [1.41, 0.178, 0.088], [1.445, 0.112, 0.073], [1.475, 0.066, 0.060]];
const TP = 2.5;
function torsoZ(x, y) {
    const [rx, rz, cz] = ringAt(TORSO, y);
    return cz + rz * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / rx), TP)), 1 / TP);
}
function buildTorso(q, look) {
    const b = new Builder(q);
    // Strip lying on the chest between x = l(y) and x = r(y)
    const patch = (y0, y1, l, r, off, hex, nu, nv) => b.grid(b.n(nu || 6, 2), b.n(nv || 16, 3), (u, v) => {
        const y = lerp(y0, y1, v), x = lerp(l(y), r(y), u);
        return [x, y, torsoZ(x, y) + off];
    }, hex);
    b.loft(TORSO, C.suit, { nu: 36, nv: 26, p: TP });
    const V0 = 1.13, V1 = 1.476, vee = y => 0.060 * Math.pow(Math.max(0, (y - V0) / (V1 - V0)), 0.85);
    patch(V0, V1, y => -vee(y), vee, 0.003, C.shirt, 8);
    const lap = y => { const t = (y - V0) / (V1 - V0); return t < 0.68 ? 0.006 + 0.052 * smooth(t / 0.68) : t < 0.72 ? 0.026 : 0.034 * (1 - (t - 0.72) * 1.2); };
    for (const s of [-1, 1]) {
        patch(V0 - 0.01, 1.452, y => s * vee(y), y => s * (vee(y) + lap(y)), 0.008, C.lapel, 5, 44);
        patch(V0 - 0.01, 1.452, y => s * (vee(y) + lap(y)), y => s * (vee(y) + lap(y) + 0.003), 0.006, C.seam, 1, 44);
        patch(0.925, 0.96, () => s * 0.075, () => s * 0.142, 0.006, C.lapel, 6, 2);       // pocket flaps
        patch(0.957, 0.962, () => s * 0.073, () => s * 0.144, 0.008, C.seam, 6, 1);
        // shirt collar wings
        b.grid(2, 2, (u, v) => {
            const x = s * lerp(0.003 + 0.036 * v, 0.056 + 0.008 * v, u), y = lerp(1.500, 1.428 + 0.026 * u, v);
            return [x, y, lerp(0.060 * Math.sqrt(1 - 0.8 * u * u) + 0.003, torsoZ(x, y) + 0.016, v)];
        }, C.collar);
    }
    patch(0.80, V0, () => -0.002, () => 0.002, 0.003, C.seam, 1);
    for (const y of [1.105, 1.01]) b.ball(0.010, y, torsoZ(0, y) + 0.004, 0.008, 0.008, 0.004, C.button, 10);
    patch(1.268, 1.284, () => 0.092, () => 0.148, 0.004, C.lapel, 5, 1);                   // breast pocket
    // Tie
    const tw = y => 0.011 + 0.015 * smooth((1.44 - y) / 0.3);
    patch(V0 - 0.002, 1.44, y => -Math.min(tw(y), vee(y) + 0.004), y => Math.min(tw(y), vee(y) + 0.004), 0.007, C.tie, 4);
    b.loft([[1.432, 0.012, 0.009, 0.080], [1.474, 0.020, 0.011, 0.066]], C.knot, { nu: 12, nv: 2, p: 4 });
    // Neck and collar band
    b.loft([[1.42, 0.054, 0.054, -0.002], [1.49, 0.050, 0.052, -0.002], [1.56, 0.051, 0.056, -0.004]], look.skin, { nu: 20, nv: 5 });
    b.loft([[1.44, 0.064, 0.062], [1.48, 0.058, 0.061], [1.502, 0.054, 0.057, -0.003]], C.collar, { nu: 24, nv: 4 });
    if (look.bag) {
        b.loft([[0.98, 0.120, 0.050, -0.165], [1.00, 0.140, 0.064, -0.170], [1.18, 0.140, 0.066, -0.172], [1.34, 0.128, 0.056, -0.162], [1.41, 0.085, 0.034, -0.140]], C.bag, { nu: 24, nv: 14, p: 4 });
        b.loft([[1.01, 0.095, 0.022, -0.232], [1.12, 0.098, 0.024, -0.235], [1.17, 0.085, 0.014, -0.228]], C.bagTrim, { nu: 16, nv: 6, p: 4 });
        for (const s of [-1, 1]) {
            const pts = [[0.095, 1.385, -0.135], [0.100, 1.432, -0.05], [0.104, 1.425, 0.03]].map(p => [s * p[0], p[1], p[2]]);
            for (const y of [1.38, 1.30, 1.20, 1.12]) pts.push([s * lerp(0.112, 0.140, (1.38 - y) / 0.26), y, torsoZ(0.125, y) + 0.004]);
            pts.push([s * 0.176, 1.07, 0.01], [s * 0.135, 1.03, -0.12]);
            // flat strap: a tube squashed along the outward direction
            const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
            b.grid(b.n(8, 4), b.n(40, 14), (u, v) => {
                const p = curve.getPoint(v), t = curve.getTangent(v), out = new THREE.Vector3(p.x * 0.35, 0, p.z).add(new THREE.Vector3(0, p.y > 1.4 ? 0.2 : 0, 0));
                out.addScaledVector(t, -out.dot(t)).normalize();
                const side = new THREE.Vector3().crossVectors(t, out), a = u * Math.PI * 2;
                p.addScaledVector(side, Math.cos(a) * 0.019).addScaledVector(out, Math.sin(a) * 0.006);
                return [p.x, p.y, p.z];
            }, C.bagTrim, true);
        }
    }
    buildHead(b, look);
    return b.build();
}

// ---- Head ---- (local origin at the middle of the skull)
const HY = 1.621, HX = 0.080, HH = 0.122, HZ = 0.098;
const jaw = y => y < 0 ? 1 - 0.34 * Math.pow(-y / HH, 1.5) : 1;                 // narrower towards the chin
const SP = 2.5, prof = y => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / HH, SP)), 1 / SP);  // skull profile, fuller than an ellipse
const headZ = (x, y) => HZ * Math.sqrt(Math.max(0, prof(y) ** 2 - Math.pow(x / (HX * jaw(y)), 2))) + 0.014 * smooth(-y / HH);
function headPoint(az, el, grow) {                                              // az 0 = front, el from the crown (0) to the chin (PI)
    const y = spow(Math.cos(el), 2 / SP) * HH, r = Math.pow(Math.sin(el), 2 / SP), g = grow || 0;
    return [Math.sin(az) * r * (HX * jaw(y) + g), y + Math.cos(el) * g, Math.cos(az) * r * (HZ + g) + 0.014 * smooth(-y / HH) * Math.max(0, Math.cos(az)) * Math.min(1, r * 2)];
}
function buildHead(b, look) {
    const head = new Builder(b.q), S = [-1, 1];
    head.grid(head.n(36, 14), head.n(26, 10), (u, v) => headPoint(u * Math.PI * 2, 0.001 + v * (Math.PI - 0.002)), look.skin, true);
    const on = (x, y, off) => [x, y, headZ(x, y) + off];
    // Nose: bridge widening to the tip
    head.grid(head.n(8, 4), head.n(8, 4), (u, v) => {
        const y = lerp(0.012, -0.040, v), w = lerp(0.006, 0.0135, smooth(v * 1.1)), x = lerp(-w, w, u), h = 0.018 * Math.pow(Math.min(1, v * 1.15), 1.3) * (v > 0.9 ? 0.45 : 1);
        return [x, y, headZ(x, y) - 0.002 + (h + 0.003) * Math.pow(Math.sin(Math.PI * lerp(0.08, 0.92, u)), 0.8)];
    }, look.skin);
    for (const s of S) {
        const ex = s * 0.0305, ey = 0.004, ez = headZ(ex, ey);
        head.ball(ex, ey, ez - 0.0035, 0.0142, 0.0078, 0.0060, C.white, 18);
        head.ball(ex - s * 0.0005, ey, ez - 0.0002, 0.0062, 0.0066, 0.0034, look.iris, 14);
        head.ball(ex - s * 0.0005, ey, ez + 0.0016, 0.0034, 0.0036, 0.0022, C.pupil, 10);
        head.ball(ex + 0.0018, ey + 0.0022, ez + 0.0034, 0.0012, 0.0012, 0.0008, 0xffffff, 6);
        head.tube([[-1, -0.001], [-0.45, 0.0065], [0.3, 0.0075], [1, 0.0015]].map(([k, dy]) => on(ex + s * k * 0.0145, ey + dy, 0.0018)), 0.0017, look.hair); // upper lid
        head.tube([[-0.95, 0.0200], [-0.1, 0.0208], [0.6, 0.0205], [1.1, 0.0165]].map(([k, dy]) => on(ex + s * k * 0.0165, ey + dy, 0.0008)), 0.0027, look.hair);  // brow
        head.ball(s * (HX + 0.003), -0.006, -0.006, 0.0085, 0.023, 0.0145, look.skin, 14);   // ear
        if (look.glasses) {
            const ring = [];
            for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ring.push([ex + 0.0225 * spow(Math.cos(a), 0.7), ey - 0.002 + 0.0165 * spow(Math.sin(a), 0.7), ez + 0.011 - Math.abs(Math.cos(a)) * 0.002]); }
            head.tube(ring, 0.0015, C.frame, true);
            head.tube([[s * 0.0535, 0.006, ez + 0.009], [s * 0.083, 0.008, 0.040], [s * 0.088, 0.010, -0.010]], 0.0015, C.frame);
        }
    }
    if (look.glasses) head.tube([[-0.0085, 0.006, headZ(0, 0.006) + 0.009], [0, 0.0085, headZ(0, 0.006) + 0.012], [0.0085, 0.006, headZ(0, 0.006) + 0.009]], 0.0015, C.frame);
    // Friendly closed-mouth smile
    head.tube([[-0.022, -0.0610], [-0.011, -0.0652], [0, -0.0664], [0.011, -0.0652], [0.022, -0.0610]].map(([x, y]) => on(x, y, 0.0002)), 0.0026, look.lip);
    // Hair: a shell from the crown down to the hairline, short at the back and sides, fringe swept to one side
    const line = az => {                                                        // hairline height
        const a = Math.abs(az);
        return a < 0.75 ? 0.066 - 0.012 * (az * look.sweep) : a < 1.25 ? lerp(0.060, -0.004, smooth((a - 0.75) / 0.5)) : a < 1.55 ? -0.010 : a < 1.95 ? lerp(-0.010, 0.026, smooth((a - 1.5) / 0.15)) * (a < 1.8 ? 1 : 1 - smooth((a - 1.8) / 0.15)) : lerp(0, -0.058, smooth((a - 1.95) / 0.6));
    };
    head.grid(head.n(96, 26), head.n(20, 7), (u, v) => {
        const az = u * Math.PI * 2 - Math.PI, front = Math.max(0, Math.cos(az)), end = Math.acos(spow(line(az) / HH, SP / 2));
        const up = Math.pow(Math.cos(v * Math.PI / 2), 0.55);                   // thick on top, thin at the edge
        const strands = 0.0022 * Math.sin(az * 17 + v * 7 * look.sweep) + 0.0014 * Math.sin(az * 31 - v * 9);
        const top = look.top * (0.75 + 0.55 * front + 0.25 * Math.sin(az) * look.sweep * front);
        const grow = 0.0035 + (0.007 + top) * up * (v < 0.02 ? 0.9 : 1) + strands * Math.min(1, v * 5) * Math.min(1, (1.02 - v) * 6 + 0.25);
        const p = headPoint(az, 0.001 + v * end, grow);
        p[2] += 0.010 * front * up * Math.sin(v * Math.PI);                     // fringe leans forward
        return p;
    }, look.hair, true);
    const g = head.build();
    b.add2(g, 0, HY, 0.012);
}
Builder.prototype.add2 = function (g, x, y, z) {                                // append an already coloured geometry
    g.translate(x, y, z);
    for (const [k, to] of [['position', this.pos], ['normal', this.nor], ['color', this.col]]) for (const v of g.attributes[k].array) to.push(v);
};

// ---- Limbs ---- (origin at the joint, hanging down)
function buildUpperArm(q) {
    const b = new Builder(q);
    b.loft([[-0.285, 0.046, 0.047], [-0.12, 0.052, 0.055], [-0.03, 0.054, 0.062], [0.012, 0.045, 0.054], [0.034, 0.028, 0.038], [0.044, 0.010, 0.014]], C.suit, { nu: 18, nv: 10 });
    return b.build();
}
function buildForearm(q, look, s) {
    const b = new Builder(q);
    b.loft([[-0.225, 0.037, 0.039], [-0.10, 0.042, 0.044], [0.0, 0.046, 0.047], [0.03, 0.030, 0.030]], C.suit, { nu: 18, nv: 8 });
    b.loft([[-0.240, 0.031, 0.034], [-0.215, 0.031, 0.034]], C.shirt, { nu: 16, nv: 2 });
    for (let i = 0; i < 2; i++) b.ball(s * 0.030, -0.205 + i * 0.016, -0.026, 0.005, 0.005, 0.005, C.button, 6);
    b.loft([[-0.330, 0.013, 0.038, 0.002], [-0.300, 0.016, 0.041], [-0.262, 0.017, 0.033], [-0.235, 0.020, 0.025]], look.skin, { nu: 16, nv: 6, p: 2.6 });
    for (let i = 0; i < 4; i++) {                                               // relaxed, slightly curled fingers
        const z = 0.031 - i * 0.0195, L = [0.062, 0.070, 0.066, 0.052][i];
        b.tube([[0, -0.322, z], [-s * 0.003, -0.322 - L * 0.5, z], [-s * 0.015, -0.322 - L, z - 0.002]], 0.0088, look.skin);
        b.ball(-s * 0.015, -0.322 - L, z - 0.002, 0.0088, 0.0088, 0.0088, look.skin, 8);
    }
    b.tube([[0, -0.262, 0.024], [-s * 0.006, -0.292, 0.047], [-s * 0.012, -0.325, 0.053]], 0.0095, look.skin);
    b.ball(-s * 0.012, -0.325, 0.053, 0.0095, 0.0095, 0.0095, look.skin, 8);
    return b.build();
}
function buildThigh(q) {
    const b = new Builder(q);
    b.loft([[-0.43, 0.058, 0.062], [-0.22, 0.071, 0.078], [-0.03, 0.080, 0.090], [0.04, 0.066, 0.076]], C.trousers, { nu: 20, nv: 9 });
    return b.build();
}
function buildShin(q) {
    const b = new Builder(q);
    b.loft([[-0.445, 0.052, 0.058], [-0.40, 0.050, 0.055], [-0.18, 0.055, 0.061], [0.0, 0.058, 0.062], [0.03, 0.045, 0.048]], C.trousers, { nu: 20, nv: 9 });
    b.loft([[-0.485, 0.043, 0.132, 0.045], [-0.470, 0.045, 0.135, 0.045]], C.sole, { nu: 22, nv: 1, p: 2.4 });
    b.loft([[-0.470, 0.043, 0.130, 0.044], [-0.448, 0.043, 0.122, 0.040], [-0.425, 0.040, 0.085, 0.018], [-0.395, 0.036, 0.050, 0.0]], C.shoe, { nu: 22, nv: 8, p: 2.3 });
    return b.build();
}

let material;
const cache = {};
function parts(k, q) {
    const key = k + ':' + q, look = LOOKS[k];
    return cache[key] || (cache[key] = {
        torso: buildTorso(q, look), upper: buildUpperArm(q), fore: [-1, 1].map(s => buildForearm(q, look, s)), thigh: buildThigh(q), shin: buildShin(q)
    });
}

function make(i, detail) {
    const g = parts(i % LOOKS.length, detail || 1), root = new THREE.Group();
    material = material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
    const mesh = (geo, parent) => { const m = new THREE.Mesh(geo, material); m.castShadow = true; parent.add(m); return m; };
    const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
    mesh(g.torso, root);
    const u = root.userData;
    u.legs = []; u.knees = []; u.arms = []; u.elbows = [];
    [-1, 1].forEach((s, k) => {
        const hip = joint(root, s * 0.078, 0.905, 0), knee = joint(hip, 0, -0.42, 0);
        mesh(g.thigh, hip); mesh(g.shin, knee);
        const shoulder = joint(root, s * 0.176, 1.358, -0.004), elbow = joint(shoulder, 0, -0.275, 0);
        shoulder.rotation.z = s * 0.11;
        elbow.rotation.set(-0.22, 0, -s * 0.06);
        mesh(g.upper, shoulder); mesh(g.fore[k], elbow);
        u.legs.push(hip); u.knees.push(knee); u.arms.push(shoulder); u.elbows.push(elbow);
    });
    return root;
}

window.BILStudent = { make, count: LOOKS.length };
})();
