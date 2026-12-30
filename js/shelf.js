// The booklets of about.html, one for each section. Computer: they float round the headline on springs, can be thrown, and fly open.
// Phone: they stand in rows on the page, only the opened one moves (css). Without this script they are plain links in rows.
(() => {
  const shelf = document.querySelector('.shelf'), stage = shelf.querySelector('.shelf-books'), reader = document.getElementById('reader');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const books = [...stage.children].map((el, i) => ({ el, link: el.firstElementChild, tilt: [-14, 11, -8, 14, -12, 9, -15, 10, -7, 13, -11, 8][i % 12], seed: Math.sin(i * 91.7) / 2 + .5 }));
  let open = null;          // the booklet being read

  // ---------- reading: the same for both versions
  const show = b => {
    open = b;
    reader.querySelector('.reader-text').replaceChildren(...[...b.el.querySelector('.book-text').children].map(c => c.cloneNode(true)));
    if (!reader.open) reader.showModal();
    if (BIL_PHONE) {
      const copy = b.link.cloneNode(true), place = reader.querySelector('.reader-book');
      copy.removeAttribute('href'); place.style.cssText = b.el.style.cssText; place.replaceChildren(copy);
      copy.getBoundingClientRect();         // closed first, so that the cover is seen opening
      copy.classList.add('is-open');
      reader.scrollTop = 0;
    } else {
      scrollTo({ top: 0 });
      b.opened = performance.now() + (still ? 0 : 550);
    }
  };
  const turn = step => show(books[(books.indexOf(open) + step + books.length) % books.length]);
  stage.addEventListener('click', e => {
    const b = books.find(b => b.link.contains(e.target));
    if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;      // a new tab, as with any link
    e.preventDefault();
    if (!thrown) show(b);
  });
  reader.addEventListener('close', () => { const b = open; open = null; b.link.focus({ preventScroll: true }); });
  reader.addEventListener('click', e => {
    if (e.target.closest('a[href^="#"]')) return reader.close();
    if (e.target === reader || e.target.closest('.reader-close')) reader.close();
  });
  reader.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => turn(+b.dataset.step)));
  reader.addEventListener('keydown', e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) turn(step); });
  let thrown = false;       // the last press was a throw, not a click
  if (BIL_PHONE) return;

  // ---------- computer: the floating shelf
  shelf.classList.add('is-live');
  let W, H, CY, BW, BH, BIG, narrow, ring, row = still, angle = 0, spin = 0, px = -1e4, py = -1e4, mx = .5, my = .5, held = null, dragged = null;
  const SPRING = { x: [120, 17], y: [120, 17], z: [140, 20], rx: [160, 18], ry: [160, 18], rz: [120, 15], s: [170, 21], o: [90, 19], open: [110, 20] };
  const size = () => {
    W = stage.clientWidth; H = stage.clientHeight; narrow = W < 760;
    BW = narrow ? Math.min(W * .27, 130) : Math.max(120, Math.min(W * .128, H * .195, 230)); BH = BW * 1.327;
    BIG = narrow ? Math.min(1.5, H * .3 / BH) : Math.min(1.8, H * .58 / BH, W * .22 / BW);       // laid out at the size it is read at, so the letters stay sharp
    stage.style.setProperty('--w', BW * BIG + 'px');
    // the ring is a rounded rectangle (superellipse), cut into equal lengths so the booklets stand evenly
    const top = 96 + BH * .55, low = H - BH * .42;         // under the site's header, and the titles above the lower edge
    CY = (top + low) / 2; shelf.style.setProperty('--middle', CY + 'px');
    const rx = W * (narrow ? .46 : .42), ry = (low - top) / 2, n = 360;
    ring = [{ x: rx, y: 0, len: 0 }];
    for (let i = 1; i <= n; i++) {
      const c = Math.cos(i / n * Math.PI * 2), s = Math.sin(i / n * Math.PI * 2), last = ring[i - 1];
      const p = { x: Math.sign(c) * Math.sqrt(Math.abs(c)) * rx, y: Math.sign(s) * Math.sqrt(Math.abs(s)) * ry };
      p.len = last.len + Math.hypot(p.x - last.x, p.y - last.y); ring.push(p);
    }
  };
  const onRing = u => {
    const len = (u - Math.floor(u)) * ring[ring.length - 1].len, i = Math.max(1, ring.findIndex(p => p.len >= len)), a = ring[i - 1], b = ring[i];
    const k = (len - a.len) / (b.len - a.len || 1);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  const target = (b, i, t) => {
    const cx = W / 2, cy = CY, calm = still ? 0 : 1, sway = Math.sin(t * .45 + i) * 2.2 * calm, hov = b.hover && !dragged ? 1 : 0;
    if (open === b) {
      const x = narrow ? cx + BW * BIG * .46 : Math.max(BW * BIG * 1.55 + 30, W * .53 - BW * BIG / 2 - 24);
      return { x, y: H * (narrow ? .3 : .52), z: 120, rx: (my - .5) * -6 * calm, ry: -12 + (mx - .5) * 10 * calm, rz: 0, s: BIG / 1.07, o: 1, open: performance.now() > b.opened ? .92 : 0 };
    }
    if (open) {
      const a = Math.atan2(b.p.y - cy, b.p.x - cx);
      return { x: cx + Math.cos(a) * W * .62, y: cy + Math.sin(a) * H * .62, z: -200, rx: 0, ry: 0, rz: b.tilt * 1.4, s: .8, o: 0, open: 0 };
    }
    if (row) {
      const cols = narrow ? 6 : books.length, rows = books.length / cols, s = Math.min(.8, (W - 40) / cols / (BW * 1.16)), k = i % cols;
      return { x: cx + (k - (cols - 1) / 2) * BW * s * 1.16, y: H * (narrow ? .74 : .77) + (Math.floor(i / cols) - (rows - 1) / 2) * BH * s * 1.12, z: hov * 60,
        rx: hov * -8, ry: 0, rz: hov ? 0 : b.tilt * .12, s: s * (1 + hov * .08), o: 1, open: hov * .08 };
    }
    const p = onRing(angle + i / books.length), depth = .6 + b.seed * .8;
    let x = cx + p.x - (mx - .5) * 38 * depth, y = cy + p.y - (my - .5) * 26 * depth + Math.sin(t * .7 + i * 1.7) * 5 * calm;
    const dx = x - px, dy = y - py, d = Math.hypot(dx, dy) || 1, reach = BW * 1.25;
    if (!hov && !dragged && d < reach) { const f = (1 - d / reach) * BW * .35; x += dx / d * f; y += dy / d * f; }       // makes room for the mouse
    return { x, y, z: hov * 70, rx: (my - .5) * -16 - hov * 6, ry: (mx - .5) * 22 + hov * 8, rz: b.tilt * (1 - hov * .55) + sway, s: 1 + hov * .07, o: 1, open: hov * .06 };
  };
  const draw = b => {
    const p = b.p, w = BW * BIG, h = BH * BIG;
    b.el.style.transform = `translate3d(${p.x - w / 2}px,${p.y - h / 2}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale(${p.s / BIG})`;
    b.el.style.opacity = Math.max(0, Math.min(1, p.o));
    b.el.style.zIndex = open === b ? 60 : dragged === b || b.hover ? 40 : 1;
    b.el.style.setProperty('--open', Math.max(0, p.open));
    b.el.style.setProperty('--shine', (p.ry - p.rz * .4) * 1.6 + '%');
  };
  let frame = 0, last = 0, born = 0;
  const tick = now => {
    const dt = Math.min(.033, (now - last) / 1000), t = (now - born) / 1000; last = now;
    if (!row && !open && !held && !still) angle += dt * .0056;
    angle += spin; spin *= Math.pow(.93, dt * 60);
    books.forEach((b, i) => {
      const to = target(b, i, t);
      if (dragged === b) Object.assign(to, { z: 110, s: 1.1, rz: b.tilt + held.vx * 2.2, ry: held.vx * 3, rx: -held.vy * 3 });
      if (still) Object.assign(b.p, dragged === b ? { ...to, x: b.p.x, y: b.p.y } : to);
      else if (t > .15 + i * .07) for (let n = 0; n < 4; n++) for (const k in SPRING) {       // one after another out of the headline
        if (dragged === b && (k === 'x' || k === 'y')) continue;
        b.v[k] += ((to[k] - b.p[k]) * SPRING[k][0] - b.v[k] * SPRING[k][1]) * dt / 4; b.p[k] += b.v[k] * dt / 4;
      }
      draw(b);
    });
    frame = requestAnimationFrame(tick);
  };
  size(); addEventListener('resize', size);
  books.forEach(b => {
    b.p = { x: W / 2, y: CY, z: 0, rx: 0, ry: 0, rz: b.tilt * 3, s: .15, o: 0, open: 0 };
    b.v = Object.fromEntries(Object.keys(SPRING).map(k => [k, 0])); draw(b);
    b.link.addEventListener('pointerenter', () => { b.hover = !open; });
    b.link.addEventListener('pointerleave', () => { b.hover = false; });
    b.link.addEventListener('focus', () => { b.hover = b.link.matches(':focus-visible'); });
    b.link.addEventListener('blur', () => { b.hover = false; });
  });
  // nothing is computed while the shelf is out of sight
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting) frame = requestAnimationFrame(now => { last = now; born ||= now; tick(now); });
  }).observe(stage);

  // a booklet is thrown, the empty space turns the ring
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('pointerdown', e => {
    if (e.button || open) return;
    thrown = false;
    held = { b: books.find(b => b.link.contains(e.target)), x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, vx: 0, vy: 0 };
  });
  addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top; mx = e.clientX / innerWidth; my = e.clientY / innerHeight;
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY;
    if (!thrown && Math.hypot(e.clientX - held.sx, e.clientY - held.sy) < 6) return;
    if (!thrown) { thrown = true; stage.setPointerCapture(e.pointerId); }
    held.vx = held.vx * .6 + dx * .4; held.vy = held.vy * .6 + dy * .4;
    if (held.b) { dragged = held.b; dragged.p.x += dx; dragged.p.y += dy; dragged.v.x = dragged.v.y = 0; }
    else if (!row) { angle += dx * -.00045; spin = dx * -.0001; }
  });
  const drop = () => {
    if (dragged) { dragged.v.x = held.vx * 60; dragged.v.y = held.vy * 60; dragged.v.rz = held.vx * 40; dragged.hover = false; }
    held = dragged = null;
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  stage.addEventListener('wheel', e => {     // sideways only: an ordinary wheel keeps scrolling the page
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); if (!row) spin += e.deltaX * .000015;
  }, { passive: false });

  const button = document.getElementById('shelf-row');
  const setRow = on => { row = on; shelf.classList.toggle('is-row', on); button.setAttribute('aria-pressed', on); };
  button.hidden = false; setRow(row);
  button.addEventListener('click', () => { setRow(!row); if (!still) books.forEach(b => { b.v.rz += (b.seed - .5) * 80; b.v.z += 300; }); });
})();
