/* Glossy iridescent 3D icons for the services list (three.js) */
import * as THREE from 'three';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

const hosts = [...document.querySelectorAll('.svc__icon')];
if (hosts.length) {
  // one shared renderer drawn into each host via scissor would need one canvas; simpler: one small renderer per icon, rendered only when visible
  const geos = [
    () => new THREE.TorusKnotGeometry(.62, .2, 220, 32, 2, 3),          // CRM – propojené systémy
    () => new THREE.IcosahedronGeometry(.95, 0),                         // Weby – krystal
    () => new THREE.ConeGeometry(.9, 1.6, 3, 1),                          // Aplikace – prizma
    () => new THREE.TorusGeometry(.72, .3, 48, 128),                      // Růst – smyčka
  ];
  const tints = ['#7aa7ff', '#b98cff', '#8ff0ff', '#ff9e7a'];

  hosts.forEach(host => {
    const i = +host.dataset.icon;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

    const cam = new THREE.PerspectiveCamera(35, 1, .1, 50);
    cam.position.set(0, 0, 4.6);

    const mat = new THREE.MeshPhysicalMaterial({
      color: tints[i], metalness: .15, roughness: .08,
      transmission: .55, thickness: 1.2, ior: 1.6,
      iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 900],
      clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6,
    });
    const mesh = new THREE.Mesh(geos[i](), mat);
    scene.add(mesh);
    const l1 = new THREE.PointLight('#5b8cff', 18, 10); l1.position.set(-2, 1.5, 2); scene.add(l1);
    const l2 = new THREE.PointLight('#ff5bd1', 14, 10); l2.position.set(2, -1.5, 1.5); scene.add(l2);

    const size = () => { const s = host.clientWidth; renderer.setSize(s, s, false); };
    new ResizeObserver(size).observe(host); size();

    let vis = false, hover = 0, hoverT = 0;
    new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '80px' }).observe(host);
    const item = host.closest('.svc__item');
    item.addEventListener('pointerenter', () => hoverT = 1);
    item.addEventListener('pointerleave', () => hoverT = 0);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = clock.getDelta();
      if (!vis) return;
      hover += (hoverT - hover) * .08;
      mesh.rotation.y += dt * (.45 + hover * 1.6);
      mesh.rotation.x = Math.sin(clock.elapsedTime * .6 + i) * .35;
      mesh.position.y = Math.sin(clock.elapsedTime * 1.1 + i) * .06;
      mesh.scale.setScalar(1 + hover * .08);
      renderer.render(scene, cam);
    });
  });
}
