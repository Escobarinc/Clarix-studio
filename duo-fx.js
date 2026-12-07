/* CTA duo background: slow, flowing iridescent light (own WebGL shader, no video) */
(() => {
  const cv = document.getElementById('duoGL');
  if (!cv) return;
  const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) return;
  cv.dataset.own = '1';
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<5;k++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
vec3 pal(float x){return .5+.5*cos(6.2831*(x+vec3(.0,.33,.67)));}
vec3 spec(float x){return .5+.5*cos(6.2831*(x+vec3(0.,.33,.67)));}
// one glossy silk ribbon: bright lit edge, colour runs along it, soft fall-off to one side
vec3 ribbon(vec2 p,float ang,float amp,float fr,float sp,float ph,float off,float hue,float w){
  float c=cos(ang),s2=sin(ang); p=mat2(c,-s2,s2,c)*p;
  float y=off+amp*sin(p.x*fr+t*sp+ph)+amp*.35*sin(p.x*fr*2.1-t*sp*1.3+ph*2.);
  float d=p.y-y;
  float edge=exp(-d*d/(w*.02));
  float body=smoothstep(-.02,.0,d)*exp(-max(d,0.)/w);
  vec3 col=spec(hue+p.x*.28+d*.9+t*.02);
  return col*(body*.85+edge*.9);
}
void main(){
 vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
 vec3 col=vec3(0.);
 col+=ribbon(p,1.25,.18,1.6,.16,0.,.55,.02,.30);   // big left sweep: red/orange/cyan
 col+=ribbon(p,-1.05,.20,1.4,.13,2.1,.62,.55,.34); // right sweep: blue/pink
 col+=ribbon(p,.10,.10,2.0,.20,4.0,.42,.80,.22);   // top arc
 col=col/(1.+col*.55);                              // soft highlight roll-off
 col+=(h(gl_FragCoord.xy+fract(t))-.5)/160.;
 gl_FragColor=vec4(col,1.);
}`;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't');
  const fit = () => { const k = Math.min(devicePixelRatio, 1.5) * .6; cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; gl.viewport(0, 0, cv.width, cv.height); };
  new ResizeObserver(fit).observe(cv); fit();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = false, t0 = performance.now(), raf = 0;
  const draw = () => { gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, 40 + (performance.now() - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); if (on && !still) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on || still) draw(); }).observe(cv);
})();
