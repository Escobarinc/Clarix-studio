/* Hero background: own WebGL shader — dark ridge with glowing rim, pink → violet → cyan light.
   Time runs continuously (non-repeating sines), so there is no loop seam. */
(() => {
  const cv = document.getElementById('duoGL');
  if (!cv) return;
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 r;uniform float t;uniform vec2 m;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ridge(float x,float t){
  return .42 + .075*sin(x*2.3-.7+t*.55) + .045*sin(x*5.1+1.3-t*.42) + .016*sin(x*11.+t*.8) - (x-.35)*.16 + m.y*.04;
}
vec3 c(float r,float g,float b){return vec3(r,g,b)/255.;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  float a=r.x/r.y; vec2 q=vec2(uv.x*a/1.78,uv.y);
  float rg=ridge(q.x,t);
  // sky, colours sampled from the reference: plum -> violet -> electric blue -> azure
  float x=uv.x;
  vec3 sky=mix(c(26.,5.,35.),c(60.,14.,150.),smoothstep(.25,.55,x));
  sky=mix(sky,c(24.,85.,208.),smoothstep(.55,.78,x));
  sky=mix(sky,c(70.,145.,253.),smoothstep(.80,1.,x));
  sky=mix(sky,sky.bgr*vec3(1.,.8,1.2),.18+.18*sin(t*.25));
  sky*=mix(1.,.55,smoothstep(.55,1.,uv.y)*(1.-smoothstep(.4,.8,x)));
  // magenta glow sliding slowly along the ridge
  float gx=.46+.16*sin(t*.33)+.05*sin(t*.9+1.)+m.x*.08;
  vec2 g=vec2(gx,ridge(gx,t)+.015);
  vec2 d=(q-g)*vec2(.85,1.9);
  float dd=dot(d,d);
  float pulse=.85+.15*sin(t*1.6)*sin(t*.37+2.);
  vec3 glow=c(170.,10.,90.)*exp(-dd*4.)*1.1*pulse
           +c(255.,60.,100.)*exp(-dd*30.)*.75*pulse
           +c(110.,20.,170.)*exp(-sqrt(dd)*3.)*.35;
  float above=smoothstep(-.003,.003,q.y-rg);
  // land: deep navy, lit blue from below
  vec3 land=c(11.,11.,46.);
  vec2 b=(q-vec2(.35,-.15))*vec2(1.,2.);
  land+=c(42.,70.,123.)*exp(-dot(b,b)*3.)*.9;
  land+=c(120.,10.,70.)*exp(-dd*5.)*.25;
  // rim light on the ridge edge, brightest near the glow
  float sweep=fract(t*.12);
  float rim=exp(-abs(q.y-rg)*190.)*(exp(-pow((q.x-g.x)*2.2,2.))+.9*exp(-pow((q.x-(sweep*1.6-.3))*7.,2.)));
  vec3 col=mix(land,sky+glow,above)+c(255.,120.,150.)*rim*.9;
  col=min(col,vec3(1.));
  col+=(hs(gl_FragCoord.xy+fract(t))-.5)/128.;
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uM = gl.getUniformLocation(pr, 'm');
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
  const fit = () => { const k = Math.min(devicePixelRatio, 2) * .75; cv.width = Math.max(1, cv.clientWidth * k | 0); cv.height = Math.max(1, cv.clientHeight * k | 0); gl.viewport(0, 0, cv.width, cv.height); };
  new ResizeObserver(fit).observe(cv); fit();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = true, raf = 0; const t0 = performance.now();
  const draw = () => { mx += (tx - mx) * .05; my += (ty - my) * .05; gl.uniform2f(uM, mx, my); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, 20 + (performance.now() - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); if (on && !still) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on || still) draw(); }).observe(cv);
})();
