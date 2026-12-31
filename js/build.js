// How the school is built (build.html): a time line from the drawing to today. Everything on the stage is a function of one number,
// B = 0 .. 8 (one unit = one stage, as in STAGES of tools/build_pages.py), so the visitor can pull the time both ways.
// The stages are a typical course of construction, not a record of this one: no source tells how and when the school was built.
// The finished school is the model of js/campus.js itself. Metres, axes as there.
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const part = (B, a, b) => clamp((B - a) / (b - a));
const luck = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DATE = new Date(Date.UTC(2026, 5, 10, 18 - 5));            // as on the journey page: a summer evening
const V = (...p) => new THREE.Vector3(...p);

const SECONDS = [6, 12, 14, 13, 14, 13, 9, 9];                  // how long each stage plays
const SHOW = [.75, .6, .8, .55, .42, .6, .5, .42, 0];           // where a stage opens when its name is pressed
const CAMERA = [                                                 // [eye, looks at] at the middle of each stage
    [[-82, 44, 50], [-44, 0, -6]], [[-82, 26, 44], [-46, -1, -4]], [[-70, 25, 32], [-42, 0, -6]], [[6, 26, 50], [-34, 6, -6]],
    [[-86, 20, 42], [-40, 6, -4]], [[-72, 44, 38], [-40, 1, -8]], [[-92, 40, 66], [-24, 0, 0]], [[-43.5, 6, 28], [-46.5, 3.5, 3]], [[-78, 26, 66], [-26, 5, 0]]
];

let S, H, scene, time = 0;                                       // stage() and site() of js/campus.js

// ---------------------------------------------------------------- small tools
const linear = hex => new THREE.Color(hex).convertSRGBToLinear();
let paint;                                                       // one material for all machines and people, the colours are in the geometry
function kit(list) {                                             // [geometry, colour, x, y, z, rx, ry, rz] joined into one mesh
    const pos = [], nor = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach(([geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
        const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), V(1, 1, 1))), c = linear(hex);
        for (const v of g.attributes.position.array) pos.push(v);
        for (const v of g.attributes.normal.array) nor.push(v);
        for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    paint = paint || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1 });
    const mesh = new THREE.Mesh(g, paint);
    mesh.castShadow = true;
    return mesh;
}
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (r, h, n = 14, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n), ball = r => new THREE.SphereGeometry(r, 12, 9);
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
const wheels = (r, w, at) => at.map(([x, z]) => [cy(r, w, 18), 0x1c1d20, x, r, z, 0, 0, Math.PI / 2]);

function canvasTexture(w, h, draw, repeat = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}
// a copy of a material that is cut by planes; clone() leaves the shader patches of js/surfaces.js behind
function cutCopy(m, planes) {
    const c = m.clone();
    if (m.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.extensions = m.extensions; }
    c.clippingPlanes = planes; c.clipShadows = true;
    return c;
}

// ---------------------------------------------------------------- many equal parts that arrive one after another
const UNIT = new THREE.BoxGeometry(1, 1, 1);
// items = [x, y, z, sx, sy, sz, rx, ry, rz, colour] in the order of the work; in/out = [from, to] in B; the last `tail` parts are still on their way
class Crew {
    constructor(mat, items, { from, out, drop = [0, 1, 0], tail = 6, geo = UNIT, shadow = true }) {
        this.n = items.length; this.from = from; this.out = out; this.drop = drop; this.tail = tail; this.last = 0; this.items = items;
        const mesh = this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, this.n)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
        items.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, hex], i) => {
            mesh.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), V(sx, sy, sz)));
            mesh.setColorAt(i, hex != null ? linear(hex) : new THREE.Color(1, 1, 1));      // always: three r128 fails when meshes with and without colours share a material
        });
        mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false;
        mesh.castShadow = mesh.receiveShadow = shadow;
        scene.add(mesh);
    }
    off(i, n) { return (1 - ease((n - i) / this.tail)); }
    set(B) {
        const p = part(B, ...this.from) * (this.out ? 1 - part(B, ...this.out) : 1), n = p * (this.n + this.tail);
        this.now = n; this.mesh.count = Math.min(this.n, Math.ceil(n)); this.mesh.visible = this.mesh.count > 0;
        if (n === this.last) return;
        const a = this.mesh.instanceMatrix.array, lo = Math.max(0, Math.floor(Math.min(n, this.last) - this.tail)), hi = Math.min(this.n, Math.ceil(Math.max(n, this.last)));
        for (let i = lo; i < hi; i++) { const k = this.off(i, n), it = this.items[i]; for (let j = 0; j < 3; j++) a[i * 16 + 12 + j] = it[j] + this.drop[j] * k; }
        this.mesh.instanceMatrix.needsUpdate = true;
        this.last = n;
    }
    get busy() { return this.now > 0 && this.now < this.n + this.tail; }
    head(out) {                                                  // the part that is being put in its place
        const i = clamp(Math.floor(this.now - this.tail * .5), 0, this.n - 1), k = this.off(i, this.now), it = this.items[i];
        return out.set(it[0] + this.drop[0] * k, it[1] + this.drop[1] * k + it[4] / 2, it[2] + this.drop[2] * k);
    }
}

// specks in the air: every one starts at the emitter again and again; v = [across, up], g = fall
const dot = soft => canvasTexture(32, 32, x => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(soft ? 0 : .5, 'rgba(255,255,255,' + (soft ? .8 : 1) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }, false);
class Specks {
    constructor(n, { color = 0xffffff, size, life, v, g, spread = [.5, .2, .5], opacity = 1, glow = false, tints }) {
        Object.assign(this, { n: BIL_PHONE ? n >> 1 : n, life, v, g, spread });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
        if (tints) geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: this.n }, (_, i) => linear(tints[i % tints.length]).toArray()).flat(), 3));
        this.o = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dot(!glow && !tints), transparent: true, opacity, depthWrite: false, vertexColors: !!tints, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: !glow }));
        this.o.frustumCulled = false; this.o.visible = false;
        scene.add(this.o);
    }
    set(on, at) {
        this.o.visible = on && !calm;
        if (!this.o.visible) return;
        const p = this.o.geometry.attributes.position, a = p.array;
        for (let i = 0; i < this.n; i++) {
            const run = time / this.life + luck(i), t = (run % 1) * this.life, r = i * 7 + Math.floor(run) % 97 * 13, dir = luck(r) * 6.283, v = this.v[0] * (.3 + .7 * luck(r + .2));
            a[i * 3] = at.x + (luck(r + .4) - .5) * 2 * this.spread[0] + Math.cos(dir) * v * t;
            a[i * 3 + 1] = Math.max(at.y - 30, at.y + (luck(r + .6) - .5) * 2 * this.spread[1] + this.v[1] * (.4 + .6 * luck(r + .8)) * t - this.g * t * t / 2);
            a[i * 3 + 2] = at.z + (luck(r + .5) - .5) * 2 * this.spread[2] + Math.sin(dir) * v * t;
        }
        p.needsUpdate = true;
    }
}

