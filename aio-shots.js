/* ALL IN ONE: sticky preview next to the "Základ" and "Moduly" lists.
   The picture follows the part you are reading (scroll or open an item) and cross-fades, Apple style.
   Only screens we agreed to show are used; parts without their own screen show the closest overview. */
(() => {
  const S = { dnes: 'img/crm/dnes.jpg', pipeline: 'img/crm/pipeline.jpg', kontakt: 'img/crm/kontakt.jpg',
    kalendar: 'img/crm/kalendar.jpg', vyhodnoceni: 'img/crm/vyhodnoceni.jpg', mobil: 'img/crm/mobil.jpg' };
  const MAP = {
    zaklad: ['dnes', 'pipeline', 'kontakt', 'kontakt', 'kontakt', 'pipeline', 'dnes', 'kalendar', 'kontakt', 'kontakt', 'kontakt', 'dnes', 'dnes', 'pipeline', 'mobil'],
    moduly: ['pipeline', 'pipeline', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni',
      'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'vyhodnoceni', 'kontakt', 'kontakt', 'kontakt', 'kontakt', 'kontakt', 'kontakt', 'dnes', 'dnes', 'dnes']
  };
  const en = () => (document.documentElement.lang || '').startsWith('en');
  Object.entries(MAP).forEach(([id, map]) => {
    const sec = document.getElementById(id); if (!sec) return;
    const head = sec.querySelector('.sec__head'), items = [...sec.querySelectorAll('details.mod')];
    if (!head || !items.length) return;
    const used = [...new Set(map)];
    const box = document.createElement('figure'); box.className = 'secshot'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<div class="secshot__frame">${used.map(k => `<img data-k="${k}" data-src="${S[k]}" alt="" decoding="async"${k === map[0] ? ' class="is-on"' : ''}>`).join('')}</div>
      <figcaption><b></b><span>${en() ? 'Sample with made-up data' : 'Ukázka s vymyšlenými daty'}</span></figcaption>`;
    head.appendChild(box);
    const imgs = Object.fromEntries([...box.querySelectorAll('img')].map(i => [i.dataset.k, i]));
    const cap = box.querySelector('b');
    let cur = -1;
    const set = idx => {
      if (idx === cur || idx < 0) return; cur = idx;
      const k = map[idx] || map[0];
      Object.entries(imgs).forEach(([kk, i]) => i.classList.toggle('is-on', kk === k));
      box.classList.toggle('is-tel', k === 'mobil');
      cap.textContent = (items[idx].querySelector('.mod__t') || {}).textContent || '';
    };
    // load images once the section comes near
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { box.querySelectorAll('img').forEach(i => i.src = i.dataset.src); o.disconnect(); } },
      { rootMargin: '600px' }).observe(sec);
    // follow reading position: the last item whose header passed 45% of the screen
    const pick = () => {
      const line = innerHeight * .45; let best = 0;
      items.forEach((it, i) => { if (it.getBoundingClientRect().top < line) best = i; });
      set(best);
    };
    addEventListener('scroll', pick, { passive: true }); pick();
    items.forEach((it, i) => it.addEventListener('toggle', () => { if (it.open) set(i); }));
  });
})();
