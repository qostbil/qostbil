// Lyceum pupil in the school uniform: navy zip bomber with striped rib collar and cuffs, white round logo on the chest, dark trousers.
// BILStudent.make(i, detail) -> THREE.Group, 1.75 m tall, feet at y=0, facing +Z.
// userData.legs/arms/knees are joints to rotate about X. Geometry is shared between pupils of one variant.
(function () {
'use strict';
const C = { jacket: 0x1f2a55, rib: 0x18203f, seam: 0x111831, trousers: 0x171b2b, stripe: 0xe9ecf2, zip: 0xb9bec8, shoe: 0x17171a, sole: 0x2b2b2f,
            bag: 0x343a46, bagTrim: 0x4d5565, white: 0xfbfbfb, pupil: 0x130d0a, frame: 0x15161a };
// The lyceum's bird from its logo (1000 x 1000 units, inside a circle of radius 500)
const BIRD = 'M144,641.39q-49.71,31.56-99.28,63,4.31,9.69,9.06,19.15,51-32.45,102.11-64.88c10.95-8.82.15-24.06-11.89-17.31m44.7,27.53Q127.4,707.86,66.08,746.78c3.46,6.08,7.06,12.1,10.73,18.05,68.54-43.58,121.51-77.24,123.36-78.52,10-7.94-.51-23-11.5-17.39M204.06,716q-56.15,35.65-112.29,71.36,6.11,8.7,12.54,17.11,55.4-35.29,111-70.6c11.46-8.9-.22-24.22-11.21-17.87m77.27-384.77q-140.4,89.16-280,177.92c.15,8.14.51,16.19,1,24.22Q147.74,441,293.23,348.55c10.95-8.86.11-24.1-11.9-17.32m56.21,44.93c9.93-7.92-.51-23-11.5-17.39-1.57,1-3.13,2-4.73,3Q163.18,462.18,5.08,562.58c.94,7.66,2.07,15.24,3.38,22.79,116.22-73.81,287.35-182.55,322.64-205,3.81-2.45,6.07-3.91,6.44-4.16m3.89,29.68Q177.78,509.78,14.17,613.78q2.56,10.94,5.57,21.7L352.63,423.71c11.43-8.9-.18-24.21-11.2-17.87m168,230.51c-118.34,75.16-236,149.95-354.14,225,5.23,5,10.54,9.92,16,14.7q175-111.22,350-222.38c11-8.83.18-24.07-11.89-17.29m44.74,27.5Q373.25,778.78,192.31,893.59q8.85,7,18.05,13.53c126.41-80.3,351.41-223.22,355.26-225.84,9.93-7.91-.5-23-11.49-17.43m15.35,47.08Q402.18,817.27,234.84,923.57c6.73,4.26,13.53,8.31,20.45,12.21Q418,832.34,580.76,728.83c11.39-8.89-.22-24.25-11.28-17.9m95.86-223.07a26.49,26.49,0,0,1-13.46-8.43c-8.37-10-5.93-22-1-33.33.77-1.71,1.53-3.46,2.3-5.17,15.53-35.74,29.24-70.42,37.14-110.5,4.4-22.17,4.84-45.77,10.15-67.39,8.8-35.74,24.34-67.21,51.62-84.14-17.68,58.39-13.86,104.74-13.17,152.8,1.75,36-.95,73.56-14.26,106-11.46,27.86-31.65,58-59.33,50.18m8.88-296.81a12.71,12.71,0,1,1,25,4.49,12.71,12.71,0,1,1-25-4.49m95.09,345.46c-.4-.44-.8-.88-1.24-1.32a110.92,110.92,0,0,0-63.88-33.88.93.93,0,0,1-.26,0,11.44,11.44,0,0,0-1.16-.26c103.72-98.53,15.17-219.2,77.92-344.21-59.73-14.73-99.31-18.13-122.19-5.73-54.35,30.93-69.7,81.36-79.45,133.73-8,40.44-25.39,43-41.14,44.05A148.79,148.79,0,0,0,533,297v-.18a111.18,111.18,0,0,0-156.71-78.15A127.2,127.2,0,0,0,355,229.45Q179.25,340,3.62,450.56c-.83,8.78-1.49,17.64-1.9,26.54L244,325.54c25.25-12.8,48.86-14.69,68.94-9.3,43.65,11.82,70.58,58.28,60.79,102.4C369.29,439,357,458.79,335,474.51,233.64,538,131.27,602.07,29.3,665.93q2.63,7.38,5.46,14.73l71.92-45c105.38-53.53,182.69,83.33,91,149Q161.57,807.25,125.27,830q5,5.7,10.15,11.24Q303.75,735.92,472.13,630.67c45.51-23.13,85.78-10.73,109.47,16.11a89.31,89.31,0,0,1,18.84,34.46c9.42,32.75.22,71.52-37.29,98.36-91.52,57.29-183.89,115.08-276,172.74q15.28,7.21,31.1,13.42c146-88.18,292.59-176.32,436.54-264.68,51-31.69,61.26-114.83,14.52-164.57';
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

const BLANK = [0.985, 0.985];                                                   // white corner of the logo texture
function logoTexture() {
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = cv.height = 256;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.scale(0.245, 0.245);                                                      // a thin white rim stays around the bird
    g.translate(-500, -500);
    g.fillStyle = '#1f2a55';
    g.fill(new Path2D(BIRD));
    const t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
}

// Collects coloured parts into one geometry
class Builder {
    constructor(q) { this.q = q; this.pos = []; this.nor = []; this.col = []; this.uv = []; }
    n(full, min) { return Math.max(min || 3, Math.round(full * this.q)); }
    add(geo, hex, mat, uv) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        if (mat) g.applyMatrix4(mat);
        const c = new THREE.Color(hex).convertSRGBToLinear(), p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
            this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
            this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
            this.col.push(c.r, c.g, c.b);
            this.uv.push(...(uv ? uv(p.getX(i), p.getY(i)) : BLANK));
        }
    }
    // Grid surface from f(u, v) -> [x, y, z]; wrap joins u=0 and u=1 so the seam shades smoothly
    grid(nu, nv, f, hex, wrap, uv) {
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
        this.add(g, hex, null, uv);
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
        g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
        return g;
    }
}

