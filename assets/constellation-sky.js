// The sky itself: stars, lines and group emblems in three.js. constellation.js owns the data and
// the panel; this file draws whatever state it is given and reports hovers and clicks back.
// three.js is pinned in constellation.html's import map.
import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";

const FOV = 40, SEG = 28, EMBLEM_POINTS = 1500;

const starVert = `
  attribute float aSize, aOn, aSeed; attribute vec3 aColor;
  uniform float uTime, uPx, uTwinkle, uScale; varying vec3 vC; varying float vOn, vSize;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float tw = 1.0 + uTwinkle * 0.10 * sin(uTime * 1.3 + aSeed * 40.0);
    vC = aColor; vOn = aOn;
    gl_PointSize = aSize * tw * uPx * uScale / -mv.z;
    vSize = gl_PointSize;
    gl_Position = projectionMatrix * mv;
  }`;
// Night: a bright core in a soft halo. Day: a plain ink dot with a thin ring, like a star chart.
const starFrag = `
  uniform float uDay; varying vec3 vC; varying float vOn, vSize;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p);
    if (r > 1.0) discard;
    float aa = 2.5 / vSize;
    float core = smoothstep(0.20 + aa, 0.20 - aa, r), halo = pow(1.0 - r, 3.0) * 0.55;
    float ray = pow(max(0.0, 1.0 - abs(p.x) * 14.0), 2.0) * (1.0 - abs(p.y)) + pow(max(0.0, 1.0 - abs(p.y) * 14.0), 2.0) * (1.0 - abs(p.x));
    vec3 night = mix(vC, vec3(1.0), core * 0.75); float an = core + halo + ray * 0.22;
    float dot_ = smoothstep(0.28 + aa, 0.28 - aa, r), ring = smoothstep(aa * 1.6, 0.0, abs(r - 0.42)) * 0.5;
    gl_FragColor = vec4(mix(night, vC, uDay), mix(an, max(dot_, ring), uDay) * vOn);
    #include <colorspace_fragment>
  }`;

const lineVert = `
  attribute vec3 aNext; attribute float aSide, aT, aOn, aLit; attribute vec3 aColor;
  uniform vec2 uRes; uniform float uPx; varying float vT, vOn, vLit, vSide; varying vec3 vC;
  void main() {
    vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(aNext, 1.0);
    vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uRes + 1e-6);
    float w = mix(1.3, 2.6, aLit) * uPx;
    a.xy += vec2(-d.y, d.x) * aSide * w / uRes * a.w;
    vT = aT; vOn = aOn; vLit = aLit; vC = aColor; vSide = aSide;
    gl_Position = a;
  }`;
const lineFrag = `
  uniform float uTime, uFlow, uDay; varying float vT, vOn, vLit, vSide; varying vec3 vC;
  void main() {
    float edge = smoothstep(1.0, 0.35, abs(vSide)), ends = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT);
    float bead = uFlow * vLit * smoothstep(0.06, 0.0, abs(fract(vT - uTime * 0.22) - 0.5));
    vec3 c = mix(vC, mix(vec3(1.0), vC * 0.6, uDay), bead * 0.8);
    gl_FragColor = vec4(c, edge * (ends * 0.8 + 0.2) * min(1.0, vOn * (1.0 + bead * 1.5)));
    #include <colorspace_fragment>
  }`;

const dustVert = `
  attribute float aSize; uniform float uPx, uScale; varying float vA;
  void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, aSize * uPx * uScale / -mv.z); vA = aSize; gl_Position = projectionMatrix * mv; }`;
const dustFrag = `
  uniform vec3 uColor; uniform float uAlpha;
  void main() { float r = length(gl_PointCoord * 2.0 - 1.0); if (r > 1.0) discard; gl_FragColor = vec4(uColor, (1.0 - r * r) * uAlpha);
    #include <colorspace_fragment>
  }`;

