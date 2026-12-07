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
void main(){
 vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
 float s=t*.035;
 vec2 q=vec2(fbm(p*1.1+s),fbm(p*1.1-s+3.3));
 vec2 w=vec2(fbm(p*1.3+2.*q+vec2(1.7,9.2)+s*1.3),fbm(p*1.3+2.*q+vec2(8.3,2.8)-s));
 float f=fbm(p*1.2+2.4*w);
 // ribbons: bright thin bands along the warped field
 float band=smoothstep(.0,.55,f)*smoothstep(1.,.45,f);
 float edge=pow(1.-abs(fract(f*1.6+s*.6)-.5)*2.,6.);
 vec3 col=pal(f*1.3+w.x*.6+s*.8+.55);
 col=mix(col,vec3(.15,.45,1.),.25);            // keep a CLARIX-blue bias
 float a=band*.75+edge*.55;
 // dark centre so the glass cards stay readable, colour lives around the edges
 float vig=smoothstep(.15,.85,length((uv-.5)*vec2(1.25,1.)));
 a*=mix(.35,1.,vig);
 gl_FragColor=vec4(col*a,1.);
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
