// BIL Qostanay — shared page behaviour
document.addEventListener('DOMContentLoaded', () => {
  // Mark current page in the menu
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach(a => {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
  });

  // Language list: closes on a touch outside it and on Escape
  const lang = document.querySelector('.lang');
  document.addEventListener('pointerdown', e => { if (!lang.contains(e.target)) lang.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lang.open = false; });

  // Menu
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const setNav = open => {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open);
  };
  if (toggle) {   // the walk page has no header
    toggle.addEventListener('click', () => setNav(!header.classList.contains('nav-open')));
    lang.addEventListener('toggle', () => { if (lang.open) setNav(false); });
    document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setNav(false)));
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

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
});
