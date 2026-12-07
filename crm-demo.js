/* ALL IN ONE hero: a self-running tour of CLARIX CRM, cut like a product film.
   - a cursor clicks Dock icons (and a card) and the screen changes
   - the camera pushes in on what matters, then pulls back
   - Mac-style notifications slide in
   - pieces of the screen lift out in 3D (Zavolat teď widget, a contact card, a counting KPI)
   Screens are real screenshots with made-up data (phone numbers and campaign names blurred).
   Coordinates are in screenshot space (1600 x 1000). */
(() => {
  const host = document.getElementById('crmDemo');
  if (!host) return;
  const W = 1600, H = 1000;
  const en = () => (document.documentElement.lang || '').startsWith('en');
  const SCREENS = {
    dnes: 'img/crm/full-dnes.jpg', pipeline: 'img/crm/full-pipeline.jpg', kontakt: 'img/crm/full-kontakt.jpg',
    kalendar: 'img/crm/full-kalendar.jpg', vyhodnoceni: 'img/crm/full-vyhodnoceni.jpg'
  };

  const STEPS = [
    { to: 'pipeline', at: [41, 337], label: ['Pipeline', 'Pipeline'],
      cam: { at: [270, 470], z: 1.75 },
      note: [['Nový lead · Meta Ads', 'Jana K. vyplnila formulář Konzultace'], ['New lead · Meta Ads', 'Jana K. filled in the Consultation form']] },
    { to: 'kontakt', at: [250, 300], label: ['Karta kontaktu', 'Contact card'],
      lift: { src: 'img/crm/lift-karta.jpg', box: [120, 390, 280, 250] },
      cam: { at: [1060, 330], z: 1.5 },
      note: [['Hovor zapsán', 'Ondřej Š. má zájem – další krok zítra'], ['Call logged', 'Ondřej Š. is interested – next step tomorrow']] },
    { to: 'kalendar', at: [41, 838], label: ['Kalendář', 'Calendar'],
      cam: { at: [470, 560], z: 1.55 },
      note: [['Připomínka', 'Schůzka zítra v 10:00'], ['Reminder', 'Meeting tomorrow at 10:00']] },
    { to: 'vyhodnoceni', at: [41, 283], label: ['Vyhodnocení', 'Reporting'],
      count: { box: [477, 398, 351, 85], label: ['Kontaktováno', 'Contacted'], to: 97, unit: ' %' },
      cam: { at: [800, 460], z: 1.22 },
      note: [['Vyhodnocení', 'Přehled za 30 dní je připravený'], ['Reporting', 'Your 30-day overview is ready']] },
    { to: 'dnes', at: [41, 50], label: ['Plocha Dnes', 'Today dashboard'],
      lift: { src: 'img/crm/lift-zavolat.jpg', box: [113, 335, 399, 385] },
      note: [['Zavolat teď', '5 kontaktů čeká na hovor'], ['Call now', '5 contacts are waiting for a call']] }
  ];

  host.innerHTML = `
    <div class="crmd__plane"><div class="crmd__screen">
      <div class="crmd__cam">
        ${Object.entries(SCREENS).map(([k, src]) => `<img class="crmd__img${k === 'dnes' ? ' is-on' : ''}" data-k="${k}" ${k === 'dnes' ? `src="${src}"` : ''} data-src="${src}" alt="" decoding="async">`).join('')}
        <span class="crmd__ring"></span>
        <svg class="crmd__cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2.5v17.2l4.6-4.4 3 6.6 2.9-1.3-3-6.5h6.3z" fill="#fff" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg>
      </div>
      <div class="crmd__note"><i class="crmd__app">C</i><div><b></b><span></span></div><em></em></div>
      <span class="crmd__tip"></span>
    </div>
    <div class="crmd__lift"><img alt=""><div class="crmd__kpi"><span></span><b>0 %</b></div></div></div>`;
  host.setAttribute('role', 'img');
  host.setAttribute('aria-label', en() ? 'CLARIX CRM tour: Today dashboard, Pipeline, contact card, Calendar and Reporting (sample data)'
    : 'Ukázka CLARIX CRM: plocha Dnes, Pipeline, karta kontaktu, Kalendář a Vyhodnocení (vymyšlená data)');

  const $ = s => host.querySelector(s);
  const scr = $('.crmd__screen'), cam = $('.crmd__cam'), cur = $('.crmd__cur'), ring = $('.crmd__ring'), tip = $('.crmd__tip'),
        note = $('.crmd__note'), lift = $('.crmd__lift'), liftImg = $('.crmd__lift img'), kpi = $('.crmd__kpi');
  const imgs = Object.fromEntries([...host.querySelectorAll('.crmd__img')].map(i => [i.dataset.k, i]));
  const loadAll = () => host.querySelectorAll('img[data-src]').forEach(i => { if (!i.getAttribute('src')) i.src = i.dataset.src; });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const L = () => en() ? 1 : 0;
  const pct = ([x, y]) => [x / W * 100, y / H * 100];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* cursor */
  let cx = 62, cy = 70;
  const place = () => { cur.style.left = cx + '%'; cur.style.top = cy + '%'; };
  place();
  const move = (to, ms) => new Promise(res => {
    const [tx, ty] = pct(to), sx = cx, sy = cy, t0 = performance.now();
    const mx = (sx + tx) / 2 + (ty - sy) * .12, my = (sy + ty) / 2 - (tx - sx) * .12;
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = ease(k), u = 1 - e;
      cx = u * u * sx + 2 * u * e * mx + e * e * tx; cy = u * u * sy + 2 * u * e * my + e * e * ty; place();
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const click = async () => {
    ring.style.left = cx + '%'; ring.style.top = cy + '%';
    ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go');
    cur.classList.add('down'); await wait(140); cur.classList.remove('down');
  };

  /* screens, phone, labels */
  let current = 'dnes';
  const show = k => {
    imgs[current].classList.remove('is-on'); imgs[k].classList.add('is-on'); current = k;
  };
  const say = t => { tip.textContent = t; tip.classList.remove('go'); void tip.offsetWidth; tip.classList.add('go'); };

  /* camera push-in */
  const camTo = c => {
    if (!c) { cam.style.transform = ''; cam.classList.remove('is-in'); return; }
    const [ox, oy] = pct(c.at);
    cam.style.transformOrigin = `${ox}% ${oy}%`; cam.style.transform = `scale(${c.z})`; cam.classList.add('is-in');
  };

  /* notification */
  const notify = n => {
    const [t, s] = n[L()];
    note.querySelector('b').textContent = t; note.querySelector('span').textContent = s;
    note.querySelector('em').textContent = en() ? 'now' : 'teď';
    note.classList.remove('go'); void note.offsetWidth; note.classList.add('go');
  };

  /* 3D lift-out (image piece or counting KPI) */
  const boxCss = ([x, y, w, h]) => { const s = lift.style; s.left = x / W * 100 + '%'; s.top = y / H * 100 + '%'; s.width = w / W * 100 + '%'; s.height = h / H * 100 + '%'; };
  const liftOut = async st => {
    if (st.lift) { boxCss(st.lift.box); liftImg.src = st.lift.src; lift.dataset.kind = 'img'; }
    else if (st.count) {
      boxCss(st.count.box); lift.dataset.kind = 'kpi';
      kpi.querySelector('span').textContent = st.count.label[L()];
      const b = kpi.querySelector('b'), t0 = performance.now(), dur = 1500;
      b.textContent = '0' + st.count.unit;
      const run = now => { const k = Math.min(1, (now - t0) / dur); b.textContent = Math.round(st.count.to * ease(k)) + st.count.unit; if (k < 1 && lift.classList.contains('up')) requestAnimationFrame(run); };
      setTimeout(() => requestAnimationFrame(run), 350);
    } else return;
    lift.classList.add('on'); await wait(60); lift.classList.add('up');
    await wait(2300);
    lift.classList.remove('up'); await wait(700); lift.classList.remove('on');
  };

  /* the film */
  let running = false, visible = false;
  const loop = async () => {
    if (running) return; running = true;
    await wait(1000);
    while (visible) {
      for (const st of STEPS) {
        if (!visible) break;
        cur.classList.remove('hide');
        await move(st.at, 1000);
        await wait(150);
        await click();
        show(st.to); say(st.label[L()]);
        await wait(350);
        cur.classList.add('hide');
        notify(st.note);
        if (st.lift || st.count) await liftOut(st);
        if (st.cam) { camTo(st.cam); await wait(2300); camTo(null); await wait(900); }
        else await wait(400);
        cx = Math.min(80, cx + 30); cy = 60; place();
      }
    }
    running = false;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { loadAll(); loop(); } }, { threshold: .15 }).observe(host);

  /* gentle 3D tilt that follows the pointer */
  const card = host.closest('.ph__card') || host;
  let rx = 0, ry = 0, trx = 0, try_ = 0;
  card.addEventListener('pointermove', e => {
    const b = card.getBoundingClientRect();
    try_ = ((e.clientX - b.left) / b.width - .5) * 6; trx = -((e.clientY - b.top) / b.height - .5) * 4;
  });
  card.addEventListener('pointerleave', () => { trx = 0; try_ = 0; });
  const tilt = () => {
    rx += (trx - rx) * .06; ry += (try_ - ry) * .06;
    host.style.setProperty('--rx', (4 + rx).toFixed(2) + 'deg'); host.style.setProperty('--ry', (-10 + ry).toFixed(2) + 'deg');
    requestAnimationFrame(tilt);
  };
  tilt();
})();
