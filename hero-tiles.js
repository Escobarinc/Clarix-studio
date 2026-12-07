/* Hero 3D: floor of glossy tiles that lift, light up and pulse under the pointer.
   three.js scene: PBR + iridescent clearcoat, custom studio environment (softbox reflections),
   self-lit tiles, fake contact shadows, depth of field, MSAA, bloom, vignette + grain.
   Usage: <canvas data-hero-tiles>. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* studio: dark room with a few coloured softboxes -> long clean highlights on the tile edges */
function studioEnv(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#010103');
  const box = (w, h, color, k, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); s.add(m);
  };
  box(14, 2.2, '#dfe8ff', 9, [0, 9, 0], [Math.PI / 2, 0, 0]);          // overhead strip
  box(10, 3, '#ff2d8a', 5, [-11, 4, -2], [0, Math.PI / 2, 0]);          // magenta, left
  box(10, 3, '#2d9bff', 5, [11, 4, 2], [0, -Math.PI / 2, 0]);           // azure, right
  box(16, 1.2, '#8a5bff', 4, [0, 3, -12], [0, 0, 0]);                   // violet, back (horizon)
  box(8, 1, '#ffffff', 3, [0, 5, 12], [0, Math.PI, 0]);                 // small white, front
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(s, .015).texture; pm.dispose(); return tex;
}

