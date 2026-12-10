/* Úvod, pohled „Vzlet“: pět skleněných panelů CLARIX (GLB) vyjede zespodu z podlahy dlaždic a vznese se do prostoru.
   1) dlaždice nad místem, kde panely leží, se propadnou do tmy (otvor),
   2) panely vyjedou naplocho jako obří dlaždice, z otvoru zasvítí světlo a po podlaze se rozběhne vlna,
   3) panely se napřímí a vyletí nad podlahu, kamera je plynule zabere, otvory se za nimi zavřou,
   4) pak se vznášejí, natáčí se za myší, panel pod kurzorem povyjede a po kliknutí vede na svou stránku.
   Běží uvnitř scény s dlaždicemi (hero-tiles.js), ta mu předává kameru a pole dlaždic. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const LINKS = { CLARIX_HERO: '#kontakt', CLARIX_SYSTEMS: 'sluzby.html', CLARIX_GROWTH: 'business-growth.html', CLARIX_DIGITAL: 'weby-nove-generace.html', CLARIX_PRODUCTS: 'pripadove-studie.html' };
const ORDER = ['CLARIX_HERO', 'CLARIX_SYSTEMS', 'CLARIX_GROWTH', 'CLARIX_DIGITAL', 'CLARIX_PRODUCTS'];
const TILT = .27;                                   // konečný náklon panelů (horní hrana dozadu, čelem ke kameře nad nimi)
const clamp = x => Math.min(1, Math.max(0, x));
const eOut = p => 1 - Math.pow(1 - p, 3), eIO = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const back = p => { const c = 1.3, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };

export function createVzlet(S, R, opt) {
  const { bx, bz, N, card } = opt;
  const root = new THREE.Group(); root.visible = false; S.add(root);
  const glow = new THREE.PointLight('#6f9bff', 0, 10, 1.4); S.add(glow);
  const sink = new Float32Array(N), bump = new Float32Array(N), own = new Int8Array(N).fill(-1), jit = Float32Array.from({ length: N }, () => Math.random());
  let P = [], mixer = null, ready = false, T = 0, it = -1, portrait = null, up = 0, rings = [];
  const content = new THREE.Vector2(7.4, 4.24);

  new GLTFLoader().load(opt.url || 'img/3d/clarix-panely.glb?v=1', g => {
    const src = g.scene, aniso = R.capabilities.getMaxAnisotropy();
    P = ORDER.map(name => {
      const node = src.getObjectByName(name); if (!node) return null;
      const w = new THREE.Group(); root.add(w); w.add(node);
      const t0 = node.position.clone(), flashMats = [], hitMeshes = [], box = new THREE.Box3();
      const U = { uSheen: { value: 5 } };
      node.traverse(o => { if (!o.isMesh) return;
        if (/Panel_Shell/.test(o.name)) { hitMeshes.push(o); box.expandByObject(o); }
        o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(m => {
          m.fog = false;
          // lom světla (transmission) by znovu kreslil celou podlahu dlaždic – tady jen průhledné sklo, hrany dál září
          if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, .34); m.depthWrite = false; m.needsUpdate = true; }
          if (/high resolution face/.test(m.name)) { m.toneMapped = false; if (m.map) { m.map.anisotropy = aniso; m.map.needsUpdate = true; }
            m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
              sh.fragmentShader = 'uniform float uSheen;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
                float sx = vMapUv.x * .8 + (1. - vMapUv.y) * .55, sd = sx - uSheen;
                diffuseColor.rgb = diffuseColor.rgb * 1.18 + vec3(.7, .82, 1.) * (exp(-sd * sd * 90.) * .45 + exp(-sd * sd * 1500.) * .9);`); };
            m.needsUpdate = true; return m; }
          if (/optical rim|luminous edge/i.test(m.name)) { const c = m.clone(); c.fog = false; c.userData.e0 = c.emissiveIntensity; flashMats.push(c); return c; }
          return m; });
        if (o.material.length === 1) o.material = o.material[0]; });
      return { name, node, w, t0, sz: box.getSize(new THREE.Vector3()), flashMats, hitMeshes, U, link: LINKS[name],
        lp: new THREE.Vector2(), lift: 0, flash: 0, sheen: -1, landed: false, rang: false };
    }).filter(Boolean);
    mixer = new THREE.AnimationMixer(root); g.animations.forEach(a => mixer.clipAction(a).play());
    ready = true;
  });

  /* rozložení: na šířku podle GLB (Hero vlevo, 2×2 vpravo), na výšku Hero nahoře a 2×2 pod ním */
  const layout = port => {
    portrait = port;
    const by = Object.fromEntries(P.map(p => [p.name, p]));
    if (!port) { const xs = P.map(p => [p.t0.x - p.sz.x / 2, p.t0.x + p.sz.x / 2]).flat(), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      P.forEach(p => p.lp.set(p.t0.x - cx, p.t0.y)); content.set(Math.max(...xs) - Math.min(...xs), 4.24); }
    else { const h = by.CLARIX_HERO, s = by.CLARIX_SYSTEMS, sw = s ? s.sz.x : 1.7, sh = s ? s.sz.y : 2.07, gap = .1, hh = h ? h.sz.y : 4.22;
      const top = (hh + gap + sh * 2 + gap) / 2, r1 = top - hh - gap - sh / 2, r2 = r1 - sh - gap, dx = (sw + gap) / 2;
      const set = (n, x, y) => by[n] && by[n].lp.set(x, y);
      set('CLARIX_HERO', 0, top - hh / 2); set('CLARIX_SYSTEMS', -dx, r1); set('CLARIX_GROWTH', dx, r1); set('CLARIX_DIGITAL', -dx, r2); set('CLARIX_PRODUCTS', dx, r2);
      content.set(Math.max(h ? h.sz.x : 3.75, sw * 2 + gap), top * 2); }
  };
  const flatX = () => portrait ? 0 : .6;
  const footprint = () => {
    const cx = flatX(); own.fill(-1);
    for (let k = 0; k < N; k++) P.forEach((p, i) => {
      if (Math.abs(bx[k] - (cx + p.lp.x)) < p.sz.x / 2 + .22 && Math.abs(bz[k] + p.lp.y) < p.sz.y / 2 + .22) own[k] = i; });
  };

  const start = () => { it = 0; rings = []; sink.fill(0); bump.fill(0); P.forEach(p => { p.landed = false; p.rang = false; p.flash = 0; p.sheen = -1; p.lift = 0; }); root.visible = true; };
  const hide = () => { it = -1; root.visible = false; glow.intensity = 0; sink.fill(0); bump.fill(0); if (card) card.style.cursor = ''; };

  const ray = new THREE.Raycaster(), qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const qFin = new THREE.Quaternion(), qW = new THREE.Quaternion(), qT = new THREE.Quaternion(), eu = new THREE.Euler();
  const Fc = new THREE.Vector3(), nrm = new THREE.Vector3(), camF = new THREE.Vector3(), lookF = new THREE.Vector3();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  let hover = null, lastUpd = 0, mx0 = 0, my0 = 0;

  if (card) card.addEventListener('click', e => {
    if (performance.now() - lastUpd > 250 || !hover || e.target.closest('button,a,input')) return;
    if (hover.link.startsWith('#')) { const el = document.querySelector(hover.link); el ? el.scrollIntoView({ behavior: 'smooth' }) : (location.hash = hover.link); }
    else location.href = hover.link;
  });

  /* C = kamera scény (už nastavená na šikmý pohled), look = kam se dívá; vrací se upravené */
  const update = (dt, C, look, o) => {
    lastUpd = performance.now();
    if (!ready || it < 0) return;
    const port = o.asp < .95; if (port !== portrait) { layout(port); footprint(); start(); }
    it += dt; T += dt; mixer.update(dt);
    mx0 += (o.mx - mx0) * Math.min(1, dt * 2.5); my0 += (o.my - my0) * Math.min(1, dt * 2.5);

    /* konečná poloha: panely nad podlahou, nakloněné ke kameře; kamera je zabere přes celou kartu */
    const tn = Math.tan(THREE.MathUtils.degToRad(C.fov / 2));
    const dist = Math.max(content.y / (port ? .8 : .74) / 2 / tn, content.x / .9 / 2 / tn / o.asp);
    Fc.set(0, .95 + content.y / 2 * Math.cos(TILT), -.4);
    nrm.set(0, Math.sin(TILT), Math.cos(TILT));
    camF.copy(Fc).addScaledVector(nrm, dist).add(vA.set(mx0 * .9, my0 * .45, 0));
    lookF.copy(Fc).add(vA.set(mx0 * .15, dist * tn * (port ? .1 : .14), 0));
    qFin.setFromEuler(eu.set(-TILT, 0, 0));

    /* kamera: ze šikmého pohledu do konečné polohy */
    up = eIO(clamp((it - 1.05) / 2.5));
    C.position.lerp(camF, up); look.lerp(lookF, up); C.lookAt(look); C.updateMatrixWorld();

    /* hover až po doletu */
    hover = null;
    if (o.act && it > 3.9) { ray.setFromCamera(o.ndc, C); let best = null;
      P.forEach(p => { const h = ray.intersectObjects(p.hitMeshes, false)[0]; if (h && (!best || h.distance < best.d)) best = { p, d: h.distance }; });
      hover = best ? best.p : null; }
    if (card) card.style.cursor = hover ? 'pointer' : '';

    let gl = 0; glow.position.set(0, 0, 0); let gn = 0;
    const cx = flatX();
    P.forEach((p, i) => {
      const d = .3 + i * .15;
      const u1 = clamp((it - d) / 1.0), u2 = clamp((it - d - .85) / 1.7);
      const e1 = eOut(u1), e2 = eIO(u2), b2 = back(u2);
      // naplocho pod podlahou -> vyjede otvorem
      vA.set(cx + p.lp.x, -1.7 + 2.3 * e1, -p.lp.y);
      // konečná poloha + vznášení
      vB.set(p.lp.x, p.lp.y, 0).applyQuaternion(qFin).add(Fc);
      vB.x += Math.sin(T * .7 + i * 1.7) * .05 * e2; vB.y += Math.sin(T * .9 + i) * .1 * e2; vB.z += Math.sin(T * .6 + i * 2.3) * .14 * e2;
      p.lift += ((hover === p ? .38 : 0) - p.lift) * Math.min(1, dt * 7);
      vB.addScaledVector(nrm, p.lift);
      vC.lerpVectors(vA, vB, e2); vC.y += Math.sin(Math.PI * u2) * 1.1;
      qW.slerpQuaternions(qFlat, qFin, b2);
      qT.setFromEuler(eu.set(Math.sin(T * .5 + i) * .035 * e2 - my0 * .05 * e2, (Math.sin(T * .4 + i * 1.4) * .05 + mx0 * .1) * e2, Math.sin(T * .45 + i * .8) * .02 * e2));
      qW.multiply(qT);
      p.w.quaternion.copy(qW); p.w.position.copy(vC).sub(vA.copy(p.t0).applyQuaternion(qW));
      p.w.visible = it > d - .05;
      // světlo z otvoru a vlna po podlaze při výjezdu
      const g = Math.sin(Math.PI * Math.min(1, u1 * 1.15)) * (u1 < 1 ? 1 : 0); if (g > 0) { gl += g; glow.position.x += (cx + p.lp.x) * g; glow.position.z += -p.lp.y * g; gn += g; }
      if (!p.rang && u1 > .55) { p.rang = true; rings.push({ x: cx + p.lp.x, z: -p.lp.y, t: it, r0: Math.max(p.sz.x, p.sz.y) * .5 }); }
      if (!p.landed && u2 > .9) { p.landed = true; p.flash = 1; p.sheen = 0; }
      if (p.sheen >= 0) { p.sheen += dt / 1.1; if (p.sheen >= 1) p.sheen = -1; }
      if (hover === p && p.sheen < 0 && p.lift < .05) p.sheen = 0;
      p.U.uSheen.value = p.sheen < 0 ? 5 : -.35 + p.sheen * 2.1;
      p.flash = Math.max(0, p.flash - dt * 1.5);
      p.flashMats.forEach(m => m.emissiveIntensity = (m.userData.e0 || 1) * (1 + 4 * g + 5 * p.flash * p.flash + p.lift * 5));
    });
    if (gn > 0) glow.position.divideScalar(gn); glow.position.y = .5; glow.intensity = 34 * Math.min(1.2, gl);

    /* dlaždice: otvory pod panely (propadnou se a po výletu se zase zvednou) + vlny */
    rings = rings.filter(r => it - r.t < 3.2);
    for (let k = 0; k < N; k++) {
      const i = own[k]; let tg = 0;
      if (i >= 0) { const d = .3 + i * .15; if (it > d - .32 + jit[k] * .18 && it < d + 1.75 + jit[k] * .45) tg = 2.6; }
      sink[k] += (tg - sink[k]) * Math.min(1, dt * (tg > sink[k] ? 7 : 4.5));
      let b = 0;
      for (const r of rings) { const a = it - r.t, dd = Math.hypot(bx[k] - r.x, bz[k] - r.z) - r.r0 - a * 5.5; b += .75 * Math.exp(-dd * dd * 1.6) * Math.exp(-a * 1.1); }
      bump[k] = i >= 0 && sink[k] > .05 ? 0 : b;
    }
    return up;
  };
  return { start, hide, update, sink, bump, get up() { return it < 0 ? 0 : up; }, get ready() { return ready; } };
}
