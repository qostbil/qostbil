// The 3D gallery (tour.html): a sheet of icons, one for each subject. A subject opens on its own: scrolling the page flies the camera
// from stop to stop, the cards tell the story, and every stop has a small 3D exhibition. In the history the lyceum builds itself.
// The texts are in tools/build_pages.py (TOUR); the flight lines in js/tour-path.js, made by tools/tour_path.js from STOPS below.
(function () {
'use strict';
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = (document.documentElement.lang === 'kk' ? '' : '../') + 'images/';

// The hour and the season are always the same here, whatever the real ones are: a summer evening, 18:00 in Qostanay (UTC+5)
const DATE = new Date(Date.UTC(2026, 5, 10, 18 - 5));

// ---------------------------------------------------------------- the stops
// ch = the subject it belongs to (CHAPTERS in tools/build_pages.py), eye = where the camera stands, look = what it looks at.
// via = the way from the stop before, or from the gallery for the first one of a subject: points in the air [x, y, z], or 'walk' = on foot, round the walls and up the stairs.
// watch = [share of the way, x, y, z]: from there on the camera looks at this point and not along its way.
// build = how much of the lyceum stands there, 0 .. 1. Metres, as in campusConfig. After a change run: node tools/tour_path.js
const STOPS = [
    { id: 'start', eye: [-66, 21, 56], look: [-36, 5, -4] },
    { id: 'history', ch: 'history', build: 0, eye: [-36, 3.2, 27], look: [-26, 5, -6], via: [[-58, 13, 46], [-46, 6, 36]] },
    { id: 'founded', ch: 'history', build: .14, eye: [-21, 5, 29], look: [-20, 6, 0], via: [[-29, 3.6, 29]] },
    { id: 'growth', ch: 'history', build: .52, eye: [-37, 25, 24], look: [-24, 5, -9], watch: [.5, -20, 6, -8],
      via: [[-19.4, 5.7, 18], [-19.2, 5.7, 8], [-19.2, 6.4, -4], [-19.2, 10, -15], [-20, 17, -26], [-30, 22, -34], [-46, 24, -22], [-52, 25, 4]] },
    { id: 'renamed', ch: 'history', build: .76, eye: [-4, 21, 26], look: [-20, 11, -6], watch: [0, -20, 9, -6], via: [[-24, 25, 34], [-12, 23, 33]] },
    { id: 'alumni', ch: 'history', build: .9, eye: [-74, 20, -30], look: [-38, 5, -6], watch: [0, -30, 6, -6], via: [[2, 20, 10], [2, 20, -6], [-8, 24, -38], [-36, 24, -44]] },
    { id: 'today', ch: 'history', build: 1, eye: [-62, 10, 40], look: [-40, 6, -4], watch: [0, -30, 6, -6], via: [[-94, 18, 0], [-86, 17, 24], [-70, 13.5, 33.5]] },
    { id: 'numbers', ch: 'history', build: 1, eye: [-34, 30, 72], look: [-14, 9, 0], watch: [0, -28, 8, -6], via: [[-54, 20, 60]] },
    { id: 'mission', ch: 'mission', eye: [-46.9, 1.8, -4.9], look: [-50.9, 1.5, -5.7], via: [[-52, 12, 40], [-47, 4.2, 23], [-48.3, 1.9, 9], 'walk'] },
    { id: 'values', ch: 'mission', eye: [-16.8, 1.8, -23.9], look: [-14.6, 1.6, -30], via: ['walk'] },
    { id: 'languages', ch: 'study', eye: [-16.8, 1.8, 10.8], look: [-14, 1.6, 6], via: [[-48, 12, 32], [-34, 5, 12], [-25, 2, 2], [-20.5, 1.8, 2], 'walk'] },
    { id: 'teachers', ch: 'study', eye: [-16.8, 5.68, .6], look: [-14.7, 5.6, -6.7], via: ['walk'] },
    { id: 'day', ch: 'study', eye: [-19.6, 13.42, -13], look: [-20.8, 13.3, -4], via: ['walk'] },
    { id: 'olympiad', ch: 'olympiad', eye: [-19.2, 9.55, -28], look: [-22.2, 9.4, -33], via: [[-60, 23, 22], [-46, 17, -16], [-31, 10.8, -27.5], [-24.5, 9.6, -28]] },
    { id: 'prep', ch: 'olympiad', eye: [58, 2.47, 14], look: [58.2, 2, 19.3], watch: [.3, 58, 2.6, 15], via: [[-19.2, 9.7, -34], [-17, 14, -42], [-6, 24, -36], [6, 27, 4], [30, 21, 36], [49.5, 9, 35], [53, 4.8, 28.5], [57.4, 2.9, 24], [58.1, 2.6, 21]] },
    { id: 'food', ch: 'food', eye: [-60.5, 2, -1.5], look: [-72, 1.3, -4.5], via: [[-70, 12, 34], [-70.5, 4, 14], [-69.6, 2.1, 2.7], [-67, 2.1, -2.2], [-62.8, 2, -3]] },
    { id: 'lunch', ch: 'food', eye: [-69, 2, -3], look: [-60, 1.4, -8], via: ['walk'] },
    { id: 'robots', ch: 'clubs', eye: [-13.2, 5.68, -27.4], look: [-15.4, 5.2, -31], via: [[-56, 20, 20], [-42, 14, -14], [-30, 7.5, -26], [-24.5, 5.9, -26], [-19.2, 5.68, -25.5], 'walk'] },
    { id: 'stage', ch: 'clubs', eye: [-50.5, 7.4, -3], look: [-62, 7.1, -3], via: ['walk'] },
    { id: 'sport', ch: 'sport', eye: [-68.5, 7.2, -1.5], look: [-81, 7.2, -4.5], via: [[-72, 15, 30], [-73.5, 8.6, 10], [-74.1, 7.5, 2.7], [-73, 7.4, -1]] },
    { id: 'team', ch: 'sport', eye: [17, 5, -10.5], look: [37, .6, -21],
      via: [[-73, 7.4, -1], [-74.1, 7.5, 2.7], [-73.5, 8.4, 9], [-62, 13, 21], [-36, 19, 27], [-12, 23, 24], [1, 22, 10], [9, 16, -1], [14.5, 10.5, -6]] },
    { id: 'dorm', ch: 'dorm', eye: [45.8, 2.47, 17.8], look: [53, 2.2, 14.6], via: [[-44, 25, 54], [-8, 24, 46], [24, 16, 36], [41, 8, 32], [44.8, 2.4, 28], 'walk'] },
    { id: 'family', ch: 'dorm', eye: [37.6, 5.23, 10.1], look: [36.8, 4.5, 5], via: ['walk'] },
    { id: 'night', ch: 'dorm', eye: [45.4, 5.23, 13.9], look: [45.4, 4.7, 19.6], via: ['walk'] },
    { id: 'support', ch: 'support', eye: [-17, 5.68, -15.7], look: [-13.4, 5.3, -14.4], via: [[-56, 20, 20], [-40, 14, -14], [-29, 7.5, -22], [-24.5, 5.9, -21.5], [-19.2, 5.68, -20], 'walk'] },
    { id: 'parents', ch: 'support', eye: [-19, 1.8, .2], look: [-23.2, 1.9, -5], via: ['walk'] },
    { id: 'health', ch: 'support', eye: [13.4, 2.47, 13.9], look: [14, 2, 19], watch: [.3, 13.6, 2.6, 15], via: [[-20.5, 1.9, 2], [-25, 2.6, 3.5], [-31, 8, 14], [-26, 17, 28], [-8, 20, 38], [12, 15, 42], [20.5, 8, 35], [18.5, 4.4, 28], [15, 2.8, 23.5], [14, 2.6, 21]] }
];

// ---------------------------------------------------------------- what stands at the stops
const AMBER = 0xf59a3c, loader = new THREE.TextureLoader();
const lit = (color, more) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.6, ...more });
const flat = more => new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, fog: false, toneMapped: false, ...more });

