// Makes js/tour-path.js: the camera's way between the stops of the journey (STOPS in js/tour.js), round walls and furniture, over the stairs.
// Run after a change of the stops, the rooms or the furniture: python3 -m http.server 8123 & node tools/tour_path.js   (needs playwright)
// With --check it only tests that the saved way is still free.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const out = path.join(__dirname, '../js/tour-path.js'), check = process.argv.includes('--check');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 160, height: 100 } });
  await page.route(/supabase|open-meteo/, r => r.abort());
  await page.route(/js\/campus\.js/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('requestAnimationFrame(animate);', '') }); });   // the picture is not needed
  await page.goto('http://localhost:8123/walk.html');
  await page.waitForSelector('.is-ready');
  const src = fs.readFileSync(path.join(__dirname, '../js/tour.js'), 'utf8');
  const stops = eval(src.slice(src.indexOf('const STOPS = ') + 14, src.indexOf('\n];', src.indexOf('const STOPS = ')) + 2));
  if (check) global.window = {}, require(out);
  const res = await page.evaluate(({ stops, saved }) => {
    BILCampus.walk.goTo('D1-3');                                   // builds the dormitory's floors
    const { walk, groundAt, blocked } = BILCampus._walk(), EYE = 1.6, S = 0.25, bad = [];
    const inside = (x, z) => { const s = BILCampus.stage().buildingAt(x, z); walk.inside = s && s.k; };
    const free = (x, z, feet) => { inside(x, z); const g = groundAt(x, z, feet); return g && !blocked(x, z, g.y) ? g.y : null; };
    if (saved) {
      stops.forEach(s => s.via && (saved[s.id] || [bad.push(s.id + ': no path')]).forEach(p => { if (p[3] && [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]].every(([a, b]) => free(p[0] + a, p[2] + b, p[1] - EYE) === null)) bad.push(`${s.id}: ${p}`); }));
      return { bad };
    }
    const snap = ([x, y, z]) => {
      for (let r = 0; r < 2.5; r += S) for (let a = 0; a < 6.28; a += 0.4) {
        const X = Math.round((x + Math.cos(a) * r) / S) * S, Z = Math.round((z + Math.sin(a) * r) / S) * S, g = free(X, Z, y - EYE);
        if (g !== null && Math.abs(g - y + EYE) < 1) return [X, g, Z];
      }
      return null;
    };
    const room = {};                                              // 0 = beside a wall, 1 = plenty of space
    const space = (x, z, y) => { const k = [x, z, Math.round(y)].join(); if (!(k in room)) { let n = 0; for (const r of [.3, .6]) for (let a = 0; a < 8; a++) n += free(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r, y) !== null; room[k] = n / 16; } return room[k]; };
    const walkWay = (from, to, id) => {
      const A = snap(from), B = snap(to);
      if (!A || !B) { bad.push(`${id}: no free place at ${A ? to : from}`); return [from, to]; }
      const key = p => p[0] + ',' + p[2] + ',' + Math.round(p[1] / 1.2), cost = { [key(A)]: 0 }, came = {}, open = [[0, A]], done = {};
      while (open.length) {
        let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
        const p = open.splice(m, 1)[0][1], k = key(p);
        if (done[k]) continue;
        done[k] = p;
        if (Math.hypot(p[0] - B[0], p[2] - B[2]) < .1 && Math.abs(p[1] - B[1]) < .6) {
          const list = [p]; let c = k; while (came[c]) { list.unshift(came[c][1]); c = came[c][0]; } return list.map(q => [q[0], q[1] + EYE, q[2], 1]);
        }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const x = p[0] + dx * S, z = p[2] + dz * S, g = free(x, z, p[1]);
          if (g === null || Math.abs(g - p[1]) > 1.4 || (dx && dz && (free(p[0] + dx * S, p[2], p[1]) === null || free(p[0], p[2] + dz * S, p[1]) === null))) continue;
          const q = [x, g, z], n = key(q), c = cost[k] + S * Math.hypot(dx, dz) * (1 + 3 * (1 - space(x, z, g))) + (Math.abs(g - p[1]) > .6 ? .5 : 0);
          if (n in cost && cost[n] <= c) continue;
          cost[n] = c; came[n] = [k, p];
          open.push([c + Math.hypot(x - B[0], z - B[2]) + Math.abs(g - B[1]) * 1.2, q]);
        }
      }
      bad.push(`${id}: no way from ${from} to ${to}`);
      return [from, to];
    };
    const smooth = pts => {                                       // rounds the corners as long as the place stays free
      for (let n = 0; n < 60; n++) for (let i = 1; i < pts.length - 1; i++) {
        const q = [0, 1, 2].map(k => (pts[i - 1][k] + pts[i][k] * 2 + pts[i + 1][k]) / 4);
        if (free(q[0], q[2], pts[i][1] - EYE) !== null) pts[i] = [...q, 1]; else pts[i][1] = q[1];
      }
      return pts.filter((p, i) => i % 4 === 0 || i === pts.length - 1);
    };
    const paths = {};
    stops.forEach((s, i) => {
      if (!i) return;
      let pts = [stops[stops[i - 1].ch === s.ch ? i - 1 : 0].eye];         // the first stop of a subject: from the gallery
      s.via.forEach((v, n) => {
        const last = pts[pts.length - 1];
        if (v !== 'walk') return pts.push(v);
        pts.push(...smooth(walkWay(last, s.via[n + 1] || s.eye, s.id)).slice(1));
      });
      const end = pts[pts.length - 1];
      if (Math.hypot(end[0] - s.eye[0], end[2] - s.eye[2]) < .4) pts.pop();
      pts.push(s.eye);
      pts = pts.filter((p, n) => !n || n === pts.length - 1 || Math.hypot(p[0] - pts[n - 1][0], p[1] - pts[n - 1][1], p[2] - pts[n - 1][2]) > .15);
      paths[s.id] = pts.map(p => p.map(v => Math.round(v * 100) / 100));
    });
    return { paths, bad };
  }, { stops, saved: check ? window.BIL_TOUR_PATH : null });
  await browser.close();
  if (res.bad.length) { console.error(res.bad.join('\n')); process.exitCode = 1; }
  if (check) return console.log(res.bad.length ? 'the way is blocked, run node tools/tour_path.js' : 'ok');
  fs.writeFileSync(out, '// The camera\'s way to each stop of the journey: [x, y, z of the eye, 1 = on foot]. Made by tools/tour_path.js, do not edit.\nwindow.BIL_TOUR_PATH = {\n' +
    Object.entries(res.paths).map(([k, p]) => `    ${k}: ${JSON.stringify(p)}`).join(',\n') + '\n};\n');
  Object.entries(res.paths).forEach(([k, p]) => console.log(k, p.length, 'points', Math.round(p.reduce((s, q, i) => i ? s + Math.hypot(...[0, 1, 2].map(n => q[n] - p[i - 1][n])) : 0, 0)), 'm'));
})();
