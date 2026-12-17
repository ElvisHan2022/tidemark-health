// The field map in 3D: crowding across, momentum up, whitespace into the distance.
// Loaded only when the 3D view is shown. three.js is pinned in atlas.html's import map.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import TOKENS from "./tokens.js";
const L = TOKENS.three.field_map_lights;

const S = 10;                       // the cube is S units a side; ranks 0-100 map onto it
const pos = f => new THREE.Vector3(f.crowding / 100 * S - S / 2, f.momentum / 100 * S, -(f.whitespace / 100 * S - S / 2));
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mount(box, fields, { color, onSelect, selected, axes }) {
  const labelsBox = box.querySelector(".map3d-labels");
  let running = false, paused = false, idle = 0;
  const tip = document.getElementById("tip");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "3D field map. Arrow keys turn it, plus and minus zoom. The fields are listed in the table below.");
  box.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  const home = new THREE.Vector3(13, 9.5, 15.5);
  const target = new THREE.Vector3(0, S / 2 - 0.6, 0);
  camera.position.copy(home);

  scene.add(new THREE.HemisphereLight(L.sky, L.ground, 2.2));
  const sun = new THREE.DirectionalLight(L.sun, 1.2); sun.position.set(5, 12, 8); scene.add(sun);

  // frame: cube edges, floor grid, the two lines at 50 drawn as faint planes
  const lineMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 });
  const faintMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 });
  const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S, S, S)), lineMat);
  cube.position.set(0, S / 2, 0); scene.add(cube);
  const gridPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = -S / 2 + i * S / 10;
    gridPts.push(t, 0, -S / 2, t, 0, S / 2, -S / 2, 0, t, S / 2, 0, t);
  }
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(gridPts, 3)), faintMat);
  scene.add(grid);
  const planeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false });
  const pMid = new THREE.Mesh(new THREE.PlaneGeometry(S, S), planeMat); pMid.rotation.y = Math.PI / 2; pMid.position.set(0, S / 2, 0); scene.add(pMid);
  const pHor = new THREE.Mesh(new THREE.PlaneGeometry(S, S), planeMat); pHor.rotation.x = Math.PI / 2; pHor.position.set(0, S / 2, 0); scene.add(pHor);

  // points, each with a drop line to the floor so depth can be read
  const geo = new THREE.SphereGeometry(0.2, 24, 16);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 40), new THREE.MeshBasicMaterial());
  ring.visible = false; scene.add(ring);
  const dots = fields.map(f => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial());
    m.position.copy(pos(f)); m.userData.f = f; scene.add(m);
    const p = pos(f);
    const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, new THREE.Vector3(p.x, 0, p.z)]), faintMat);
    scene.add(drop);
    const span = document.createElement("span"); span.textContent = f.label; labelsBox.append(span);
    m.userData.label = span;
    return m;
  });

  const axisLabels = [
    [axes.x, new THREE.Vector3(-0.8, -0.2, S / 2 + 0.9)],
    [axes.y, new THREE.Vector3(-S / 2 - 0.4, S + 0.5, S / 2)],
    [axes.z, new THREE.Vector3(-S / 2 - 0.9, -0.2, 0.3)],
  ].map(([t, p]) => { const s = document.createElement("span"); s.className = "axis"; s.textContent = t; labelsBox.append(s); return { s, p }; });

  const recolor = fn => {
    color = fn || color;
    const line = new THREE.Color(css("--muted")), faint = new THREE.Color(css("--muted"));
    lineMat.color.copy(new THREE.Color(css("--line")).lerp(line, 0.35));
    faintMat.color.copy(faint);
    planeMat.color.set(css("--accent"));
    ring.material.color.set(css("--text"));
    for (const d of dots) { const c = new THREE.Color(color(d.userData.f.quadrant)); d.material.color.copy(c); }
    draw();
  };

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 7; controls.maxDistance = 45;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = !reduced(); controls.autoRotateSpeed = 0.6;
  controls.update();
  const spinBtn = box.querySelector("#map3d-spin");
  const setSpin = on => { controls.autoRotate = on; spinBtn.setAttribute("aria-pressed", on); spinBtn.textContent = on ? "pause turning" : "turn slowly"; wake(); };
  setSpin(controls.autoRotate);
  spinBtn.onclick = () => setSpin(!controls.autoRotate);
  controls.addEventListener("start", () => { if (controls.autoRotate) setSpin(false); });
  box.querySelector("#map3d-reset").onclick = () => { camera.position.copy(home); controls.target.copy(target); controls.update(); wake(); };

  // keyboard: arrows turn around the target, + and - zoom
  canvas.addEventListener("keydown", e => {
    const off = camera.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    const step = 0.12;
    if (e.key === "ArrowLeft") sph.theta -= step;
    else if (e.key === "ArrowRight") sph.theta += step;
    else if (e.key === "ArrowUp") sph.phi = Math.max(0.15, sph.phi - step);
    else if (e.key === "ArrowDown") sph.phi = Math.min(controls.maxPolarAngle, sph.phi + step);
    else if (e.key === "+" || e.key === "=") sph.radius = Math.max(controls.minDistance, sph.radius * 0.9);
    else if (e.key === "-" || e.key === "_") sph.radius = Math.min(controls.maxDistance, sph.radius * 1.1);
    else return;
    e.preventDefault();
    if (controls.autoRotate) setSpin(false);
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    controls.update(); wake();
  });

  // hover and click
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hover = null, downAt = null;
  const pick = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(dots)[0]?.object || null;
  };
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const hit = pick(e);
    if (hit !== hover) { hover = hit; canvas.style.cursor = hit ? "pointer" : ""; wake(); }
    if (hit) {
      const f = hit.userData.f;
      tip.hidden = false;
      tip.textContent = `${f.label}: momentum ${Math.round(f.momentum)}, crowding ${Math.round(f.crowding)}, whitespace ${Math.round(f.whitespace)}`;
      tip.style.left = `${Math.min(e.clientX + 14, innerWidth - 300)}px`; tip.style.top = `${e.clientY + 14}px`;
    } else tip.hidden = true;
  });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; hover = null; wake(); });
  canvas.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const hit = pick(e);
    if (hit) onSelect(hit.userData.f.id);
  });

  let sel = null;
  const select = id => {
    sel = dots.find(d => d.userData.f.id === id) || null;
    for (const d of dots) { d.scale.setScalar(d === sel ? 1.5 : 1); d.userData.label.classList.toggle("sel", d === sel); }
    ring.visible = !!sel;
    if (sel) ring.position.copy(sel.position);
    wake();
  };

  // labels follow their points; distant ones fade, ones behind the camera hide
  const v = new THREE.Vector3();
  const place = (span, p, w, h) => {
    v.copy(p).project(camera);
    if (v.z > 1) { span.style.display = "none"; return; }
    span.style.display = "";
    span.style.transform = `translate(${((v.x + 1) / 2 * w + 9).toFixed(1)}px, ${((1 - v.y) / 2 * h - 9).toFixed(1)}px)`;
    return v.z;
  };
  const updateLabels = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const depths = dots.map(d => camera.position.distanceTo(d.position));
    const mid = [...depths].sort((a, b) => a - b)[Math.floor(depths.length * 0.6)];
    // nearest first; a label that would overlap one already placed is hidden, unless selected or hovered
    const taken = [];
    const order = dots.map((d, i) => i).sort((a, b) => (dots[b] === sel || dots[b] === hover) - (dots[a] === sel || dots[a] === hover) || depths[a] - depths[b]);
    for (const i of order) {
      const d = dots[i], span = d.userData.label, keep = d === sel || d === hover;
      if (place(span, d.position, w, h) === undefined) continue;
      const x = (v.x + 1) / 2 * w + 9, y = (1 - v.y) / 2 * h - 9;
      const bw = (span._w ||= span.offsetWidth || 7 * d.userData.f.label.length), bx = [x, y, bw, 15];
      const clash = taken.some(t => bx[0] < t[0] + t[2] && t[0] < bx[0] + bx[2] && bx[1] < t[1] + t[3] && t[1] < bx[1] + bx[3]);
      span.style.visibility = clash && !keep ? "hidden" : "";
      if (!clash || keep) taken.push(bx);
      span.classList.toggle("far", depths[i] > mid && !keep);
    }
    for (const a of axisLabels) place(a.s, a.p, w, h);
    if (sel) ring.lookAt(camera.position);
  };

  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < 560 ? 50 : 38;
    camera.updateProjectionMatrix(); draw();
  };
  new ResizeObserver(resize).observe(box);

  // render only while something moves, so an idle map costs nothing
  function draw() { renderer.render(scene, camera); updateLabels(); }
  function frame() {
    const moved = controls.update();
    draw();
    idle = moved || controls.autoRotate ? 0 : idle + 1;
    if (idle > 30) { running = false; renderer.setAnimationLoop(null); }
  }
  function wake() {
    if (paused || running) { if (!paused) idle = 0; return; }
    running = true; idle = 0; renderer.setAnimationLoop(frame);
  }
  controls.addEventListener("change", wake);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) api.pause(); else if (box.offsetParent) api.resume();
  });

  const api = {
    select, recolor,
    pause() { paused = true; running = false; renderer.setAnimationLoop(null); },
    resume() { paused = false; resize(); wake(); },
  };
  recolor();
  resize();
  if (selected) select(selected);
  wake();
  return api;
}