function words(text, height, color = '#fff') {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '800 120px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 60; c.height = 180;
    g.font = font; g.textBaseline = 'middle'; g.shadowColor = 'rgba(8,12,24,.75)'; g.shadowBlur = 22; g.fillStyle = color;
    g.fillText(text, 30, 94); g.fillText(text, 30, 94);
    const map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(height * c.width / c.height, height), flat({ map, depthWrite: false }));
}

// a picture in a dark frame with a lit edge; w, h of the picture in metres
function photo(src, w, h) {
    const g = new THREE.Group(), pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat({ color: 0x1b1e25, transparent: false }));
    loader.load(IMG + src, t => {
        t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
        const a = t.image.width / t.image.height, b = w / h;                       // fills the frame, cut in the middle
        if (a > b) { t.repeat.x = b / a; t.offset.x = (1 - b / a) / 2; } else { t.repeat.y = a / b; t.offset.y = (1 - a / b) / 2; }
        pic.material.map = t; pic.material.color.setHex(0xffffff); pic.material.needsUpdate = true;
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.05), lit(0x14161c));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.17, h + 0.17), flat({ color: AMBER, transparent: false }));
    frame.position.z = -0.03; glow.position.z = -0.05;
    g.add(pic, frame, glow);
    return g;
}

const box = (w, h, d, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'number' ? lit(color) : color); m.position.set(x, y, z); m.castShadow = true; return m; };
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };

function cup() {
    const gold = lit(0xffc23d, { metalness: 0.35, roughness: 0.25, emissive: 0x4a2c00 });
    const bowl = [[0, 0], [.09, 0], [.09, .03], [.03, .06], [.025, .14], [.1, .2], [.14, .3], [.15, .42], [.135, .42], [.12, .3], [.06, .21], [0, .19]].map(p => new THREE.Vector2(...p));
    const ears = [-1, 1].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(.07, .013, 8, 20), gold); m.position.set(k * .16, .33, 0); return m; });
    return group(new THREE.Mesh(new THREE.LatheGeometry(bowl, 32), gold), ...ears, box(.22, .08, .22, 0x23262e, 0, -.04, 0));
}