// ---------------------------------------------------------------- machines (they look along +Z) and people
const YELLOW = 0xe8a21c, DARK = 0x24272d, GLASS = 0x35506a;
function dozer() {
    const g = kit([[bx(2.1, 1.1, 3.6), YELLOW, 0, 1.25, -.2], [bx(1.7, 1.3, 1.5), YELLOW, 0, 2.4, -.8], [bx(1.72, .75, 1.3), GLASS, 0, 2.5, -.78], [bx(1.9, .12, 1.8), DARK, 0, 3.1, -.8],
        ...[-1, 1].flatMap(k => [[bx(.55, .85, 4), DARK, k * 1.25, .5, 0], [cy(.42, .56), 0x3b3f47, k * 1.25, .5, 1.75, 0, 0, Math.PI / 2], [cy(.42, .56), 0x3b3f47, k * 1.25, .5, -1.75, 0, 0, Math.PI / 2], [bx(.18, .25, 2), YELLOW, k * 1.45, .75, 1.7]]),
        [bx(3.9, 1.15, .16), 0xb9bec6, 0, .65, 2.75, .15], [cy(.07, 1), DARK, .6, 2.2, 1]]);
    return g;
}
function excavator() {
    const base = kit([-1, 1].flatMap(k => [[bx(.6, .8, 4.2), DARK, k * 1.25, .45, 0], [cy(.4, .62), 0x3b3f47, k * 1.25, .45, 1.9, 0, 0, Math.PI / 2], [cy(.4, .62), 0x3b3f47, k * 1.25, .45, -1.9, 0, 0, Math.PI / 2]]).concat([[bx(2, .5, 2.2), 0x3b3f47, 0, .75, 0]]));
    const house = kit([[bx(2.7, 1.3, 3.2), YELLOW, 0, 1.75, -.9], [bx(1.1, 1.6, 1.7), YELLOW, -.8, 2.4, 1], [bx(1.12, 1, 1.5), GLASS, -.8, 2.65, 1.05], [bx(2.5, .6, .7), DARK, 0, 1.7, -2.5]]);
    const boom = group(kit([[bx(.45, .6, 5.6), YELLOW, 0, 0, 2.8], [cy(.1, 3.2), 0xc8ccd2, 0, -.5, 1.9, Math.PI / 2 + .12]])), stick = group(kit([[bx(.36, .45, 3.4), YELLOW, 0, 0, 1.5]]));
    const bucket = group(kit([[bx(1.3, .12, 1.1), DARK, 0, -.55, .55], [bx(1.3, 1.1, .12), DARK, 0, 0, 0], [bx(.1, .9, 1), DARK, -.62, -.15, .5], [bx(.1, .9, 1), DARK, .62, -.15, .5], [bx(1.05, .5, .8), 0x5b4027, 0, -.2, .5]]));
    boom.position.set(.35, 1.9, .5); stick.position.z = 5.5; bucket.position.z = 3.1;
    stick.add(bucket); boom.add(stick); house.add(boom);
    const g = group(base, house);
    // [turn of the house, boom, stick, bucket]: dig, lift, turn to the lorry, tip, back
    const KEYS = [[0, .12, 1.15, .3], [0, .28, 1.75, 1.3], [0, -.55, 1.5, 1.5], [1.75, -.62, 1.2, 1.4], [1.75, -.6, .95, -.3], [0, -.35, .9, 0]];
    g.userData = { bucket, tick() {
        const u = time / 1.1 % KEYS.length, i = Math.floor(u), k = ease(u - i), a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], c = a.map((v, j) => mix(v, b[j], k));
        house.rotation.y = c[0]; boom.rotation.x = c[1]; stick.rotation.x = c[2]; bucket.rotation.x = c[3];
        return i;                                                // 0, 1 = in the ground, 3, 4 = over the lorry
    } };
    return g;
}
const cab = (hex, z) => [[bx(2.4, 1.9, 1.9), hex, 0, 2, z], [bx(2.42, .8, 1.2), GLASS, 0, 2.4, z + .1], [bx(2.1, .8, .06), GLASS, 0, 2.4, z + .96], [bx(2.45, .4, .3), DARK, 0, 1, z + .95], [bx(.35, .2, .06), 0xfff3c8, -.85, 1.35, z + .97], [bx(.35, .2, .06), 0xfff3c8, .85, 1.35, z + .97]];
const axles = [[-1.05, 2.6], [1.05, 2.6], [-1.05, -1.2], [1.05, -1.2], [-1.05, -2.5], [1.05, -2.5]];
function tipper() {
    return kit([...cab(0xc2501a, 2.7), ...wheels(.52, .4, axles), [bx(1, .35, 7.4), DARK, 0, .95, -.2], [bx(2.5, .15, 4.9), 0x9a4316, 0, 1.45, -1.2], ...[-1, 1].map(k => [bx(.1, 1.1, 4.9), 0xb34c17, k * 1.22, 2, -1.2]),
        [bx(2.5, 1.5, .1), 0xb34c17, 0, 2.2, 1.25], [bx(2.5, 1, .1), 0xb34c17, 0, 1.95, -3.65], [new THREE.SphereGeometry(1, 12, 8).scale(1.1, .75, 2.2), 0x5b4027, 0, 2, -1.2]]);
}
function mixer() {
    const drum = kit([[cy(.55, 1.2, 18, 1.15), 0xe9ecef, 0, 1.7, 0], [cy(1.15, 1.9, 18), 0xe9ecef, 0, .15, 0], [cy(1.15, .9, 18, .7), 0xe9ecef, 0, -1.2, 0], ...[0, 1, 2, 3, 4, 5].map(i => [bx(.3, 1.9, .05), 0xd2561b, Math.sin(i * 1.047) * 1.15, .15, Math.cos(i * 1.047) * 1.15, 0, i * 1.047, .35])]);
    drum.position.set(0, 2.55, -1.1); drum.rotation.x = -Math.PI / 2 + .28;
    const inner = group(drum), g = group(kit([...cab(0xf1f3f5, 2.7), ...wheels(.52, .4, axles), [bx(1, .35, 7.4), DARK, 0, .95, -.2], [bx(.5, .12, 1.5), 0x7d838b, 0, 1.6, -4, .5], [bx(.12, 1.8, .12), 0x7d838b, .8, 1.9, -3.2], [bx(.12, 1.8, .12), 0x7d838b, -.8, 1.9, -3.2]]), inner);
    g.userData.tick = () => { drum.rotation.y = time * 1.6; };
    return g;
}
const pump = () => kit([...cab(0xf1f3f5, 2.7), ...wheels(.52, .4, axles), [bx(2.3, .7, 5), 0xd2561b, 0, 1.45, -1.2], [cy(.5, 1.6), 0xd2561b, 0, 2.4, .8], ...[-1, 1].flatMap(k => [[bx(2.2, .18, .22), 0xd2561b, k * 2, .9, 1.2], [bx(.2, .9, .2), DARK, k * 3, .5, 1.2], [bx(.6, .08, .6), DARK, k * 3, .1, 1.2]])]);
function roller() {
    const front = group(kit([[cy(.75, 2, 24), 0x8d939b, 0, 0, 0, 0, 0, Math.PI / 2], [bx(2.3, .15, .2), YELLOW, 0, .85, 0], [bx(.12, .9, .2), YELLOW, -1.1, .42, 0], [bx(.12, .9, .2), YELLOW, 1.1, .42, 0]]));
    front.position.set(0, .75, 1.7);
    return group(kit([[bx(1.7, 1, 2.4), YELLOW, 0, 1.3, -.8], [bx(1.5, .1, 1.6), YELLOW, 0, 3, -.5], ...[[-.7, .2], [.7, .2], [-.7, -1.2], [.7, -1.2]].map(([x, z]) => [bx(.08, 1.4, .08), DARK, x, 2.35, z]), ...wheels(.7, .45, [[-.85, -1.4], [.85, -1.4]]), [bx(.5, .3, 1.6), YELLOW, 0, 1.3, .9]]), front);
}
function crane(x, z, h) {
    const steel = 0xeab308, bars = [];
    for (let y = 0; y < h; y += 1.6) {
        for (const a of [-.55, .55]) for (const b of [-.55, .55]) bars.push([bx(.13, 1.6, .13), steel, a, y + .8, b]);
        for (const k of [-.55, .55]) bars.push([bx(1.9, .07, .07), steel, 0, y + .8, k, 0, 0, .96 * (y / 1.6 % 2 < 1 ? 1 : -1)], [bx(.07, .07, 1.9), steel, k, y + .8, 0, .96 * (y / 1.6 % 2 < 1 ? 1 : -1)]);
    }
    const arm = [[bx(44, .14, .14), steel, 14, 0, -.5], [bx(44, .14, .14), steel, 14, 0, .5], [bx(36, .14, .14), steel, 18, 1.1, 0], [bx(3, 1.7, 1.5), 0x9aa0a8, -7, -.3, 0], [bx(.3, 4.5, .3), steel, 0, 2, 0], [bx(1.4, 1.5, 1.4), 0xeef1f5, .3, -1, 1.1], [bx(1.42, .7, 1.2), GLASS, .5, -.9, 1.15],
        [bx(27, .06, .06), DARK, 13.2, 2.6, 0, 0, 0, -.125], [bx(8, .06, .06), DARK, -3.7, 2.4, 0, 0, 0, .47]];
    for (let i = 0; i < 24; i++) arm.push([bx(1.4, .06, .06), steel, i * 1.5 + .4, .5, .25, 0, 0, i % 2 ? .85 : -.85]);
    const jib = group(kit(arm)), trolley = kit([[bx(1, .3, 1.2), DARK]]), rope = kit([[bx(.05, 1, .05), DARK, 0, -.5, 0]]), hook = kit([[bx(.3, .5, .3), 0xd2561b]]), sling = kit([[bx(.03, 1.9, .03), DARK, -.6, -.9, 0, 0, 0, -.65], [bx(.03, 1.9, .03), DARK, .6, -.9, 0, 0, 0, .65]]);
    jib.position.y = h; jib.add(trolley, rope, hook, sling);
    const mast = kit(bars), foot = kit([[bx(4.5, .5, 4.5), 0xa3a29c, 0, .25, 0]]), g = group(mast, jib, foot);
    g.position.set(x, 0, z);
    let turn = 0, out = 16, low = 8;
    g.userData.tick = (target, dt) => {                          // follows the part it carries; swings slowly when idle
        const dx = target ? target.x - x : Math.cos(time * .12), dz = target ? target.z - z : Math.sin(time * .12), want = Math.atan2(-dz, dx), k = calm ? 1 : 1 - Math.exp(-dt * 5);
        turn += Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * k;
        out += ((target ? clamp(Math.hypot(dx, dz), 3, 34) : 18) - out) * k;
        low += ((target ? clamp(h - target.y - 2, 2, h - 2) : 9) - low) * k;
        jib.rotation.y = turn;
        trolley.position.set(out, -.25, 0); rope.position.set(out, -.3, 0); rope.scale.y = low; hook.position.set(out, -low - .3, 0); sling.position.set(out, -low - .4, 0);
        sling.visible = !!target;
    };
    return g;
}
const PEOPLE = [];
function worker(from, to, x, y, z, ry = 0, act = 'hammer', walk = 0) {
    if (BIL_PHONE && PEOPLE.length % 2) { PEOPLE.push(null); return; }
    const n = PEOPLE.length, vest = n % 3 ? 0xe8641b : 0xc9d62a, helmet = [0xffffff, 0xf2b61c, 0x2f6fc0][n % 3];
    const legs = [-1, 1].map(k => { const l = group(kit([[bx(.15, .8, .17), 0x2d3a55, 0, -.4, 0], [bx(.16, .12, .28), 0x2a211b, 0, -.8, .05]])); l.position.set(k * .1, .86, 0); return l; });
    const arms = [-1, 1].map(k => { const a = group(kit([[bx(.12, .55, .13), 0x2d3a55, 0, -.27, 0], [ball(.07), 0xd9a47c, 0, -.58, 0], ...(k > 0 && act === 'hammer' ? [[bx(.04, .04, .4), 0x8a5a2b, 0, -.6, .15], [bx(.08, .14, .08), DARK, 0, -.6, .34]] : [])])); a.position.set(k * .27, 1.4, 0); return a; });
    const g = group(kit([[bx(.4, .62, .24), vest, 0, 1.15, 0], [bx(.41, .06, .25), 0xf4f6d0, 0, 1.05, 0], [bx(.41, .06, .25), 0xf4f6d0, 0, 1.22, 0], [ball(.12), 0xd9a47c, 0, 1.6, 0], [new THREE.SphereGeometry(.15, 12, 6, 0, 6.3, 0, 1.6), helmet, 0, 1.63, 0], [cy(.19, .03, 14), helmet, 0, 1.63, .03]]), ...legs, ...arms);
    g.position.set(x, y, z); g.rotation.y = ry; g.visible = false;
    scene.add(g);
    const ph = luck(n) * 6;
    PEOPLE.push({ g, tick(B) {
        g.visible = B > from && B < to;
        if (!g.visible) return;
        const t = calm ? 0 : time + ph;
        if (walk) {                                              // back and forth along its own direction
            const u = t * 1.1 / walk % 2, s = u < 1 ? u : 2 - u, back = u < 1 ? 0 : Math.PI, w = Math.sin(t * 6) * .5;
            g.position.set(x + Math.sin(ry) * s * walk, y, z + Math.cos(ry) * s * walk); g.rotation.y = ry + back;
            legs[0].rotation.x = w; legs[1].rotation.x = -w; arms[0].rotation.x = -w; arms[1].rotation.x = w;
        } else if (act === 'hammer') { arms[1].rotation.x = -1.2 + Math.max(0, Math.sin(t * 5)) * .8; arms[0].rotation.x = -.7; }
        else if (act === 'rake') { const w = Math.sin(t * 2.2) * .35; arms[0].rotation.x = -.9 + w; arms[1].rotation.x = -.7 + w; }
        else { arms[1].rotation.x = -2.7; arms[1].rotation.z = Math.sin(t * 3) * .4; }        // signals to the crane
    } });
}