export function mount(box, labelBox, ctx) {
  const { terms, links, groups, state, palette, groupColor, isDay, at, other, reduced, phone } = ctx;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const dpr = () => Math.min(devicePixelRatio, 2);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0; canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Keyword map. Arrow keys move it, plus and minus zoom. The List button has every keyword as text.");
  box.prepend(canvas);

  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const uni = { uTime: { value: 0 }, uPx: { value: 1 }, uTwinkle: { value: reduced.matches ? 0 : 1 }, uScale: { value: 1 }, uDay: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFlow: { value: reduced.matches ? 0 : 1 } };
  const mat = (v, f, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...uni, ...extra }, vertexShader: v, fragmentShader: f, transparent: true, depthTest: false, depthWrite: false });
  const attr = (g, n, a, k) => { g.setAttribute(n, new THREE.BufferAttribute(a, k)); return g.attributes[n]; };

  let size = ctx.layout(terms, links, groups, phone() ? 0.5 : 1.95, phone() ? 0.7 : 0.44);

  // stars
  const N = terms.length, starGeo = new THREE.BufferGeometry();
  const sPos = attr(starGeo, "position", new Float32Array(N * 3), 3), sSize = attr(starGeo, "aSize", new Float32Array(N), 1), sOn = attr(starGeo, "aOn", new Float32Array(N), 1), sCol = attr(starGeo, "aColor", new Float32Array(N * 3), 3);
  attr(starGeo, "aSeed", Float32Array.from(terms, (_, i) => (i * 0.618) % 1), 1);
  terms.forEach((t, i) => { t.i = i; sPos.setXYZ(i, t.x, t.y, t.z); });
  const starMat = mat(starVert, starFrag), stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; stars.renderOrder = 3;

  // lines: each a gentle arc, drawn as a ribbon so it can thicken when lit
  const L = links.length, V = L * SEG * 6, lineGeo = new THREE.BufferGeometry();
  const lp = new Float32Array(V * 3), ln = new Float32Array(V * 3), ls = new Float32Array(V), lt = new Float32Array(V);
  const lOn = attr(lineGeo, "aOn", new Float32Array(V), 1), lLit = attr(lineGeo, "aLit", new Float32Array(V), 1), lCol = attr(lineGeo, "aColor", new Float32Array(V * 3), 3);
  const curve = (l, i) => {
    const a = new THREE.Vector3(l.A.x, l.A.y, l.A.z), b = new THREE.Vector3(l.B.x, l.B.y, l.B.z), d = b.clone().sub(a), len = d.length();
    const mid = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(-d.y, d.x, 0).normalize().multiplyScalar(len * 0.14 * (i % 2 ? 1 : -1)));
    mid.z -= len * 0.06;
    return new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(SEG);
  };
  links.forEach((l, i) => {
    const pts = curve(l, i);
    for (let s = 0; s < SEG; s++) {
      const p = pts[s], q = pts[s + 1], dir = q.clone().sub(p), p0 = p, q0 = q, qn = q.clone().add(dir);
      // two triangles; each corner knows its own point and one further along the same direction
      [[p0, q0, -1, s], [p0, q0, 1, s], [q0, qn, -1, s + 1], [q0, qn, -1, s + 1], [p0, q0, 1, s], [q0, qn, 1, s + 1]].forEach(([P, Q, side, k], c) => {
        const v = (i * SEG + s) * 6 + c;
        lp.set([P.x, P.y, P.z], v * 3); ln.set([Q.x, Q.y, Q.z], v * 3); ls[v] = side; lt[v] = k / SEG;
      });
    }
  });
  attr(lineGeo, "position", lp, 3); attr(lineGeo, "aNext", ln, 3); attr(lineGeo, "aSide", ls, 1); attr(lineGeo, "aT", lt, 1);
  const lineMat = mat(lineVert, lineFrag); lineMat.side = THREE.DoubleSide;
  const lineMesh = new THREE.Mesh(lineGeo, lineMat); lineMesh.frustumCulled = false; lineMesh.renderOrder = 1;

  // emblems and background dust
  const emblems = groups.map((g, i) => {
    const pts = ctx.SHAPES[ctx.emblemOf(g.name)](EMBLEM_POINTS, 1.25), geo = new THREE.BufferGeometry();
    attr(geo, "position", pts, 3); attr(geo, "aSize", Float32Array.from({ length: EMBLEM_POINTS }, (_, k) => 0.045 + 0.05 * ((k * 0.381) % 1) ** 3), 1);
    const m = mat(dustVert, dustFrag, { uColor: { value: new THREE.Color() }, uAlpha: { value: 0.8 } });
    const o = new THREE.Points(geo, m), spin = new THREE.Group(); spin.add(o); spin.rotation.x = pts.tilt; spin.position.set(g.x, g.y, 0); spin.renderOrder = 2; o.renderOrder = 2;
    o.userData = { g, phase: i }; world.add(spin); return o;
  });
  const D = 1400, dustGeo = new THREE.BufferGeometry(), dp = new Float32Array(D * 3), rnd = (i, k) => (Math.sin(i * k) * 43758.5453) % 1;
  for (let i = 0; i < D; i++) dp.set([rnd(i + 1, 12.9898) * 90, rnd(i + 1, 78.233) * 60, -18 - Math.abs(rnd(i + 1, 39.425)) * 30], i * 3);
  attr(dustGeo, "position", dp, 3); attr(dustGeo, "aSize", Float32Array.from({ length: D }, (_, i) => 0.06 + 0.12 * Math.abs(rnd(i + 1, 3.17)) ** 4), 1);
  const dustMat = mat(dustVert, dustFrag, { uColor: { value: new THREE.Color() }, uAlpha: { value: 0.5 } }), dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);
  world.add(lineMesh, stars);

  // labels
  const mk = (text, cls) => { const s = document.createElement("span"); s.textContent = text; s.className = cls; labelBox.append(s); return s; };
  const gLabels = groups.map(g => ({ g, span: mk(g.name, "group") }));
  const tLabels = terms.map(t => ({ t, span: mk(t.label, t.rising ? "gold" : "") }));

  const controls = new MapControls(camera, canvas);
  Object.assign(controls, { enableDamping: !reduced.matches, dampingFactor: 0.08, screenSpacePanning: true, zoomToCursor: true, minDistance: 9, minPolarAngle: Math.PI * 0.32, maxPolarAngle: Math.PI * 0.68, minAzimuthAngle: -0.6, maxAzimuthAngle: 0.6, zoomSpeed: 0.9 });
  let homeDist = 40, flight = null, w = 1, h = 1;

  // ---------- what is lit ----------
  const target = { star: new Float32Array(N), size: new Float32Array(N), line: new Float32Array(L), lit: new Float32Array(L), emblem: new Float32Array(groups.length) };
  const now = { star: new Float32Array(N), size: new Float32Array(N), line: new Float32Array(L), lit: new Float32Array(L), emblem: new Float32Array(groups.length) };
  const sizeOf = n => 0.62 + Math.sqrt(Math.max(0, n)) * scaleN;
  const scaleN = 1.9 / Math.sqrt(Math.max(...terms.map(t => t.papers)));
  let litSet = null;

  function refresh() {
    const y = state.year, hub = state.hover || state.sel;
    litSet = state.hover ? new Set([state.hover, ...state.hover.links.map(l => other(l, state.hover))]) : state.path ? state.path.terms : hub ? new Set([hub, ...hub.links.map(l => other(l, hub))]) : null;
    terms.forEach((t, i) => {
      const n = at(t.by, y), there = Math.min(1, n / 12);
      target.size[i] = sizeOf(n) * (t === hub ? 1.35 : 1) * Math.min(1, n / 5);
      target.star[i] = there * (!litSet || litSet.has(t) ? 1 : 0.16);
    });
    links.forEach((l, i) => {
      const there = Math.min(1, at(l.by, y) / ctx.linkMin);
      const lit = state.hover ? l.A === hub || l.B === hub : state.path ? state.path.set.has(l) : hub ? l.A === hub || l.B === hub : false;
      target.lit[i] = lit ? 1 : 0;
      target.line[i] = there * (lit ? 0.95 : litSet ? 0.035 : (isDay() ? 0.2 : 0.13) + 0.3 * Math.max(0, l.strength - 0.2));
    });
    // a group fades in with its keywords, so playing the years shows it being born
    groups.forEach((g, i) => { g.here = g.terms.filter(t => at(t.by, y) >= 12).length / g.terms.length; target.emblem[i] = (0.12 + 0.88 * Math.min(1, g.here * 2)) * (!litSet ? 1 : g.terms.some(t => litSet.has(t)) ? 0.7 : 0.18); });
    wake();
  }

  function recolor() {
    const p = palette(), c = new THREE.Color(), d = new THREE.Color();
    uni.uDay.value = isDay() ? 1 : 0;
    for (const m of [starMat, lineMat, dustMat, ...emblems.map(e => e.material)]) { m.blending = isDay() ? THREE.NormalBlending : THREE.AdditiveBlending; m.needsUpdate = true; }
    terms.forEach((t, i) => { c.set(t.rising ? p.gold : groupColor(t.group)); sCol.setXYZ(i, c.r, c.g, c.b); });
    links.forEach((l, i) => {
      c.set(groupColor(l.A.group)); d.set(groupColor(l.B.group));
      for (let v = i * SEG * 6; v < (i + 1) * SEG * 6; v++) { const k = lt[v]; lCol.setXYZ(v, c.r + (d.r - c.r) * k, c.g + (d.g - c.g) * k, c.b + (d.b - c.b) * k); }
    });
    emblems.forEach(e => e.material.uniforms.uColor.value.set(groupColor(e.userData.g.id)));
    dustMat.uniforms.uColor.value.set(p.dust); dustMat.uniforms.uAlpha.value = isDay() ? 0.35 : 0.5;
    sCol.needsUpdate = lCol.needsUpdate = true; refresh();
  }

  // ---------- camera ----------
  /** The part of the screen not covered by the panel, as fractions: where a focused star should land. */
  const free = () => {
    const p = document.getElementById("panel"); if (!p || p.hidden) return { x: 0, y: 0, w: 1, h: 1 };
    const r = p.getBoundingClientRect();
    return phone() ? { x: 0, y: (h - r.top) / h / 2, w: 1, h: r.top / h } : { x: -(w - r.left) / w / 2, y: 0, w: r.left / w, h: 1 };
  };
  const reach = d => ({ vh: 2 * d * Math.tan(FOV * Math.PI / 360), vw: 2 * d * Math.tan(FOV * Math.PI / 360) * w / h });
  function flyTo(x, y, dist) {
    const f = free(), v = reach(dist), to = new THREE.Vector3(x - f.x * v.vw, y - f.y * v.vh, 0), cam = to.clone().setZ(dist);
    if (reduced.matches) { controls.target.copy(to); camera.position.copy(cam); controls.update(); wake(); return; }
    flight = { t: 0, a: controls.target.clone(), b: to, ca: camera.position.clone(), cb: cam }; wake();
  }
  const distFor = (bw, bh) => { const f = free(), k = 2 * Math.tan(FOV * Math.PI / 360); return Math.max(bh / (k * f.h), bw / (k * f.w * w / h)); };
  function home() { homeDist = Math.min(110, distFor(size.w + (phone() ? 3 : 10), size.h * (phone() ? 1.3 : 1.17) + 2)); controls.maxDistance = homeDist * 1.3; flyTo(0, phone() ? -size.h * 0.045 : -0.3, homeDist); }
  function focus(list) {
    const xs = list.map(t => t.x), ys = list.map(t => t.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    flyTo((a + b) / 2, (c + d) / 2, Math.min(homeDist, Math.max(13, distFor(b - a + 6, d - c + 5))));
  }

  // ---------- labels: the biggest first; any that would overlap one already placed waits for zoom ----------
  const v3 = new THREE.Vector3(), screen = (x, y, z) => { v3.set(x, y, z).applyMatrix4(world.matrixWorld).project(camera); return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h]; };
  let order = [], tick = 0;
  const cls = (s, name, on) => { if (s.classList.contains(name) !== on) s.classList.toggle(name, on); };
  function placeLabels(full) {
    const taken = [], y = state.year, hub = state.hover || state.sel;
    const pxPerUnit = h / reach(camera.position.distanceTo(controls.target)).vh;
    const hits = (b, overEmblem) => taken.some(t => !(overEmblem && t[4]) && b[0] < t[0] + t[2] && t[0] < b[0] + b[2] && b[1] < t[1] + t[3] && t[1] < b[1] + b[3]);
    for (const { g, span } of gLabels) {
      const gw = (span._w ||= span.offsetWidth), [sx, sy] = screen(g.x, g.y - 1.55, 0);
      const x = sx > 0 && sx < w ? Math.max(8, Math.min(w - gw - 8, sx - gw / 2)) : sx - gw / 2;
      span.style.transform = `translate(${x.toFixed(1)}px,${sy.toFixed(1)}px)`;
      if (full) { taken.push([x - 4, sy - 2, gw + 8, 26]); cls(span, "on", true); cls(span, "off", g.here < 0.2 || (!!litSet && !g.terms.some(t => litSet.has(t)))); }
      const [ex, ey] = screen(g.x, g.y, 0), er = pxPerUnit * 0.8; if (full) taken.push([ex - er, ey - er, er * 2, er * 2, true]);
    }
    if (full) {
      const zoom = homeDist / camera.position.distanceTo(controls.target), cap = Math.round((phone() ? 14 : 34) * zoom * zoom);
      order = tLabels.map((l, i) => i).sort((a, b) => rank(tLabels[b].t) - rank(tLabels[a].t));
      // each group's biggest keyword is always named, over its emblem's edge if there is no other room
      const lead = new Set(), seen = new Set(); for (const i of order) { const t = tLabels[i].t; if (!seen.has(t.group)) { seen.add(t.group); lead.add(t); } }
      let shown = 0;
      for (const i of order) {
        const { t, span } = tLabels[i], n = at(t.by, y), lit = !!litSet && litSet.has(t), r = now.size[t.i] * pxPerUnit * 0.17;
        const tw = (span._w ||= span.offsetWidth), [sx, sy] = screen(t.x, t.y, t.z);
        // right of the star, else left, below, above, then the corners
        const spots = [[sx + r + 4, sy - 8], [sx - r - 4 - tw, sy - 8], [sx - tw / 2, sy + r + 2], [sx - tw / 2, sy - r - 18], [sx + r * 0.6, sy + r * 0.8 + 2], [sx + r * 0.6, sy - r * 0.8 - 18], [sx - r * 0.6 - tw, sy + r * 0.8 + 2], [sx - r * 0.6 - tw, sy - r * 0.8 - 18]];
        // near a screen edge, a label above or below its star slides inward instead of vanishing
        if (sx > 0 && sx < w) for (const q of spots.slice(2)) q[0] = Math.max(9, Math.min(w - tw - 9, q[0]));
        const was = span._k ?? 0, tryK = [was, 0, 1, 2, 3, 4, 5, 6, 7];
        const free = over => q => spots[q][0] > 8 && spots[q][0] + tw < w - 8 && !hits([spots[q][0] - 2, spots[q][1], tw + 4, 16], over);
        let k = tryK.find(free(false)) ?? (lead.has(t) ? [5, 4, 7, 6, 0, 1, 3, 2].find(free(true)) : undefined);
        const must = t === hub || (state.path && litSet?.has(t));
        const ok = n >= 12 && (must || (k !== undefined && (lit || (!litSet && shown < cap)))) && (must || (spots[k ?? 0][0] > 8 && spots[k ?? 0][0] + tw < w - 8));
        if (k === undefined) k = was; span._k = k; span._dx = spots[k][0] - sx; span._dy = spots[k][1] - sy;
        cls(span, "on", ok); cls(span, "lit", ok && lit); cls(span, "sel", t === hub);
        if (ok) { taken.push([spots[k][0] - 2, spots[k][1], tw + 4, 16]); shown++; }
      }
    }
    for (const { t, span } of tLabels) if (span.classList.contains("on") || full) { const [sx, sy] = screen(t.x, t.y, t.z); span.style.transform = `translate(${(sx + (span._dx || 0)).toFixed(1)}px,${(sy + (span._dy || 0)).toFixed(1)}px)`; }
    function rank(t) { return (t === hub ? 1e9 : 0) + (litSet?.has(t) ? 1e6 : 0) + at(t.by, y) * (t.rising ? 1.6 : 1); }
  }
  // bold and web fonts change widths, so measure again once fonts are in
  document.fonts?.ready.then(() => { for (const { span } of [...gLabels, ...tLabels]) span._w = 0; wake(); });

  // ---------- pointer ----------
  const pick = e => {
    let best = null, bd = e.pointerType === "touch" ? 30 : 18;
    for (const t of terms) { if (now.star[t.i] < 0.1) continue; const [x, y] = screen(t.x, t.y, t.z), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = t; } }
    // a label under the pointer wins over a star that is only nearby
    if (!best || bd > 8) for (const { t, span } of tLabels) if (span.classList.contains("on")) { const r = span.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) return t; }
    return best;
  };
  const mouse = { x: 0, y: 0 }; let down = null, moved = false;
  canvas.addEventListener("pointermove", e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) moved = true;
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX / w * 2 - 1; mouse.y = e.clientY / h * 2 - 1;
    if (down) return wake();
    const t = pick(e); canvas.style.cursor = t ? "pointer" : "grab";
    if (t !== state.hover) { state.hover = t; refresh(); } else wake();
  });
  canvas.addEventListener("pointerleave", () => { if (state.hover) { state.hover = null; refresh(); } });
  canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; moved = false; flight = null; document.querySelector(".s-key").open = false; });
  addEventListener("pointerup", () => { down = null; });
  canvas.addEventListener("click", e => { if (moved) return; const t = pick(e); if (t) ctx.select(t); else if (state.sel || state.path) ctx.clear(); });
  canvas.addEventListener("wheel", () => { flight = null; }, { passive: true });
  canvas.addEventListener("keydown", e => {
    const d = camera.position.distanceTo(controls.target), s = d * 0.06, move = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (move) { camera.position.x += move[0]; camera.position.y += move[1]; controls.target.x += move[0]; controls.target.y += move[1]; }
    else if (e.key === "+" || e.key === "=" || e.key === "-") { const k = e.key === "-" ? 1.12 : 0.89; camera.position.lerpVectors(controls.target, camera.position, Math.min(controls.maxDistance, Math.max(controls.minDistance, d * k)) / d); }
    else return;
    e.preventDefault(); flight = null; wake();
  });

  // ---------- draw: only while something moves; a gentle drift keeps going unless motion is reduced ----------
  let running = false, idle = 0, last = 0;
  const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  function frame(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
    uni.uTime.value += dt;
    let busy = false;
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 9);
    for (const k in now) for (let i = 0; i < now[k].length; i++) { const d = target[k][i] - now[k][i]; if (Math.abs(d) > 0.002) { now[k][i] += d * follow; busy = true; } }
    if (busy) {
      sSize.array.set(now.size); sOn.array.set(now.star); sSize.needsUpdate = sOn.needsUpdate = true;
      for (let i = 0; i < L; i++) { lOn.array.fill(now.line[i], i * SEG * 6, (i + 1) * SEG * 6); lLit.array.fill(now.lit[i], i * SEG * 6, (i + 1) * SEG * 6); }
      lOn.needsUpdate = lLit.needsUpdate = true;
      emblems.forEach((e, i) => { e.material.uniforms.uAlpha.value = now.emblem[i] * (isDay() ? 0.75 : 0.85); });
    }
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 1.1); const k = ease(flight.t);
      controls.target.lerpVectors(flight.a, flight.b, k); camera.position.lerpVectors(flight.ca, flight.cb, k); busy = true;
      if (flight.t === 1) flight = null;
    } 
    if (controls.update()) busy = true;
    if (!reduced.matches) {
      const rx = mouse.y * 0.035, ry = mouse.x * 0.05; world.rotation.x += (rx - world.rotation.x) * 0.05; world.rotation.y += (ry - world.rotation.y) * 0.05;
      emblems.forEach(e => { e.rotation.y = uni.uTime.value * 0.14 + e.userData.phase; });
    }
    world.updateMatrixWorld(); camera.updateMatrixWorld();
    placeLabels(tick++ % 8 === 0 || !running);
    renderer.render(scene, camera);
    idle = busy ? 0 : idle + 1;
    if (reduced.matches && idle > 20) { running = false; renderer.setAnimationLoop(null); }
  }
  function wake() { idle = 0; if (!running && !document.hidden) { running = true; last = performance.now(); renderer.setAnimationLoop(frame); } }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { running = false; renderer.setAnimationLoop(null); } else wake(); });

  let first = true, wasPhone = phone();
  function resize() {
    w = box.clientWidth; h = box.clientHeight; if (!w || !h) return;
    if (wasPhone !== phone()) { location.reload(); return; }
    renderer.setPixelRatio(dpr()); renderer.setSize(w, h, false); uni.uPx.value = dpr(); uni.uRes.value.set(w * dpr(), h * dpr()); uni.uScale.value = h / (2 * Math.tan(FOV * Math.PI / 360));
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (first) { first = false; home(); if (flight) { controls.target.copy(flight.b); camera.position.copy(flight.cb).setZ(flight.cb.z * (reduced.matches ? 1 : 1.18)); flight.ca.copy(camera.position); flight.a.copy(flight.b); } }
    else if (!state.sel && !state.path) home();
    wake();
  }
  new ResizeObserver(resize).observe(box);
  world.updateMatrixWorld(); recolor(); resize();
  return { refresh, recolor, home, focus, get idle() { return idle; } };
}