function robot() {
    const body = lit(0xeef1f5), dark = lit(0x1f2a44), eye = flat({ color: 0x5ee0ff, transparent: false }), amber = lit(AMBER);
    const eyes = [-.05, .05].map(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), eye); e.position.set(x, .02, .1); return e; });
    const head = group(box(.24, .17, .19, body), box(.19, .1, .02, dark, 0, .02, .09), ...eyes, box(.015, .08, .015, dark, 0, .12, 0), box(.035, .035, .035, amber, 0, .17, 0));
    head.position.y = .5;
    const arms = [-1, 1].map(k => { const a = group(box(.06, .24, .07, body, 0, -.12, 0), box(.07, .06, .08, amber, 0, -.26, 0)); a.position.set(k * .2, .36, 0); return a; });
    const wheels = [-1, 1].map(k => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .06, 20), dark); m.rotation.z = Math.PI / 2; m.position.set(k * .14, .08, 0); return m; });
    const g = group(box(.3, .27, .2, body, 0, .25, 0), box(.14, .08, .02, amber, 0, .28, .1), head, ...arms, ...wheels);
    g.userData.tick = t => { head.rotation.y = Math.sin(t * .9) * .5; arms[1].rotation.x = Math.PI; arms[1].rotation.z = .35 + Math.sin(t * 5) * .3; arms[0].rotation.x = Math.sin(t * 1.3) * .4; };
    return g;
}

function solid(draw, depth, mat) {                              // an outline made thick, centred
    const s = new THREE.Shape(); draw(s);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 20 }).center(), mat);
    return m;
}
const heart = () => solid(s => { s.moveTo(0, -.24); s.bezierCurveTo(-.42, .04, -.24, .32, 0, .12); s.bezierCurveTo(.24, .32, .42, .04, 0, -.24); }, .1, lit(0xe5484d, { roughness: .35, emissive: 0x300508 }));
const cross = () => solid(s => { const a = .08, b = .25; [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); }, .1, lit(0x35c274, { roughness: .35, emissive: 0x0a4a22 }));

function book(color) {
    const cover = lit(color), page = lit(0xfaf6ea), half = k => { const g = group(box(.2, .02, .28, cover, k * .1, 0, 0), box(.185, .03, .26, page, k * .1, .02, 0)); g.rotation.z = k * .35; return g; };
    return group(half(-1), half(1));
}

function ball(color) {
    const line = lit(0x2a1408), g = group(new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16), lit(color)));
    [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]].forEach(([x, y]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.1205, .003, 6, 40), line); m.rotation.set(x, y, 0); g.add(m); });
    return g;
}

function clock() {
    const face = new THREE.Mesh(new THREE.CircleGeometry(.75, 48), flat({ color: 0xf7f4ec, transparent: false })), rim = new THREE.Mesh(new THREE.TorusGeometry(.76, .045, 12, 64), lit(AMBER)), dark = lit(0x1b1e25);
    const marks = Array.from({ length: 12 }, (_, i) => { const m = box(i % 3 ? .025 : .05, i % 3 ? .08 : .14, .02, dark), a = i * Math.PI / 6; m.position.set(Math.sin(a) * .64, Math.cos(a) * .64, .04); m.rotation.z = -a; return m; });
    const hand = (l, w) => group(box(w, l, .02, dark, 0, l / 2 - .06, .1));
    const h = hand(.42, .05), m = hand(.6, .03), g = group(face, rim, ...marks, h, m);
    g.userData.tick = t => { const hour = 8.33 + t * .3 % 8.75; h.rotation.z = -hour * Math.PI / 6; m.rotation.z = -(hour % 1) * Math.PI * 2; };
    return g;
}

const mic = () => group(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.45, 10).translate(0, .72, 0), lit(0x2b2f38)), new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .03, 24), lit(0x2b2f38)), new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12).translate(0, 1.5, 0), lit(0x9aa2ae)));

let nth = 0;
function pupil(face, wave) {                                    // face = [x, z] the pupil looks along
    const g = BILStudent.make(nth++, 0.6), u = g.userData, phase = nth * 1.7;
    g.rotation.y = Math.atan2(face[0], face[1]);
    g.userData.tick = t => {
        u.arms[0].rotation.x = Math.sin(t * 1.1 + phase) * .06;
        if (wave) { u.arms[1].rotation.x = -2.5; u.arms[1].rotation.z = Math.sin(t * 5 + phase) * .25; } else u.arms[1].rotation.x = -.25 + Math.sin(t * 1.6 + phase) * .25;
    };
    return g;
}

