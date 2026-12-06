/* Hero 3D variants (three.js). ?vyber shows a switcher; ?hero=B..E picks one. A = original shader. */
import * as THREE from 'three';
const ADD = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
const [{ RoomEnvironment }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
  'environments/RoomEnvironment.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js',
  'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js'].map(p => import(ADD + p)));

const card = document.getElementById('heroCard');
const base = document.getElementById('heroGL');
const qs = new URLSearchParams(location.search);
const VARIANTS = {
  A: 'Světelné vlny (teď)',
  B: 'Tekutý chrom',
  C: 'Skleněné C',
  D: 'Nápis CLARIX',
  E: 'Hedvábí',
  F: 'Ruka a kostka',
};

/* ---------- shared GLSL ---------- */
const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
`;

const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const glow = (color, size, x, y, z, op = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.position.set(x, y, z); return s;
};
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

/* ---------- B: liquid chrome blob ---------- */
function chrome({ scene, renderer, U }) {
  const env = new THREE.Scene();
  // gradient sky so every angle reflects something
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vP;void main(){float y=vP.y*.5+.5;vec3 c=mix(vec3(.02,.03,.12),vec3(.12,.2,.7),smoothstep(.2,1.,y));c=mix(c,vec3(.35,.12,.6),smoothstep(.45,0.,y)*.8);c+=vec3(.5,.7,1.)*pow(max(vP.x,0.),6.)*.6;gl_FragColor=vec4(c,1.);}' })));
  const panel = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(hdr('#2f6bff', 4), 9, 5, -6, 2.5, 4);
  panel(hdr('#9b5cff', 3.5), 5, 9, 6.5, -1, 3);
  panel(hdr('#7fe9ff', 4), 12, 1.2, 0, 7, 0);
  panel(hdr('#ffffff', 7), .8, 9, -3, 0, -6);
  panel(hdr('#ff5aa8', 3), 5, 4, 2, -6, 2);
  panel(hdr('#ffffff', 4), 8, .6, 3, 2.5, 6);
  panel(hdr('#69b7ff', 3), 6, 6, 0, 0, 8);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0).texture;
  scene.background = new THREE.Color('#04050b');
  scene.add(glow('#2f6bff', 7, 0, 0, -3, .55), glow('#9b5cff', 4, 1.6, -1.2, -2.5, .35));

  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .1, clearcoat: 1, clearcoatRoughness: .08, iridescence: .3, iridescenceIOR: 1.4, envMapIntensity: 1.25 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uMouse = U.uMouse;
    sh.vertexShader = 'uniform float uTime;uniform vec2 uMouse;' + NOISE + `
      float disp(vec3 p){float t=uTime*.32;vec3 q=p+vec3(uMouse*.55,0.);
        return snoise(q*.75+vec3(t,t*.6,-t))*.34+snoise(p*1.6-vec3(t*1.2))*.06;}
      vec3 dpos(vec3 p){vec3 n=normalize(p);return n*(1.+disp(n));}
    ` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec3 n0=normalize(position);vec3 up=abs(n0.y)>.99?vec3(1.,0.,0.):vec3(0.,1.,0.);
        vec3 tg=normalize(cross(n0,up));vec3 bt=normalize(cross(n0,tg));float e=.008;
        vec3 pa=dpos(n0);vec3 pb=dpos(n0+tg*e);vec3 pc=dpos(n0+bt*e);
        vec3 objectNormal=normalize(cross(pb-pa,pc-pa));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=pa*1.15;');
  };
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 72), mat);
  scene.add(blob);
  return {
    obj: blob, scale: 1, bloom: [.3, .5, .92],
    update(t, m) { blob.rotation.y = t * .12 + m.x * .5; blob.rotation.x = -m.y * .35 + Math.sin(t * .2) * .15; },
  };
}

/* ---------- C: glass "C" with dispersion over moving light bars ---------- */
function glassC({ scene, renderer }) {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.background = new THREE.Color('#04050b');
  const bars = [];
  const cols = ['#2f6bff', '#7fe9ff', '#9b5cff', '#ffffff', '#2f6bff', '#ff5aa8', '#69b7ff'];
  cols.forEach((c, i) => {
    const w = [.12, .35, .2, .06, .5, .15, .25][i];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 9), new THREE.MeshBasicMaterial({ color: hdr(c, c === '#ffffff' ? 2.6 : 1.8) }));
    m.position.set(-.2 + i * .72, 0, -2.6); m.rotation.z = .35; m.userData = { ph: i * 1.7, sp: .25 + (i % 3) * .1 };
    scene.add(m); bars.push(m);
  });
  scene.add(glow('#2f6bff', 9, 0, 0, -3.5, .35));
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: 0, roughness: .03, transmission: 1, thickness: 1.4, ior: 1.5, dispersion: 6,
    iridescence: .5, iridescenceIOR: 1.3, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.4,
    attenuationColor: new THREE.Color('#bcd2ff'), attenuationDistance: 2.5, specularIntensity: 1,
  });
  const arc = Math.PI * 1.55, R = 1, r = .38;
  const inner = new THREE.Group();
  inner.add(new THREE.Mesh(new THREE.TorusGeometry(R, r, 96, 280, arc), glass));
  [0, arc].forEach(a => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), glass); s.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); inner.add(s); });
  inner.rotation.z = (Math.PI * 2 - arc) / 2;
  const g = new THREE.Group(); g.add(inner); scene.add(g);
  return {
    obj: g, scale: 1.05, bloom: [.55, .6, .78],
    update(t, m) {
      bars.forEach(b => { b.position.y = Math.sin(t * b.userData.sp + b.userData.ph) * 1.2; b.position.x += Math.sin(t * .3 + b.userData.ph) * .002; });
      g.rotation.y = Math.sin(t * .4) * .55 + m.x * .6; g.rotation.x = Math.sin(t * .3) * .25 - m.y * .4;
    },
  };
}

/* ---------- D: particle word CLARIX, changing moods ---------- */
async function particles({ scene, camera }) {
  scene.background = new THREE.Color('#04050b');
  scene.add(glow('#2f6bff', 9, 0, 0, -3, .32));
  const N = 30000, rnd = Math.random;

  /* sample the word: filled pixels + outline pixels */
  await document.fonts.load('700 250px Inter').catch(() => {});
  const CW = 1400, CH = 320, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const c2 = cv.getContext('2d'); c2.fillStyle = '#fff'; c2.font = '700 250px Inter, Helvetica, Arial, sans-serif';
  c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.letterSpacing = '-8px'; c2.fillText('CLARIX', CW / 2, 170);
  const px = c2.getImageData(0, 0, CW, CH).data, A = (x, y) => px[(y * CW + x) * 4 + 3] > 128;
  const fill = [], edge = [];
  for (let y = 4; y < CH - 4; y += 2) for (let x = 4; x < CW - 4; x += 2) if (A(x, y)) {
    fill.push(x, y);
    if (!A(x + 4, y) || !A(x - 4, y) || !A(x, y + 4) || !A(x, y - 4)) edge.push(x, y);
  }
  const W = 5, toX = x => (x / CW - .5) * W, toY = y => -(y / CH - .5) * W * CH / CW;
  const bx = new Float32Array(N), by = new Float32Array(N), bz = new Float32Array(N);
  const ox = new Float32Array(N), oy = new Float32Array(N);
  const dx3 = new Float32Array(N * 3), rr = new Float32Array(N), ph = new Float32Array(N), delay = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const j = Math.floor(rnd() * fill.length / 2) * 2, e = Math.floor(rnd() * edge.length / 2) * 2;
    bx[i] = toX(fill[j]) + (rnd() - .5) * .015; by[i] = toY(fill[j + 1]) + (rnd() - .5) * .015; bz[i] = (rnd() - .5) * .16;
    ox[i] = toX(edge[e]) + (rnd() - .5) * .01; oy[i] = toY(edge[e + 1]) + (rnd() - .5) * .01;
    const v = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
    dx3.set([v.x, v.y, v.z], i * 3); rr[i] = rnd(); ph[i] = rnd() * 6.283;
    delay[i] = (bx[i] / W + .5) * .35 + rnd() * .1; // wipe left -> right
  }

  /* the different "moods" of the word */
  const out = [0, 0, 0];
  const MODES = {
    solid(i, t) { out[0] = bx[i] + Math.sin(t * 1.3 + ph[i]) * .006; out[1] = by[i] + Math.cos(t * 1.1 + ph[i]) * .006; out[2] = bz[i]; },
    wave(i, t) { const x = bx[i]; out[0] = x; out[1] = by[i] + Math.sin(x * 1.8 + t * 2.2) * .12; out[2] = bz[i] + Math.sin(x * 2.2 - t * 2.5) * .5; },
    outline(i, t) { out[0] = ox[i]; out[1] = oy[i]; out[2] = bz[i] * .25 + Math.sin(t * 2 + ph[i]) * .01; },
    scatter(i, t) { const k = .7 + rr[i] * 1.8, d = i * 3; out[0] = bx[i] + dx3[d] * k + Math.sin(t * .5 + ph[i]) * .15; out[1] = by[i] + dx3[d + 1] * k * .8 + Math.cos(t * .4 + ph[i]) * .15; out[2] = bz[i] + dx3[d + 2] * k * 1.2; },
    slices(i, t) { const b = Math.floor((by[i] + 1) * 11), h = Math.sin(b * 12.9898 + Math.floor(t * 2.5) * 3.1) * 43758.5453; const r = h - Math.floor(h);
      out[0] = bx[i] + (b % 2 ? 1 : -1) * (.03 + r * .13) * (.6 + .4 * Math.sin(t * 3 + b)); out[1] = by[i]; out[2] = bz[i] + (r - .5) * .15; },
    swirl(i, t) {
      const x = bx[i], y = by[i], d = Math.hypot(x, y), a = 1.7 * Math.exp(-d * .55) * Math.sin(t * .8 + .6);
      const c = Math.cos(a), s = Math.sin(a); out[0] = x * c - y * s; out[1] = x * s + y * c; out[2] = bz[i] + Math.sin(d * 3 - t * 2) * .22;
    },
    rain(i, t) { const f = (t * .35 + rr[i]) % 1; out[0] = bx[i] + Math.sin(ph[i] + t) * .02; out[1] = by[i] + (rr[i] < .25 ? -f * 1.4 : 0); out[2] = bz[i]; },
  };
  const SEQ = ['solid', 'wave', 'outline', 'solid', 'scatter', 'slices', 'swirl', 'solid', 'rain', 'outline'];

  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const pal = [new THREE.Color('#2f6bff'), new THREE.Color('#9b5cff'), new THREE.Color('#7fe9ff')], tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    pos.set([bx[i], by[i], bz[i]], i * 3);
    const u = bx[i] / W + .5;
    tmp.copy(pal[0]).lerp(u < .5 ? pal[1] : pal[2], Math.abs(u - .5) * 2).lerp(new THREE.Color('#ffffff'), .35);
    if (rnd() < .05) tmp.set('#ffffff');
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 20 }, uPR: { value: Math.min(devicePixelRatio, 1.75) } },
    vertexShader: `attribute vec3 aColor;varying vec3 vC;uniform float uSize;uniform float uPR;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSize*uPR/-mv.z;vC=aColor;}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);a*=a;gl_FragColor=vec4(vC*a*.8,a);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const g = new THREE.Group(); g.add(new THREE.Points(geo, mat)); scene.add(g);

  const HOLD = 2.6, MORPH = 2;
  const mw = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), inv = new THREE.Matrix4(), v2 = new THREE.Vector2();
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  return {
    obj: g, scale: 1, bloom: [.65, .5, .2],
    update(t, m, hasMouse) {
      const cyc = HOLD + MORPH, k = Math.floor(t / cyc), p = t - k * cyc;
      const fa = MODES[SEQ[k % SEQ.length]], fb = MODES[SEQ[(k + 1) % SEQ.length]];
      const raw = Math.max(0, (p - HOLD) / MORPH);
      g.rotation.y = Math.sin(t * .4) * .1 + m.x * .25;
      g.rotation.x = -m.y * .2;
      let mx = 999, my = 999;
      if (hasMouse) {
        ray.setFromCamera(v2.set(m.sx, m.sy), camera);
        if (ray.ray.intersectPlane(plane, mw)) { g.updateMatrixWorld(); mw.applyMatrix4(inv.copy(g.matrixWorld).invert()); mx = mw.x; my = mw.y; }
      }
      for (let i = 0; i < N; i++) {
        const i3 = i * 3, f = raw > 0 ? ease(Math.min(1, Math.max(0, (raw - delay[i]) / .55))) : 0;
        fa(i, t); let x = out[0], y = out[1], z = out[2];
        if (f > 0) { fb(i, t); x += (out[0] - x) * f; y += (out[1] - y) * f; z += (out[2] - z) * f; }
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < .6) { const d = Math.sqrt(d2) || .001, q = (1 - d / .775) ** 2 * .55; x += dx / d * q; y += dy / d * q; z += q * .6; }
        pos[i3] += (x - pos[i3]) * .1; pos[i3 + 1] += (y - pos[i3 + 1]) * .1; pos[i3 + 2] += (z - pos[i3 + 2]) * .1;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/* ---------- E: flowing iridescent silk ---------- */
function silk({ scene, renderer, U }) {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.background = new THREE.Color('#03040a');
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#081040', metalness: .6, roughness: .3, sheen: .8, sheenRoughness: .35, sheenColor: new THREE.Color('#4f7dff'),
    iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 650], clearcoat: .7, clearcoatRoughness: .2,
    side: THREE.DoubleSide, envMapIntensity: .28,
  });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uMouse = U.uMouse;
    sh.vertexShader = 'uniform float uTime;uniform vec2 uMouse;' + NOISE + `
      float H(vec2 p){float t=uTime;
        float h=sin(p.x*1.1+t*.55)*.32+sin(p.y*1.6-t*.42+p.x*.5)*.2+snoise(vec3(p*.4,t*.11))*.5+snoise(vec3(p*1.1,t*.2))*.08;
        vec2 mp=uMouse*vec2(4.,2.5);h+=exp(-dot(p-mp,p-mp)*.6)*.35*sin(t*2.);return h;}
    ` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        float e=.02;vec3 pa=vec3(position.xy,H(position.xy));vec3 pb=vec3(position.xy+vec2(e,0.),H(position.xy+vec2(e,0.)));
        vec3 pc=vec3(position.xy+vec2(0.,e),H(position.xy+vec2(0.,e)));vec3 objectNormal=normalize(cross(pb-pa,pc-pa));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=pa;');
  };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(10, 7, 340, 240), mat);
  sheet.rotation.set(-1.0, .15, -.35); sheet.position.set(.6, -.3, -1.6);
  const g = new THREE.Group(); g.add(sheet); scene.add(g);
  const add = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  add('#5b8cff', 2.4, -4, 2, 2); add('#ff5bd1', 1.6, 4, -1, 2); add('#ffffff', .7, 0, 4, 3); add('#7fe9ff', 1.4, 2, 3, -2);
  return {
    obj: g, scale: 1, bloom: [.35, .5, .85], full: true, dim: true,
    update(t, m) { g.rotation.y = m.x * .15; g.rotation.x = -m.y * .1; },
  };
}

