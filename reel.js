/* ALL IN ONE live showreel: scales a 1600x900 stage into the reel window and cycles chapters */
(() => {
  const root = document.getElementById('aio');
  if (!root) return;
  const stage = root.querySelector('.ar__stage');
  const chaps = [...root.querySelectorAll('.ar__chap')];
  const segs = [...root.querySelectorAll('.ar__prog i')];
  const fit = () => { const w = root.clientWidth, h = root.clientHeight; stage.style.setProperty('--k', Math.min(w / 1600, h / 900)); };
  new ResizeObserver(fit).observe(root); fit();

  const DUR = 4200, FIN = 3400;
  let i = -1, timer = 0, visible = false;
  const show = n => {
    i = n % chaps.length;
    chaps.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.classList.toggle('is-past', k !== i); });
    segs.forEach((s, k) => { s.classList.toggle('is-done', k < i); s.classList.toggle('is-on', k === i); });
    root.style.setProperty('--d', (i === chaps.length - 1 ? FIN : DUR) + 'ms');
  };
  const tick = () => { show(i + 1); timer = setTimeout(tick, i === chaps.length - 1 ? FIN : DUR); };
  const start = () => { if (timer) return; if (i < 0) { show(0); timer = setTimeout(tick, DUR); } else tick(); };
  const stop = () => { clearTimeout(timer); timer = 0; };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { show(3); root.classList.add('is-static'); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible && !document.hidden ? start() : stop(); }, { threshold: .05 }).observe(root);
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : visible && start(); });
})();