// ---- Torso ----
const TORSO = [[0.858, 0.160, 0.118], [0.902, 0.162, 0.118], [0.918, 0.177, 0.127], [1.00, 0.181, 0.126], [1.10, 0.178, 0.119], [1.20, 0.184, 0.119], [1.31, 0.197, 0.117], [1.375, 0.200, 0.103], [1.41, 0.178, 0.089], [1.445, 0.112, 0.074], [1.458, 0.078, 0.066]];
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
    b.loft(TORSO, C.jacket, { nu: 36, nv: 34, p: TP });
    b.loft([[0.855, 0.162, 0.120], [0.902, 0.164, 0.120]], C.rib, { nu: 36, nv: 2, p: TP });                     // waistband
    b.loft([[0.790, 0.040, 0.045], [0.825, 0.100, 0.066], [0.850, 0.148, 0.086], [0.875, 0.152, 0.104]], C.trousers, { nu: 24, nv: 5, p: TP });
    // Zip with its pull tab, slanted pocket openings
    patch(0.858, 1.440, () => -0.007, () => 0.007, 0.004, C.seam, 2, 30);
    patch(0.858, 1.440, () => -0.0022, () => 0.0022, 0.006, C.zip, 1, 30);
    b.ball(0, 1.432, torsoZ(0, 1.432) + 0.009, 0.0055, 0.007, 0.004, C.zip, 10);
    b.ball(0, 1.413, torsoZ(0, 1.413) + 0.010, 0.0038, 0.013, 0.002, C.zip, 10);
    for (const s of [-1, 1]) patch(0.945, 1.055, y => s * (0.140 - (y - 0.945) * 0.36), y => s * (0.146 - (y - 0.945) * 0.36), 0.003, C.seam, 1, 8);
    // Logo on the wearer's left
    const LX = 0.076, LY = 1.292, LR = 0.030;
    b.grid(b.n(36, 14), b.n(6, 2), (u, v) => {
        const a = u * Math.PI * 2, x = LX + Math.cos(a) * LR * (v || 0.001), y = LY + Math.sin(a) * LR * (v || 0.001);
        return [x, y, torsoZ(x, y) + 0.004];
    }, 0xffffff, true, (x, y) => [0.5 + (x - LX) / LR * 0.5, 0.5 + (y - LY) / LR * 0.5]);
    // Neck, then the rib collar with two white stripes, open at the front
    b.loft([[1.42, 0.054, 0.054, -0.002], [1.49, 0.050, 0.052, -0.002], [1.56, 0.051, 0.056, -0.004]], look.skin, { nu: 20, nv: 5 });
    [[0, 0.34, C.rib], [0.34, 0.48, C.stripe], [0.48, 0.64, C.rib], [0.64, 0.78, C.stripe], [0.78, 1, C.rib]].forEach(([v0, v1, hex]) => b.grid(b.n(36, 14), 2, (u, w) => {
        const v = lerp(v0, v1, w), a = lerp(0.10, Math.PI * 2 - 0.10, u), front = Math.pow(Math.max(0, Math.cos(a)), 3);
        const y = lerp(1.446 - 0.012 * front, 1.507 - 0.018 * front, v), k = lerp(1.12, 0.93, v);
        return [Math.sin(a) * (0.068 * k + 0.010 * front * v), y, Math.cos(a) * (0.070 * k + 0.004 * front)];
    }, hex));
    if (look.bag) {
        b.loft([[0.98, 0.120, 0.050, -0.165], [1.00, 0.140, 0.064, -0.170], [1.18, 0.140, 0.066, -0.172], [1.34, 0.128, 0.056, -0.162], [1.41, 0.085, 0.034, -0.140]], C.bag, { nu: 24, nv: 14, p: 4 });
        b.loft([[1.01, 0.095, 0.022, -0.232], [1.12, 0.098, 0.024, -0.235], [1.17, 0.085, 0.014, -0.228]], C.bagTrim, { nu: 16, nv: 6, p: 4 });
        for (const s of [-1, 1]) {
            const pts = [[0.100, 1.385, -0.135], [0.112, 1.432, -0.05], [0.120, 1.418, 0.03]].map(p => [s * p[0], p[1], p[2]]);
            for (const y of [1.38, 1.30, 1.20, 1.12]) pts.push([s * lerp(0.130, 0.148, (1.38 - y) / 0.26), y, torsoZ(lerp(0.130, 0.148, (1.38 - y) / 0.26), y) + 0.004]);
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
    for (const [k, to] of [['position', this.pos], ['normal', this.nor], ['color', this.col], ['uv', this.uv]]) for (const v of g.attributes[k].array) to.push(v);
};

// ---- Limbs ---- (origin at the joint, hanging down)
function buildUpperArm(q) {
    const b = new Builder(q);
    b.loft([[-0.285, 0.046, 0.047], [-0.12, 0.052, 0.055], [-0.03, 0.054, 0.062], [0.012, 0.045, 0.054], [0.034, 0.028, 0.038], [0.044, 0.010, 0.014]], C.jacket, { nu: 18, nv: 10 });
    return b.build();
}
function buildForearm(q, look, s) {
    const b = new Builder(q);
    b.loft([[-0.200, 0.036, 0.038], [-0.185, 0.044, 0.046], [-0.10, 0.045, 0.047], [0.0, 0.046, 0.047], [0.03, 0.030, 0.030]], C.jacket, { nu: 18, nv: 10 });
    const cuff = (y0, y1, hex, g) => b.loft([[y0, 0.0325 + g, 0.0350 + g], [y1, 0.0345 + g, 0.0370 + g]], hex, { nu: 18, nv: 1 });
    cuff(-0.245, -0.195, C.rib, 0);
    cuff(-0.234, -0.227, C.stripe, 0.0012);
    cuff(-0.219, -0.212, C.stripe, 0.0012);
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
    b.loft([[-0.43, 0.058, 0.062], [-0.22, 0.071, 0.078], [-0.08, 0.079, 0.088], [-0.055, 0.078, 0.082]], C.trousers, { nu: 20, nv: 9 });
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
    material = material || new THREE.MeshStandardMaterial({ map: logoTexture(), vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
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