const BUILD = { B: chrome, C: glassC, D: particles, E: silk };

/* ---------- runtime ---------- */
let cur = null;
const mouse = { x: 0, y: 0, tx: 0, ty: 0, sx: 0, sy: 0, inside: false };
addEventListener('pointermove', e => {
  mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = 1 - e.clientY / innerHeight * 2;
  const r = card.getBoundingClientRect();
  mouse.sx = (e.clientX - r.left) / r.width * 2 - 1; mouse.sy = 1 - (e.clientY - r.top) / r.height * 2;
  mouse.inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
});

function stop() {
  if (!cur) return;
  if (cur.dispose) { cur.dispose(); cur = null; return; }
  cur.renderer.setAnimationLoop(null); cur.ro.disconnect(); cur.io.disconnect();
  cur.renderer.dispose(); cur.renderer.forceContextLoss(); cur.canvas.remove(); cur = null;
}

async function start(v) {
  stop();
  base.style.visibility = v === 'A' ? '' : 'hidden';
  card.classList.remove('fx-dim');
  card.classList.toggle('fx-video', v === 'F');
  card.classList.toggle('fx-video', v === 'F');
  if (v === 'F') {
    const video = Object.assign(document.createElement('video'), { src: 'video/ruka-kostka-loop.mp4', poster: 'video/ruka-kostka-loop.jpg', muted: true, loop: true, playsInline: true, autoplay: true });
    video.className = 'hero__video'; video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    base.after(video); video.play().catch(() => {});
    cur = { dispose() { video.pause(); video.remove(); } }; return;
  }
  if (v === 'A' || !BUILD[v]) return;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  base.after(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 60); camera.position.set(0, 0, 7);
  const U = { uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() } }; window.__heroU = U;
  const fx = await BUILD[v]({ scene, renderer, camera, U });
  card.classList.toggle('fx-dim', !!fx.dim);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), ...fx.bloom);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const layout = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, a = w / h;
    renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = a; camera.updateProjectionMatrix();
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 7, visW = visH * a;
    if (fx.full) { fx.obj.position.set(0, 0, 0); fx.obj.scale.setScalar(Math.max(1, a / 1.6)); return; }
    const wide = a > 1.15;
    fx.obj.position.set(wide ? visW * .2 : 0, wide ? 0 : visH * .12, 0);
    fx.obj.scale.setScalar(fx.scale * Math.min(1, (wide ? visW * .5 : visW * .9) / 3.6));
  };
  const ro = new ResizeObserver(layout); ro.observe(canvas); layout();
  let vis = true;
  const io = new IntersectionObserver(([e]) => vis = e.isIntersecting); io.observe(canvas);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05);
    if (!vis) return;
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    U.uTime.value += dt; U.uMouse.value.set(mouse.x, mouse.y);
    fx.update(U.uTime.value, mouse, mouse.inside);
    composer.render();
  });
  cur = { renderer, canvas, ro, io };
}