// ---------------------------------------------------------------- the ground: turf, stripped soil, the pit
// Pit = one hole of three rectangles under the three blocks, [x0, x1, z0, z1]. The lawn of campus.js writes no depth; the soil does, and the
// mouth of the pit sets the depth behind it to "far", so the pit is seen only through its mouth.
const PIT = [[-89.4, -39.3, -17.1, 4.2], [-39.3, -25.5, -19.6, .4], [-25.5, -10.5, -36.4, 21.4]], DEPTH = 2.4;
const plane = (nx, ny, nz, c) => new THREE.Plane(V(nx, ny, nz), c);   // keeps what is on the side of the normal
const ground = {};
function flatRect(x0, x1, z0, z1, y, mat) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), mat);
    m.position.y = y; m.receiveShadow = true;
    return m;
}
function soilMaterial(color, planes) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .98 });
    BILSurfaces.apply(m, 'ground', true);
    m.clippingPlanes = planes;
    return m;
}
function makeGround() {
    H.ground.forEach(m => { m.renderOrder = -.9; });
    const G = ground, YARD = [-105.4, 99.9, -56.4, 44.5];
    G.turf = plane(1, 0, 0, 0); G.soil = plane(-1, 0, 0, 0); G.paved = plane(1, 0, 0, 0); G.dug = plane(-1, 0, 0, 0);
    G.grass = flatRect(...YARD, .06, cutCopy(H.grass, [G.turf]));
    G.grass.material.depthWrite = true;
    const tracks = canvasTexture(512, 512, (x, w) => {
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, w);
        for (let i = 0; i < 9; i++) {                            // tyre and chain tracks
            const y = luck(i) * w, d = (luck(i + .5) - .5) * 70;
            x.strokeStyle = `rgba(60,40,20,${.2 + luck(i + .2) * .25})`; x.setLineDash(i % 2 ? [5, 4] : [2, 3]); x.lineWidth = 9;
            for (const k of [0, 32]) for (const o of [-w, 0, w]) { x.beginPath(); x.moveTo(0, y + k + o); x.bezierCurveTo(w / 3, y + k + d + o, w * 2 / 3, y + k + d + o, w, y + k + o); x.stroke(); }
        }
    });
    G.dirt = flatRect(...YARD, .06, soilMaterial(0x7f6248, [G.soil, G.paved]));
    tracks.repeat.set(9, 5); G.dirt.material.map = tracks;
    G.dirt.renderOrder = G.grass.renderOrder = -.8;
    G.front = { value: -200 };
    const far = new THREE.ShaderMaterial({ uniforms: { front: G.front }, colorWrite: false, depthFunc: THREE.AlwaysDepth, extensions: { fragDepth: true },
        vertexShader: 'uniform float front; void main() { vec3 p = position; p.x = min(p.x, front); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'void main() { gl_FragDepthEXT = 1.0; gl_FragColor = vec4(1.0); }' });
    G.mouth = group(...PIT.map(r => { const m = flatRect(...r, .061, far); m.renderOrder = -.7; m.frustumCulled = false; return m; }));
    const earth = soilMaterial(0x775638, [G.dug]), clay = soilMaterial(0x69492e, [G.dug]);
    earth.side = THREE.DoubleSide;
    const walls = [], wall = (x0, z0, x1, z1) => {               // two layers: the dark top soil, then clay
        const len = Math.hypot(x1 - x0, z1 - z0);
        for (const [y0, y1, m] of [[-.45, .06, G.black], [-DEPTH, -.45, earth]]) {
            const w = new THREE.Mesh(new THREE.PlaneGeometry(len, y1 - y0), m);
            w.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); w.rotation.y = -Math.atan2(z1 - z0, x1 - x0); w.receiveShadow = true;
            walls.push(w);
        }
    };
    G.black = soilMaterial(0x3b2a1d, [G.dug]); G.black.side = THREE.DoubleSide;
    const [a, b, c] = PIT;
    PIT.forEach(([x0, x1, z0, z1]) => { wall(x0, z0, x1, z0); wall(x0, z1, x1, z1); });
    wall(a[0], a[2], a[0], a[3]); wall(c[1], c[2], c[1], c[3]);
    wall(a[1], a[3], a[1], b[3]); wall(a[1], a[2], a[1], b[2]); wall(b[1], b[3], b[1], c[3]); wall(b[1], b[2], b[1], c[2]);
    G.floor = group(...PIT.map(r => flatRect(...r, 0, clay)));
    G.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), soilMaterial(0x5f4229, []));       // the slope in front of the excavator
    G.face.material.side = THREE.DoubleSide; G.face.receiveShadow = true;
    G.pit = group(...walls, G.floor, G.face);
    const heap = (x, z, r, h) => {                               // dug out soil
        const g = new THREE.SphereGeometry(1, BIL_PHONE ? 18 : 36, 12, 0, 6.2832, 0, Math.PI / 2), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const px = p.getX(i), pz = p.getZ(i), d = Math.min(1, Math.hypot(px, pz)), n = Math.sin(px * 7 + z) * Math.cos(pz * 6 + x) * .07 + Math.sin(px * 17) * Math.sin(pz * 15) * .03;
            p.setXYZ(i, px * r, Math.max(0, (1 - d) ** 1.1 + n * (1 - d) * 3) * h, pz * r * .7);
        }
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, G.heapMat = G.heapMat || soilMaterial(0x6b4c32, []));
        m.position.set(x, .05, z); m.castShadow = m.receiveShadow = true;
        return m;
    };
    G.heaps = [heap(-84, 25, 11, 4.6), heap(6, -8, 9, 5), heap(-66, 30, 7, 3.2)];
    scene.add(G.grass, G.dirt, G.mouth, G.pit, ...G.heaps);
}
function setGround(B) {
    const G = ground, strip = mix(-108, 102, part(B, 1.02, 1.3)), dig = part(B, 1.3, 1.95), front = mix(-91, -10.5, dig), pave = mix(-108, 102, part(B, 6.08, 6.62));
    G.turf.constant = -strip; G.soil.constant = strip; G.paved.constant = -pave; G.dug.constant = front; G.front.value = front;
    G.grass.visible = B < 1.3; G.dirt.visible = B > 1.02 && B < 6.62;
    const fill = ease(part(B, 2.5, 2.62)), open = dig > 0 && fill < 1;
    G.mouth.visible = G.pit.visible = open;
    G.floor.position.y = mix(-DEPTH, .05, fill);
    const seg = PIT.find(r => front < r[1]) || PIT[2], tilt = 1.6;
    G.face.visible = dig < 1;
    G.face.position.set(front - tilt / 2, -DEPTH / 2, (seg[2] + seg[3]) / 2); G.face.scale.set(seg[3] - seg[2], Math.hypot(DEPTH, tilt), 1); G.face.rotation.set(0, -Math.PI / 2, 0); G.face.rotateX(-Math.atan2(tilt, DEPTH));
    G.heaps.forEach((h, i) => { const k = part(B, 1.34 + i * .18, 1.6 + i * .17) * (1 - part(B, i ? 2.48 : 6, i ? 2.62 : 6.12) * (i ? .55 : 1)) * (1 - part(B, 6, 6.12)); h.visible = k > 0; h.scale.set(Math.sqrt(k), Math.max(k, .001), Math.sqrt(k)); });
    return { strip, dig, front, seg, pave };
}