// things of each stop: [object, x, y, z, turn about y, {spin, float, bounce, low = metres lower on an upright phone}]; the texts come from the page's card, so they are in its language
const THINGS = {
    mission: () => [[photo('gallery/i-love-bil.jpg', 3.3, 1.75), -44, 2.15, -12.15, 0], [pupil([-.3, 1], true), -46.6, .2, -10.2], [pupil([.5, 1]), -42.7, .2, -11.4]],
    history: () => [[words('1992', 5.5, '#ffb75e'), -27, 9, 2, -.35, { float: .2 }]],
    founded: () => [[words('1994', 4.6, '#ffb75e'), -22, 9.5, 6, .05, { float: .2 }]],
    growth: () => [[words('2004', 6, '#ffb75e'), -20, 20.5, -4, -.52, { float: .25, low: 5 }]],
    renamed: () => [[words('2016', 6, '#ffb75e'), -18, 22.5, -4, .43, { float: .25, low: 1.5 }]],
    alumni: () => [[words('1 103', 7, '#ffb75e'), -42, 14.5, -8, -2.16, { float: .25, low: 2 }]],
    today: () => [[words('35', 11, '#ffb75e'), -44, 18, -8, -.45, { float: .3, low: 4 }]],
    numbers: card => $$('dt', card).map((d, i) => [words(d.textContent.trim(), 4.6, i % 3 ? '#ffb75e' : '#ffffff'), [-32, -16][i % 2], [21, 15.5][i >> 1], 22, -.2, { float: .3 }]),
    languages: () => [['Сәлем!', -15.7, 2.15, 6.2], ['Привет!', -13.4, 2.4, 5.6], ['Hello!', -13.5, 1.75, 7], ['Merhaba!', -15.4, 1.55, 5.7]].map(([t, x, y, z], i) => [words(t, .52, i % 2 ? '#ffffff' : '#ffb75e'), x, y, z, -.42, { float: .06 }]),
    values: () => [0x1e6fb8, 0xc2410c, 0x2f8f5b, 0x7c3aed].map((c, i) => [book(c), -15.9 + i * .85, 1.65 + (i % 2) * .4, -27 - i * .7, .4, { spin: .4, float: .08 }]),
    teachers: () => [[photo('gallery/staff.jpg', 3, 2), -14.9, 5.75, -6.55, 0]],
    support: () => [[heart(), -14, 5.65, -14.6, -1.2, { spin: .5, float: .05 }]],
    robots: () => [[robot(), -15.3, 4.98, -30.9, .5, { size: 1.25 }]],
    olympiad: () => [[cup(), -21.3, 8.83, -30.6, 0, { spin: .7, size: 1.3 }], [photo('gallery/medals.jpg', 1.15, 1.5), -23.2, 9.6, -31.7, 1.15], [photo('gallery/olympiad-winners.jpg', 2.4, 1.5), -21, 9.65, -34.2, 0]],
    day: () => [[clock(), -21, 13.45, -5, Math.PI + .06]],
    lunch: () => [[words('12:15', .95, '#ffb75e'), -62.6, 2.4, -5.4, -1.05, { float: .04 }], [words('13:00', .95), -61.6, 1.7, -7.6, -1.05, { float: .04 }]],
    stage: () => [[mic(), -60.6, 5.75, -3, 0], [pupil([1, 0], true), -61.1, 5.75, -3], [pupil([1, .5]), -61.4, 5.75, -5.2], [pupil([1, -.5]), -61.4, 5.75, -.8], [words('TED Talks', 1.1, '#ff5a4d'), -62.9, 8.5, -3, Math.PI / 2]],
    sport: () => [[ball(0xd9651f), -73.5, 5.72, -4.6, 0, { bounce: 1.1, spin: 1 }], [ball(0xf3efe2), -75.2, 5.72, -1.6, 0, { bounce: .8, spin: 1.4 }], [photo('gallery/football.jpg', 4, 2.3), -82, 7.3, -4.7, Math.PI / 2 - .1], [pupil([1, .1]), -74.4, 5.6, -5.6]],
    dorm: () => [[pupil([-1, .4], true), 50.6, .87, 15.7], [pupil([-1, .1]), 51.8, .87, 17], [pupil([-.6, 1]), 53.4, .87, 14.4]],
    parents: () => [[photo('gallery/teachers-day.jpg', 1.8, 2), -23.45, 1.85, -4.6, Math.PI / 2]],
    health: () => [[cross(), 13.9, 2.55, 16.6, 0, { spin: .7, float: .05 }]],
    prep: () => [['E = mc²', 57.4, 2.55, 17], ['∫ x² dx', 58.8, 2.2, 17.4], ['π ≈ 3,14', 57.6, 1.95, 18.2], ['H₂O', 58.7, 2.7, 18.4]].map(([t, x, y, z], i) => [words(t, .34, i % 2 ? '#ffffff' : '#ffb75e'), x, y, z, Math.PI, { float: .05 }]),
    family: () => [[heart(), 36.9, 5, 6.2, 0, { spin: .5, float: .05 }]]
};

// ---------------------------------------------------------------- the page
const main = document.getElementById('main'), allSections = $$('.stop');
const dock = document.querySelector('.tour-dock'), play = document.getElementById('tour-play'), veil = document.querySelector('.tour-veil');
const place = document.getElementById('tour-place'), bar = document.querySelector('.tour-bar i');
let live = false, rests = [0], shift = [], current = -1, playing = false, tween = null, hold = 0, crawl = 0, jump = true;

// the open subject: the gallery first, then the stops of the subject
let chapter = null, stops, sections, cards, lines, lastStop, stopAngles;
const V = p => new THREE.Vector3(...p);
const angles = (from, to) => [Math.atan2(from.x - to.x, from.z - to.z), Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z))];
function openChapter(ch) {
    chapter = ch;
    stops = STOPS.filter((s, i) => !i || s.ch === ch);
    sections = stops.map(s => document.getElementById(s.id));
    cards = sections.map(s => s.querySelector('.stop-card'));
    lastStop = stops.length - 1;
    stopAngles = stops.map(s => angles(V(s.eye), V(s.look)));
    lines = stops.map((s, i) => {
        if (!i) return null;
        const pts = window.BIL_TOUR_PATH[s.id], curve = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
        curve.arcLengthDivisions = pts.length * 12;
        return { curve, len: curve.getLength(), air: s.via.some(v => v !== 'walk') };
    });
    allSections.forEach(s => { s.hidden = !sections.includes(s); s.classList.toggle('is-last', ch && s === sections[lastStop]); });
    current = -1;
    layout();
}

