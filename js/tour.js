// The guided journey (tour.html): one day at the lyceum. Scrolling the page flies the camera from stop to stop,
// the cards of the page tell the story, and every stop has a small 3D exhibition of its own.
// The texts are in tools/build_pages.py (TOUR); the flight lines in js/tour-path.js, made by tools/tour_path.js from STOPS below.
(function () {
'use strict';
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = (document.documentElement.lang === 'kk' ? '' : '../') + 'images/';

// ---------------------------------------------------------------- the stops
// eye = where the camera stands, look = what it looks at, hour = time of day there.
// via = the way from the stop before: points in the air [x, y, z], or 'walk' = on foot, round the walls and up the stairs.
// Metres, as in campusConfig. After a change run: node tools/tour_path.js
const STOPS = [
    { id: 'start', hour: 8, eye: [-66, 21, 56], look: [-36, 5, -4] },
    { id: 'mission', hour: 8.4, eye: [-47.5, 1.8, -3], look: [-44, 2, -12.3], via: [[-52, 12, 40], [-47, 4.2, 23], [-48.3, 1.9, 9], 'walk'] },
    { id: 'history', hour: 8.8, eye: [-19, 1.8, .2], look: [-23.2, 1.9, -5], via: ['walk'] },
    { id: 'numbers', hour: 9.2, eye: [-20.8, 1.8, -3], look: [-20.8, 1.75, -9.5], via: ['walk'] },
    { id: 'languages', hour: 9.7, eye: [-16.8, 1.8, 10.8], look: [-14, 1.6, 6], via: ['walk'] },
    { id: 'values', hour: 10.2, eye: [-16.8, 1.8, -23.9], look: [-14.6, 1.6, -30], via: ['walk'] },
    { id: 'teachers', hour: 10.5, eye: [-16.8, 5.68, .6], look: [-14.7, 5.6, -6.7], via: ['walk'] },
    { id: 'support', hour: 10.8, eye: [-17, 5.68, -15.7], look: [-13.4, 5.3, -14.4], via: ['walk'] },
    { id: 'robots', hour: 11.1, eye: [-13.2, 5.68, -27.4], look: [-15.4, 5.2, -31], via: ['walk'] },
    { id: 'olympiad', hour: 11.5, eye: [-19.2, 9.55, -28], look: [-22.2, 9.4, -33], via: ['walk'] },
    { id: 'day', hour: 12, eye: [-19.6, 13.42, -13], look: [-20.8, 13.3, -4], via: ['walk'] },
    { id: 'food', hour: 12.5, eye: [-60.5, 2, -1.5], look: [-72, 1.3, -4.5],
      via: [[-21.4, 13.6, -9.3], [-24, 13.6, -9.3], [-29, 14.4, -8], [-36, 17, 6], [-50, 15, 22], [-65, 8, 22], [-70, 3, 13], [-69.6, 2.1, 2.7], [-67, 2.1, -2.2], [-62.8, 2, -3]] },
    { id: 'stage', hour: 14.5, eye: [-50.5, 7.4, -3], look: [-62, 7.1, -3], via: [[-58.3, 1.8, -3], 'walk'] },
    { id: 'sport', hour: 15.5, eye: [-68.5, 7.2, -1.5], look: [-81, 7.2, -4.5], via: ['walk'] },
    { id: 'team', hour: 16, eye: [17, 5, -10.5], look: [37, .6, -21],
      via: [[-73, 7.4, -1], [-74.1, 7.5, 2.7], [-73.5, 8.4, 9], [-62, 13, 21], [-36, 19, 27], [-12, 23, 24], [1, 22, 10], [9, 16, -1], [14.5, 10.5, -6]] },
    { id: 'dorm', hour: 16.4, eye: [45.8, 2.47, 17.8], look: [53, 2.2, 14.6],
      via: [[14, 11, -6], [3, 15, 0], [0, 14, 13], [8, 15, 29], [29, 15, 29], [41, 9, 31], [44.8, 2.4, 28], 'walk'] },
    { id: 'health', hour: 16.75, eye: [13.4, 2.47, 13.9], look: [14, 2, 19], via: ['walk'] },
    { id: 'study', hour: 19, eye: [58, 2.47, 14], look: [58.2, 2, 19.3], via: ['walk'] },
    { id: 'family', hour: 20.5, eye: [37.6, 5.23, 10.1], look: [36.8, 4.5, 5], via: ['walk'] },
    { id: 'night', hour: 21.5, eye: [45.4, 5.23, 13.9], look: [45.4, 4.7, 19.6], via: ['walk'] },
    { id: 'finish', hour: 22, eye: [-34, 34, 74], look: [2, 4, 2], via: [[45.37, 5.08, 17.5], [45.37, 5.08, 20.2], [45, 7, 27], [38, 14, 42], [14, 24, 62], [-14, 31, 72]] }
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
    const marks = Array.from({ length: 12 }, (_, i) => { const m = box(i % 3 ? .025 : .05, i % 3 ? .08 : .14, .02, dark), a = i * Math.PI / 6; m.position.set(Math.sin(a) * .64, Math.cos(a) * .64, .01); m.rotation.z = -a; return m; });
    const hand = (l, w) => group(box(w, l, .02, dark, 0, l / 2 - .06, .03));
    const h = hand(.42, .05), m = hand(.6, .03), g = group(face, rim, ...marks, h, m);
    g.userData.tick = (t, hour) => { h.rotation.z = -hour * Math.PI / 6; m.rotation.z = -(hour % 1) * Math.PI * 2; };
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

// things of each stop: [object, x, y, z, turn about y, {spin, float, bounce}]; the texts come from the page's card, so they are in its language
const THINGS = {
    mission: () => [[photo('gallery/i-love-bil.jpg', 3.3, 1.75), -44, 2.15, -12.15, 0], [pupil([-.3, 1], true), -46.6, .2, -10.2], [pupil([.5, 1]), -42.7, .2, -11.4]],
    history: () => [[photo('gallery/school.jpg', 1.7, 2), -23.45, 1.85, -5.1, Math.PI / 2], [words('1992', .85, '#ffb75e'), -23.2, 2, -2.6, Math.PI / 2, { float: .03 }],
        [words('35', 1.6, '#ffb75e'), -23.2, 2.05, -7.6, Math.PI / 2, { float: .03 }]],
    numbers: card => $$('dt', card).map((d, i) => [words(d.textContent.trim(), .95, i % 3 ? '#ffb75e' : '#ffffff'), [-22, -19.6][i % 2], [2.45, 1.4][i >> 1], -8.6 - i * .5, 0, { float: .05 }]),
    languages: () => [['Сәлем!', -15.7, 2.15, 6.2], ['Привет!', -13.4, 2.4, 5.6], ['Hello!', -13.5, 1.75, 7], ['Merhaba!', -15.4, 1.55, 5.7]].map(([t, x, y, z], i) => [words(t, .52, i % 2 ? '#ffffff' : '#ffb75e'), x, y, z, -.42, { float: .06 }]),
    values: () => [0x1e6fb8, 0xc2410c, 0x2f8f5b, 0x7c3aed].map((c, i) => [book(c), -15.9 + i * .85, 1.65 + (i % 2) * .4, -27 - i * .7, .4, { spin: .4, float: .08 }]),
    teachers: () => [[photo('gallery/staff.jpg', 3, 2), -14.9, 5.75, -6.55, 0]],
    support: () => [[heart(), -14, 5.65, -14.6, -1.2, { spin: .5, float: .05 }]],
    robots: () => [[robot(), -15.3, 4.98, -30.9, .5, { size: 1.25 }]],
    olympiad: () => [[cup(), -21.3, 8.83, -30.6, 0, { spin: .7, size: 1.3 }], [photo('gallery/medals.jpg', 1.15, 1.5), -23.2, 9.6, -31.7, 1.15], [photo('gallery/olympiad-winners.jpg', 2.4, 1.5), -21, 9.65, -34.2, 0]],
    day: () => [[clock(), -21, 13.45, -5, .06]],
    food: () => [[words('12:15', .95, '#ffb75e'), -69.5, 2.5, -3, 1.45, { float: .04 }], [words('13:00', .95), -69.5, 1.75, -5.4, 1.45, { float: .04 }]],
    stage: () => [[mic(), -60.6, 5.75, -3, 0], [pupil([1, 0], true), -61.1, 5.75, -3], [pupil([1, .5]), -61.4, 5.75, -5.2], [pupil([1, -.5]), -61.4, 5.75, -.8], [words('TED Talks', 1.1, '#ff5a4d'), -62.9, 8.5, -3, Math.PI / 2]],
    sport: () => [[ball(0xd9651f), -73.5, 5.72, -4.6, 0, { bounce: 1.1, spin: 1 }], [ball(0xf3efe2), -75.2, 5.72, -1.6, 0, { bounce: .8, spin: 1.4 }], [photo('gallery/football.jpg', 4, 2.3), -82, 7.3, -4.7, Math.PI / 2 - .1], [pupil([1, .1]), -74.4, 5.6, -5.6]],
    dorm: () => [[pupil([-1, .4], true), 50.6, .87, 15.7], [pupil([-1, .1]), 51.8, .87, 17], [pupil([-.6, 1]), 53.4, .87, 14.4]],
    health: () => [[cross(), 13.9, 2.55, 16.6, 0, { spin: .7, float: .05 }]],
    study: () => [['E = mc²', 57.4, 2.55, 17], ['∫ x² dx', 58.8, 2.2, 17.4], ['π ≈ 3,14', 57.6, 1.95, 18.2], ['H₂O', 58.7, 2.7, 18.4]].map(([t, x, y, z], i) => [words(t, .34, i % 2 ? '#ffffff' : '#ffb75e'), x, y, z, Math.PI, { float: .05 }]),
    family: () => [[photo('gallery/teachers-day.jpg', 1.5, 1.7), 36.9, 5.1, 5.15, 0]]
};

// ---------------------------------------------------------------- the page
const main = document.getElementById('main'), sections = $$('.stop'), cards = sections.map(s => s.querySelector('.stop-card'));
const dock = document.querySelector('.tour-dock'), play = document.getElementById('tour-play'), veil = document.querySelector('.tour-veil');
const place = document.getElementById('tour-place'), time = document.getElementById('tour-time'), bar = document.querySelector('.tour-bar i');
const list = document.getElementById('tour-list'), links = $$('[data-stop]', list);
let live = false, rests = [0], shift = [], current = -1, playing = false, tween = null, hold = 0, crawl = 0;

const lines = STOPS.map((s, i) => {
    const pts = (window.BIL_TOUR_PATH || {})[s.id];
    if (!i || !pts) return null;
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
    curve.arcLengthDivisions = pts.length * 12;
    return { curve, len: curve.getLength(), air: s.via.some(v => v !== 'walk') };
});

// where each card rests on the screen, and how much scrolling the way to the next one takes
function layout() {
    const H = innerHeight, wide = innerWidth > 900;
    sections.forEach((s, i) => { s.style.marginTop = i && live ? Math.round(H * clamp(.75 + lines[i].len * .018, .9, 1.9)) + 'px' : ''; });
    rests = cards.map(c => {
        const top = c.getBoundingClientRect().top + scrollY, h = c.offsetHeight;
        return Math.max(0, Math.round(top - (wide ? Math.max(84, (H - 70 - h) / 2) : Math.max(H * .36, H - 92 - h))));
    });
    // the picture moves into the part of the screen that the card leaves free
    shift = cards.map((c, i) => (wide ? [(c.offsetWidth / 2 + 20) * (sections[i].classList.contains('right') ? 1 : -1), 0] : [0, (H - (c.getBoundingClientRect().top + scrollY - rests[i])) / 2]));
}

const lastStop = STOPS.length - 1;
const nearest = () => rests.reduce((b, r, i) => (Math.abs(r - scrollY) < Math.abs(rests[b] - scrollY) ? i : b), 0);
function goTo(i) {
    i = clamp(i, 0, lastStop);
    const from = scrollY, to = rests[i], one = Math.abs(i - nearest()) <= 1;
    if (calm || !one) { scrollTo({ top: to, behavior: 'instant' }); if (!one) jump = true; tween = null; return; }
    tween = { from, to, t: 0, d: clamp(2.4 + (lines[Math.max(1, i)] || { len: 0 }).len * .055, 2.6, 7.5) };
}
let jump = true;
function setPlaying(on) {
    playing = on; hold = on ? 1.2 : 0;
    play.setAttribute('aria-pressed', on);
    if (!on) tween = null;
}
const reading = i => 3 + cards[i].textContent.trim().split(/\s+/).length * .3;       // seconds

function setCurrent(i) {
    if (i === current) return;
    current = i;
    sections.forEach((s, n) => s.classList.toggle('is-on', n === i));
    links.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    place.textContent = sections[i].querySelector('.stop-place').textContent;
    document.getElementById('tour-prev').disabled = i === 0;
    document.getElementById('tour-next').disabled = i === lastStop;
    if (i === lastStop) setPlaying(false);
    if (location.hash.slice(1) !== STOPS[i].id) history.replaceState(null, '', i ? '#' + STOPS[i].id : location.pathname + location.search);
}

function setupPage() {
    document.getElementById('tour-prev').onclick = () => { setPlaying(false); goTo(nearest() - 1); };
    document.getElementById('tour-next').onclick = () => { setPlaying(false); goTo(nearest() + 1); };
    play.onclick = () => setPlaying(!playing);
    $$('[data-tour-go]').forEach(b => { b.onclick = () => { setPlaying(true); hold = 0; }; });
    links.forEach((a, i) => { a.onclick = e => { e.preventDefault(); setPlaying(false); goTo(i); list.close(); }; });
    document.getElementById('tour-menu').onclick = () => list.showModal();
    list.addEventListener('click', e => { if (e.target === list || e.target.closest('[data-close]')) list.close(); });
    const stop = () => { if (tween || playing) setPlaying(false); };
    addEventListener('wheel', stop, { passive: true });
    addEventListener('touchmove', stop, { passive: true });
    addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) || (e.key === ' ' && !e.target.closest('button, a'))) stop(); });
    // a card reached with the Tab key or a screen reader brings the camera with it
    sections.forEach((s, i) => s.addEventListener('focusin', () => { if (!tween && i !== nearest()) goTo(i); }));
    let width = innerWidth, height = innerHeight;
    addEventListener('resize', () => {
        if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;          // only the phone's address bar
        width = innerWidth; height = innerHeight;
        const i = nearest(); layout(); scrollTo({ top: rests[i], behavior: 'instant' });
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
}

// ---------------------------------------------------------------- the flight
let S = null, lamp = null, dust = null, built = null, clockT = 0, seen = 0, hourShown = -1, hourAt = 0, side = null, lastEye = null, kick = 0;
const shown = {}, eye = new THREE.Vector3(), aim = new THREE.Vector3(), a1 = new THREE.Vector3(), mouse = { x: 0, y: 0, sx: 0, sy: 0 };

const angles = (from, to) => [Math.atan2(from.x - to.x, from.z - to.z), Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z))];
const turn = (a, b, t) => [a[0] + Math.atan2(Math.sin(b[0] - a[0]), Math.cos(b[0] - a[0])) * t, mix(a[1], b[1], t)];
const V = p => new THREE.Vector3(...p);
const stopAngles = STOPS.map(s => angles(V(s.eye), V(s.look)));

