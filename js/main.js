// BIL Qostanay — shared page behaviour
document.addEventListener('DOMContentLoaded', () => {
  // Mark current page in the menu
  const page = location.pathname.split('/').pop() || 'index.html';
  // these two moved from life.html to study.html, old links still work
  if (page === 'life.html' && /^#(olympiad|day)$/.test(location.hash)) location.replace('study.html' + location.hash);
  document.querySelectorAll('.nav a').forEach(a => {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
    if (a.getAttribute('href').split('#')[0] === page) a.closest('.nav-part')?.classList.add('is-here');
  });

  // Language list: closes on a touch outside it and on Escape
  const lang = document.querySelector('.lang');
  document.addEventListener('pointerdown', e => { if (!lang.contains(e.target)) lang.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lang.open = false; });

  // Menu
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const setNav = open => {
    // the page turns around the middle of the screen, however long it is and wherever it is scrolled to (css --turn)
    if (open) document.querySelectorAll('main, .site-footer').forEach(el => el.style.setProperty('--turn', innerHeight / 2 - el.getBoundingClientRect().top + 'px'));
    document.documentElement.classList.toggle('nav-is-open', open);
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open);
  };
  if (toggle) {   // the walk page has no header
    // The two parts on a computer: opened by the mouse going over them, or by a click or a key, which keeps them open
    const nav = document.querySelector('.nav'), tabs = [...nav.querySelectorAll('.nav-tab')];
    const here = nav.querySelector(':scope > li > a[aria-current]') || nav.querySelector('.is-here .nav-tab');
    let byMouse = false, leaving;
    const light = el => {
      nav.style.setProperty('--lit', el ? 1 : 0);
      if (el) { nav.style.setProperty('--x', el.offsetLeft + 'px'); nav.style.setProperty('--w', el.offsetWidth + 'px'); }
    };
    const setPart = tab => {
      tabs.forEach(t => t.setAttribute('aria-expanded', t === tab));
      nav.classList.toggle('has-panel', !!tab);
      light(tab || here);
      if (!tab) return;
      nav.style.setProperty('--px', Math.min(tab.offsetLeft, nav.parentElement.clientWidth - nav.offsetLeft - 340) + 'px');
      nav.style.setProperty('--ph', tab.parentElement.querySelector('ul').offsetHeight + 'px');
    };
    nav.querySelectorAll(':scope > li > :is(a, button)').forEach(el => el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      if (!tabs.includes(el)) { setPart(null); if (!el.matches('.nav-cta')) light(el); }
      else if (el.getAttribute('aria-expanded') !== 'true') { byMouse = true; setPart(el); }
    }));
    nav.addEventListener('pointerenter', () => clearTimeout(leaving));
    nav.addEventListener('pointerleave', () => { leaving = setTimeout(() => { if (byMouse || !nav.matches('.has-panel')) setPart(null); }, 250); });
    tabs.forEach(t => t.addEventListener('click', () => { setPart(t.getAttribute('aria-expanded') === 'true' && !byMouse ? null : t); byMouse = false; }));
    for (const type of ['pointerdown', 'focusin']) document.addEventListener(type, e => { if (!nav.contains(e.target)) setPart(null); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setPart(null); });
    new ResizeObserver(() => setPart(null)).observe(nav.parentElement);   // also lights the current page at the start
    matchMedia('(min-width: 1200px)').addEventListener('change', () => setNav(false));

    toggle.addEventListener('click', () => setNav(!header.classList.contains('nav-open')));
    lang.addEventListener('toggle', () => { if (lang.open) setNav(false); });
    document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => { setNav(false); setPart(null); }));
    for (const type of ['pointerdown', 'click']) document.addEventListener(type, e => { if (!header.contains(e.target)) setNav(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
  }

  // Sheets over the 3D view (3D menu, list of views, season and time): one open at a time
  const sheets = document.querySelectorAll('[data-sheet]');
  const setSheet = id => sheets.forEach(b => {
    document.getElementById(b.dataset.sheet).classList.toggle('is-open', b.dataset.sheet === id);
    b.setAttribute('aria-expanded', b.dataset.sheet === id);
  });
  sheets.forEach(b => b.addEventListener('click', () => setSheet(b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.sheet)));
  document.querySelectorAll('[data-sheet-close], #btn-rooms, .view-grid').forEach(b => b.addEventListener('click', () => setSheet('')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setSheet(''); });
  // the 3D menu closes on a touch of the scene, like any menu; the other sheets stay, so the scene can be turned under them
  document.addEventListener('pointerdown', e => { if (e.target.closest('#campus-canvas') && document.querySelector('#tools-list.is-open')) setSheet(''); });

  // Gallery lightbox
  const box = document.getElementById('lightbox');
  if (box) {
    const img = box.querySelector('img'), cap = box.querySelector('p');
    document.querySelectorAll('.gallery button').forEach(b => b.addEventListener('click', () => {
      const i = b.querySelector('img');
      img.src = i.src; img.alt = i.alt; cap.textContent = b.closest('figure').querySelector('figcaption').textContent;
      box.showModal();
    }));
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.close')) box.close(); });
  }

  // Exam score calculator: +4 right, -1 wrong, 60 questions in all
  const calc = document.getElementById('score-calc');
  if (calc) {
    const right = calc.querySelector('#calc-right'), wrong = calc.querySelector('#calc-wrong');
    const show = (k, v) => { calc.querySelector(`[data-${k}]`).textContent = v; };
    calc.addEventListener('input', e => {
      const other = e.target === right ? wrong : right;
      other.value = Math.min(other.value, 60 - e.target.value);
      show('right', right.value); show('wrong', wrong.value); show('blank', 60 - right.value - wrong.value);
      show('score', right.value * 4 - wrong.value);
    });
  }

  // Teachers: a ring of cards for each school year, in colour only at the centre
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.staff-year').forEach(panel => {
    const deck = panel.querySelector('.deck'), stage = deck.querySelector('.deck-stage'), marks = deck.querySelector('.deck-marks');
    const all = [...stage.children], rows = [...panel.querySelectorAll('.roster li')];
    let cards = all, pos = 0, target = 0, frame = 0, last = 0, drag = null, moved = false;
    const mod = (a, n) => ((a % n) + n) % n;
    const draw = () => {
      const n = cards.length;
      cards.forEach((card, i) => {
        const d = mod(i - pos + n / 2, n) - n / 2, a = Math.abs(d), near = Math.min(a, 1), side = Math.sign(d);
        card.hidden = a > 3.6;            // hidden cards do not load their photo
        if (card.hidden) return;
        card.style.transform = `perspective(1100px) translateX(${side * (near * 76 + Math.max(a - 1, 0) * 52)}%) rotateY(${side * near * 24}deg) scale(${1 - near * .2 - Math.max(a - 1, 0) * .06})`;
        card.style.zIndex = 100 - Math.round(a * 10);
        card.style.opacity = Math.min(1, 3.6 - a);
        card.style.setProperty('--mono', Math.min(1, a / .72));
      });
    };
    const label = () => {
      const n = cards.length, now = mod(Math.round(target), n);
      deck.querySelector('.deck-count').textContent = `${String(now + 1).padStart(2, '0')} / ${n}`;
      [...marks.children].forEach((m, i) => m.classList.toggle('is-on', i === now));
      all.forEach(c => c.setAttribute('aria-hidden', c !== cards[now]));
      rows.forEach((r, i) => r.firstElementChild.toggleAttribute('aria-current', all[i] === cards[now]));
    };
    const tick = time => {
      pos += (target - pos) * (1 - Math.exp(-Math.min(time - last, 50) / 110)); last = time;
      if (Math.abs(target - pos) < .002) pos = target;
      draw();
      frame = pos === target ? 0 : requestAnimationFrame(tick);
    };
    const go = to => {
      target = to; label();
      if (still.matches) { pos = to; draw(); } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const near = i => { const n = cards.length; return Math.round(target) + mod(i - Math.round(target) + n / 2, n) - n / 2; };     // the short way round
    const filter = () => {
      const group = document.querySelector('[name="group"]:checked').value;
      cards = all.filter(c => group === 'all' || c.classList.contains(group));
      all.forEach(c => { c.hidden = true; });
      marks.replaceChildren(...cards.map(() => document.createElement('i')));
      cancelAnimationFrame(frame); frame = 0; pos = target = 0; draw(); label();
    };
    deck.hidden = false; filter();
    document.querySelectorAll('[name="group"]').forEach(r => r.addEventListener('change', filter));
    deck.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => go(Math.round(target) + +b.dataset.step)));
    deck.addEventListener('keydown', e => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step) { e.preventDefault(); go(Math.round(target) + step); }
    });
    rows.forEach((r, i) => r.firstElementChild.addEventListener('click', () => {
      go(near(cards.indexOf(all[i])));
      panel.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    }));
    stage.addEventListener('pointerdown', e => {
      if (e.button) return;
      cancelAnimationFrame(frame); frame = 0; moved = false;
      drag = { x: e.clientX, from: pos, time: e.timeStamp, step: all[0].parentElement.querySelector('figure:not([hidden])').offsetWidth * .76 };
    });
    stage.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!moved && Math.abs(e.clientX - drag.x) < 6) return;
      if (!moved) { moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); }
      pos = drag.from - (e.clientX - drag.x) / drag.step; draw();
    });
    const drop = e => {
      if (!drag) return;
      const by = pos - drag.from, quick = e.timeStamp - drag.time < 300 && Math.abs(by) > .08;
      drag = null; stage.classList.remove('is-dragging');
      go(quick && Math.abs(by) < .5 ? Math.round(pos - by) + Math.sign(by) : Math.round(pos));
    };
    stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
    stage.addEventListener('click', e => {
      const card = e.target.closest('figure');
      if (card && !moved) go(near(cards.indexOf(card)));
    });
    let wheel = 0;
    stage.addEventListener('wheel', e => {     // sideways only: an ordinary wheel keeps scrolling the page
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      wheel += e.deltaX;
      if (Math.abs(wheel) > 60) { go(Math.round(target) + Math.sign(wheel)); wheel = 0; }
    }, { passive: false });
  });

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
});