// ---------------------------------------------------------------- concrete that is poured, spreads, sets and dries
class Pour {
    constructor(rects, y, h, from, dry) {
        Object.assign(this, { from, dry, h, u: { pFront: { value: -200 }, pDry: { value: -200 }, pH: { value: h }, pTime: { value: 0 } } });
        const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3 });
        m.onBeforeCompile = sh => {
            Object.assign(sh.uniforms, this.u);
            const head = 'uniform float pFront, pDry, pH, pTime;\nvarying vec3 vPour;\n';
            sh.vertexShader = head + `float pAge(vec3 p) { return pFront - p.x + sin(p.z * 0.9 + p.x * 0.3) * 0.9 + sin(p.z * 0.37 + 1.7) * 1.8; }
                float pTop(vec3 p) { float a = pAge(p); return pH * smoothstep(0.0, 6.0, a) + step(0.01, a) * 0.05 * exp(-max(a, 0.0) * 0.16) * sin(p.x * 2.6 - pTime * 3.0 + sin(p.z * 1.9)); }
                ` + sh.vertexShader
                .replace('#include <beginnormal_vertex>', 'float pY = pTop(position); vec3 objectNormal = normalize(vec3(pY - pTop(position + vec3(0.2, 0.0, 0.0)), 0.2, pY - pTop(position + vec3(0.0, 0.0, 0.2))));')
                .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0.0, pY, 0.0); vPour = vec3(pAge(position), position.xz);');
            sh.fragmentShader = head + sh.fragmentShader
                .replace('#include <color_fragment>', `
                    if (vPour.x < 0.35) discard;
                    float pBlot = sin(vPour.y * 0.7) * sin(vPour.z * 0.6 + 1.0) + 0.5 * sin(vPour.y * 1.9 + vPour.z) * sin(vPour.z * 2.3);
                    float pCured = smoothstep(-5.0, 7.0, pDry - vPour.y + pBlot * 3.0), pSet = smoothstep(4.0, 22.0, vPour.x);
                    float pPore = fract(sin(dot(floor(vPour.yz * 9.0), vec2(12.99, 78.23))) * 43758.5);
                    diffuseColor.rgb = mix(mix(vec3(0.17, 0.175, 0.18), vec3(0.25, 0.25, 0.245), pSet), vec3(0.42, 0.41, 0.385), pCured) * (1.0 + 0.07 * pBlot) * (0.95 + 0.08 * pPore);`)
                .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.12, 0.42, pSet), 0.93, pCured);');
        };
        this.o = group(...rects.map(([x0, x1, z0, z1]) => {
            const k = BIL_PHONE ? .6 : 1.4, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) * k), Math.ceil((z1 - z0) * k)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), q = new THREE.Mesh(g, m);
            q.receiveShadow = true; q.frustumCulled = false;
            return q;
        }));
        this.o.position.y = y;
        scene.add(this.o);
    }
    set(B, show) {
        const p = part(B, ...this.from);
        this.o.visible = p > 0 && show;
        this.u.pFront.value = mix(-90, -2, p); this.u.pDry.value = mix(-98, 0, part(B, ...this.dry)); this.u.pTime.value = calm ? 0 : time;
        return p > 0 && p < 1 ? mix(-90, -2, p) : null;
    }
}

// ---------------------------------------------------------------- the parts of the building
let cut, rise, riseEntrance, riseDorm, sweepRoof;                // clipping planes: opens the finished house from above, and lets the facades grow
const crews = [], specks = {}, machines = {};
let pours, foot, faces, shellParts, floors, wires, sheet, party, stock;