// where each card rests on the screen, and how much scrolling the way to the next one takes
function layout() {
    const H = innerHeight, wide = innerWidth > 900;
    sections.forEach((s, i) => { s.style.marginTop = i ? Math.round(H * ('build' in stops[i] ? 2.6 : clamp(.75 + lines[i].len * .018, .9, 1.9))) + 'px' : ''; });
    rests = cards.map(c => {
        const top = c.getBoundingClientRect().top + scrollY, h = c.offsetHeight;
        return Math.max(0, Math.round(top - (wide ? Math.max(84, (H - 70 - h) / 2) : Math.max(H * .36, H - 92 - h))));
    });
    // the picture moves into the part of the screen that the card leaves free
    shift = cards.map((c, i) => (!i ? [0, 0] : wide ? [(c.offsetWidth / 2 + 20) * (sections[i].classList.contains('right') ? 1 : -1), 0] : [0, (H - (c.getBoundingClientRect().top + scrollY - rests[i])) / 2]));
}

const nearest = () => rests.reduce((b, r, i) => (Math.abs(r - scrollY) < Math.abs(rests[b] - scrollY) ? i : b), 0);
function goTo(i) {
    i = clamp(i, 0, lastStop);
    if (i === nearest() && Math.abs(scrollY - rests[i]) < 2) return;
    const from = scrollY, to = rests[i], one = Math.abs(i - nearest()) <= 1;
    if (calm || !one) { scrollTo({ top: to, behavior: 'instant' }); if (!one) jump = true; tween = null; return; }
    const w = Math.max(i, nearest()), slow = 'build' in stops[w] ? 1.7 : 1;
    tween = { from, to, t: 0, d: slow * clamp(2.4 + lines[w].len * .055, 2.6, 7.5) };
}
function setPlaying(on) {
    playing = on; hold = on ? 1.2 : 0;
    play.setAttribute('aria-pressed', on);
    if (!on) tween = null;
}
const reading = i => 3 + cards[i].textContent.trim().split(/\s+/).length * .3;       // seconds

function setCurrent(i) {
    if (i === current) return;
    current = i;
    allSections.forEach(s => s.classList.toggle('is-on', s === sections[i]));
    main.classList.toggle('is-gallery', !i);
    place.textContent = sections[i].querySelector('.stop-place').textContent;
    document.getElementById('tour-prev').disabled = i === 0;
    document.getElementById('tour-next').disabled = i === lastStop;
    if (i === lastStop) setPlaying(false);
    if (location.hash.slice(1) !== (i ? stops[i].id : '')) history.replaceState(null, '', i ? '#' + stops[i].id : location.pathname + location.search);
}

// to a stop by its id: from the gallery the camera flies there, from another subject it starts at the gallery again
function visit(id) {
    const s = STOPS.find(q => q.id === id) || STOPS[0], far = s.ch !== chapter;
    setPlaying(false);
    if (far && s.ch) openChapter(s.ch);
    if (far) { scrollTo({ top: 0, behavior: 'instant' }); if (current) { jump = true; flash(); } }
    if (s.ch) goTo(stops.indexOf(s));
}
function land(id) {                                             // straight there, without a flight
    const s = STOPS.find(q => q.id === id) || STOPS[0];
    setPlaying(false);
    if (s.ch !== chapter || !stops) openChapter(s.ch);
    scrollTo({ top: rests[stops.indexOf(s)], behavior: 'instant' });
    jump = true;
}