{ const st = document.createElement('style'); st.textContent = '.hero__card.fx-dim::after{background:linear-gradient(90deg,rgba(0,0,0,.82),rgba(0,0,0,.45) 45%,rgba(0,0,0,0) 72%)}'; document.head.appendChild(st); }

/* ---------- switcher (only with ?vyber or ?hero) ---------- */
let pick = (qs.get('hero') || 'A').toUpperCase();
if (!VARIANTS[pick]) pick = 'A';
start(pick);

if (qs.has('vyber') || qs.has('hero')) {
  const css = document.createElement('style');
  css.textContent = `.hsw{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:6px;padding:8px;background:rgba(10,10,14,.82);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12);border-radius:99px;font:500 13px Inter,sans-serif;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,.35);max-width:calc(100vw - 24px);overflow-x:auto}
  .hsw span{padding:0 10px 0 12px;opacity:.6;font-family:'Roboto Mono',monospace;font-size:11px;text-transform:uppercase;white-space:nowrap}
  .hsw button{border:0;border-radius:99px;background:transparent;color:#fff;font:inherit;padding:10px 14px;cursor:pointer;white-space:nowrap}
  .hsw button b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.12);margin-right:7px;font-size:11px}
  .hsw button.on{background:#fff;color:#0d0d0d}.hsw button.on b{background:linear-gradient(135deg,#2f6bff,#69b7ff);color:#fff}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.className = 'hsw';
  bar.innerHTML = '<span>Hero</span>' + Object.entries(VARIANTS).map(([k, n]) => `<button data-v="${k}"${k === pick ? ' class="on"' : ''}><b>${k}</b>${n}</button>`).join('');
  document.body.appendChild(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    bar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    const u = new URL(location.href); u.searchParams.set('hero', b.dataset.v); u.searchParams.set('vyber', ''); history.replaceState(null, '', u);
    window.lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
    start(b.dataset.v);
  });
}
