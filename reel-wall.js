/* Showreel: tilted 3D wall of phones with our project screenshots (WDF-style), slow drift */
(() => {
  const media = document.getElementById('reelMedia');
  if (!media) return;
  const IMGS = ['advokato','adwaste-ai','clarix-commander','clarix-web-auditor','creator-ai-studio','europe-holding',
    'extrapece-master-crm','flipora','lead-hunters','mastic-vital-crm','one-route-optimizer','ppc-ai','rapfix-studio',
    'runn','security-audit','signcall','tender','whatsapp-ai','zubarska-klinika','advokato-scanner','extrapece-crm']
    .map(n => `img/${n}-svetla.webp`);
  const COLS = 7, PER = 4;
  const wall = document.createElement('div'); wall.className = 'rw'; wall.setAttribute('aria-hidden', 'true');
  const plane = document.createElement('div'); plane.className = 'rw__plane';
  let k = 0;
  for (let c = 0; c < COLS; c++) {
    const col = document.createElement('div'); col.className = 'rw__col';
    col.style.setProperty('--dur', (70 + c * 9) + 's');
    col.style.animationDirection = c % 2 ? 'reverse' : 'normal';
    col.style.marginTop = (c % 2 ? -18 : 0) + '%';
    const set = [];
    for (let i = 0; i < PER; i++) set.push(IMGS[(k++ * 5) % IMGS.length]);
    [...set, ...set].forEach(src => {
      const p = document.createElement('div'); p.className = 'rw__ph';
      p.innerHTML = `<img src="${src}" alt="" loading="lazy" decoding="async"><i></i>`;
      col.appendChild(p);
    });
    if (c === 0 || c === COLS - 1) col.classList.add('rw__col--far');
    plane.appendChild(col);
  }
  wall.appendChild(plane);
  media.insertBefore(wall, media.firstChild);
  media.classList.add('has-wall');
  if (window.gsap && window.ScrollTrigger) {
    gsap.fromTo(plane, { rotateX: 58, scale: 1.25 }, { rotateX: 40, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '#reel', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
})();