function makeBuilding() {
    const C = H.campusConfig, box = k => { const c = C[k]; return [c.posX - c.width / 2, c.posX + c.width / 2, c.posZ - c.depth / 2, c.posZ + c.depth / 2]; };
    foot = { block1: box('block1'), addition: box('addition'), block2: box('block2') };
    const add = (mat, items, o) => { const c = new Crew(mat, items, o); crews.push(c); return c; };
    const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .85, clippingPlanes: [cut], clipShadows: true, ...more });
    const wood = std(0xd9b27a), steel = std(0x8a6a58, { roughness: .6, metalness: .3 }), concrete = std(0xffffff);
    BILSurfaces.apply(concrete, 'plaster', false);
    const rects = Object.values(foot), step = BIL_PHONE ? 1.6 : .8;

    // stakes and tape of the surveyors
    const stakes = PIT.flatMap(([x0, x1, z0, z1]) => { const l = []; for (let x = x0; x < x1; x += 5) l.push([x, .4, z0 - 1], [x, .4, z1 + 1]); return l; });
    add(std(0xe2622a), stakes.map(([x, y, z]) => [x, y, z, .07, .9, .07]), { from: [1.02, 1.2], out: [1.9, 2] });
    add(std(0xf3f4f6), stakes.map(([x, , z]) => [x + 2.5, .72, z, 5, .05, .02]), { from: [1.06, 1.24], out: [1.9, 2], drop: [0, 0, 0], shadow: false });

    // foundation: mesh, forms, then the walls of the basement and the mesh of the ground slab
    const mesh = (y, a, b) => {
        const l = [];
        rects.forEach(([x0, x1, z0, z1]) => { for (let x = x0 + .4; x < x1; x += step) l.push([x, y, (z0 + z1) / 2, .05, .05, z1 - z0]); for (let z = z0 + .4; z < z1; z += step) l.push([(x0 + x1) / 2, y + .05, z, x1 - x0, .05, .05]); });
        return l.sort((p, q) => p[0] - q[0]);
    };
    const under = { from: null, drop: [0, 1.6, 0], tail: 10 };
    add(steel, mesh(-2.05), { ...under, from: [2, 2.14] });
    const edge = [];                                             // round every block, [x, z, along x?]
    rects.forEach(([x0, x1, z0, z1]) => { for (let x = x0 + .6; x < x1; x += 1.2) edge.push([x, z0, 1], [x, z1, 1]); for (let z = z0 + .6; z < z1; z += 1.2) edge.push([x0, z, 0], [x1, z, 0]); });
    edge.sort((p, q) => p[0] - q[0]);
    const out = ([x, z, along], d) => { const r = rects.find(q => (along ? [q[2], q[3]].includes(z) && x > q[0] && x < q[1] : [q[0], q[1]].includes(x) && z > q[2] && z < q[3])); return along ? [x, z + (z === r[2] ? -d : d)] : [x + (x === r[0] ? -d : d), z]; };
    add(wood, edge.map(e => { const [x, z] = out(e, .1), a = e[2]; return [x, -1, z, a ? 1.16 : .06, 2.5, a ? .06 : 1.16, 0, 0, 0, luck(x + z) > .5 ? 0xe0bd8a : 0xc99c60]; }), { from: [2.08, 2.22], out: [2.44, 2.54], drop: [0, 2, 0], tail: 10 });
    add(concrete, edge.map(e => { const [x, z] = out(e, -.2), a = e[2]; return [x, -.95, z, a ? 1.2 : .4, 2.2, a ? .4 : 1.2, 0, 0, 0, 0xa9a7a0]; }), { from: [2.36, 2.46], drop: [0, -2.2, 0], tail: 40 });
    add(steel, mesh(.05), { from: [2.6, 2.7], drop: [0, 2, 0], tail: 10 });
    add(wood, edge.map(e => { const [x, z] = out(e, .06), a = e[2]; return [x, .14, z, a ? 1.18 : .05, .34, a ? .05 : 1.18]; }), { from: [2.58, 2.68], out: [3, 3.06], drop: [0, 1, 0], tail: 10 });
    pours = [new Pour(rects, -DEPTH + .02, .75, [2.16, 2.36], [2.5, 2.9]), new Pour(rects, -.02, .2, [2.7, 2.88], [2.8, 3.06])];

    // frame: floor by floor the columns, the beams, the slabs; one crane for the west blocks, one for block 2
    const frame = keys => {
        const l = [];
        for (let f = 1; f <= 4; f++) keys.filter(k => f <= H.TOP_FLOOR[k]).forEach(k => {
            const [x0, x1, z0, z1] = foot[k], h = H.FLOOR_H[k], y0 = H.floorBase(k, f) - .02, y1 = Math.min(y0 + h, C[k].height - .1), wide = x1 - x0 > z1 - z0;
            const L = wide ? x1 - x0 : z1 - z0, W = wide ? z1 - z0 : x1 - x0, n = Math.round(L / 6), m = Math.max(2, Math.round(W / 6)), at = (a, b) => (wide ? [x0 + .55 + a * (L - 1.1), z0 + .55 + b * (W - 1.1)] : [x0 + .55 + b * (W - 1.1), z0 + .55 + a * (L - 1.1)]);
            for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [x, z] = at(i / n, j / m); l.push([x, (y0 + y1) / 2 - .1, z, .36, y1 - y0 - .2, .36, 0, 0, 0, 0x96948d]); }
            for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const [x, z] = at((i + .5) / n, j / m), s = (L - 1.1) / n; l.push([x, y1 - .42, z, wide ? s : .22, .34, wide ? .22 : s, 0, 0, 0, 0x9c4a30]); }
            const p = Math.round(L / 1.5);
            for (let i = 0; i < p; i++) for (let j = 0; j < 2; j++) { const [x, z] = at((i + .5) / p, .25 + j * .5), s = (L - .4) / p - .03, w = (W - .4) / 2 - .03; l.push([x, y1 - .14, z, wide ? s : w, .22, wide ? w : s, 0, 0, 0, luck(i + j * 9 + f) > .5 ? 0x9f9d96 : 0x8f8d87]); }
        });
        return l;
    };
    machines.loads = [['block1', 'addition'], ['block2']].map(k => add(concrete, frame(k), { from: [3.06, 3.94], drop: [0, 7, 0], tail: 5 }));

    // the outer walls, every one [x0, z0, x1, z1, y0, y1, out x, out z], and the holes the windows of the model need
    const [b1, ad, b2] = rects, h1 = C.block1.height, ha = C.addition.height, h2 = C.block2.height, y = .2;
    faces = [['block1', 'S', b1[0], b1[3], b1[1], b1[3], y, h1, 0, 1], ['block1', 'W', b1[0], b1[2], b1[0], b1[3], y, h1, -1, 0], ['block1', 'N', b1[0], b1[2], b1[1], b1[2], y, h1, 0, -1], ['block1', '', b1[1], b1[2], b1[1], ad[3], ha, h1, 1, 0], ['block1', '', b1[1], ad[3], b1[1], b1[3], y, h1, 1, 0],
        ['addition', 'S', ad[0], ad[3], ad[1], ad[3], y, ha, 0, 1], ['addition', 'N', ad[0], ad[2], ad[1], ad[2], y, ha, 0, -1], ['addition', '', ad[0], ad[2], ad[0], b1[2], y, ha, -1, 0],
        ['block2', 'S', b2[0], b2[3], b2[1], b2[3], y, h2, 0, 1], ['block2', 'E', b2[1], b2[2], b2[1], b2[3], y, h2, 1, 0], ['block2', 'N', b2[0], b2[2], b2[1], b2[2], y, h2, 0, -1],
        ['block2', 'W', b2[0], b2[2], b2[0], ad[2], y, h2, -1, 0], ['block2', 'W', b2[0], ad[2], b2[0], ad[3], ha, h2, -1, 0], ['block2', 'W', b2[0], ad[3], b2[0], b2[3], y, h2, -1, 0]];
    const MID = { block1: [2.3, 7.3], addition: [2.2, 5.8], block2: [2.2, 5.8, 9.4, 13] };      // the middles of the windows, as in createPlanFacade and createBlock2Group
    const holes = (k, side) => MID[k].flatMap((my, i) => BIL_FLOORS[i + 1][k].windows.filter(w => w[4] === side).map(([x, z, w, d]) => {
        const a = side === 'S' || side === 'N' ? x + C[k].posX : z + C[k].posZ, half = k === 'block1' && side === 'S' && i ? 2.2 : k === 'block2' ? 1 : .95;
        return [a, a + (side === 'S' || side === 'N' ? w : d), my - half, my + half];
    })).concat(k === 'block1' && side === 'S' ? [[-49.4, -47.7, 0, 2.5]] : []);
    const bw = BIL_PHONE ? 1.2 : .6, bh = BIL_PHONE ? .6 : .3, bricks = [];
    faces.forEach(([k, side, x0, z0, x1, z1, y0, y1, nx, nz]) => {
        const gaps = side ? holes(k, side) : [], along = !!nz, a0 = along ? x0 : z0, len = along ? x1 - x0 : z1 - z0, n = Math.round(len / bw), rows = Math.round((y1 - y0) / bh), rh = (y1 - y0) / rows, w = len / n;
        for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
            const a = clamp(a0 + (i + (r % 2 ? .5 : 0) + .5) * w, a0 + w / 2, a0 + len - w / 2), cy0 = y0 + (r + .5) * rh;
            if (gaps.some(g => a > g[0] && a < g[1] && cy0 > g[2] && cy0 < g[3])) continue;
            bricks.push([along ? a : x0 - nx * .2, cy0, along ? z0 - nz * .2 : a, along ? w : .28, rh, along ? .28 : w, 0, 0, 0, [0xb8694a, 0xa95c40, 0xc27a58, 0xad6a50][Math.floor(luck(r * 91 + i) * 4)]]);
        }
    });
    bricks.sort((p, q) => Math.floor(p[1] / 1.2) - Math.floor(q[1] / 1.2) || Math.atan2(p[2] + 7, p[0] + 45) - Math.atan2(q[2] + 7, q[0] + 45) || p[1] - q[1]);
    const brick = std(0xffffff, { map: canvasTexture(128, 64, (x, w, h) => {
        x.fillStyle = '#b9b2a6'; x.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) { x.fillStyle = `hsl(20,30%,${86 + luck(r * 7 + i) * 12}%)`; x.fillRect(i * 64 + (r % 2 ? 32 : 0) + 2, r * 16 + 2, 60, 12); }
    }) });
    machines.bricks = add(brick, bricks, { from: [4, 4.42], drop: [0, .9, 0], tail: 40 });

    // scaffolds round the outside, two metres a storey; taken down from the top
    const poles = [], bay = BIL_PHONE ? 5 : 2.5;
    faces.filter(f => f[1]).forEach(([, , x0, z0, x1, z1, y0, y1, nx, nz]) => {
        const base = y0 < 1 ? 0 : y0, along = !!nz, a0 = along ? x0 : z0, len = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / bay)), s = len / n, levels = Math.ceil((y1 - base) / 2);
        const put = (a, d, yy, la, ly, ld, hex, tilt = 0) => poles.push(along ? [a, yy, z0 + nz * d, la, ly, ld, 0, 0, tilt, hex] : [x0 + nx * d, yy, a, ld, ly, la, tilt, 0, 0, hex]);
        for (let l = 0; l < levels; l++) for (let i = 0; i <= n; i++) {
            const a = a0 + i * s, yy = base + l * 2;
            put(a, 1.5, yy + 1, .06, 2, .06, 0x8f98a3);
            if (!BIL_PHONE) put(a, .6, yy + 1, .06, 2, .06, 0x8f98a3);
            if (i === n) continue;
            put(a + s / 2, 1.05, yy + 1.96, s, .05, .9, 0xc79a5c);
            put(a + s / 2, 1.5, yy + 2.9, s, .05, .05, 0x8f98a3);
            if ((i + l) % 3 === 0) put(a + s / 2, 1.52, yy + 1, .05, Math.hypot(2, s), .05, 0xb0632f, Math.atan2(s, 2));
        }
    });
    poles.sort((p, q) => Math.floor(p[1] / 2) - Math.floor(q[1] / 2));
    add(std(0xffffff, { roughness: .6, metalness: .2 }), poles, { from: [3.4, 4.12], out: [4.76, 4.97], drop: [0, 2.5, 0], tail: 30 });

    // rafters of block 2, as steep as its roof (createHippedRoofGeometry: 4.2 m high)
    const rafters = [], rw = C.block2.width / 2 + .4, ra = Math.atan2(4.2, rw), rl = Math.hypot(4.2, rw), zr = C.block2.depth / 2 + .4 - 4.5;
    for (let z = -zr; z <= zr; z += 1.3) for (const k of [-1, 1]) rafters.push([C.block2.posX + k * rw / 2, h2 + 2.02, C.block2.posZ + z, rl, .16, .09, 0, 0, -k * ra]);
    rafters.push([C.block2.posX, h2 + 4, C.block2.posZ, .14, .24, zr * 2]);
    add(wood, rafters, { from: [4.4, 4.55], drop: [0, 5, 0], tail: 6 });
}