function setupPage() {
    document.getElementById('tour-prev').onclick = () => { setPlaying(false); goTo(nearest() - 1); };
    document.getElementById('tour-next').onclick = () => { setPlaying(false); goTo(nearest() + 1); };
    play.onclick = () => setPlaying(!playing);
    main.addEventListener('click', e => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || !live || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        history.pushState(null, '', a.hash);
        visit(a.hash.slice(1));
    });
    addEventListener('popstate', () => { if (live) land(location.hash.slice(1)); });
    const stop = () => { if (tween || playing) setPlaying(false); };
    addEventListener('wheel', stop, { passive: true });
    addEventListener('touchmove', stop, { passive: true });
    addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) || (e.key === ' ' && !e.target.closest('button, a'))) stop(); });
    // a card reached with the Tab key or a screen reader brings the camera with it
    allSections.forEach(s => s.addEventListener('focusin', () => { const i = live ? sections.indexOf(s) : -1; if (i >= 0 && !tween && i !== nearest()) goTo(i); }));
    let width = innerWidth, height = innerHeight;
    addEventListener('resize', () => {
        if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;          // only the phone's address bar
        width = innerWidth; height = innerHeight;
        if (!live) return;
        const i = nearest(); layout(); scrollTo({ top: rests[i], behavior: 'instant' });
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
}

// ---------------------------------------------------------------- the flight
let S = null, lamp = null, dust = null, clockT = 0, seen = 0, side = null, lastEye = null, kick = 0;
const shown = {}, eye = new THREE.Vector3(), aim = new THREE.Vector3(), a1 = new THREE.Vector3(), mouse = { x: 0, y: 0, sx: 0, sy: 0 };

const turn = (a, b, t) => [a[0] + Math.atan2(Math.sin(b[0] - a[0]), Math.cos(b[0] - a[0])) * t, mix(a[1], b[1], t)];

function exhibition(i) {
    const s = stops[i];
    if (shown[s.id]) return shown[s.id];
    const g = new THREE.Group(), things = (THINGS[s.id] ? THINGS[s.id](cards[i]) : []).map(([o, x, y, z, ry = o.rotation.y, more = {}], n) => {
        if (more.low && innerWidth < innerHeight * .8) y -= more.low;         // out from under the buttons
        o.position.set(x, y, z); o.rotation.y = ry;
        g.add(o);
        return { o, y, ry, n, ...more };
    });
    S.scene.add(g);
    return (shown[s.id] = { g, things });
}

function showThings(i, k, on) {                                 // k = 0 folded away .. 1 all there
    if (!on && !shown[stops[i].id]) return;
    const e = exhibition(i);
    e.g.visible = on && k > 0;
    if (!e.g.visible) return;
    e.things.forEach(({ o, y, ry, n, spin, float, bounce, size = 1 }) => {
        const a = calm ? 1 : ease(k * (1 + e.things.length * .15) - n * .15), t = calm ? 0 : clockT;
        o.visible = a > 0.001;
        o.scale.setScalar(size * Math.max(a, .001));
        o.position.y = y - (1 - a) * .5 + (float ? Math.sin(t * 1.3 + n * 1.9) * float : 0) + (bounce ? Math.abs(Math.sin(t * 2.6 / bounce)) * bounce + .12 : 0);
        o.rotation.y = ry + (1 - a) * 1.4 + (spin ? t * spin : 0);
        if (o.userData.tick) o.userData.tick(t);
    });
}

// ---- the lyceum builds itself: the floors come together piece by piece, then the outer walls, windows and roofs ----
const luck = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
let pieces = null, site = null;                                 // pieces = while some of the lyceum is still in the air
function takeApart() {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), turned = new THREE.Quaternion();
    let n = 0;
    pieces = [];
    const add = (at, d, move) => {
        const a = ++n, off = [(luck(a) - .5) * 34, 9 + luck(a + .3) * 20, (luck(a + .6) - .5) * 34], twist = (luck(a + .9) - .5) * 7;
        pieces.push({ at, d, k: -1, move, n: a, off, twist });
    };
    const flies = (o, at) => {
        const p = o.position.clone(), s = o.scale.clone(), r0 = o.rotation.y;
        add(at, .08, (k, off, r) => {
            o.visible = k > 0;
            o.position.set(p.x + off[0], p.y + off[1], p.z + off[2]); o.rotation.y = r0 + r; o.scale.copy(s).multiplyScalar(k === 1 ? 1 : .25 + .75 * k);
        });
    };
    S.walk.floors.filter(g => g.userData.k !== 'dormitory').forEach(g => g.traverse(o => {
        if (o.isMesh && !o.isInstancedMesh) flies(o, .5);         // the roof
        if (!o.isInstancedMesh) return;
        for (let i = 0; i < o.count; i++) {
            const home = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
            o.getMatrixAt(i, home); home.decompose(p, q, s);
            const y = v.copy(p).applyMatrix4(o.matrixWorld).y;
            add(.02 + y / 16 * .46 + luck(n) * .07, .1, (k, off, r) => {
                if (k === 1) m.copy(home);
                else { v.set(p.x + off[0], p.y + off[1], p.z + off[2]); turned.setFromAxisAngle(up, r).multiply(q); m.compose(v, turned, one.copy(s).multiplyScalar(k && .25 + .75 * k)); }
                o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true;
            });
        }
    }));
    S.shells.forEach(g => { g.updateMatrixWorld(true); g.traverse(o => {
        if (!o.isMesh) return;
        const y0 = o.position.y, tall0 = o.scale.y, b = new THREE.Box3().setFromObject(o), y = (b.min.y + b.max.y) / 2, tall = b.max.y - b.min.y;
        if (tall > 4) return add(.52, .34, k => {               // the walls grow out of the ground
            o.visible = k > 0; o.scale.y = tall0 * Math.max(k, .001); o.position.y = y0 - (y - b.min.y) * (1 - k);
        });
        flies(o, .54 + Math.max(0, y) / 20 * .32 + luck(n) * .05);
    }); });
}

function crane(x, z, h, turnAt) {
    const steel = lit(AMBER), dark = lit(0x2b2f38), jib = new THREE.Group(), mast = new THREE.Group();
    for (let y = 0; y < h; y += 1.6) mast.add(box(.14, 1.6, .14, steel, -.5, y + .8, -.5), box(.14, 1.6, .14, steel, .5, y + .8, -.5), box(.14, 1.6, .14, steel, -.5, y + .8, .5), box(.14, 1.6, .14, steel, .5, y + .8, .5), box(1.1, .1, 1.1, steel, 0, y, 0));
    const load = group(box(.05, 9, .05, dark, 0, -4.5, 0), box(3, .3, 1.8, lit(0xd8dce2), 0, -9, 0));
    load.position.x = 15;
    jib.add(box(23, .35, .7, steel, 9, .3, 0), box(23, .1, .1, steel, 9, 1.5, 0), box(.25, 3, .25, steel, 0, 1.5, 0), box(2.2, 1.6, 1.4, dark, -3.4, -.4, 0), box(1.3, 1.5, 1.3, lit(0xeef1f5), 0, -.9, 1), load);
    jib.position.y = h;
    const g = group(mast, jib);
    g.position.set(x, 0, z);
    g.userData.tick = t => { jib.rotation.y = turnAt + Math.sin(t * .22 + turnAt) * .9; load.position.x = 13 + Math.sin(t * .31 + turnAt) * 4; };
    return g;
}
function makeSite() {                                           // the plan drawn in light, and two cranes
    site = group(crane(-31, 7, 27, 0), crane(-7, -20, 30, 2.6));
    site.userData.plan = new THREE.LineBasicMaterial({ color: 0x5ee0ff, transparent: true, fog: false, toneMapped: false });
    S.shells.forEach(g => {
        const b = new THREE.Box3().setFromObject(g), d = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(d.x, d.y, d.z)), site.userData.plan);
        l.position.copy(c); site.add(l);
    });
    S.scene.add(site);
}

