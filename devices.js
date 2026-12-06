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
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [macShot, phoneShot] = await Promise.all([loadImg('img/screen-mac.jpg'), loadImg('img/screen-phone.jpg')]);
  const [mac, phone] = await Promise.all([loader.loadAsync('models/macbook.glb'), loader.loadAsync('models/iphone.glb')]);
  // our own screens: paint into the laptop's texture atlas, swap the phone's screen image
  const paint = (src, base) => {
    const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
    if (base) g.drawImage(src.image, 0, 0, 2048, 2048); else { g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 2048); }
    g.save(); g.translate(780, 1921); g.scale(1, -1); g.drawImage(macShot, 0, 0, 807, 505); g.restore();   // screen sits upside-down in the atlas
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  let macMat; mac.scene.traverse(o => { if (o.isMesh) macMat = o.material; });
  macMat.map = paint(macMat.map, true); macMat.emissiveMap = paint(null, false); macMat.emissive = new THREE.Color('#ffffff'); macMat.emissiveIntensity = 1; macMat.needsUpdate = true;
  phone.scene.traverse(o => {
    if (o.isMesh && /screen/i.test(o.material.name) && o.material.map) {
      const t = o.material.map.clone(); t.image = phoneShot; t.anisotropy = 8; t.needsUpdate = true;
      o.material.map = t; o.material.emissiveMap = t; o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveIntensity = .85; o.material.needsUpdate = true;
    }
  });
  mac.scene.traverse(o => { if (o.isMesh && /001/.test(o.name)) o.visible = false; });   // model ships a second, closed copy
  const vis1 = []; mac.scene.traverse(o => { if (o.isMesh && !o.visible) vis1.push(o); });
  vis1.forEach(o => o.parent.remove(o));
  const pin = new THREE.Group(); pin.add(phone.scene); pin.rotation.y = 1.63;
  const M = fit(mac.scene, 2.9), P = fit(pin, 1.9);
  rig.add(M, P);
  window.__dev = { M, P, rig, mac, phone, cam };

  let w = 1, h = 1, wide = true;
  const layout = () => {
    w = host.clientWidth || 1; h = host.clientHeight || 1; wide = w / h > 1.05 && w > 700;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    rig.scale.setScalar(wide ? Math.min(1, Math.max(.62, (w / h) / 1.7)) : .78);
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
    const ox = wide ? 1.05 : -.55;
    M.position.set(ox, (wide ? .15 : .55) + Math.sin(t * .8) * .04, 0);
    M.rotation.set(.1 + my * .06, -.75 + p * .6 + mx * .1, 0);
    P.position.set(ox + (wide ? 2.2 : 1.95), (wide ? .05 : .45) + Math.sin(t * .9 + 1) * .06 - (1 - p) * 1.2, .2);
    P.rotation.set(my * .08, .75 - p * 1.0 + mx * .16, .03);
    rig.position.y = (1 - p) * -.5;
    renderer.render(scene, cam);
  });
  host.classList.add('is-ready');
}