// the model itself: its big walls climb up, its windows are carried to their places from outside, the roof is laid from one end to the other
function makeShell() {
    const copies = new Map(), dress = (o, kind, planes) => o.traverse(m => {
        if (!m.isMesh) return;
        const copy = mat => { const key = mat.uuid + kind; if (!copies.has(key)) copies.set(key, cutCopy(mat, planes)); return copies.get(key); };
        m.material = Array.isArray(m.material) ? m.material.map(copy) : copy(m.material);
    });
    shellParts = [];
    const [b1, ad, b2, entrance, dorm] = S.shells, size = new THREE.Vector3(), mid = new THREE.Vector3(), b = new THREE.Box3();
    [['block1', b1], ['addition', ad], ['block2', b2]].forEach(([k, g]) => {
        const c = H.campusConfig[k];
        g.updateMatrixWorld(true);
        g.children.forEach((o, i) => {
            b.setFromObject(o).getSize(size); b.getCenter(mid);
            if (size.x > c.width * .9 && size.z > c.depth * .9) return size.y > 3 && mid.y > c.height ? dress(o, 'roof', [cut, sweepRoof]) : dress(o, 'wall', [cut, rise]);
            dress(o, 'part', [cut]);
            const x = mid.x - c.posX, z = mid.z - c.posZ, side = Math.abs(x) / c.width > Math.abs(z) / c.depth, onRoof = mid.y > c.height;
            const off = onRoof ? [0, 7, 0] : side ? [Math.sign(x) * 3.2, 1.2, 0] : [0, 1.2, Math.sign(z) * 3.2];
            shellParts.push({ o, home: o.position.clone(), off, at: onRoof ? 4.8 : 4.44 + mid.y / 16 * .2 + luck(i) * .06, k: -1 });
        });
    });
    dress(entrance, 'entrance', [cut, riseEntrance]);
    dress(dorm, 'dorm', [riseDorm]);
    S.entrance = entrance; S.dorm = dorm;
    S.shells = [b1, ad, b2];
}
function setShell(B) {
    const on = B > 4.4;
    S.shells.forEach(g => { g.visible = on; });
    S.entrance.visible = B > 4.82;
    S.dorm.visible = B > 7.55;
    rise.constant = mix(.1, 20, part(B, 4.6, 4.86));
    riseEntrance.constant = mix(0, 14, part(B, 4.84, 4.98));
    riseDorm.constant = mix(0, 21, ease(part(B, 7.55, 7.98)));
    const c = H.campusConfig.block2;
    sweepRoof.constant = mix(c.posZ - 30, c.posZ + 30, part(B, 4.55, 4.76));
    // the finished house is opened from above for the work inside, then shut again
    cut.constant = B < 5 || B >= 6 ? 60 : B < 5.5 ? mix(21, .3, ease(part(B, 5, 5.12))) : mix(.3, 21, ease(part(B, 5.9, 6)));
    if (!on) return;
    shellParts.forEach(p => {
        const k = ease(part(B, p.at, p.at + .07));
        if (k === p.k) return;
        p.k = k; p.o.visible = k > 0;
        p.o.position.set(p.home.x + p.off[0] * (1 - k), p.home.y + p.off[1] * (1 - k), p.home.z + p.off[2] * (1 - k));
    });
}

// the rooms of the walk page: floor by floor the walls, windows, doors, then the furniture
function makeFloors() {
    floors = S.walk.floors.filter(g => g.userData.k !== 'dormitory').map(g => {
        const list = [];
        g.children.forEach(o => {
            if (o.isSprite || o.name === 'lid' || (o.isMesh && !o.isInstancedMesh && o.position.y > 14)) o.visible = false;      // name plates, ceilings of the top floors, the roof
            else list.push({ o, n: o.isInstancedMesh ? o.count : 0 });
        });
        return { g, list, f: g.userData.f, from: 5.12 + (g.userData.f - 1) * .19, k: -1 };
    });
    floors.forEach(f => { f.looks = Object.values(S.walk.looks).filter(l => l.f === f.f && l.k === f.g.userData.k).map(l => l.group); });
}
function setFloors(B) {
    const on = B > 5.1 && B < 6;
    floors.forEach(F => {
        const k = on ? part(B, F.from, F.from + .19) : 0;
        F.g.visible = k > 0;
        F.looks.forEach(l => { l.visible = k > .6; });
        if (k === F.k || !k) return;
        F.k = k;
        F.list.forEach(({ o, n }, i) => { const p = part(k, i / F.list.length * .5, i / F.list.length * .5 + .22); if (n) o.count = Math.ceil(p * n); o.visible = p > 0; });
    });
}

// ---------------------------------------------------------------- the drawing, the machines on the site, the opening
function makeIdea() {
    const pts = [], line = (...p) => pts.push(...p), C = H.campusConfig;
    for (let f = 1; f <= 4; f++) for (const k of Object.keys(foot)) {
        const p = (BIL_FLOORS[f] || {})[k];
        if (!p) continue;
        const y = H.floorBase(k, f), { posX, posZ } = C[k];
        p.walls.concat(p.windows).forEach(([x, z, w, d]) => { const a = x + posX, b = z + posZ; line(a, y, b, a + w, y, b, a + w, y, b, a + w, y, b + d, a + w, y, b + d, a, y, b + d, a, y, b + d, a, y, b); });
    }
    for (const k of Object.keys(foot)) {
        const [x0, x1, z0, z1] = foot[k], h = C[k].height;
        for (const x of [x0, x1]) for (const z of [z0, z1]) line(x, 0, z, x, h, z);
        line(x0, h, z0, x1, h, z0, x1, h, z0, x1, h, z1, x1, h, z1, x0, h, z1, x0, h, z1, x0, h, z0);
    }
    const [x0, x1, z0, z1] = foot.block2, h = C.block2.height, xm = (x0 + x1) / 2;
    line(xm, h + 4.2, z0 + 4, xm, h + 4.2, z1 - 4, x0, h, z0, xm, h + 4.2, z0 + 4, x1, h, z0, xm, h + 4.2, z0 + 4, x0, h, z1, xm, h + 4.2, z1 - 4, x1, h, z1, xm, h + 4.2, z1 - 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    wires = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc9ecff, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
    wires.frustumCulled = false; wires.userData.n = pts.length / 3;
    // the blue sheet the plan is drawn on
    const map = canvasTexture(1024, 720, (x, w, h2) => {
        x.fillStyle = '#123f86'; x.fillRect(0, 0, w, h2);
        for (let i = 0; i <= 96; i++) { x.fillStyle = `rgba(190,220,255,${i % 5 ? .1 : .28})`; x.fillRect(i * w / 96, 0, 1.5, h2); if (i <= 68) x.fillRect(0, i * w / 96, w, 1.5); }
        x.strokeStyle = 'rgba(220,238,255,.85)'; x.lineWidth = 4; x.strokeRect(14, 14, w - 28, h2 - 28); x.strokeRect(w - 250, h2 - 110, 236, 96);
        for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(220,238,255,.6)'; x.fillRect(w - 250, h2 - 110 + i * 24, 236, 2); }
    }, false);
    sheet = flatRect(-98, -2, -41, 26.5, .09, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false }));
    sheet.renderOrder = 1; wires.renderOrder = 2;
    scene.add(sheet, wires);
}
function setIdea(B) {
    const draw = part(B, .12, .72), fade = 1 - part(B, 1, 1.35), up = 1 - part(B, 1, 1.12);
    wires.visible = B > .1 && fade > 0; sheet.visible = B > 0 && up > 0;
    wires.geometry.setDrawRange(0, Math.floor(wires.userData.n * draw / 2) * 2);
    wires.material.opacity = fade;
    sheet.material.opacity = Math.min(part(B, 0, .12), up) * .94;
}

const boomPart = (r, hex) => { const m = kit([[cy(r, 1, 10), hex]]); m.geometry.translate(0, .5, 0); return m; };
const UP = V(0, 1, 0), tmp = V(), tmp2 = V();
function between(m, a, b) { tmp2.copy(b).sub(a); const l = tmp2.length(); m.position.copy(a); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, tmp2.divideScalar(l || 1)); }

