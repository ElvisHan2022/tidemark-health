// A slow, flowing three-colour gradient drawn with one WebGL fragment shader.
// After ruucm/shadergradient (MIT), which needs React and three.js; this keeps its ideas
// (three colours, speed, strength, density, grain) in plain WebGL so the site stays build-free.
// The caller changes colours and speed at any time with set(); time is accumulated, so a new
// speed never makes the pattern jump.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime, uStrength, uDensity, uGrain;
uniform vec3 uC1, uC2, uC3;
// 3D simplex noise, Ashima Arts / Stefan Gustavson (MIT)
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 q = uv; q.x *= uRes.x / uRes.y;
  float t = uTime * 0.12;
  float n1 = snoise(vec3(q * uDensity, t));
  float n2 = snoise(vec3(q * uDensity * 1.6 + 7.3, t * 1.3));
  vec2 w = uv + uStrength * 0.12 * vec2(n1, n2);           // warp, like shadergradient's waves
  float a = smoothstep(-0.1, 1.1, w.y + 0.35 * n2);
  float b = smoothstep(0.15, 0.95, 0.55 * w.x + 0.45 * (1.0 - w.y) + 0.35 * n1);
  vec3 col = mix(uC1, uC2, a);
  col = mix(col, uC3, b * 0.75);
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453);
  col += (g - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}`;

export const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

export function startGradient(canvas, { animate = true, effects = {}, initial, onFail } = {}) {
  const E = { grain: 0.035, strength: 1.4, density: 1.1, dpr_cap_mobile: 1, dpr_cap_desktop: 1.5, render_scale_mobile: 0.35, render_scale_desktop: 0.5, ...effects };
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) { onFail?.(); return null; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); }
  catch (e) { console.error(e); onFail?.(); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { res: U("uRes"), time: U("uTime"), c1: U("uC1"), c2: U("uC2"), c3: U("uC3"), strength: U("uStrength"), density: U("uDensity"), grain: U("uGrain") };

  // The state other code tweens: plain numbers, so GSAP can animate them.
  const S = { ...flat(initial), strength: E.strength, density: E.density, grain: E.grain };

  // A soft gradient needs few pixels: render at a fraction of the screen and let CSS scale it.
  // The pixel ratio is capped lower on phones, where the GPU and battery matter most.
  const resize = () => {
    const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? E.dpr_cap_mobile : E.dpr_cap_desktop);
    const scale = mobile ? E.render_scale_mobile : E.render_scale_desktop;
    const w = Math.max(1, Math.round(innerWidth * dpr * scale)), h = Math.max(1, Math.round(innerHeight * dpr * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (!running) draw();
  };

  let time = 7, last = performance.now(), raf = 0, running = false;
  const draw = () => {
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.time, time);
    gl.uniform3f(u.c1, S.r1, S.g1, S.b1); gl.uniform3f(u.c2, S.r2, S.g2, S.b2); gl.uniform3f(u.c3, S.r3, S.g3, S.b3);
    gl.uniform1f(u.strength, S.strength); gl.uniform1f(u.density, S.density); gl.uniform1f(u.grain, S.grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = now => {
    time += Math.min(0.05, (now - last) / 1000) * S.speed; last = now;
    draw(); raf = requestAnimationFrame(frame);
  };
  const play = () => { if (running || !animate) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
  const pause = () => { running = false; cancelAnimationFrame(raf); };
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  addEventListener("resize", resize);
  resize(); draw(); play();

  return {
    state: S,
    // Without animation the page still changes colour per section, drawn once per change.
    redraw: () => { if (!running) draw(); },
    setPalette(p) { Object.assign(S, flat(p)); if (!running) draw(); },
  };
}

export const flat = p => {
  const [a, b, c] = [hex(p.c1), hex(p.c2), hex(p.c3)];
  return { r1: a[0], g1: a[1], b1: a[2], r2: b[0], g2: b[1], b2: b[2], r3: c[0], g3: c[1], b3: c[2], speed: p.speed };
};