function setBuild(B) {                                          // 0 = an empty place .. 1 = as it is today
    if (B >= 1 && !pieces) return;
    if (!site) makeSite();
    if (!pieces) takeApart();
    S.shells.forEach(g => { g.visible = true; });
    S.walk.floors.forEach(g => { g.visible = g.userData.k !== 'dormitory'; });
    pieces.forEach(p => {
        const k = clamp((B - p.at) / p.d);
        if (k === p.k && (k === 0 || k === 1)) return;
        p.k = k;
        const e = 1 - (1 - k) ** 3, w = 1 - e, bob = calm ? 0 : Math.sin(clockT * 1.1 + p.n) * .5;
        p.move(e, [p.off[0] * w, (p.off[1] + bob) * w, p.off[2] * w], (p.twist + bob * .3) * w);
    });
    const up = ease(Math.min(B * 9 + .35, (1 - B) * 7));
    site.visible = B < 1;
    site.userData.plan.opacity = clamp((1 - B) * 1.6);
    site.children.forEach(c => { if (c.userData.tick) { c.scale.set(1, Math.max(up, .001), 1); c.userData.tick(calm ? 0 : clockT); } });
    if (B >= 1) { pieces = null; S.showSide(); }
}

// the history has an empty yard: the trees, the pitch and the warehouse go into the ground, the pupils are not there (user's decision)
let bare = 0;
function setBare(k) {                                           // 0 = the yard of today .. 1 = empty
    if (k === bare) return;
    bare = k;
    S.walk.empty = k > 0;
    S.around.forEach(o => { o.userData.tall ??= o.scale.y; o.visible = k < 1; o.scale.y = o.userData.tall * Math.max(1 - ease(k), .001); });
}

