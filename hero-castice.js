/* Částice: jeden mrak částic se postupně skládá do scén. Vlastní implementace (three.js Points).
   Dvě sekvence:
   - 'cesta'  : prach -> zeměkoule s linkami z Prahy -> průlet -> noční město se silnicí, auty a letadlem -> věže -> řada ikon ->
                kamion, který odjede -> časová osa
   - 'clarix' : otáčející se zeměkoule -> Česká republika s Prahou -> weby -> aplikace -> CRM -> marketing (reklama, poptávky, růst) -> logo CLARIX
   Modul jen kreslí; nadpisy a popisky scén (s.title, s.labels) si vykresluje stránka, která je chce (úvod webu je nezobrazuje).
   Načítá se až při prvním použití. */
import * as THREE from 'three';

export function createCastice(R, opt = {}) {
  const show = opt.show || 'cesta';
  const N = Math.min(innerWidth, innerHeight) < 600 ? 36000 : 64000;
  const PAL = { modra: ['#2f5fc0', '#dce8ff', '#2f6bff'], stribro: ['#8a94a6', '#f4f6fa', '#9fb4d8'], zlato: ['#c8902a', '#ffe8b0', '#e8b04a'], ruzova: ['#c2188f', '#ffd6f2', '#e0189a'] };
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(40, 1, .1, 400); S.background = new THREE.Color('#03040a');
  const rnd = Math.random, TAU = Math.PI * 2, D2R = Math.PI / 180;

  /* ---- hrubá mapa pevniny: řádky po 5° zeměpisné šířky (od 85° s. š.), v každém úseky zeměpisné délky ---- */
  const LAND = [[], [[-95,-65],[-70,-20]], [[-120,-75],[-72,-18],[10,28],[90,110]], [[-125,-75],[-56,-20],[52,58],[70,140]],
   [[-180,-172],[-165,-62],[-53,-25],[14,180]], [[-165,-95],[-78,-64],[-50,-42],[-23,-14],[5,180]],
   [[-160,-152],[-135,-93],[-78,-61],[-7,-2],[8,18],[21,140],[156,163]], [[-128,-56],[-10,1],[5,142],[156,159]],
   [[-124,-60],[-59,-53],[-2,140],[142,143]], [[-124,-70],[-9,3],[9,28],[41,132],[140,145]],
   [[-122,-76],[-9,0],[13,16],[21,49],[54,122],[126,129],[137,141]], [[-117,-81],[-9,11],[20,22],[35,121],[130,132]],
   [[-113,-97],[-82,-80],[-13,34],[35,50],[52,120]], [[-106,-98],[-84,-76],[-17,37],[39,59],[69,88],[92,116],[120,121]],
   [[-104,-88],[-73,-69],[-16,38],[43,55],[73,84],[95,108],[120,122]], [[-90,-84],[-16,51],[75,80],[99,109],[122,125]],
   [[-84,-58],[-12,48],[80,81],[99,102],[115,118],[124,126]], [[-78,-50],[9,45],[97,104],[109,118],[120,125]],
   [[-80,-45],[9,41],[100,105],[110,117],[119,123],[131,141]], [[-79,-35],[13,39],[106,114],[139,148]],
   [[-77,-37],[13,40],[48,50],[131,136],[142,144]], [[-73,-39],[12,40],[44,50],[123,146]],
   [[-70,-41],[14,35],[43,48],[114,150]], [[-71,-48],[15,33],[114,153]], [[-71,-52],[18,29],[116,152]],
   [[-73,-57],[140,150],[175,178]], [[-73,-63],[145,148],[171,174]], [[-75,-66],[167,170]], [[-74,-68]], [], [],
   [[-65,-60],[50,140]], [[-180,180]], [[-180,180]], [[-180,180]], [[-180,180]]];
  const isLand = (lat, lon) => { const r = LAND[Math.min(35, Math.max(0, Math.floor((90 - lat) / 5)))]; for (const [a, b] of r) if (lon >= a && lon <= b) return true; return false; };

  /* ---- zeměkoule: natočená Evropou k divákovi, severní pól lehce k nám ---- */
  const GR = 2.15, GC = new THREE.Vector3(0, -.95, 0), LON0 = 22, TILT = .62;
  const ll = (lat, lon, r = 1, out = new THREE.Vector3()) => {
    const a = lat * D2R, o = (lon - LON0) * D2R, x = Math.cos(a) * Math.sin(o), y = Math.sin(a), z = Math.cos(a) * Math.cos(o);
    return out.set(x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)).multiplyScalar(r); };
  const v = new THREE.Vector3();
  const put = (P, A, i, x, y, z, size, bright) => { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; A[i * 2] = size; A[i * 2 + 1] = bright; };
  const putK = (K, i, p) => { if (p.length > 3) K.set([p[3], p[4], p[5], p[6]], i * 4); };

  /* ---- tvary z částic (místní souřadnice, základna na y = 0). Za x,y,z může být značka pohybu [druh, a, b, c]:
     1 auto na silnici · 2 kamion · 3 kolo kamionu · 4 proud v ose x (řeka, tramvaj) · 5 rolování obsahu ve výřezu ·
     6 pohupování · 7 rostoucí sloupec grafu · 8 kruhy z bodu · 9 tok po křivce · 10 otáčení zeměkoule · 11 propad trychtýřem ---- */
  const Z0 = -14, GY = -1.2;
  const boxPt = (w, h, d, edge = .62) => () => { const p = [rnd() - .5, rnd(), rnd() - .5];
    if (rnd() < edge) { const ax = Math.floor(rnd() * 3); for (let k = 0; k < 3; k++) if (k !== ax) p[k] = k === 1 ? Math.round(p[k]) : Math.sign(p[k]) * .5; }
    else { const ax = Math.floor(rnd() * 3); p[ax] = ax === 1 ? Math.round(p[ax]) : Math.sign(p[ax]) * .5; }
    return [p[0] * w, p[1] * h, p[2] * d]; };
  const at = (f, x, y, z, s = 1, ry = 0) => { const c = Math.cos(ry), n = Math.sin(ry); return () => { const p = f(), o = [x + (p[0] * c + p[2] * n) * s, y + p[1] * s, z + (-p[0] * n + p[2] * c) * s];
    if (p.length > 3) { const k = p[3], a = p[4], b = p[5], d = p[6];
      o.push(k, ...(k === 3 ? [a * s, x + b * s, y + d * s] : k === 4 ? [a, x + b * s, d * s] : k === 5 ? [a * s, y + b * s, y + d * s] : k === 6 ? [a * s, b, d]
        : k === 7 ? [a, y + b * s, d] : k === 11 ? [x + a * s, y + b * s, d * s] : k === 8 ? [x + a * s, y + b * s, d] : k === 9 ? [x + a * s, b * s, y + d * s] : [a, b, d])); }
    return o; }; };
  const any = (...fw) => { const tot = fw.reduce((a, b) => a + b[1], 0); return () => { let r = rnd() * tot; for (const [f, w] of fw) { if ((r -= w) <= 0) return f(); } return fw[0][0](); }; };
  const tag = (f, ...k) => () => { const p = f(); return [p[0], p[1], p[2], ...k]; };
  const rectPt = (w, h, fill = 0) => () => { if (rnd() < fill) return [(rnd() - .5) * w, rnd() * h, 0]; const q = rnd() * (2 * w + 2 * h);
    return q < w ? [q - w / 2, 0, 0] : q < 2 * w ? [q - w - w / 2, h, 0] : q < 2 * w + h ? [-w / 2, q - 2 * w, 0] : [w / 2, q - 2 * w - h, 0]; };
  const rrectPt = (w, h, r, fill = 0) => () => { if (rnd() < fill) return [(rnd() - .5) * (w - r), r * .5 + rnd() * (h - r), 0];
    const sw = w - 2 * r, sh = h - 2 * r; let q = rnd() * (2 * sw + 2 * sh + TAU * r);
    if (q < sw) return [q - sw / 2, 0, 0]; q -= sw; if (q < sw) return [q - sw / 2, h, 0]; q -= sw; if (q < sh) return [-w / 2, r + q, 0]; q -= sh; if (q < sh) return [w / 2, r + q, 0]; q -= sh;
    const a = q / r, qd = Math.floor(a / (Math.PI / 2)); return [(qd === 0 || qd === 3 ? 1 : -1) * (w / 2 - r) + Math.cos(a) * r, (qd < 2 ? h - r : r) + Math.sin(a) * r, 0]; };
  const hl = (x0, x1, y, th = 0) => () => [x0 + rnd() * (x1 - x0), y + (rnd() - .5) * th, 0];
  const vl = (x, y0, y1, th = 0) => () => [x + (rnd() - .5) * th, y0 + rnd() * (y1 - y0), 0];
  const discPt = (r, fill = .3) => () => { const a = rnd() * TAU, k = rnd() < fill ? Math.sqrt(rnd()) : 1; return [Math.cos(a) * r * k, Math.sin(a) * r * k, 0]; };
  const conePt = (r, h) => () => { const y = rnd() * h, a = rnd() * TAU, k = r * (1 - y / h); return [Math.cos(a) * k, y, Math.sin(a) * k]; };
  const wheel = r => () => { const a = rnd() * TAU, k = rnd() < .7 ? 1 : rnd() < .5 ? .45 : rnd(); return [Math.cos(a) * r * k, r + (rnd() < .15 ? 0 : Math.sin(a) * r * k), 0, 3, r, 0, r]; };
  const planePt = () => { const u = rnd(), sd = rnd() < .5 ? -1 : 1; let x, y, z;                    // nos míří k -z
    if (u < .44) { const t = rnd() * 2 - 1, r = .19 * Math.pow(1 - Math.pow(Math.abs(t), 3.2), .5), a = rnd() * TAU; x = Math.cos(a) * r; y = Math.sin(a) * r; z = t * 1.7; }
    else if (u < .74) { const q = rnd(), c = rnd(); x = sd * (.17 + q * 1.75); z = .05 + q * .7 + c * (.62 - .4 * q); y = -.06 + q * .1; }
    else if (u < .82) { const q = rnd(), c = rnd(); x = 0; y = .15 + q * .55; z = 1.2 + q * .28 + c * (.4 - .22 * q); }
    else if (u < .91) { const q = rnd(), c = rnd(); x = sd * q * .65; y = .12; z = 1.32 + q * .16 + c * (.28 - .12 * q); }
    else { const a = rnd() * TAU; x = sd * .62 + Math.cos(a) * .085; y = -.17 + Math.sin(a) * .085; z = .1 + rnd() * .36; }
    return [x, y, z]; };
  const truckPt = any(                                                   // kabina vlevo, návěs vpravo
    [at(boxPt(2.2, 1, .9, .5), .2, .3, 0), 5], [at(boxPt(.62, .8, .9, .6), -1.3, .3, 0), 2], [at(boxPt(.3, .32, .7, .8), -1.42, .72, 0), .5],
    ...[-1.3, .55, 1.0].flatMap(x => [[at(wheel(.22), x, 0, .46), .7], [at(wheel(.22), x, 0, -.46), .7]]));
  const truckMv = (f => () => { const p = f(); return p.length > 3 ? p : [...p, 2, 0, 0, 0]; })(truckPt);
  const linePt = (x0, x1, y, z) => () => [x0 + rnd() * (x1 - x0), y, z];
  const cityPt = () => { let x, z, ok = false;
    for (let k = 0; k < 12 && !ok; k++) { x = (rnd() - .5) * 110; z = 6 - Math.pow(rnd(), .8) * 82;
      const f = .5 + .5 * Math.sin(x * .35 + Math.sin(z * .21) * 2.) * Math.cos(z * .3 + Math.sin(x * .17) * 2.); ok = rnd() < f * f + .06 && Math.abs(x) > 4.6; }
    return [x, GY + (rnd() < .1 ? rnd() * rnd() * 1.6 : rnd() * .05), z + Z0]; };

  /* město v pozadí je ve všech „pozemních“ scénách stejné: skládá se jen popředí (prvních NF částic) */
  const NF = Math.floor(N * .34), BGP = new Float32Array(N * 3), BGA = new Float32Array(N * 2);
  for (let i = NF; i < N; i++) { const p = cityPt(); put(BGP, BGA, i, p[0], p[1], p[2], .05, .35 + rnd() * .65); }
  const ground = parts => (P, A, K) => { P.set(BGP); A.set(BGA); const tot = parts.reduce((a, b) => a + b.w, 0); let i = 0;
    for (const pt of parts) { const n = Math.floor(NF * pt.w / Math.max(tot, 1)); for (let k = 0; k < n && i < NF; k++, i++) { const p = pt.f(); put(P, A, i, p[0], p[1], p[2], pt.s || .022, (pt.b || .85) * (.8 + rnd() * .2)); putK(K, i, p); } }
    for (; i < NF; i++) { const p = cityPt(); put(P, A, i, p[0], p[1], p[2], .05, .3 + rnd() * .5); } };
  const genDust = (P, A) => { for (let i = 0; i < N; i++) put(P, A, i, (rnd() - .5) * 17, (rnd() - .5) * 9.5, (rnd() - .5) * 9, .02 + rnd() * .02, .25 + rnd() * .3); };
  const genGlobe = (P, A, K) => {                                    // celá koule (i odvrácená strana), otáčí se kolem své osy (druh 10)
    for (let i = 0; i < N; i++) {
      if (i < N * .93) { const land = i < N * .6; let lat, lon, ok = false;
        for (let k = 0; k < 60 && !ok; k++) {
          lat = land ? Math.asin(2 * rnd() - 1) / D2R : (Math.floor(rnd() * 92) + .5) / 92 * 180 - 90; lon = rnd() * 360 - 180;
          ll(lat, lon, 1, v); ok = isLand(lat, lon) === land; }
        v.multiplyScalar(GR).add(GC);
        put(P, A, i, v.x, v.y, v.z, land ? .024 : .012, land ? .75 + rnd() * .25 : .16 + rnd() * .1); K[i * 4] = 10;
      } else put(P, A, i, (rnd() - .5) * 20, (rnd() - .5) * 11, -2 - rnd() * 8, .02, .12 + rnd() * .15);
    } };
  const HUBLL = [50.08, 14.44], h0 = ll(HUBLL[0], HUBLL[1]), hubW = h0.clone().multiplyScalar(GR).add(GC);
  const up = (x, y, z) => [x, y, z];

  /* ================= sekvence 'cesta' ================= */
  const scenesCesta = () => {
    const dockPt = any([boxPt(2, .22, .8, .55), 3], ...[-.7, 0, .7].flatMap(x => [[at(boxPt(.12, .75, .12, .7), x, .22, 0), 1.3], [at(boxPt(.42, .08, .14, .7), x, .97, 0), .7]]));
    const termPt = any([boxPt(1.9, .55, .8, .5), 3], [() => [(Math.floor(rnd() * 12) - 5.5) * .14, .14 + Math.floor(rnd() * 3) * .14, .41], 1.6],
      [at(boxPt(.18, .6, .18, .7), .35, .55, 0), 1], [at(boxPt(.44, .2, .44, .7), .35, 1.15, 0), 1.2]);
    const towerPt = (side, h) => () => { const y = Math.floor(rnd() * h / .075) * .075, k = side * (1 - .22 * y / h) * .5, e = Math.floor(rnd() * 4), t = (rnd() * 2 - 1) * k;
      return e === 0 ? [t, y, k] : e === 1 ? [t, y, -k] : e === 2 ? [k, y, t] : [-k, y, t]; };
    const circPt = r => () => { const a = rnd() * TAU; return [Math.cos(a) * r, 0, Math.sin(a) * r * .9]; };
    const pinPt = h => () => { if (rnd() < .45) return [0, rnd() * h, 0]; const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1); return [Math.sin(b) * Math.cos(a) * .09, h + Math.cos(b) * .09, Math.sin(b) * Math.sin(a) * .09]; };
    /* auta na silnici: shluky částic se světly vpředu, jezdí v pruzích tam i zpět */
    const CARS = Array.from({ length: 70 }, () => { const ln = Math.floor(rnd() * 4), dir = ln < 2 ? 1 : -1; return { x: (ln - 1.5) * 1.7, dir, v: dir * (3.5 + rnd() * 4.5), z: Z0 + 8 - rnd() * 70 }; });
    const carPt = () => { const c = CARS[Math.floor(rnd() * CARS.length)], h = rnd() < .3; let x, y, z;
      if (h) { x = (rnd() < .5 ? -.24 : .24) + (rnd() - .5) * .05; y = .16; z = c.dir * .62; }
      else { const p = boxPt(.7, .3, 1.25, .75)(); x = p[0]; y = p[1] + .04; z = p[2]; if (rnd() < .3) { y += .3; x *= .8; z *= .55; } }
      return [c.x + x, GY + y, c.z + z, 1, c.v, c.z, 0]; };
    const TW = [{ x: -5.6, z: -31, h: 3.4 }, { x: -2.2, z: -27, h: 2.3 }, { x: 1.4, z: -25, h: 3.0 }, { x: 5.2, z: -29, h: 1.7 }];
    const ICX = [-4.6, -1.55, 1.5, 4.6], ICZ = -22, PX = [-5.4, -2.6, .2, 3.0], TRZ = -20, TRS = 1.5, CBX = [-.5, .2, .9];
    const lab = (rows, pos, above) => rows.map((l, i) => ({ v: l[0], d: l[1], suf: l[2], cap: l[3], at: pos(i), above }));
    return [
      { id: 'dust', hold: .5, trans: 0, turb: 0, cam: [[0, .9, 7.6], [0, .15, 0]], gen: genDust },
      { id: 'globe', hold: 8.5, trans: 3.8, turb: 1.5, cam: [[0, .9, 7.6], [0, .15, 0]], gen: genGlobe, title: ['CLARIX', 'Vývoj na míru · CRM · výkonnostní marketing'] },
      { id: 'warp', hold: .9, trans: 1.7, turb: .5, cam: [[0, .3, 3], [0, .2, -30]], cam2: [[0, .3, -4.5], [0, .2, -40]],
        gen: (P, A) => { for (let i = 0; i < N; i++) { const a = rnd() * TAU, r = .8 + Math.pow(rnd(), .6) * 9; put(P, A, i, Math.cos(a) * r, Math.sin(a) * r * .7, 6 - rnd() * 46, .03, .3 + rnd() * .5); } } },
      { id: 'city', ground: 1, hold: 5.5, trans: 2.4, turb: .7, cam: [[0, .95, -6], [0, .1, -44]],
        gen: ground([{ w: .34, f: at(planePt, 0, -.25, -19) }, { w: .16, s: .03, f: () => { const ln = Math.floor(rnd() * 5); return [(ln - 2) * 1.7 + (rnd() - .5) * .03, GY, 8 - Math.pow(rnd(), 1.4) * 70 + Z0]; } },
          { w: .2, s: .028, b: 1, f: carPt }, { w: .3, f: cityPt, s: .05, b: .5 }]) },
      { id: 'towers', ground: 1, hold: 7, trans: 2.6, turb: .8, cam: [[0, 1.0, -8.5], [0, .55, -28]], title: ['Náš rok v číslech', 'Ukázka'],
        gen: ground([...TW.map(t => ({ w: t.h * .3, s: .03, f: at(towerPt(.95, t.h), t.x, GY, t.z) })), ...TW.map(t => ({ w: .12, s: .03, b: .6, f: at(circPt(1.15), t.x, GY, t.z) })), { w: .4, f: cityPt, s: .05, b: .5 }]),
        labels: lab([[6.5, 1, '', 'hodiny k zákazníkovi'], [99.2, 1, ' %', 'přesnost třídění'], [68, 0, '', 'tisíc letů ročně'], [412, 0, '', 'tisíc tun nákladu']], i => up(TW[i].x, GY + TW[i].h + .62, TW[i].z), 1),
        pins: TW.map(t => [[t.x, GY + t.h + .04, t.z], [t.x, GY + t.h + .5, t.z]]) },
      { id: 'icons', ground: 1, hold: 7, trans: 2.6, turb: .8, cam: [[0, .8, -11.2], [0, -.9, -22]], title: ['Cesta jedné zásilky', 'Ukázka'],
        gen: ground([{ w: 1, f: at(truckPt, ICX[0], GY, ICZ, .8) }, { w: 1, f: at(dockPt, ICX[1], GY, ICZ, .95) }, { w: 1, f: at(termPt, ICX[2], GY, ICZ, .95) },
          { w: 1, f: at(planePt, ICX[3], GY + .55, ICZ, .6, Math.PI / 2) }, { w: .45, s: .02, b: .7, f: linePt(-9.5, 9.5, GY, ICZ) }]),
        labels: lab([[1840, 0, '', 'zásilek denně'], [99.2, 1, ' %', 'přesnost třídění'], [412, 0, '', 'tisíc tun přes terminál'], [38, 0, '', 'minut na odbavení']], i => up(ICX[i], GY - .32, ICZ)) },
      { id: 'truck', ground: 1, hold: 7.5, trans: 2.6, turb: .8, cam: [[-.9, .6, -9.4], [.25, .25, -20]], title: ['Tři kroky, které nám zkrátily cestu', 'Ukázka'],
        gen: ground([{ w: 4, s: .026, f: at(truckMv, 0, GY, TRZ, TRS) }, { w: .5, s: .02, b: .7, f: linePt(-10, 10, GY, TRZ) }, { w: .25, s: .02, b: .5, f: linePt(-10, 10, GY - .12, TRZ + .9) }]),
        labels: lab([[400, 0, '+', 'nová třídicí linka'], [29, 0, '', 'noční vykládka'], [99.7, 1, ' %', 'druhá kontrola']], i => up(CBX[i] * TRS + (i - 1) * 1.5, GY + 2.92, TRZ), 1),
        pins: CBX.map((x, i) => [[x * TRS, GY + 2.02, TRZ], [x * TRS + (i - 1) * 1.5, GY + 2.75, TRZ]]),
        cubes: CBX.map(x => [x * TRS, GY + (.3 + .26) * TRS, TRZ, .5 * TRS]), lbDrive: 1,
        drive: (tt, s) => { const h = Math.max(0, tt - s.trans), a = Math.max(0, h - (s.hold - 2.6)); return .3 * h + a * a * 2.4; } },      // pomalu jede, na konci se rozjede a odjede
      { id: 'timeline', ground: 1, hold: 7.5, trans: 2.8, turb: .7, cam: [[0, .8, -11.2], [0, -.9, -22]], title: ['Naše cesta, čtvrtletí po čtvrtletí', 'Ukázka'],
        gen: ground([...PX.map(x => ({ w: .5, f: at(pinPt(.95), x, GY, ICZ) })), { w: 1.3, f: at(truckMv, 5.5, GY, ICZ, .5) }, { w: .9, s: .02, b: .7, f: linePt(-9.5, 9.5, GY, ICZ) }, { w: 1.2, f: cityPt, s: .05, b: .5 }]),
        labels: [['1. čtvrtletí', 'druhá kontrola'], ['2. čtvrtletí', 'noční vykládka'], ['3. čtvrtletí', 'nová třídicí linka'], ['4. čtvrtletí', '5,5 hodiny k zákazníkovi']].map((l, i) => ({ t: l[0], cap: l[1], at: up(PX[i], GY - .32, ICZ) })),
        drive: (tt, s) => { const k = Math.min(1, tt / (s.trans + s.hold * .75)); return -11 * (1 - k * k * (3 - 2 * k)); } },                // kamion přijede zleva kolem bodů osy
    ];
  };

  /* ================= sekvence 'clarix' ================= */
  const scenesClarix = () => {
    const OZ = -20, OY = GY + .12;                                    // kde stojí hlavní objekt scény
    const scr = (f, period, y0, y1) => tag(f, 5, period, y0, y1);     // obsah, který roluje ve výřezu y0..y1
    /* web: okno prohlížeče, stránka v něm pomalu roluje */
    const webIn = any([at(rectPt(5.4, 1.3, .3), 0, 3.6, 0), 3], [hl(-2.7, .6, 3.25, .07), 1.2], [hl(-2.7, -.4, 3.0, .07), .9], [at(rectPt(.95, .26, .7), -2.2, 2.5, 0), .8],
      ...[-1.85, 0, 1.85].flatMap(x => [[at(rectPt(1.65, 1.0, .12), x, 1.25, 0), 1.3], [hl(x - .65, x + .5, 1.12, .03), .3], [hl(x - .65, x + .1, 1.0, .03), .2]]),
      [hl(-2.7, 2.7, .82, .03), .7], [hl(-2.7, 1.9, .64, .03), .6], [hl(-2.7, 2.3, .46, .03), .6], [hl(-2.7, .8, .28, .03), .4]);
    const webPt = any([rectPt(6.2, 3.7), 3.2], [hl(-3.1, 3.1, 3.3), 1], ...[-2.8, -2.58, -2.36].map(x => [at(discPt(.06, .6), x, 3.5, 0), .22]), [at(rectPt(2.6, .2), 0, 3.4, 0), .6],
      [scr(webIn, 5.0, .06, 3.24), 9]);
    /* aplikace: tři telefony se zaoblenými rohy. Uprostřed roluje obsah aplikace, vlevo rostou sloupce přehledu, vpravo chat; mezi nimi ikony */
    const phIn = any([hl(-.74, .2, 5.55, .08), .6], [hl(-.74, -.1, 5.36, .04), .3], [at(discPt(.13, .5), .62, 5.48, 0), .3],
      [at(rrectPt(1.6, 1.15, .14), 0, 4.0, 0), 1.4], [hl(-.62, -.1, 4.98, .05), .25], ...[.3, .5, .4, .7, .85].map((h, i) => [at(rectPt(.14, h, .6), -.5 + i * .25, 4.12, 0), .12 + h * .2]),
      [hl(-.74, -.05, 3.7, .06), .4], ...[3.2, 2.6, 2.0, 1.4].flatMap(y => [[at(rrectPt(.34, .34, .09, .35), -.56, y - .17, 0), .5], [hl(-.26, .5, y + .06, .04), .4], [hl(-.26, .15, y - .09, .03), .25], [at(discPt(.03, 1), .68, y, 0), .06]]),
      [at(rrectPt(1.6, .55, .12), 0, .72, 0), .7], [at(discPt(.16, 0), -.5, .995, 0), .25], [hl(-.2, .55, 1.05, .04), .3], [hl(-.2, .25, .9, .03), .2]);
    const phoneC = any([rrectPt(2.0, 4.1, .3), 2.8], [at(rrectPt(1.84, 3.94, .24), 0, .08, 0), 1.2], [at(rrectPt(.52, .12, .06, .8), 0, 3.82, 0), .3], [hl(-.92, .92, .56), .35],
      ...[-.62, -.21, .21, .62].map((x, i) => [i === 1 ? at(discPt(.1, .9), x, .32, 0) : at(rrectPt(.17, .17, .05), x, .235, 0), i === 1 ? .3 : .14]), [hl(-.28, .28, .14, .03), .15],
      [scr(phIn, 5.2, .62, 3.72), 7]);
    const frame = any([rrectPt(1.7, 3.5, .26), 2.4], [at(rrectPt(.44, .1, .05, .8), 0, 3.26, 0), .25], [hl(-.24, .24, .12, .03), .12]);
    const phoneL = any([frame, 2.8], [hl(-.6, .1, 2.95, .07), .5], [hl(-.6, -.2, 2.78, .04), .25],
      ...[-.38, .38].flatMap(x => [[at(rrectPt(.66, .5, .08), x, 2.1, 0), .6], [hl(x - .22, x + .05, 2.44, .07), .2], [hl(x - .22, x + .18, 2.26, .03), .12]]),
      [hl(-.64, .64, .72), .3], ...[.5, .8, .6, 1.0, 1.2].map((h, i) => [tag(at(rectPt(.16, h, .55), -.5 + i * .25, .75, 0), 7, i * .9, .75, 0), .25 + h * .3]),
      ...[-.4, 0, .4].map(x => [at(discPt(.05, .6), x, .4, 0), .08]));
    const phoneR = any([frame, 2.8], [at(discPt(.13, .4), -.52, 2.95, 0), .3], [hl(-.3, .3, 2.97, .05), .3],
      ...[2.3, 1.5].flatMap(y => [[at(rrectPt(.9, .3, .1, .25), -.22, y, 0), .55], [hl(-.55, .05, y + .15, .03), .12]]), ...[1.9, 1.1].map(y => [at(rrectPt(.8, .3, .1, .6), .25, y, 0), .6]),
      [at(rrectPt(.5, .26, .1, .2), -.42, .68, 0), .3], ...[-.52, -.42, -.32].map(x => [at(discPt(.025, 1), x, .81, 0), .05]), [at(rrectPt(1.4, .26, .12), 0, .26, 0), .5]);
    const icon = any([rrectPt(.5, .5, .13, .2), 1.2], [at(discPt(.1, .6), 0, .25, 0), .4]);
    const ICONS = [[-1.75, 2.75], [-1.75, 1.9], [-1.75, 1.05], [1.75, 2.75], [1.75, 1.9], [1.75, 1.05]];
    /* CRM: monitor s přehledem, sloupce grafu rostou a klesají */
    const BARS = [.8, 1.15, .9, 1.45, 1.25, 1.7, 2.0];
    const crmPt = any([at(rectPt(6.4, 3.6), 0, .9, 0), 3.2], [at(rectPt(.5, .62, .2), 0, .28, 0), .5], [hl(-1.25, 1.25, .25, .06), .6],
      [vl(-2.45, .9, 4.5), .7], ...[4.1, 3.6, 3.1, 2.6, 2.1].map(y => [at(discPt(.09, .5), -2.82, y, 0), .16]),
      ...[-1.5, .2, 1.9].flatMap(x => [[at(rectPt(1.5, .6, .1), x, 3.72, 0), .9], [hl(x - .55, x - .05, 4.08, .09), .3], [hl(x - .55, x + .35, 3.88, .03), .2]]),
      [hl(-2.25, .75, 1.2), .5], ...BARS.map((h, i) => [tag(at(rectPt(.26, h, .55), -2.0 + i * .42, 1.25, 0), 7, i * .75, 1.25, 0), .5 + h * .35]),
      ...[3.0, 2.45, 1.9, 1.35].map(y => [at(rectPt(.85, .42, .15), 1.45, y, 0), .42]), ...[3.0, 2.45, 1.9].map(y => [at(rectPt(.85, .42, .15), 2.5, y, 0), .42]));
    /* marketing: reklama v telefonu -> trychtýř poptávek -> rostoucí výsledky; mezi nimi tečou částice */
    const seg = (x0, y0, x1, y1, th = 0) => () => { const t = rnd(); return [x0 + (x1 - x0) * t + (rnd() - .5) * th, y0 + (y1 - y0) * t + (rnd() - .5) * th, 0]; };
    const post = y0 => [[at(discPt(.11, .5), -.55, y0 + 1.62, 0), .3], [hl(-.38, .2, y0 + 1.63, .04), .3], [at(rrectPt(1.4, 1.1, .1, .22), 0, y0 + .38, 0), 1.6],
      [seg(-.12, y0 + .72, -.12, y0 + 1.14), .15], [seg(-.12, y0 + 1.14, .2, y0 + .93), .15], [seg(.2, y0 + .93, -.12, y0 + .72), .15],
      [at(discPt(.07, .7), -.55, y0 + .16, 0), .15], [at(discPt(.07, 0), -.32, y0 + .16, 0), .1], [at(rrectPt(.72, .24, .1, .7), .32, y0 + .04, 0), .6]];
    const adFrame = any([rrectPt(1.7, 3.5, .26), 2.4], [at(rrectPt(.44, .1, .05, .8), 0, 3.26, 0), .25], [hl(-.24, .24, .12, .03), .12]);
    const phoneAd = any([adFrame, 2.8], [scr(any(...post(.35), ...post(2.15)), 3.6, .3, 3.1), 5.5]);
    const funnel = any([() => { const t = rnd(), sd = rnd() < .5 ? -1 : 1; return [sd * (.3 + .95 * t), .5 + 2.5 * t, 0]; }, 2.2], [() => { const a = rnd() * TAU; return [Math.cos(a) * 1.25, 3.0 + Math.sin(a) * .17, 0]; }, 1.3],
      ...[.66, .33].map(t => [() => { const a = Math.PI + rnd() * Math.PI, w = .3 + .95 * t; return [Math.cos(a) * w, .5 + 2.5 * t + Math.sin(a) * .13 * (w / 1.25 + .2), 0]; }, .45]),
      [vl(-.3, .12, .5), .15], [vl(.3, .12, .5), .15], [() => [0, .5 + rnd() * 2.5, 0, 11, 0, .5, 2.5], 4.2]);
    const RB = [.5, .8, 1.1, 1.5, 1.95];
    const result = any([at(rrectPt(2.7, 3.2, .16), 0, .1, 0), 2.6], [hl(-1.05, -.1, 3.0, .07), .4], [hl(-1.05, .45, 2.82, .03), .25], [hl(-1.1, 1.1, .42), .5],
      ...RB.map((h, i) => [tag(at(rectPt(.3, h, .55), -.9 + i * .45, .45, 0), 7, 5 - i * .5, .45, 0), .4 + h * .45]),
      [seg(-1.0, 1.25, .95, 2.65, .03), 1.1], [seg(.95, 2.65, .62, 2.6, .02), .3], [seg(.95, 2.65, .83, 2.34, .02), .3]);
    /* logo: písmena z částic (tvar se načte z 2D plátna) */
    const textPt = (str, width, font) => { const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 300; const g = cv.getContext('2d', { willReadFrequently: true });
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(str, 700, 150);
      const d = g.getImageData(0, 0, 1400, 300).data, pts = []; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (let y = 0; y < 300; y += 2) for (let x = 0; x < 1400; x += 2) if (d[(y * 1400 + x) * 4 + 3] > 128) { pts.push(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = width / Math.max(1, x1 - x0), cx = (x0 + x1) / 2;
      return () => { const i = Math.floor(rnd() * pts.length / 2) * 2; return [(pts[i] + rnd() * 2 - cx) * k, (y1 - pts[i + 1] - rnd() * 2) * k, (rnd() - .5) * .08]; }; };
    const FONT = 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif';
    /* Česká republika: obrys z částic, tečkovaná výplň, města spojená s Prahou, z Prahy se šíří kruhy */
    const CZB = [[12.10,50.32],[12.5,50.4],[13.0,50.5],[13.5,50.72],[14.0,50.82],[14.3,50.9],[14.35,51.04],[14.6,51.0],[14.8,50.87],[15.0,50.87],[15.05,51.0],[15.3,50.97],[15.4,50.8],[15.8,50.75],
      [16.2,50.66],[16.4,50.62],[16.3,50.4],[16.55,50.18],[16.75,50.12],[16.95,50.42],[17.25,50.38],[17.7,50.3],[17.6,50.17],[18.0,50.03],[18.4,49.94],[18.6,49.9],[18.86,49.52],[18.55,49.48],
      [18.4,49.33],[18.1,49.1],[18.0,48.95],[17.6,48.84],[17.2,48.85],[16.95,48.62],[16.5,48.8],[16.1,48.75],[15.8,48.87],[15.3,48.98],[15.0,49.0],[14.95,48.77],[14.7,48.6],[14.33,48.55],
      [14.05,48.62],[13.83,48.77],[13.5,48.95],[13.2,49.12],[12.95,49.33],[12.65,49.43],[12.5,49.7],[12.4,49.9],[12.5,50.0],[12.2,50.1]];
    const CK = 1.55, czp = (lo, la) => [(lo - 15.5) * .645 * CK, (la - 49.8) * CK + 2.0], CZP = CZB.map(p => czp(p[0], p[1]));
    const czIn = (x, y) => { let c = false; for (let i = 0, j = CZP.length - 1; i < CZP.length; j = i++) { const a = CZP[i], b = CZP[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const czLen = CZP.map((p, i) => { const q = CZP[(i + 1) % CZP.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), czTot = czLen.reduce((a, b) => a + b, 0);
    const czBorder = () => { let q = rnd() * czTot, i = 0; while (q > czLen[i]) q -= czLen[i++]; const p = CZP[i], n = CZP[(i + 1) % CZP.length], t = q / czLen[i];
      return [p[0] + (n[0] - p[0]) * t + (rnd() - .5) * .03, p[1] + (n[1] - p[1]) * t + (rnd() - .5) * .03, 0]; };
    const czFill = () => { for (let k = 0; k < 40; k++) { const x = Math.round((rnd() - .5) * 7.2 / .13) * .13, y = Math.round(rnd() * 4.2 / .13) * .13; if (czIn(x, y)) return [x, y, 0]; } return [0, 2, 0]; };
    const PRG = czp(14.44, 50.08), TOWNS = [[16.61, 49.2], [18.29, 49.83], [13.38, 49.75], [15.06, 50.77], [14.47, 48.97], [17.25, 49.59], [15.83, 50.21]].map(p => czp(p[0], p[1]));
    const czTown = () => { const p = TOWNS[Math.floor(rnd() * TOWNS.length)], a = rnd() * TAU, r = Math.sqrt(rnd()) * .06; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 0]; };
    const czLink = () => { const p = TOWNS[Math.floor(rnd() * TOWNS.length)], t = rnd(); return [PRG[0] + (p[0] - PRG[0]) * t, PRG[1] + (p[1] - PRG[1]) * t, 0]; };
    const stage = (f, w = 6, s = .024) => [{ w, s, f }, { w: .5, s: .02, b: .6, f: linePt(-9.5, 9.5, GY, OZ) }, { w: 1.6, f: cityPt, s: .05, b: .45 }];
    const push = hubW.clone().addScaledVector(h0, 2.1);
    const CAM = [[0, .95, -10.2], [0, .85, OZ]];
    return [
      { id: 'dust', hold: .5, trans: 0, turb: 0, cam: [[0, .9, 7.6], [0, .15, 0]], gen: genDust },
      { id: 'globe', hold: 8.5, trans: 3.8, turb: 1.5, cam: [[0, .9, 7.6], [0, .15, 0]], cam2: [push.toArray(), hubW.toArray()], cam2from: .72, gen: genGlobe, title: ['CLARIX', 'Developer studio · Praha'] },
      { id: 'cesko', ground: 1, hold: 6, trans: 2.8, turb: .9, cam: CAM, cam2: [[PRG[0], OY + PRG[1], OZ + 4.6], [PRG[0], OY + PRG[1], OZ]], cam2from: .78, title: ['Česká republika', 'Praha · Developer studio CLARIX'],
        gen: ground([{ w: 3.2, s: .028, b: 1, f: at(czBorder, 0, OY, OZ) }, { w: 2.6, s: .02, b: .4, f: at(czFill, 0, OY, OZ) }, { w: .7, s: .016, b: .55, f: at(czLink, 0, OY, OZ) }, { w: .5, s: .03, b: 1, f: at(czTown, 0, OY, OZ) },
          { w: .35, s: .034, b: 1, f: at(at(discPt(.1, .8), PRG[0], PRG[1], 0), 0, OY, OZ) }, { w: .7, s: .026, b: 1, f: at(tag(at(discPt(.13, 0), PRG[0], PRG[1], 0), 8, PRG[0], PRG[1], 0), 0, OY, OZ) },
          { w: .5, s: .02, b: .6, f: linePt(-9.5, 9.5, GY, OZ) }, { w: 1.6, f: cityPt, s: .05, b: .45 }]) },
      { id: 'web', ground: 1, hold: 5.5, trans: 2.8, turb: .8, cam: CAM, title: ['Weby nové generace', 'Navrhneme a postavíme moderní weby'], gen: ground(stage(at(webPt, 0, OY, OZ))) },
      { id: 'apps', ground: 1, hold: 5.5, trans: 2.8, turb: .8, cam: CAM, title: ['Aplikace na míru', 'Navrhneme a postavíme aplikace na míru'],
        gen: ground([{ w: 5, s: .024, f: at(phoneC, 0, OY, OZ, .94) }, { w: 2, f: at(phoneL, -3.35, OY + .25, OZ - .8, .88, .45) }, { w: 2, f: at(tag(phoneR, 6, .07, 1.5, 0), 3.35, OY + .25, OZ - .8, .88, -.45) },
          ...ICONS.map((p, i) => ({ w: .2, s: .026, f: at(tag(icon, 6, .09, i * 1.3, 0), p[0], OY + p[1], OZ - .2, .9) })), { w: .5, s: .02, b: .6, f: linePt(-9.5, 9.5, GY, OZ) }, { w: 1.6, f: cityPt, s: .05, b: .45 }]) },
      { id: 'crm', ground: 1, hold: 5.5, trans: 2.8, turb: .8, cam: CAM, title: ['CRM a firemní systémy', 'Navrhneme a postavíme CRM na míru'], gen: ground(stage(at(crmPt, 0, OY - .2, OZ, .92))) },
      { id: 'mkt', ground: 1, hold: 6, trans: 2.8, turb: .8, cam: CAM, title: ['Růst a výkonnostní marketing', 'Reklama → poptávky → růst'],
        labels: [['Reklamní kampaně', -3.35], ['Lead generation', 0], ['Business Growth', 3.35]].map(l => ({ t: l[0], cap: '', small: 1, at: up(l[1], GY - .28, OZ) })),
        gen: ground([{ w: 3, f: at(phoneAd, -3.35, OY, OZ, .95) }, { w: 3.4, s: .024, f: at(funnel, 0, OY, OZ) }, { w: 3, f: at(result, 3.35, OY, OZ) },
          { w: .22, s: .024, b: 1, f: at(tag(() => [-2.4 + Math.floor(rnd() * 12) * .16, 3.3, 0], 4, .7, -2.4, 1.92), 0, OY, OZ) },      // tečkovaná linka: reklama -> trychtýř
          { w: .08, s: .022, b: 1, f: at(any([seg(-.48, 3.3, -.66, 3.42), 1], [seg(-.48, 3.3, -.66, 3.18), 1]), 0, OY, OZ) },
          { w: .18, s: .024, b: 1, f: at(tag(() => [.34 + Math.floor(rnd() * 9) * .16, .32, 0], 4, .7, .34, 1.44), 0, OY, OZ) },        // trychtýř -> výsledky
          { w: .08, s: .022, b: 1, f: at(any([seg(1.82, .32, 1.64, .44), 1], [seg(1.82, .32, 1.64, .2), 1]), 0, OY, OZ) },
          { w: .5, s: .02, b: .6, f: linePt(-9.5, 9.5, GY, OZ) }, { w: 1.6, f: cityPt, s: .05, b: .45 }]) },
      { id: 'logo', ground: 1, hold: 5.5, trans: 3.0, turb: 1.1, cam: [[0, .9, -9.8], [0, .9, OZ]],
        gen: ground([{ w: 7, s: .03, b: 1, f: at(textPt('CLARIX', 8.6, '800 230px ' + FONT), 0, OY + .7, OZ) }, { w: 1.4, s: .02, b: .8, f: at(textPt('WE KNOW HOW', 4.4, '500 120px ' + FONT), 0, OY - .05, OZ) },
          { w: 1.6, f: cityPt, s: .05, b: .45 }]) },
    ];
  };

  const SC = (show === 'clarix' ? scenesClarix : scenesCesta)();
  SC.forEach(s => { s.P = new Float32Array(N * 3); s.A = new Float32Array(N * 2); s.K = new Float32Array(N * 4); s.gen(s.P, s.A, s.K); });

  /* ---- částice ---- */
  const G = new THREE.BufferGeometry(), attr = (n, a) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; };
  const aA = new Float32Array(SC[0].P), aB = new Float32Array(SC[0].P), sA = new Float32Array(SC[0].A), sB = new Float32Array(SC[0].A), kA = new Float32Array(N * 4), kB = new Float32Array(N * 4), aR = new Float32Array(N);
  for (let i = 0; i < N; i++) aR[i] = rnd();
  G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  G.setAttribute('aA', attr(3, aA)); G.setAttribute('aB', attr(3, aB)); G.setAttribute('sA', attr(2, sA)); G.setAttribute('sB', attr(2, sB));
  G.setAttribute('kA', attr(4, kA)); G.setAttribute('kB', attr(4, kB)); G.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  const U = { uP: { value: 1 }, uT: { value: 0 }, uTurb: { value: 0 }, uPx: { value: 500 }, uTA: { value: 0 }, uTB: { value: 0 }, uSpin: { value: 0 }, uAx: { value: new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT)) }, uGC: { value: GC.clone() }, cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() } };
  const pts = new THREE.Points(G, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aA,aB;attribute vec2 sA,sB;attribute float aR;attribute vec4 kA,kB;uniform float uP,uT,uTurb,uPx,uTA,uTB,uSpin;uniform vec3 uAx,uGC;varying float vB;varying float vK;
      float VIS;
      float crv(float u){return .1+.78*u*u*(3.-2.*u)+.05*sin(u*17.);}
      vec3 mv(vec3 p,vec4 k,float tx){VIS=1.;int kd=int(k.x+.5);
        if(kd==1){float zc=-76.+mod(k.z+uT*k.y+76.,70.);p.z+=zc-k.z;}
        else if(kd==2){p.x+=tx;}
        else if(kd==3){vec2 c=k.zw;float a=-tx/max(k.y,.01);vec2 d=p.xy-c;p.xy=c+mat2(cos(a),sin(a),-sin(a),cos(a))*d;p.x+=tx;}
        else if(kd==4){p.x=k.z+mod(p.x-k.z+uT*k.y,k.w);VIS=smoothstep(0.,.5,p.x-k.z)*smoothstep(0.,.5,k.z+k.w-p.x);}
        else if(kd==5){float y=k.z+mod(p.y-k.z+uT*.3,k.y);VIS=smoothstep(k.w,k.w-.14,y)*smoothstep(k.z,k.z+.14,y);p.y=y;}
        else if(kd==6){p.y+=k.y*sin(uT*1.3+k.z);}
        else if(kd==7){p.y=k.z+(p.y-k.z)*(.62+.38*sin(uT*1.15+k.y));}
        else if(kd==8){vec2 c=k.yz;float f=fract(uT*.5+floor(aR*3.)/3.);p.xy=c+(p.xy-c)*(1.+5.*f);VIS=1.-f;}
        else if(kd==10){vec3 d=p-uGC;float c=cos(uSpin),s=sin(uSpin);p=uGC+d*c+cross(uAx,d)*s+uAx*dot(uAx,d)*(1.-c);}
        else if(kd==11){float u=fract((p.y-k.z)/k.w-uT*.2);p.y=k.z+u*k.w;p.x=k.y+(fract(aR*7.31)*2.-1.)*mix(.26,1.2,u)*.85;VIS=smoothstep(0.,.08,u)*smoothstep(1.,.9,u);}
        else if(kd==9){float u=fract((p.x-k.y)/k.z+uT*.06+aR);p.x=k.y+u*k.z;p.y=k.w+crv(u)*3.4+(fract(aR*17.)-.5)*.07;VIS=smoothstep(0.,.06,u)*smoothstep(1.,.97,u);}
        return p;}
      void main(){float d=clamp(uP*1.6-aR*.6,0.,1.);float e=d*d*(3.-2.*d);
        vec3 pa=mv(aA,kA,uTA);float va=VIS;vec3 pb=mv(aB,kB,uTB);float vb=VIS;vec3 p=mix(pa,pb,e);
        p+=sin(e*3.14159)*uTurb*min(1.,length(pb-pa)*.35)*vec3(sin(aR*91.7+uT*.9),cos(aR*57.3+uT*.7),sin(aR*33.1+uT*.8));
        p+=.01*vec3(sin(uT*1.3+aR*40.),cos(uT*1.1+aR*70.),0.);
        vec2 s=mix(sA,sB,e);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
        float ps=s.x*uPx/max(-q.z,.2);gl_PointSize=clamp(ps,1.2,26.);
        vK=s.y;vB=s.y*(.78+.22*sin(uT*2.2+aR*50.))*min(1.,ps/1.2+.35)*mix(va,vb,e);}`,
    fragmentShader: `uniform vec3 cA,cB;varying float vB;varying float vK;
      void main(){float a=smoothstep(.5,.08,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(cA,cB,vK*vK)*vB*a,1.);}` }));
  pts.frustumCulled = false; S.add(pts);

  /* ---- zeměkoule: neprůhledné jádro (zadní strana a linky za obzorem nejsou vidět), linky z Prahy ---- */
  const core = new THREE.Mesh(new THREE.SphereGeometry(GR * .985, 64, 48), new THREE.MeshBasicMaterial({ color: '#03040a' })); core.position.copy(GC); core.visible = false; S.add(core);
  const arcs = new THREE.Group(); arcs.visible = false; S.add(arcs);
  const lineMat = new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
  const DEST = [[51.5, -.1], [40.7, -74], [25.2, 55.3], [35.7, 139.7], [1.35, 103.8], [-33.9, 18.4], [55.75, 37.6], [-23.5, -46.6], [28.6, 77.2], [64.1, -21.9], [30, 31.2]];
  const SEG = 64;
  DEST.forEach(d => { const b = ll(d[0], d[1]), ang = h0.angleTo(b), pos = new Float32Array((SEG + 1) * 3);
    for (let k = 0; k <= SEG; k++) { const s = k / SEG; v.copy(h0).multiplyScalar(Math.sin((1 - s) * ang)).addScaledVector(b, Math.sin(s * ang)).normalize()
      .multiplyScalar(GR * (1.004 + .22 * ang / Math.PI * Math.sin(s * Math.PI))); pos.set([v.x, v.y, v.z], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0); arcs.add(new THREE.Line(g, lineMat)); });
  const hub = new THREE.Mesh(new THREE.RingGeometry(.045, .06, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  hub.position.copy(h0).multiplyScalar(GR * 1.006); hub.lookAt(v.copy(h0).multiplyScalar(GR * 3)); arcs.add(hub); arcs.position.copy(GC);

  /* ---- záře nad obzorem (pozemní scény) ---- */
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(520, 60), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float k;uniform vec3 c;varying vec2 v;void main(){float y=(v.y-.5)*60.;
      float b=exp(-y*y/3.)*.8+.22*exp(-max(y,0.)/5.)*step(0.,y)+.08*exp(-max(-y,0.)/2.);b*=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x);
      gl_FragColor=vec4(c*b*k,1.);}` }));
  glow.position.set(0, -1.1, -104); glow.renderOrder = -1; S.add(glow);

  /* ---- doplňky scén: spojnice s hlavičkou, plné kostky ---- */
  const brightMats = [], glowMats = [];
  SC.forEach(s => { const g = s.grp = new THREE.Group(); g.visible = false; S.add(g); s.mats = [];
    const mk = (M, o, list) => { const m = new M(Object.assign({ transparent: true, opacity: 0, depthWrite: false }, o)); s.mats.push(m); list.push(m); return m; };
    if (s.pins) { const pos = []; s.pins.forEach(([a, b]) => pos.push(...a, ...b)); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.add(new THREE.LineSegments(lg, mk(THREE.LineBasicMaterial, { blending: THREE.AdditiveBlending }, brightMats)));
      const dm = mk(THREE.MeshBasicMaterial, { blending: THREE.AdditiveBlending }, brightMats);
      s.pins.forEach(([a, b]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), dm); d.position.set(...b); g.add(d); }); }
    if (s.cubes) { const cm = mk(THREE.MeshBasicMaterial, { depthWrite: true }, glowMats), em = mk(THREE.LineBasicMaterial, {}, brightMats);
      s.cubes.forEach(([x, y, z, k]) => { const bg = new THREE.BoxGeometry(k, k, k), m = new THREE.Mesh(bg, cm); m.position.set(x, y, z); g.add(m);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(bg), em); e.position.copy(m.position); g.add(e); }); } });

  /* ---- časová osa scén ---- */
  const SPIN_TURN = 4.4, SPIN_END = .46;                          // o kolik se koule otočí (rad) a v jaké části scény zastaví na Evropě
  const st = { cur: 0, phase: 'hold', tp: 0, live: false, driveX: 0, freeze: false };
  let oi = 0, glowK = 0, prev = 0, T = 0, smx = 0, smy = 0;
  const order = SC.map((_, i) => i).slice(1);
  const camP = new THREE.Vector3(...SC[0].cam[0]), camL = new THREE.Vector3(...SC[0].cam[1]), fromP = new THREE.Vector3(), fromL = new THREE.Vector3(), toP = new THREE.Vector3(), toL = new THREE.Vector3();
  const ease = x => x * x * (3 - 2 * x);
  const go = k => { const s = SC[k];
    aA.set(aB); sA.set(sB); aB.set(s.P); sB.set(s.A); kA.set(kB); kB.set(s.K); U.uTA.value = U.uTB.value; U.uTB.value = 0;
    ['aA', 'aB', 'sA', 'sB', 'kA', 'kB'].forEach(n => G.attributes[n].needsUpdate = true);
    fromP.copy(camP); fromL.copy(camL); toP.set(...s.cam[0]); toL.set(...s.cam[1]);
    prev = st.cur; st.cur = k; st.phase = 'trans'; st.tp = 0; U.uP.value = 0; U.uTurb.value = s.turb; arcs.visible = false; core.visible = false;
    arcs.children.forEach(l => l.isLine && l.geometry.setDrawRange(0, 0)); oi = order.indexOf(k) + 1; };
  const PALK = { '': 'modra', stribro: 'stribro', zlato: 'zlato' };
  let palNow = null;
  const setPal = n => { if (n === palNow) return; palNow = n; const p = PAL[PALK[n] || n] || PAL.modra; U.cA.value.set(p[0]); U.cB.value.set(p[1]); glow.material.uniforms.c.value.set(p[2]);
    lineMat.color.set(p[1]); hub.material.color.set(p[1]); brightMats.forEach(m => m.color.set(p[1])); glowMats.forEach(m => m.color.set(p[2])); };
  setPal('');
  let lastW = 0, lastH = 0;
  // one frame; w/h = canvas CSS size, mx/my = pointer in -1..1 (0 when outside), dt in seconds
  const frame = (w, h, dt, mx, my) => {
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; C.aspect = w / h; C.fov = w / h >= 1.6 ? 40 : Math.min(78, 2 * Math.atan(Math.tan(20 * D2R) * 1.6 / (w / h)) / D2R);
      if (opt.shift && w / h > 1.25) C.setViewOffset(w, h, -opt.shift * w, 0, w, h); else C.clearViewOffset();   // posun scény doprava (místo pro nadpis vlevo)
      C.updateProjectionMatrix(); }
    U.uPx.value = h * R.getPixelRatio() / (2 * Math.tan(C.fov * D2R / 2));
    dt = Math.min(dt, .05); T += dt; st.tp += dt; let s = SC[st.cur]; U.uT.value = T;
    if (st.phase === 'trans') { const p = s.trans ? Math.min(1, st.tp / s.trans) : 1; U.uP.value = p; const e = ease(p);
      camP.lerpVectors(fromP, toP, e); camL.lerpVectors(fromL, toL, e);
      if (s.id === 'globe' && p > .9) core.visible = true;
      if (p >= 1) { st.phase = 'hold'; st.tp = 0; } }
    else { const hp = Math.min(1, st.tp / s.hold);
      if (s.cam2) { const f = s.cam2from || 0, k = ease(Math.min(1, Math.max(0, (hp - f) / (1 - f)))) * (st.freeze ? 0 : 1); camP.set(...s.cam[0]).lerp(toP.set(...s.cam2[0]), k); camL.set(...s.cam[1]).lerp(toL.set(...s.cam2[1]), k); }
      if (s.id === 'globe') { core.visible = arcs.visible = true; let i = 0; const t0 = st.freeze ? .5 : s.hold * SPIN_END + .2;   // linky vyběhnou, až se koule zastaví
        arcs.children.forEach(l => { if (!l.isLine) return; l.geometry.setDrawRange(0, Math.floor(ease(Math.min(1, Math.max(0, (st.tp - t0 - i * .2) / 1.3))) * (SEG + 1))); i++; });
        hub.scale.setScalar(1 + .6 * (T * .8 % 1)); hub.material.opacity = 1 - (T * .8 % 1); }
      if (st.tp >= s.hold && !st.freeze) { go(order[oi % order.length]); s = SC[st.cur]; } }
    if (s.id === 'globe') { const tt = st.phase === 'trans' ? st.tp : s.trans + st.tp, k = st.freeze ? 1 : Math.min(1, tt / (s.trans + s.hold * SPIN_END));
      U.uSpin.value = -SPIN_TURN * Math.pow(1 - k, 2.4); arcs.quaternion.setFromAxisAngle(U.uAx.value, U.uSpin.value); }
    if (s.drive) { const tt = st.phase === 'trans' ? st.tp : s.trans + (st.freeze ? Math.min(st.tp, s.hold * .5) : st.tp); U.uTB.value = s.drive(tt, s); s.grp.position.x = U.uTB.value; }
    st.driveX = s.drive ? U.uTB.value : 0;
    st.live = st.phase === 'hold' && st.tp > .4 && (st.freeze || st.tp < s.hold - .5);
    SC.forEach(o => { const on = o === s && st.live; if (o.mats.length) { o.grp.visible = on || o.mats[0].opacity > .01;
      o.mats.forEach(m => m.opacity += ((on ? (m.isLineBasicMaterial ? .8 : .95) : 0) - m.opacity) * (on ? .06 : .2)); } });
    glowK += ((s.ground ? (st.phase === 'hold' ? 1 : Math.max(U.uP.value, SC[prev].ground ? 1 : 0)) : 0) - glowK) * .05; glow.material.uniforms.k.value = glowK;
    smx += (mx - smx) * .04; smy += (my - smy) * .04;
    C.position.copy(camP); C.position.x += smx * .5 + Math.sin(T * .2) * .12; C.position.y += smy * .25 + Math.cos(T * .17) * .05; C.lookAt(camL);
    // raw colours: no tone mapping for this scene
    const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(null); R.render(S, C); R.toneMapping = tm;
  };
  return { frame, setPal, go, scenes: SC, camera: C, state: st, count: N };
}
