/* 3D devices (GLB): MacBook + iPhone, scroll + mouse driven */
import * as THREE from 'three';
const ADD = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
const host = document.getElementById('dev3d');
if (host) {
  const [{ GLTFLoader }, { RoomEnvironment }] = await Promise.all(['loaders/GLTFLoader.js', 'environments/RoomEnvironment.js'].map(p => import(ADD + p)));
  const canvas = document.createElement('canvas'); host.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .03).texture;
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, .6, 9);
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#5b8cff', 3); rim.position.set(-5, 2, -3); scene.add(rim);

  const rig = new THREE.Group(); scene.add(rig);
  const fit = (obj, size) => {            // centre + normalise to `size`
    const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    obj.position.sub(c); const g = new THREE.Group(); g.add(obj); g.scale.setScalar(size / Math.max(s.x, s.y, s.z)); return g;
  };
  const loader = new GLTFLoader();
  const [mac, phone] = await Promise.all([loader.loadAsync('models/macbook.glb'), loader.loadAsync('models/iphone.glb')]);
  mac.scene.traverse(o => { if (o.isMesh && /001/.test(o.name)) o.visible = false; });   // model ships a second, closed copy
  const vis1 = []; mac.scene.traverse(o => { if (o.isMesh && !o.visible) vis1.push(o); });
  vis1.forEach(o => o.parent.remove(o));
  const pin = new THREE.Group(); pin.add(phone.scene); pin.rotation.y = 1.63;
  const M = fit(mac.scene, 3.3), P = fit(pin, 2.0);
  rig.add(M, P);
  window.__dev = { M, P, rig, mac, phone, cam };

  let w = 1, h = 1, wide = true;
  const layout = () => {
    w = host.clientWidth || 1; h = host.clientHeight || 1; wide = w / h > 1.05 && w > 700;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    rig.scale.setScalar(wide ? Math.min(1, Math.max(.7, (w / h) / 1.6)) : .8);
  };
  new ResizeObserver(layout).observe(host); layout();

  let vis = false, prog = 0, mx = 0, my = 0, tx = 0, ty = 0;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '100px' }).observe(host);
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
  const sec = host.closest('section'); const FORCE = new URLSearchParams(location.search).has('devp') ? 1 : null;
  const clock = new THREE.Clock();
  const ease = x => 1 - Math.pow(1 - x, 3);
  renderer.setAnimationLoop(() => {
    if (!vis) return;
    const t = clock.getElapsedTime();
    const r = sec.getBoundingClientRect();
    const target = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .95)));
    prog += ((FORCE ?? target) - prog) * .08; mx += (tx - mx) * .05; my += (ty - my) * .05;
    const p = ease(prog);
    const ox = wide ? 1.3 : 0;
    M.position.set(ox - (wide ? 0 : .5), (wide ? .25 : .55) + Math.sin(t * .8) * .04, 0);
    M.rotation.set(.1 + my * .06, -1.1 + p * .8 + mx * .12, 0);
    P.position.set(ox + 1.55 - (1 - p) * .9, (wide ? -.2 : .2) + Math.sin(t * .9 + 1) * .07 - (1 - p) * 1.4, 1.3);
    P.rotation.set(my * .08, .95 - p * 1.3 + mx * .18, .05);
    rig.position.y = (1 - p) * -.5;
    renderer.render(scene, cam);
  });
  host.classList.add('is-ready');
}