function makeDust() {
    const n = 260, pos = new Float32Array(n * 3), c = document.createElement('canvas');
    for (let i = 0; i < n * 3; i++) pos[i] = Math.random() * 10;
    c.width = c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(1, 'rgba(255,226,170,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: .035, map: new THREE.CanvasTexture(c), transparent: true, opacity: .7, depthWrite: false, fog: false }));
    dust.frustumCulled = false;
    dust.userData.home = pos.slice();
    S.scene.add(dust);
}
function updateDust(inside) {                                   // a cube of motes that goes along with the camera
    dust.visible = inside && !calm;
    if (!dust.visible) return;
    const p = dust.geometry.attributes.position, h = dust.userData.home, c = [eye.x, eye.y, eye.z], B = 10;
    for (let i = 0; i < p.array.length; i++) {
        const a = i % 3, v = h[i] + (a === 1 ? clockT * .05 : Math.sin(clockT * .2 + i) * .3);
        p.array[i] = c[a] + ((v - c[a]) % B + B) % B - B / 2;
    }
    p.needsUpdate = true;
}

function flash() { if (!calm) veil.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' }); }

let frameAt = 0;
function drive() {
    if (!S) setupStage();
    const now = performance.now(), dt = clamp((now - frameAt) / 1000, 0, .4);      // real time, so a slow phone gets fewer frames and not a slower journey
    frameAt = now;
    clockT += dt;

    // the page moves by itself: to the next stop, or through all of them
    if (tween) {
        tween.t += dt;
        const k = clamp(tween.t / tween.d), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
        scrollTo({ top: mix(tween.from, tween.to, e), behavior: 'instant' });
        if (k === 1) { tween = null; if (playing) hold = reading(nearest()); }
    } else if (playing && (hold -= dt) < 0) goTo(nearest() + 1);
    else if (playing) {                                          // a card longer than the screen moves up while one reads
        const left = cards[nearest()].getBoundingClientRect().bottom - (innerHeight - 96);
        if (left > 1 && scrollY >= rests[nearest()] - 1) { crawl += left * dt / Math.max(dt, hold - 2); if (crawl >= 1) { scrollBy({ top: Math.floor(crawl), behavior: 'instant' }); crawl %= 1; } }
    }

    seen = jump || calm ? scrollY : seen + (scrollY - seen) * (1 - Math.exp(-dt * 7));
    let i = 0;
    while (i < lastStop - 1 && seen >= rests[i + 1]) i++;
    const H = innerHeight, tall = Math.max(0, cards[i].offsetHeight - H * .6), start = rests[i] + H * .16 + tall, stop = rests[i + 1] - H * .1;
    let t = lastStop ? clamp((seen - start) / Math.max(1, stop - start)) : 0;      // only the gallery is open: nowhere to go yet
    if (calm) { veil.style.opacity = Math.sin(Math.PI * t); t = t < .5 ? 0 : 1; }
    const e = t < 1 ? mix(t, ease(t), .7) : 1, n1 = Math.min(i + 1, lastStop), line = lines[n1], A = stops[i], B = stops[n1];
    setCurrent(t < .5 ? i : i + 1);

    // eye on the line, looking ahead along it; near the stops at what there is to see
    let look = stopAngles[n1];
    if (line) {
        line.curve.getPointAt(e, eye);
        line.curve.getPointAt(Math.min(1, e + (line.air ? 9 : 2.6) / line.len), aim);
    } else aim.copy(eye.set(...A.eye));
    if (aim.distanceTo(eye) > .4) {
        const out = clamp(3 / line.len, .12, .3), into = clamp((line.air ? 16 : 4.5) / line.len, .2, .45);
        look = turn(stopAngles[i], angles(eye, aim), ease(e / out));
        look = turn(look, stopAngles[i + 1], ease((e - 1 + into) / into));
    }
    if (line && B.watch) look = turn(look, turn(angles(eye, V(B.watch.slice(1))), stopAngles[n1], ease(1 - (1 - e) / ('build' in B ? .25 : 6 / line.len))), ease((e - B.watch[0]) * 6));
    if (e === 0) look = stopAngles[i];

    // a slow breath of the camera while one reads, and it follows the mouse a little
    const rest = 1 - ease(Math.min(t, 1 - t) * 5), sway = calm ? 0 : rest;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
    const yaw = look[0] + sway * (Math.sin(clockT * (e || i ? .25 : .12)) * (e || i ? .035 : .16) - mouse.sx * .1), pitch = look[1] + sway * (Math.sin(clockT * .19) * .012 - mouse.sy * .06);
    const cam = S.camera, smoothTurn = jump || calm || !lastEye ? 1 : 1 - Math.exp(-dt * 9), turned = turn([cam.rotation.y, cam.rotation.x], [yaw, pitch], smoothTurn);
    cam.position.copy(eye);
    cam.rotation.set(turned[1], turned[0], 0, 'YXZ');

    // wider angle at speed; the scene slides out from under the card
    const speed = lastEye && dt && !jump ? eye.distanceTo(lastEye) / dt : 0;
    kick += (clamp(speed / 22) * 16 - kick) * Math.min(1, dt * 4);
    const W = innerWidth, V2 = W / H, from = shift[i], to = shift[n1], w0 = 1 - ease(t * 3), w1 = ease(t * 3 - 2);
    cam.fov = (V2 < .8 ? 74 : 58) + (calm ? 0 : kick);
    cam.setViewOffset(W, H, from[0] * w0 + to[0] * w1, from[1] * w0 + to[1] * w1, W, H);
    lastEye = (lastEye || new THREE.Vector3()).copy(eye);

    // through a wall or a window: the outside and the inside of the buildings change places
    S.walk.pos.set(eye.x, 0, eye.z); S.walk.feet = eye.y - 1.6;
    setBuild(mix(A.build ?? 1, B.build ?? 1, t));
    setBare(mix(+(A.ch === 'history'), +(B.ch === 'history'), clamp(t * 1.6)));
    const b = pieces ? null : eye.y < 15.5 ? S.buildingAt(eye.x, eye.z) : null, now2 = b && b.k === 'dormitory' ? 'dorm' : b ? 'school' : null;
    if (!pieces && now2 !== side) { if (side !== null || now2) S.showSide(); side = now2; if (!jump) flash(); }
    main.classList.toggle('is-inside', !!now2);

    // the exhibitions of the two stops around
    Object.entries(shown).forEach(([id, s]) => { if (id !== A.id && id !== B.id) s.g.visible = false; });
    showThings(i, 1 - clamp((t - .45) / .15), t < .6);
    if (n1 > i) showThings(n1, clamp((t - .55) / .42), t > .55);
    lamp.intensity = now2 ? .55 : 0;
    a1.copy(V(A.look)).lerp(V(B.look), ease(t * 2 - .5));
    lamp.position.copy(eye).lerp(a1, .55); lamp.position.y = eye.y + .7;
    updateDust(!!now2);

    bar.style.transform = `scaleX(${clamp(seen / (rests[lastStop] || 1))})`;
    jump = false;
}

function setupStage() {
    S = BILCampus.stage();
    lamp = new THREE.PointLight(0xffd9a6, 0, 16, 1.6);
    S.scene.add(lamp);
    makeDust();
    S.buildDormFloors();
    S.walk.floors.forEach(g => g.traverse(o => { if (o.isSprite) o.visible = false; }));      // the cards name the rooms
    S.walk.lamp.intensity = .06;                                 // darker than the walk: the light belongs to the exhibitions
    live = true;
    main.classList.add('is-live');
    land(location.hash.slice(1));
    if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.BILTour = { STOPS, _state: () => ({ rests, seen, id: stops[Math.max(0, current)].id, side, building: !!pieces, playing, tween }), _jump(id, t = 0) { land(id); const i = stops.findIndex(s => s.id === id); if (t) scrollTo({ top: mix(rests[i], rests[i + 1], t), behavior: 'instant' }); } };
setupPage();
BILCampus.init(document.getElementById('campus-canvas'), { walk: true, drive, date: DATE });
})();