function exhibition(i) {
    const s = STOPS[i];
    if (shown[s.id]) return shown[s.id];
    const g = new THREE.Group(), things = (THINGS[s.id] ? THINGS[s.id](cards[i]) : []).map(([o, x, y, z, ry = o.rotation.y, more = {}], n) => {
        o.position.set(x, y, z); o.rotation.y = ry;
        g.add(o);
        return { o, y, ry, n, ...more };
    });
    S.scene.add(g);
    return (shown[s.id] = { g, things });
}

function showThings(i, k, on) {                                 // k = 0 folded away .. 1 all there
    if (!on && !shown[STOPS[i].id]) return;
    const e = exhibition(i);
    e.g.visible = on && k > 0;
    if (!e.g.visible) return;
    e.things.forEach(({ o, y, ry, n, spin, float, bounce, size = 1 }) => {
        const a = calm ? 1 : ease(k * (1 + e.things.length * .15) - n * .15), t = calm ? 0 : clockT;
        o.visible = a > 0.001;
        o.scale.setScalar(size * Math.max(a, .001));
        o.position.y = y - (1 - a) * .5 + (float ? Math.sin(t * 1.3 + n * 1.9) * float : 0) + (bounce ? Math.abs(Math.sin(t * 2.6 / bounce)) * bounce + .12 : 0);
        o.rotation.y = ry + (1 - a) * 1.4 + (spin ? t * spin : 0);
        if (o.userData.tick) o.userData.tick(t, hourShown);
    });
}