export function heroTiles(canvas) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  /* adaptive resolution: start a bit below the screen's native density, then follow the real frame rate */
  const CAP = Math.min(devicePixelRatio, 1.5), FLOOR = Math.min(devicePixelRatio, 1);
  let DPR = Math.min(CAP, 1.25); R.setPixelRatio(DPR);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  const S = new THREE.Scene();
  S.background = new THREE.Color('#020208'); S.fog = new THREE.Fog('#020208', 11, 22);
  S.environment = studioEnv(R); S.environmentIntensity = .85;
  const C = new THREE.PerspectiveCamera(30, 1, 1, 40);

  /* ---- tiles ---- */
  const COLS = 38, ROWS = 19, STEP = .72, N = COLS * ROWS;
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: .88, roughness: .24, clearcoat: 1, clearcoatRoughness: .08,
    iridescence: .7, iridescenceIOR: 1.8, iridescenceThicknessRange: [220, 620] });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLy;')
      // contact shadow: sides get darker towards the gap between tiles
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.18, 1., smoothstep(-.17, .13, vLy));')
      // coloured tiles glow from within (picked up by bloom)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += max(vColor.rgb - vec3(.07,.08,.13), 0.) * .7 * smoothstep(-.17, .17, vLy);\n#endif');
  };
  const tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(.64, .34, .64, 5, .085), mat, N);
  const bx = new Float32Array(N), bz = new Float32Array(N), cur = new Float32Array(N);
  for (let i = 0, k = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++, k++) { bx[k] = (i - COLS / 2 + .5) * STEP; bz[k] = (j - ROWS / 2 + .5) * STEP; }
  const dark = new THREE.Color('#0b0d18'), col = new THREE.Color(), tmpC = new THREE.Color(), M = new THREE.Matrix4();
  tiles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let k = 0; k < N; k++) tiles.setColorAt(k, dark);
  S.add(tiles);
  // black base under the tiles so the gaps read as deep shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#000' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.2; S.add(floor);

  /* ---- horizon glow behind the far edge ---- */
  const hzMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec2 v;
      vec3 sp(float x){return .5+.5*cos(6.2831*(x+vec3(0.,.33,.67)));}
      void main(){float a=exp(-v.y*5.5)*smoothstep(0.,.02,v.y)*(.55+.45*sin(v.x*5.+t*.4))*smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x);
        vec3 c=mix(vec3(1.,.15,.5),vec3(.2,.55,1.),smoothstep(.2,.8,v.x+.15*sin(t*.2)));c=mix(c,sp(v.x*.6+t*.03),.35);
        gl_FragColor=vec4(c*a*.9,a);}` });
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(46, 7), hzMat); hz.position.set(0, 3.3, -ROWS * STEP / 2 - 1.5); S.add(hz);

  /* ---- lights ---- */
  const cursorLight = new THREE.PointLight('#ff3d8a', 0, 9, 1.4); S.add(cursorLight);
  const roamA = new THREE.PointLight('#ffffff', 10, 9, 1.5), roamB = new THREE.PointLight('#ffffff', 10, 9, 1.5); S.add(roamA, roamB);
  const key = new THREE.DirectionalLight('#aebfff', .35); key.position.set(-4, 8, 5); S.add(key);

  /* ---- post ---- */
  const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
  composer.setPixelRatio(DPR);
  composer.addPass(new RenderPass(S, C));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), .42, .65, .82));
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float t;uniform float asp;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
      void main(){vec2 d=v-.5;float r2=dot(d,d);
        // faint lens fringe towards the corners + vignette + film grain
        vec3 c=vec3(texture2D(tDiffuse,v-d*r2*.012).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+d*r2*.012).b);
        // cheap depth of field (tilt-shift): the far rows at the top and the very front go softly out of focus
        float bl=smoothstep(.56,.96,v.y)*.0065+smoothstep(.14,0.,v.y)*.004;
        if(bl>.0004){vec3 a=c;float ang=h(v*311.)*6.2831;
          for(int i=0;i<8;i++){float fi=float(i);float rr=sqrt((fi+.5)/8.)*bl;float th=ang+fi*2.39996;
            a+=texture2D(tDiffuse,v+vec2(cos(th)/asp,sin(th))*rr).rgb;}
          c=a/9.;}
        c*=mix(1.,.5,smoothstep(.12,.62,r2*1.15));
        c+=(h(v*900.)-.5)*.014;
        gl_FragColor=vec4(c,1.);}` });
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  /* ---- pointer ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.17);
  const hit = new THREE.Vector3(2, 0, 1), aim = new THREE.Vector3(2, 0, 1); let active = 0, activeT = 0, px = 0, py = 0;
  addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1));
    activeT = (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) ? 1 : 0;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { activeT = 0; });

  let wide = true; const look = new THREE.Vector3();
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); composer.setSize(w, h); C.aspect = w / h; grade.uniforms.asp.value = w / h; wide = w / h > 1.1; C.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(canvas); fit();

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  let ema = 16, acc = 0, lastDown = -9, prev = performance.now(), born = -1;
  const setDpr = d => { DPR = d; R.setPixelRatio(d); composer.setPixelRatio(d); fit(); };
  const quality = (dt, t) => {
    if (born < 0) born = t;
    if (dt > .25 || t - born < 1.5) return;                // hidden/background page (throttled) or shader compile: ignore
    ema += (dt * 1000 - ema) * .15; acc += dt; if (acc < .6) return; acc = 0;
    // below ~42 fps: one step softer (never under 1x); steady 60 fps for a while: one step sharper again
    if (ema > 24 && DPR > FLOOR + .01) { setDpr(Math.max(FLOOR, DPR - .25)); lastDown = t; ema = 17; }
    else if (ema < 17.5 && DPR < CAP - .01 && t - lastDown > 8) { setDpr(Math.min(CAP, DPR + .25)); lastDown = t; }
  };
  const frame = () => {
    const t = clock.getElapsedTime();
    // camera: slow drift + slight parallax with the pointer
    const dtf = Math.min((performance.now() - prev) / 16.667, 4), L = k => 1 - Math.pow(1 - k, dtf);   // frame-rate independent easing
    const tx = activeT ? ndc.x : 0, ty = activeT ? ndc.y : 0; px += (tx - px) * L(.04); py += (ty - py) * L(.04);
    C.position.set(px * .55 + Math.sin(t * .13) * .25, (wide ? 6.4 : 9.5) + py * .25, wide ? 9.6 : 12.5);
    look.set((wide ? .6 : 0) + px * .2, .4, 0); C.lookAt(look); C.updateMatrixWorld();

    if (activeT) { ray.setFromCamera(ndc, C); ray.ray.intersectPlane(plane, aim); }
    hit.lerp(aim, L(.2)); active += (activeT - active) * L(.1);

    const ax = Math.sin(t * .23) * 7.5, az = Math.cos(t * .31) * 3.6, cx = Math.cos(t * .19 + 2.) * 7.5, cz = Math.sin(t * .27 + 1.) * 3.6;
    roamA.position.set(ax, 1.5, az); roamB.position.set(cx, 1.5, cz);
    roamA.intensity = 10 * (.75 + .25 * Math.sin(t * 2.1)); roamB.intensity = 10 * (.75 + .25 * Math.sin(t * 2.3 + 2.));
    cursorLight.color.setHSL((t * .07 + .85) % 1, 1, .6); cursorLight.intensity = 14 * active * (.8 + .2 * Math.sin(t * 2.6));
    cursorLight.position.set(hit.x, 1.3, hit.z);

    const Lc = L(.16);
    for (let k = 0; k < N; k++) {
      const x = bx[k], z = bz[k];
      const dx = x - hit.x, dz = z - hit.z, d = Math.sqrt(dx * dx + dz * dz);
      const da = Math.hypot(x - ax, z - az), db = Math.hypot(x - cx, z - cz);
      // living pulse: waves travel outwards from each colour source like a heartbeat
      const pP = .72 + .28 * Math.sin(t * 2.6 - d * 1.5), pA = .7 + .3 * Math.sin(t * 2.1 - da * 1.3), pB = .7 + .3 * Math.sin(t * 2.3 - db * 1.3 + 2.);
      const wP = active * Math.exp(-d * d / 3.2), wA = Math.exp(-da * da / 5.), wB = Math.exp(-db * db / 5.);
      let h = .1 + .13 * Math.sin(x * .55 + t * .9) * Math.cos(z * .6 - t * .7);
      h += .5 * wA * pA + .5 * wB * pB;
      h += active * (1.05 * Math.exp(-d * d / 2.4) * (.85 + .15 * pP) + .16 * Math.sin(d * 2.4 - t * 3.2) * Math.exp(-d * .42));
      cur[k] += (h - cur[k]) * Lc;
      M.makeScale(1, 1 + cur[k] * 2.6, 1); M.setPosition(x, cur[k] * .5, z); tiles.setMatrixAt(k, M);
      col.copy(dark);
      tmpC.setHSL((Math.atan2(z - az, x - ax) / 6.2831 + t * .05 + 1) % 1, .95, .44); col.lerp(tmpC, Math.min(1, wA * pA * .95));
      tmpC.setHSL((Math.atan2(z - cz, x - cx) / 6.2831 - t * .05 + 1.5) % 1, .95, .44); col.lerp(tmpC, Math.min(1, wB * pB * .95));
      tmpC.setHSL((Math.atan2(dz, dx) / 6.2831 + t * .06 + 1) % 1, .95, .44); col.lerp(tmpC, Math.min(1, wP * pP * 1.3));
      tiles.setColorAt(k, col);
    }
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
    hzMat.uniforms.t.value = t; grade.uniforms.t.value = t % 10;
    composer.render();
    const now = performance.now(); quality((now - prev) / 1000, t); prev = now;
  };
  if (location.search.includes('dbg')) canvas._dbg = { R, frame, setDpr, get dpr() { return DPR; } };   // measuring hook, only with ?dbg
  new IntersectionObserver(([e]) => { R.setAnimationLoop(e.isIntersecting && !still ? frame : null); if (still) frame(); }).observe(canvas);
}
document.querySelectorAll('canvas[data-hero-tiles]').forEach(heroTiles);