function makeSite() {
    const M = machines;
    M.dozers = [dozer(), dozer(), dozer()];
    M.digger = excavator(); M.tippers = [tipper(), tipper()]; M.mixers = [mixer(), mixer()]; M.pump = pump(); M.roller = roller();
    M.boom = [boomPart(.22, 0xd2561b), boomPart(.18, 0xd2561b), boomPart(.14, 0xd2561b), boomPart(.1, DARK), boomPart(.11, 0x85878a)];
    M.cranes = [crane(-31.5, 8.5, 25.6), crane(-5, -24, 28.8)];
    M.mixers[0].position.set(-52, .06, 14.5); M.mixers[0].rotation.y = -Math.PI / 2; M.mixers[1].rotation.y = Math.PI / 2;
    M.pump.position.set(-40, .06, 9); M.pump.rotation.y = Math.PI / 2;
    // site hut, bricks on pallets, bundles of bars
    const pile = [];
    for (let i = 0; i < 6; i++) pile.push([bx(1.2, .12, 1), 0x9b7440, i * 1.7, .1, 0], [bx(1.1, 1, .9), 0xa84c2a, i * 1.7, .66, 0]);
    for (let i = 0; i < 9; i++) pile.push([cy(.09, 9, 6), 0x7a5a4a, 14, .15 + Math.floor(i / 3) * .18, i % 3 * .2, 0, 0, Math.PI / 2]);
    const hut = kit([[bx(6, 2.5, 2.4), 0x2f6fa8, 0, 1.5, 0], [bx(6.2, .15, 2.6), 0xe6eaee, 0, 2.8, 0], [bx(.9, 1.9, .06), 0xe6eaee, -1.8, 1.25, 1.21], [bx(1.3, .8, .06), GLASS, .6, 1.8, 1.21], [bx(1.3, .8, .06), GLASS, 2.1, 1.8, 1.21], [bx(1.1, .25, .8), DARK, -1.8, .15, 1.5]]);
    hut.position.set(-6, 0, 33);
    stock = group(hut, kit(pile)); stock.children[1].position.set(-76, .05, 11);
    scene.add(...M.dozers, M.digger, ...M.tippers, ...M.mixers, M.pump, M.roller, ...M.boom, ...M.cranes, stock);
    specks.dust = [1, 2, 3].map(() => new Specks(90, { color: 0xc9a77c, size: 2.6, life: 3.2, v: [1.1, 1], g: 0, spread: [1.5, .3, 1.5], opacity: .16 }));
    specks.soil = new Specks(70, { color: 0x5b4027, size: .22, life: .9, v: [.7, .2], g: 9, spread: [.6, .2, .6] });
    specks.splash = new Specks(60, { color: 0x8d9092, size: .16, life: .7, v: [2, 2.4], g: 9, spread: [.3, .1, .3] });
    specks.sparks = [0, 1].map(() => new Specks(90, { color: 0xffc46b, size: .16, life: .8, v: [2.6, 1.6], g: 7, spread: [.05, .05, .05], glow: true }));

    worker(1.05, 1.95, -60, .06, 12, 2.4, 'signal'); worker(1.04, 1.4, -34, .06, 9, .4, 'rake'); worker(1.1, 1.9, -8, .06, 27, 1.2, '', 9); worker(1.3, 2, -72, .06, 8, .5, '', 12);
    worker(2, 2.2, -70, -2.35, -4, 1, 'hammer'); worker(2, 2.2, -47, -2.35, -9, 2, 'hammer'); worker(2, 2.2, -20, -2.35, 6, 0, 'hammer'); worker(2.02, 2.22, -18, -2.35, -14, 3, 'hammer');
    worker(2.14, 3, -46, .06, 6.5, 2.8, 'signal'); worker(2.72, 3, -80, .2, -6, 1.4, 'rake'); worker(2.75, 3.02, -66, .2, -9, 1.8, 'rake'); worker(2.8, 3.02, -45, .2, -5, 1.2, 'rake');
    worker(3.02, 4, -36, .06, 10.5, 3, 'signal'); worker(3.02, 4, -4, .06, -14, 4.5, 'signal'); worker(3, 5, -62, .06, 9, 1.57, '', 14); worker(3, 5, -8, .06, 24, -.4, '', 10);
    [[-80, 2], [-68, 2], [-57, 4], [-46, 2], [-75, 6], [-61, 6]].forEach(([x, y], i) => worker(4.02 + y * .035, 4.76, x, y, 4.05, Math.PI, i % 2 ? 'hammer' : 'rake'));
    [[-18, 4], [-15, 8], [-21, 10], [-14, 12]].forEach(([x, y]) => worker(4.02 + y * .025, 4.76, x, y, 21.25, Math.PI, 'hammer'));
    worker(6.05, 6.6, -62, .06, 20, 1.57, '', 16); worker(6.1, 6.6, -30, .06, 28, 0, 'rake'); worker(6.1, 6.7, -52, .06, 9, 0, 'rake'); worker(6.3, 6.9, -20, .06, 30, 2, 'rake');
}

function setSite(B, G, dt) {
    const M = machines, t = calm ? 0 : time, puff = [[false, tmp], [false, tmp], [false, tmp]];
    // stripping the turf
    const strip = B > 1.02 && B < 1.32;
    M.dozers.forEach((d, i) => { d.visible = strip; d.position.set(G.strip - 2.8 + Math.sin(i * 2 + B * 60) * 1.2, .06, [-34, 12, 32][i]); d.rotation.y = Math.PI / 2; if (strip) puff[i] = [true, V(d.position.x + 2, 1, d.position.z)]; });
    // digging: the excavator stands on the uncut side and goes back before the slope
    const digs = B >= 1.3 && B < 1.99, span = G.seg[3] - G.seg[2], z = (G.seg[2] + G.seg[3]) / 2 + Math.sin(G.front * .8) * (span / 2 - 4);
    M.digger.visible = digs; M.tippers[0].visible = digs; M.tippers[1].visible = B > 1.25 && B < 2.1;
    M.digger.position.set(Math.min(G.front + 4.6, -5), .06, z); M.digger.rotation.y = -Math.PI / 2;
    const step = M.digger.userData.tick();
    M.tippers[0].position.set(M.digger.position.x + 1.5, .06, z - 7.4); M.tippers[0].rotation.y = -Math.PI / 2;
    const u = t * .055 % 2, go = u < 1;
    M.tippers[1].position.set(mix(-98, 30, go ? u : 2 - u), .06, go ? 25 : 34); M.tippers[1].rotation.y = go ? Math.PI / 2 : -Math.PI / 2;
    if (digs) {
        M.digger.updateMatrixWorld(true); M.digger.userData.bucket.getWorldPosition(tmp);
        specks.soil.set(G.dig < 1 && step > 0, tmp.clone());
        puff[0] = [G.dig < 1, V(G.front, .6, z)]; puff[1] = [true, V(M.tippers[1].position.x - (go ? 4 : -4), .7, M.tippers[1].position.z)];
    } else specks.soil.set(false);

    // concrete: the pump reaches out to where the concrete is flowing
    const fronts = [pours[0].set(B, B < 2.62), pours[1].set(B, B < 5.2)], at = fronts[0] ?? fronts[1], deep = fronts[0] != null;
    const works = B > 2.12 && B < 2.96;
    M.mixers.forEach((m, i) => { m.visible = works; m.userData.tick(); if (i) m.position.set(-29 + (1 - ease(part(B, 2.12, 2.18))) * 45 + ease(part(B, 2.9, 2.96)) * 45, .06, 13); });
    M.pump.visible = works;
    const base = V(-39.2, 3.2, 9), x = clamp(at ?? -46, -87, -13) - 1.5, seg = PIT.find(r => x < r[1]) || PIT[2], zz = (seg[2] + seg[3]) / 2 + Math.sin(t * .5) * (seg[3] - seg[2]) * .32, y = deep ? -1.6 : .3;
    const reach = at == null ? V(-46, 5, 5) : V(x, y + 4.6, zz), p1 = V(mix(base.x, reach.x, .12), 15, mix(base.z, reach.z, .12)), p2 = V(mix(base.x, reach.x, .62), 17, mix(base.z, reach.z, .62));
    M.boom.forEach((m, i) => { m.visible = works && (i < 4 || at != null); });
    between(M.boom[0], base, p1); between(M.boom[1], p1, p2); between(M.boom[2], p2, reach);
    between(M.boom[3], reach, V(reach.x, reach.y - 2.6, reach.z)); between(M.boom[4], V(reach.x, reach.y - 2.6, reach.z), V(reach.x, y, reach.z));
    specks.splash.set(works && at != null, V(reach.x, y + .1, reach.z));

    // cranes carry the parts of the frame, later the rafters
    M.cranes.forEach((c, i) => {
        const k = ease(part(B, 2.94 + i * .03, 3.06)) * (1 - ease(part(B, 4.88, 4.99)));
        c.visible = k > 0; c.scale.y = Math.max(k, .001);
        const load = M.loads[i];
        c.userData.tick(load.busy ? load.head(V()) : B > 4.4 && B < 4.56 && i ? crews[crews.length - 1].head(V()) : null, dt);
        specks.sparks[i].set(load.busy && Math.sin(time * 1.7 + i * 2) > -.35, load.busy ? weld(load) : tmp);
    });
    stock.visible = B > 1.4 && B < 6.05;
    stock.children[1].visible = B < 4.45;

    // asphalt and paths appear behind the roller
    const paving = B > 6.08 && B < 6.64;
    M.roller.visible = paving; M.roller.position.set(G.pave + .5, .06, 27); M.roller.rotation.y = Math.PI / 2;
    if (paving) { M.roller.children[1].rotation.x = t * 2; puff[0] = [true, V(G.pave + 6, .5, 5)]; }
    specks.dust.forEach((d, i) => d.set(...puff[i]));
    PEOPLE.forEach(p => p && p.tick(B));
}
function weld(load) {                                            // at the foot of the part that has just been set
    const it = load.items[clamp(Math.floor(load.now - load.tail - 2), 0, load.n - 1)];
    return V(it[0], it[1] - it[4] / 2, it[2]);
}

function setYard(B) {                                            // trees, courts, lamps: nothing of it stands before stage 6
    const grown = (list, a, b) => list.forEach((o, i) => { const k = ease(part(B, a + i / list.length * (b - a) * .6, a + (i / list.length * .6 + .4) * (b - a))); o.userData.tall ??= o.scale.y; o.visible = k > 0; o.scale.y = o.userData.tall * Math.max(k, .001); });
    grown(H.yard, 6.5, 6.85); grown(S.around, 6.6, 6.98);
    S.walk.empty = B < 7.7;
}