// the opening: the buildings put themselves together, floor by floor
function startBuilding() {
    S.shells.forEach(g => { g.visible = false; });
    built = { t: 0, floors: S.walk.floors.map(g => ({ g, at: .5 + (g.userData.f - 1) * .55 + { block1: 0, addition: .15, block2: .3, dormitory: .5 }[g.userData.k] })) };
    built.floors.forEach(({ g }) => { g.visible = true; g.position.y = 60; });
    built.end = Math.max(...built.floors.map(f => f.at)) + 1.5;
}
function updateBuilding(dt) {
    built.t += dt;
    const done = built.t > built.end || scrollY > innerHeight * .4;
    built.floors.forEach(({ g, at }) => { const k = done ? 1 : clamp((built.t - at) / 1.4); g.position.y = (1 - k) ** 3 * 60; g.visible = k > 0; });
    if (done) { built = null; S.showSide(); main.classList.add('is-built'); }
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
    if (built) updateBuilding(dt);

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
    let t = clamp((seen - start) / Math.max(1, stop - start));
    if (calm) { veil.style.opacity = Math.sin(Math.PI * t); t = t < .5 ? 0 : 1; }
    const e = t < 1 ? mix(t, ease(t), .7) : 1, line = lines[i + 1], A = STOPS[i], B = STOPS[i + 1];
    setCurrent(t < .5 ? i : i + 1);

    // eye on the line, looking ahead along it; near the stops at what there is to see
    line.curve.getPointAt(e, eye);
    line.curve.getPointAt(Math.min(1, e + (line.air ? 9 : 2.6) / line.len), aim);
    let look = stopAngles[i + 1];
    if (aim.distanceTo(eye) > .4) {
        const out = clamp(3 / line.len, .12, .3), into = clamp((line.air ? 16 : 4.5) / line.len, .2, .45);
        look = turn(stopAngles[i], angles(eye, aim), ease(e / out));
        look = turn(look, stopAngles[i + 1], ease((e - 1 + into) / into));
    }
    if (e === 0) look = stopAngles[i];

    // a slow breath of the camera while one reads, and it follows the mouse a little
    const rest = 1 - ease(Math.min(t, 1 - t) * 5), sway = calm ? 0 : rest;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
    const yaw = look[0] + sway * (Math.sin(clockT * .25) * .035 - mouse.sx * .1), pitch = look[1] + sway * (Math.sin(clockT * .19) * .012 - mouse.sy * .06);
    const cam = S.camera, smoothTurn = jump || calm || !lastEye ? 1 : 1 - Math.exp(-dt * 9), turned = turn([cam.rotation.y, cam.rotation.x], [yaw, pitch], smoothTurn);
    cam.position.copy(eye);
    cam.rotation.set(turned[1], turned[0], 0, 'YXZ');

    // wider angle at speed; the scene slides out from under the card
    const speed = lastEye && dt && !jump ? eye.distanceTo(lastEye) / dt : 0;
    kick += (clamp(speed / 22) * 16 - kick) * Math.min(1, dt * 4);
    const W = innerWidth, V2 = W / H, from = shift[i], to = shift[i + 1], w0 = 1 - ease(t * 3), w1 = ease(t * 3 - 2);
    cam.fov = (V2 < .8 ? 74 : 58) + (calm ? 0 : kick);
    cam.setViewOffset(W, H, from[0] * w0 + to[0] * w1, from[1] * w0 + to[1] * w1, W, H);
    lastEye = (lastEye || new THREE.Vector3()).copy(eye);

    // through a wall or a window: the outside and the inside of the buildings change places
    S.walk.pos.set(eye.x, 0, eye.z); S.walk.feet = eye.y - 1.6;
    const b = eye.y < 15.5 ? S.buildingAt(eye.x, eye.z) : null, now2 = b && b.k === 'dormitory' ? 'dorm' : b ? 'school' : null;
    if (!built && now2 !== side) { if (side !== null || now2) S.showSide(); side = now2; if (!jump) flash(); }
    main.classList.toggle('is-inside', !!now2);

    // the exhibitions of the two stops around
    STOPS.forEach((s, n) => { if (n !== i && n !== i + 1 && shown[s.id]) shown[s.id].g.visible = false; });
    showThings(i, 1 - clamp((t - .45) / .15), t < .6);
    showThings(i + 1, clamp((t - .55) / .42), t > .55);
    lamp.intensity = now2 ? .55 : 0;
    a1.copy(V(A.look)).lerp(V(B.look), ease(t * 2 - .5));
    lamp.position.copy(eye).lerp(a1, .55); lamp.position.y = eye.y + .7;
    updateDust(!!now2);

    // the day goes by
    const hour = mix(A.hour, B.hour, ease(t));
    time.textContent = String(Math.floor(hour + 1e-6)).padStart(2, '0') + ':' + String(Math.floor((hour % 1) * 60 / 5 + 1e-6) * 5).padStart(2, '0');
    hourAt -= dt;
    if (Math.abs(hour - hourShown) > (hourAt > 0 ? 9 : .04)) { BILCampus.setHour(hour); hourAt = .12; }
    hourShown = hour;
    bar.style.transform = `scaleX(${clamp(seen / rests[lastStop])})`;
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
    layout();
    const i = STOPS.findIndex(s => s.id === location.hash.slice(1));
    if (i > 0) scrollTo({ top: rests[i], behavior: 'instant' });
    if (scrollY < innerHeight * .4 && !calm) startBuilding(); else main.classList.add('is-built');
    if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.BILTour = { STOPS, drive, _lines: lines, _exhibition: exhibition, _state: () => ({ rests, seen, current, side, built, eye: eye.toArray(), playing, tween }), _jump(i, t = 0) { built = null; S.walk.floors.forEach(g => { g.position.y = 0; }); S.showSide(); scrollTo({ top: t ? mix(rests[i], rests[i + 1], t) : rests[i], behavior: 'instant' }); jump = true; } };
setupPage();
BILCampus.init(document.getElementById('campus-canvas'), { walk: true, drive });
})();
