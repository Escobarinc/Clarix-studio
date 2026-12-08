/* Úvod: nápis „CLARIX — Studio“ nahoře nakreslí tužka.
   1) narýsuje pomocné čáry a kóty, 2) obtáhne obrysy písmen, 3) nápis zleva doprava vybarví černě.
   Tvary písmen jsou obrysy písma Inter SemiBold (600). Skutečný text zůstává v HTML (přístupnost, překlad);
   během kreslení je průhledný a na konci se vrátí. Při „omezit pohyb“ se nic nekreslí. */
(() => {
  const mark = document.querySelector('.hero__mark[data-pencil]');
  if (!mark) return;
  const done = () => mark.classList.add('pen-done');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  const G = {"upm":2048,"chars":{"C":{"adv":1509,"contours":["M785 20Q589 20 435 -71Q281 -162 192 -333Q103 -504 103 -744Q103 -985 192.5 -1156.5Q282 -1328 436.5 -1419Q591 -1510 785 -1510Q907 -1510 1013.5 -1475.5Q1120 -1441 1203.5 -1374.5Q1287 -1308 1341 -1212Q1395 -1116 1413 -994L1144 -994Q1131 -1061 1099.5 -1112Q1068 -1163 1021 -1198.5Q974 -1234 915 -1252.5Q856 -1271 789 -1271Q667 -1271 572.5 -1209.5Q478 -1148 424.5 -1030.5Q371 -913 371 -744Q371 -573 425 -456Q479 -339 573.5 -279Q668 -219 788 -219Q855 -219 914 -237.5Q973 -256 1020.5 -291.5Q1068 -327 1100 -378.5Q1132 -430 1144 -496L1414 -496Q1399 -389 1348.5 -295.5Q1298 -202 1216 -131Q1134 -60 1025.5 -20Q917 20 785 20Z"],"box":[103,-20,1414,1510]},"L":{"adv":1158,"contours":["M150 0L150 -1490L417 -1490L417 -225L1075 -225L1075 0L150 0Z"],"box":[150,0,1075,1490]},"A":{"adv":1490,"contours":["M50 0L570 -1490L909 -1490L1441 0L1148 0L883 -774Q844 -894 802 -1045.5Q760 -1197 709 -1390L765 -1390Q715 -1195 674.5 -1042.5Q634 -890 598 -774L342 0L50 0Z","M353 -369L353 -584L1138 -584L1138 -369L353 -369Z"],"box":[50,0,1441,1490]},"R":{"adv":1336,"contours":["M150 0L150 -1490L707 -1490Q878 -1490 995 -1430Q1112 -1370 1172 -1262.5Q1232 -1155 1232 -1013Q1232 -871 1171.5 -766Q1111 -661 993 -604Q875 -547 703 -547L305 -547L305 -768L668 -768Q769 -768 833 -796.5Q897 -825 928 -880Q959 -935 959 -1013Q959 -1093 928 -1149.5Q897 -1206 832.5 -1236Q768 -1266 666 -1266L417 -1266L417 0L150 0Z","M988 0L626 -676L918 -676L1287 0L988 0Z"],"box":[150,0,1287,1490]},"I":{"adv":567,"contours":["M417 -1490L417 0L150 0L150 -1490L417 -1490Z"],"box":[150,0,417,1490]},"X":{"adv":1474,"contours":["M53 0L657 -861L657 -660L96 -1490L405 -1490L586 -1218Q632 -1148 662 -1094Q692 -1040 717 -989.5Q742 -939 772 -880L707 -880Q738 -939 763 -989Q788 -1039 818.5 -1093.5Q849 -1148 896 -1218L1080 -1490L1382 -1490L827 -673L827 -867L1421 0L1107 0L881 -334Q840 -397 813.5 -441Q787 -485 765 -526Q743 -567 714 -621L760 -621Q732 -569 710 -528Q688 -487 661 -442Q634 -397 590 -334L360 0L53 0Z"],"box":[53,0,1421,1490]},"S":{"adv":1332,"contours":["M673 23Q500 23 372.5 -31Q245 -85 173 -188Q101 -291 95 -438L358 -438Q365 -360 407 -308Q449 -256 518 -230.5Q587 -205 671 -205Q759 -205 826.5 -232Q894 -259 932 -307.5Q970 -356 970 -420Q970 -478 936.5 -516Q903 -554 842.5 -580.5Q782 -607 701 -627L532 -671Q345 -719 240.5 -816Q136 -913 136 -1071Q136 -1203 207 -1302Q278 -1401 401 -1455.5Q524 -1510 680 -1510Q839 -1510 959 -1455Q1079 -1400 1146.5 -1303Q1214 -1206 1217 -1082L958 -1082Q948 -1178 872.5 -1230.5Q797 -1283 676 -1283Q592 -1283 531.5 -1257.5Q471 -1232 438.5 -1188Q406 -1144 406 -1087Q406 -1025 444.5 -985Q483 -945 541.5 -921Q600 -897 660 -882L799 -846Q882 -826 960 -793Q1038 -760 1100.5 -709.5Q1163 -659 1200 -587Q1237 -515 1237 -418Q1237 -287 1170 -187.5Q1103 -88 977 -32.5Q851 23 673 23Z"],"box":[95,-23,1237,1510]},"t":{"adv":723,"contours":["M655 -1118L655 -914L20 -914L20 -1118L655 -1118Z","M179 -1384L439 -1384L439 -315Q439 -254 465 -225.5Q491 -197 550 -197Q568 -197 597.5 -201.5Q627 -206 645 -210L686 -9Q643 4 598 9.5Q553 15 512 15Q351 15 265 -65Q179 -145 179 -293L179 -1384Z"],"box":[20,-15,686,1384]},"u":{"adv":1254,"contours":["M521 14Q406 14 319.5 -35Q233 -84 185.5 -178.5Q138 -273 138 -407L138 -1118L398 -1118L398 -447Q398 -335 456.5 -271Q515 -207 617 -207Q686 -207 740 -237Q794 -267 824.5 -325Q855 -383 855 -463L855 -1118L1116 -1118L1116 0L869 0L866 -276L886 -276Q839 -130 747 -58Q655 14 521 14Z"],"box":[138,-14,1116,1118]},"d":{"adv":1278,"contours":["M550 20Q418 20 313.5 -47.5Q209 -115 149 -244Q89 -373 89 -557Q89 -743 150.5 -871.5Q212 -1000 316.5 -1066Q421 -1132 549 -1132Q649 -1132 712.5 -1098.5Q776 -1065 813.5 -1019Q851 -973 870 -933L881 -933L881 -1490L1141 -1490L1141 0L886 0L886 -177L870 -177Q850 -137 811.5 -91Q773 -45 710 -12.5Q647 20 550 20Z","M621 -194Q706 -194 765 -239.5Q824 -285 855 -367Q886 -449 886 -558Q886 -667 855.5 -747.5Q825 -828 765.5 -873Q706 -918 621 -918Q533 -918 474 -871.5Q415 -825 385 -743.5Q355 -662 355 -558Q355 -454 385 -371.5Q415 -289 474.5 -241.5Q534 -194 621 -194Z"],"box":[89,-20,1141,1490]},"i":{"adv":536,"contours":["M138 0L138 -1118L398 -1118L398 0L138 0Z","M268 -1276Q206 -1276 161.5 -1318Q117 -1360 117 -1418Q117 -1478 161.5 -1519.5Q206 -1561 268 -1561Q331 -1561 375.5 -1519.5Q420 -1478 420 -1419Q420 -1360 375.5 -1318Q331 -1276 268 -1276Z"],"box":[117,0,420,1561]},"o":{"adv":1247,"contours":["M623 23Q460 23 340 -49.5Q220 -122 154.5 -251.5Q89 -381 89 -553Q89 -727 154.5 -857.5Q220 -988 340 -1060Q460 -1132 623 -1132Q787 -1132 907 -1060Q1027 -988 1092.5 -857.5Q1158 -727 1158 -553Q1158 -381 1092.5 -251.5Q1027 -122 907 -49.5Q787 23 623 23Z","M623 -188Q714 -188 774.5 -237Q835 -286 864.5 -369Q894 -452 894 -554Q894 -657 864.5 -740Q835 -823 774.5 -872Q714 -921 623 -921Q532 -921 472.5 -872Q413 -823 383.5 -740.5Q354 -658 354 -554Q354 -452 383.5 -369Q413 -286 472.5 -237Q532 -188 623 -188Z"],"box":[89,-23,1158,1132]}}};
  const NS = 'http://www.w3.org/2000/svg', UPM = G.upm, LS = -.03 * UPM;
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const css = document.createElement('style');
  css.textContent = `.pen-l{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.pen-l .g{stroke:#8a8f99;fill:none}.pen-l .g.t{opacity:.55}.pen-l .o{fill:none;stroke:#262626;stroke-linecap:round;stroke-linejoin:round}.pen-l .f{fill:#000}
.pen-tool{position:fixed;left:0;top:0;width:150px;height:150px;overflow:visible;pointer-events:none;z-index:60;opacity:0;transition:opacity .35s}`;
  document.head.appendChild(css);

  const start = () => {
    const words = [...mark.querySelectorAll('.mark__w')], dashEl = mark.querySelector('.mark__dash');
    if (words.length !== 2 || words.some(w => [...w.textContent.trim()].some(c => !G.chars[c]))) return done();
    const mr = mark.getBoundingClientRect();
    const cv = document.createElement('canvas').getContext('2d');
    const layers = [];
    const W = words.map((w, wi) => {
      const cs = getComputedStyle(w), fs = parseFloat(cs.fontSize), k = fs / UPM;
      cv.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; const m = cv.measureText('H');
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent, lh = parseFloat(cs.lineHeight) || fs * .9;
      const r = w.getBoundingClientRect(), base = r.top - mr.top + parseFloat(cs.paddingTop) + (lh - (asc + desc)) / 2 + asc;
      const word = w.textContent.trim(); let x = 0; const L = [];
      for (const ch of word) { const c = G.chars[ch]; L.push({ x, c }); x += c.adv + LS; }
      const Wd = x - LS, top = -1800, H = 2200;
      const svg = el('svg', { class: 'pen-l', 'aria-hidden': 'true', viewBox: `0 ${top} ${Wd} ${H}` }, mark);
      Object.assign(svg.style, { left: (r.left - mr.left) + 'px', top: (base + top * k) + 'px', width: Wd * k + 'px', height: H * k + 'px' });
      layers.push(svg);
      const gG = el('g', {}, svg), gF = el('g', {}, svg), gO = el('g', {}, svg);
      const sw = 1.5 / k, gw = 1 / k, fills = [], outl = [], guides = [];
      L.forEach(l => { const t = `translate(${l.x} 0)`;
        fills.push(el('path', { d: l.c.contours.join(''), class: 'f', transform: t }, gF));
        l.c.contours.forEach(d => outl.push(el('path', { d, class: 'o', transform: t, 'stroke-width': sw }, gO)));
        const b = l.c.box; [b[0], b[2]].forEach(v => guides.push(el('line', { x1: l.x + v, x2: l.x + v, y1: -1600, y2: 60, class: 'g t', 'stroke-width': gw * .8 }, gG))); });
      const right = wi === 0 ? 1.04 : 1.01;
      [0, -1490, ...(/[a-z]/.test(word.slice(1)) ? [-1118] : [])].forEach(y => guides.push(el('line', { x1: -.05 * Wd, x2: Wd * right, y1: y, y2: y, class: 'g', 'stroke-width': gw }, gG)));
      if (wi === 0) { const kx = -.035 * Wd; guides.push(el('line', { x1: kx, x2: kx, y1: -1490, y2: 0, class: 'g', 'stroke-width': gw }, gG));
        [-1490, 0].forEach(y => guides.push(el('line', { x1: kx - 30, x2: kx + 30, y1: y, y2: y, class: 'g', 'stroke-width': gw }, gG))); }
      return { svg, gG, gF, gO, fills, outl, guides };
    });
    // pomlčka: obrys + výplň přesně přes skutečnou pomlčku
    const dr = dashEl.getBoundingClientRect(), dsv = el('svg', { class: 'pen-l', 'aria-hidden': 'true', viewBox: `0 0 ${dr.width} ${dr.height}` }, mark);
    Object.assign(dsv.style, { left: (dr.left - mr.left) + 'px', top: (dr.top - mr.top) + 'px', width: dr.width + 'px', height: dr.height + 'px' }); layers.push(dsv);
    const dG = el('line', { x1: -20, x2: dr.width + 20, y1: dr.height / 2, y2: dr.height / 2, class: 'g t', 'stroke-width': .8 }, dsv);
    const dF = el('rect', { x: 0, y: 0, width: dr.width, height: dr.height, class: 'f' }, dsv);
    const dO = el('rect', { x: 0, y: 0, width: dr.width, height: dr.height, class: 'o', 'stroke-width': 1.5 }, dsv);
    mark.classList.add('pen-on');

    const pen = document.createElementNS(NS, 'svg'); pen.setAttribute('class', 'pen-tool'); pen.setAttribute('viewBox', '0 0 150 150'); pen.setAttribute('aria-hidden', 'true');
    pen.innerHTML = '<g transform="rotate(-38 0 0)"><polygon points="0,0 16,-5.5 16,5.5" fill="#e9cfa6"/><polygon points="0,0 6,-2.1 6,2.1" fill="#1b1b1b"/>'
      + '<rect x="16" y="-6.5" width="96" height="13" rx="1.5" fill="#111"/><rect x="16" y="-6.5" width="96" height="4.3" fill="#2b2b2e"/>'
      + '<rect x="112" y="-6.5" width="12" height="13" fill="#c9cbd0"/><rect x="114" y="-6.5" width="1.4" height="13" fill="#9a9da3"/><rect x="118" y="-6.5" width="1.4" height="13" fill="#9a9da3"/>'
      + '<rect x="124" y="-6.5" width="11" height="13" rx="3" fill="#e4e4e2"/><text x="40" y="2.6" font-family="Inter,sans-serif" font-weight="700" font-size="7" fill="#d8d8d8" letter-spacing="1.2">CLARIX</text></g>';
    document.body.appendChild(pen);
    const setPen = (p, len) => { const q = p.getPointAtLength(len), s = new DOMPoint(q.x, q.y).matrixTransform(p.getScreenCTM()); pen.style.transform = `translate(${s.x}px,${s.y}px)`; };

    // výchozí stav
    const prep = e => { const l = e.getTotalLength(); e._L = l; e.style.strokeDasharray = l + ' ' + l; e.style.strokeDashoffset = l; };
    W.forEach(w => { w.guides.forEach(prep); w.outl.forEach(prep); w.gF.style.opacity = 0; });
    [dG, dO].forEach(prep); dF.style.opacity = 0;
    const T1 = 1.1, T2 = 3.9, T3 = 4.9;
    const strokes = [...W[0].outl, dO, ...W[1].outl];
    const wgt = e => e._L * (e === dO ? .25 : 1), tot = strokes.reduce((s, e) => s + wgt(e), 0);
    let acc = 0; strokes.forEach(e => { e._a = acc / tot; acc += wgt(e); e._b = acc / tot; });
    const kota = W[0].guides[W[0].guides.length - 3];
    const clip = (svg, edge) => { const r = svg.getBoundingClientRect(); return `inset(-20% ${100 - Math.min(100, Math.max(0, (edge - r.left) / r.width * 100))}% -20% -20%)`; };
    pen.style.opacity = 1;
    const t0 = performance.now();
    const frame = now => {
      const t = (now - t0) / 1000;
      const gp = Math.min(1, t / T1);
      W.forEach(w => w.guides.forEach((g, i) => { const q = Math.min(1, Math.max(0, gp * 1.25 - i / w.guides.length * .25)); g.style.strokeDashoffset = g._L * (1 - ease(q)); }));
      dG.style.strokeDashoffset = dG._L * (1 - ease(gp));
      if (t < T1) setPen(kota, kota._L * ease(gp));
      const op = Math.min(1, Math.max(0, (t - T1) / (T2 - T1)));
      strokes.forEach(e => { const f = Math.min(1, Math.max(0, (op - e._a) / (e._b - e._a))); e.style.strokeDashoffset = e._L * (1 - f);
        if (t >= T1 && t < T2 && op >= e._a && op < e._b) setPen(e, e._L * f); });
      const fp = Math.min(1, Math.max(0, (t - T2) / (T3 - T2)));
      const m = mark.getBoundingClientRect(), pl = parseFloat(getComputedStyle(mark).paddingLeft), edge = m.left + pl + (m.width - 2 * pl) * ease(fp);
      if (fp > 0) { W.forEach(w => { w.gF.style.opacity = 1; w.gF.style.clipPath = clip(w.svg, edge); w.gG.style.opacity = 1 - fp; });
        dF.style.opacity = 1; dF.style.clipPath = clip(dsv, edge); dG.style.opacity = 1 - fp;
        const z = Math.abs(((t - T2) * 9) % 2 - 1), wr = W[0].svg.getBoundingClientRect();
        pen.style.transform = `translate(${edge}px,${wr.top + wr.height * (.38 + .36 * z)}px)`; }
      if (t >= T3) { pen.style.opacity = 0; done(); mark.classList.remove('pen-on'); layers.forEach(s => s.remove()); setTimeout(() => pen.remove(), 500); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  (document.fonts ? document.fonts.load('600 100px Inter').then(() => document.fonts.ready) : Promise.resolve())
    .then(() => setTimeout(start, 250), () => done());
})();