function makeParty() {
    const n = BIL_PHONE ? 6 : 16, kids = Array.from({ length: n }, (_, i) => {
        const left = i % 2, row = i >> 1, k = BILStudent.make(i, .6), x = -48.5 + (left ? -1 : 1) * (3.4 + row % 4 * 1.05), z = 11.2 + Math.floor(row / 4) * 1.3 + (row % 2) * .4;
        k.position.set(x, .05, z); k.rotation.y = Math.atan2(-48.5 - x, 9 - z) ; scene.add(k);
        return k;
    });
    const red = 0xd01f2e, half = k => { const g = group(kit([[bx(3, .16, .02), red, -k * 1.5, 0, 0]])); g.position.set(-48.5 + k * 3, 1.05, 9.4); return g; };
    const posts = kit([[cy(.05, 1.1), 0xd9b64a, -3, .55, 0], [cy(.05, 1.1), 0xd9b64a, 3, .55, 0], [cy(.2, .05), 0xd9b64a, -3, .03, 0], [cy(.2, .05), 0xd9b64a, 3, .03, 0]]);
    posts.position.set(-48.5, .05, 9.4);
    const balloons = kit(Array.from({ length: 44 }, (_, i) => { const a = Math.PI * i / 43, r = 5.6; return [new THREE.SphereGeometry(.34 + luck(i) * .1, 10, 8), [0x00a3c4, 0xfec50c, 0xf4f5f7, 0xea580c][i % 4], Math.cos(a) * r + (luck(i + .2) - .5) * .3, Math.sin(a) * 4.6 + .4, (luck(i + .7) - .5) * .5]; }));
    balloons.position.set(-48.5, 0, 8.2);
    const ribbons = [half(-1), half(1)];
    party = { kids, ribbons, posts, balloons };
    scene.add(posts, balloons, ...ribbons);
    specks.confetti = new Specks(260, { size: .22, life: 4.2, v: [2.4, 5], g: 2.4, spread: [5, .5, 1.5], tints: [0x00a3c4, 0xfec50c, 0xea580c, 0xf4f5f7, 0xd01f2e] });
}
function setParty(B) {
    const on = B > 7.02 && B < 7.75, t = calm ? 0 : time, snip = ease(part(B, 7.3, 7.36));
    party.kids.forEach((k, i) => {
        k.visible = on && part(B, 7.02, 7.2) * party.kids.length > i;
        const a = k.userData.arms, clap = B > 7.32;
        a[0].rotation.x = a[1].rotation.x = clap ? -2.3 + Math.sin(t * 7 + i) * .35 : Math.sin(t * 1.3 + i) * .08;
        k.position.y = .05 + (clap && !calm ? Math.max(0, Math.sin(t * 6 + i * 1.3)) * .12 : 0);
    });
    party.posts.visible = party.balloons.visible = on;
    party.balloons.scale.setScalar(Math.max(ease(part(B, 7.02, 7.15)), .001));
    party.ribbons.forEach((r, i) => { r.visible = on; r.rotation.z = (i ? 1 : -1) * snip * 1.35; });
    specks.confetti.set(B > 7.32 && B < 7.72, V(-48.5, 5, 10));
}

// ---------------------------------------------------------------- the whole stage at one moment
function setBuild(B, dt) {
    setIdea(B);
    const G = setGround(B);
    setShell(B); setFloors(B);
    crews.forEach(c => { c.set(B); if (B > 5.2) c.mesh.visible = false; });
    setSite(B, G, dt); setYard(B); setParty(B);
}

// ---------------------------------------------------------------- the page: time line, texts, camera
const line = $('#build-time'), play = $('#build-play'), texts = $$('.build-text'), names = $$('[data-stage]'), LAST = names.length - 1;
let want = LAST, now = LAST, playing = false, tween = null, free = false, stage = -1, last = 0, spin = 0, moved = false, jump = true;       // jump = the camera is there at once
function setPlaying(on) { playing = on; play.setAttribute('aria-pressed', on); }
function go(to, seconds, then) { tween = calm || !seconds ? null : { from: want, to, t: 0, d: seconds, then }; if (!tween) { want = to; if (then) then(); } }
function press() {
    moved = true; free = false;
    if (playing || (tween && tween.then)) { tween = null; return setPlaying(false); }
    if (want < LAST - .01) return setPlaying(true);
    play.setAttribute('aria-pressed', true);
    go(0, 3.4, () => setPlaying(true));                          // back to the empty place, then the whole story
}
function open(i, seconds) { setPlaying(false); free = false; go(i + SHOW[i], seconds); }
function show() {
    const i = Math.min(LAST, Math.floor(want + 1e-6));
    line.value = want; line.style.setProperty('--done', want / LAST * 100 + '%');
    if (i === stage) return;
    stage = i;
    names.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    texts.forEach((t, k) => { t.hidden = k !== i; });
    line.setAttribute('aria-valuetext', names[i].textContent.trim());
    if (moved) history.replaceState(null, '', '#' + names[i].dataset.stage);
}
function setupPage() {
    line.addEventListener('input', () => { moved = true; free = false; tween = null; setPlaying(false); want = +line.value; });
    play.onclick = press;
    names.forEach((b, i) => { b.onclick = () => { moved = true; open(i, clamp(Math.abs(i + SHOW[i] - want) * 1.1, 1, 4)); }; });
    addEventListener('hashchange', () => { const i = names.findIndex(b => b.dataset.stage === location.hash.slice(1)); if (i >= 0) open(i, 1.5); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { tween = null; setPlaying(false); } });
}
const eye = V(), look = V(), a = V(), b = V();
function aimCamera(dt) {
    const k = clamp(calm ? stage : now - .5, 0, LAST - .5 + (now > LAST - .5 ? .5 : 0)), u = calm ? stage : now >= LAST ? LAST : k, i = Math.min(LAST - 1, Math.floor(u)), t = ease(u - i);
    eye.lerpVectors(a.set(...CAMERA[i][0]), b.set(...CAMERA[i + 1][0]), t);
    look.lerpVectors(a.set(...CAMERA[i][1]), b.set(...CAMERA[i + 1][1]), t);
    if (!calm) spin += dt;
    a.copy(eye).sub(look).applyAxisAngle(UP, Math.sin(spin * .09) * .16);                                                        // a slow swing round the site
    const tall = innerWidth / innerHeight < 1;
    eye.copy(look).addScaledVector(a, tall ? 1.45 : 1);
    const s = jump || calm ? 1 : 1 - Math.exp(-dt * 2.6);
    S.camera.position.lerp(eye, s); H.controls.target.lerp(look, s);
    S.camera.lookAt(H.controls.target);
    jump = false;
}
function drive() {
    const t = performance.now(), dt = clamp((t - last) / 1000, 0, .25);
    last = t; time += dt;
    if (!S) setupStage();
    if (tween) { tween.t += dt; const k = clamp(tween.t / tween.d); want = mix(tween.from, tween.to, ease(k)); if (k === 1) { const { then } = tween; tween = null; if (then) then(); } }
    else if (playing) { want = Math.min(LAST, want + dt / SECONDS[Math.min(LAST - 1, Math.floor(want))]); if (want === LAST) setPlaying(false); }
    now = jump || calm || Math.abs(want - now) < .0005 ? want : now + (want - now) * (1 - Math.exp(-dt * 9));
    show();
    // the card and the line cover a part of the picture: its middle moves to what they leave free
    const W = innerWidth, h = innerHeight, wide = W > 760;
    S.camera.setViewOffset(W, h, wide ? -Math.min(190, W * .13) : 0, wide ? 40 : -20, W, h);
    setBuild(now, dt);
    if (free) H.controls.update(); else aimCamera(dt);
}
function setupStage() {
    S = BILCampus.stage(); H = BILCampus.site(); scene = S.scene;
    H.renderer.localClippingEnabled = true;
    S.camera.near = .5; S.camera.fov = 48; S.camera.updateProjectionMatrix();
    Object.assign(H.controls, { enabled: true, minDistance: 14, maxDistance: 220 });
    H.controls.addEventListener('start', () => { free = true; });
    cut = plane(0, -1, 0, 60); rise = plane(0, -1, 0, 60); riseEntrance = plane(0, -1, 0, 60); riseDorm = plane(0, -1, 0, 60); sweepRoof = plane(0, 0, -1, 60);
    makeGround(); makeBuilding(); makeShell(); makeFloors(); makeIdea(); makeSite(); makeParty();
    const i = names.findIndex(n => n.dataset.stage === location.hash.slice(1));
    if (i >= 0) want = i + SHOW[i];
    $('#main').classList.add('is-live');
}

window.BILBuild = { set(B) { tween = null; setPlaying(false); want = B; free = false; jump = true; }, _state: () => ({ B: now, want, playing, stage, free, crews: crews.map(c => c.mesh.count) }) };
setupPage();
BILCampus.init($('#campus-canvas'), { walk: true, drive, date: DATE });
})();
