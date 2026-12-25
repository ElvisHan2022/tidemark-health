// The keyword constellation: which ideas in AI healthcare research share papers.
// Data: data/keyword_terms.csv, keyword_links.csv, keyword_papers.csv, made by paper-atlas's
// keyword_map.py. Nothing about the map is drawn by hand: this file only lays it out.
import TOKENS from "./tokens.js";

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const fmt = n => Math.round(n).toLocaleString("en-US");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const phone = () => innerWidth <= 760;
const isDay = () => document.documentElement.dataset.theme === "light";
const palette = () => TOKENS.constellation[isDay() ? "day" : "night"];
const groupColor = g => palette().groups[g - 1] || palette().other;

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  const head = rows.shift();
  return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

// ---------- layout: a small deterministic force simulation, so the same data gives the same sky ----------

function layout(terms, links, groups, aspect, charWidth) {
  const HOLE = 2.4;   // the middle of each group is kept free for its emblem, and a band under it for its name
  for (const g of groups) g.r = Math.sqrt(g.terms.length * 1.5 + HOLE * HOLE) + 0.7;
  const area = groups.reduce((s, g) => s + 4 * g.r * g.r, 0) * 1.12, W = Math.sqrt(area * aspect), H = area / W;
  // groups first: they never overlap, and linked ones sit closer
  const between = new Map(), key = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (const l of links) if (l.A.group !== l.B.group) { const k = key(l.A.group, l.B.group); between.set(k, (between.get(k) || 0) + l.strength); }
  const most = Math.max(1, ...between.values());
  groups.forEach((g, i) => { const t = i * 2.39996 + 0.6, r = Math.sqrt((i + 0.2) / groups.length) * 0.45; g.x = Math.cos(t) * r * W; g.y = Math.sin(t) * r * H; });
  for (let it = 0; it < 900; it++) {
    const cool = 1 - it / 900;
    groups.forEach((a, i) => groups.slice(i + 1).forEach(b => {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, want = a.r + b.r + 0.4;
      const f = (d < want ? (d - want) * 0.3 : (d - want) * 0.02 * cool * ((between.get(key(a.id, b.id)) || 0) / most)) / d;
      const wa = b.r / (a.r + b.r);
      a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * (1 - wa); b.y -= dy * f * (1 - wa);
    }));
    for (const g of groups) { const mx = Math.max(0, W / 2 - g.r), my = Math.max(0, H / 2 - g.r); g.x += (Math.max(-mx, Math.min(mx, g.x)) - g.x) * 0.5; g.y += (Math.max(-my, Math.min(my, g.y)) - g.y) * 0.5; }
  }
  // then the keywords, in rings around the middle of their own group
  for (const g of groups) g.terms.forEach((t, i) => {
    const a = i * 2.39996 + g.id, r = HOLE + (g.r - HOLE) * Math.sqrt((i + 1) / g.terms.length);
    t.x = g.x + Math.cos(a) * r; t.y = g.y + Math.sin(a) * r;
  });
  for (let it = 0; it < 500; it++) {
    const cool = 1 - it / 500;
    for (const l of links) {
      const same = l.A.group === l.B.group, dx = l.B.x - l.A.x, dy = l.B.y - l.A.y, d = Math.hypot(dx, dy) || 0.01, f = (d - 2.4) / d * (same ? 0.012 : 0.0007) * cool;
      l.A.x += dx * f; l.A.y += dy * f; l.B.x -= dx * f; l.B.y -= dy * f;
    }
    for (let i = 0; i < terms.length; i++) for (let j = i + 1; j < terms.length; j++) {
      const a = terms[i], b = terms[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.5, d2 = dx * dx + dy * dy || 0.01;
      if (d2 > 6.5) continue;
      const d = Math.sqrt(d2), f = (2.55 - d) / d * 0.16;
      a.x -= dx * f; a.y -= dy * f * 0.67; b.x += dx * f; b.y += dy * f * 0.67;
    }
    for (const t of terms) {
      const g = t.G, dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy) || 0.01;
      const f = d < HOLE ? (HOLE - d) / d * 0.5 : d > g.r ? (g.r - d) / d * 0.25 : 0;
      t.x += dx * f; t.y += dy * f;
      const nx = t.x - g.x, ny = t.y - (g.y - 2.15);
      if (Math.abs(nx) < g.name.length * charWidth / 2 + 0.5 && Math.abs(ny) < 1.05) t.y += (ny > 0 ? 1.05 : -1.05) - ny;
    }
  }
  terms.forEach((t, i) => { t.z = Math.sin(i * 12.9898) * 1.5; });
  const xs = terms.map(t => t.x), ys = terms.map(t => t.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (const n of [...terms, ...groups]) { n.x -= (x0 + x1) / 2; n.y -= (y0 + y1) / 2; }
  return { w: x1 - x0, h: y1 - y0 };
}

// ---------- emblems: each group is a small cloud of points in a shape that hints at its subject ----------

const SHAPES = {
  scan(n, R) { // imaging: stacked slices
    return each(n, (i, u, v) => { const k = i % 7 - 3, r = Math.sqrt(1 - (k / 3.7) ** 2) * (0.75 + 0.25 * Math.sqrt(u)); return [r * cos(v), k * 0.27, r * sin(v)]; }, R);
  },
  helix(n, R) { // genes: a double helix with rungs
    return each(n, (i, u, v) => { const y = u * 2 - 1, a = y * 5.2 + (i % 2) * Math.PI, k = i % 5 === 0 ? v * 2 - 1 : 1; return [cos1(a) * 0.45 * k, y * 1.15, sin1(a) * 0.45 * k]; }, R);
  },
  spiral(n, R) { // language: a spiral galaxy
    return each(n, (i, u, v) => { const r = Math.pow(u, 0.7), a = r * 6 + (i % 2) * Math.PI + (v - 0.5) * 0.7; return [r * cos1(a) * 1.1, (v - 0.5) * 0.18, r * sin1(a) * 1.1]; }, R, 0.95);
  },
  wave(n, R) { // brain signals: a sphere crossed by waves
    return each(n, (i, u, v) => { const y = Math.round((u * 2 - 1) * 8) / 8, r = Math.sqrt(1 - y * y); return [r * cos(v), y + 0.07 * sin1(v * 44), r * sin(v)]; }, R);
  },
  pulse(n, R) { // heart and body: a ring with a heartbeat in it
    return each(n, (i, u, v) => { const beat = Math.exp(-(((v - 0.25) * 28) ** 2)) * 0.8 - Math.exp(-(((v - 0.29) * 34) ** 2)) * 0.5; const tube = 0.06; return [cos(v) * (1 + tube * cos(u)), beat + tube * sin(u), sin(v) * (1 + tube * cos(u))]; }, R, 0.35);
  },
  orbit(n, R) { // rules and systems: a core with rings
    return each(n, (i, u, v) => { if (i % 3 === 0) { const y = u * 2 - 1, r = Math.sqrt(1 - y * y) * 0.5; return [r * cos(v), y * 0.5, r * sin(v)]; } const r = 0.8 + 0.3 * Math.round(u * 2) / 2; return [r * cos(v), 0.25 * r * cos(v), r * sin(v)]; }, R, 0.5);
  },
  scales(n, R) { // ethics: a balance
    return each(n, (i, u, v) => {
      const k = i % 8; if (k === 0) return [0, u * 1.9 - 1, 0]; if (k === 1) return [u * 2 - 1, 0.9, 0];
      const s = k % 2 ? 1 : -1; if (k < 4) { const c = Math.floor(v * 4) / 4; return [s + 0.42 * cos(c) * u, 0.9 - 0.95 * u, 0.42 * sin(c) * u]; }
      const r = Math.sqrt(u); return [s + 0.44 * r * cos(v), -0.05 - 0.26 * Math.sqrt(1 - r * r), 0.44 * r * sin(v)];
    }, R, 0.25);
  },
  knot(n, R) { // surgery: a suture knot
    return each(n, (i, u, v) => { const a = u * 2 * Math.PI, r = 0.62 + 0.27 * cos1(3 * a), t = 0.09; return [r * cos1(2 * a) + t * cos(v), r * sin1(2 * a) + t * sin(v), 0.4 * sin1(3 * a)]; }, R, 0.1);
  },
  cell(n, R) { // cancer and cells: a lumpy cluster
    return each(n, (i, u, v) => { const c = i % 6, a = c * 2.4, y = u * 2 - 1, r = Math.sqrt(1 - y * y) * 0.48; const o = c ? [cos1(a) * 0.55, sin1(c * 1.7) * 0.45, sin1(a) * 0.55] : [0, 0, 0]; return [o[0] + r * cos(v), o[1] + y * 0.48, o[2] + r * sin(v)]; }, R);
  },
};
const cos1 = Math.cos, sin1 = Math.sin, cos = v => Math.cos(v * 2 * Math.PI), sin = v => Math.sin(v * 2 * Math.PI);
function each(n, f, R, tilt = 0.45) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = (i * 0.7548776662466927) % 1, v = (i * 0.5698402909980532) % 1, [x, y, z] = f(i, u, v);
    out.set([x * R, y * R, z * R], i * 3);
  }
  out.tilt = tilt;
  return out;
}
// Which emblem suits which group name; anything unmatched gets the ringed core.
const EMBLEM = [[/imag|scan|radiol/i, "scan"], [/gene|omic/i, "helix"], [/language|chat/i, "spiral"], [/brain|mind/i, "wave"], [/heart|metabol/i, "pulse"], [/ethic|trust|policy/i, "scales"], [/surg/i, "knot"], [/drug|cancer|tumou?r/i, "cell"]];
const emblemOf = name => (EMBLEM.find(([re]) => re.test(name)) || [0, "orbit"])[1];

// ---------- graph helpers ----------

/** The chain of strongest links between two keywords (Dijkstra; a stronger link is a shorter step). */
function pathBetween(terms, from, to) {
  const dist = new Map([[from, 0]]), via = new Map(), open = new Set([from]), done = new Set();
  while (open.size) {
    let t = null; for (const o of open) if (!t || dist.get(o) < dist.get(t)) t = o;
    open.delete(t); done.add(t);
    if (t === to) break;
    for (const l of t.links) {
      const o = l.A === t ? l.B : l.A, d = dist.get(t) + 1 / l.strength;
      if (!done.has(o) && d < (dist.get(o) ?? Infinity)) { dist.set(o, d); via.set(o, l); open.add(o); }
    }
  }
  if (!via.has(to)) return null;
  const steps = []; let t = to;
  while (t !== from) { const l = via.get(t); steps.unshift(l); t = l.A === t ? l.B : l.A; }
  return steps;
}

// ---------- start ----------

const state = { sel: null, hover: null, path: null, connect: null, year: 0, playing: false };
let strongest = 1, terms, links, groups, years, span, tide, meta, papers = null, sky = null;

async function load() {
  const get = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.text(); });
  const [t, l, m] = await Promise.all([get("keyword_terms.csv").then(parseCSV), get("keyword_links.csv").then(parseCSV), get("meta.json").then(JSON.parse)]);
  meta = m.constellation;
  span = meta.years; years = Array.from({ length: span[1] - span[0] + 1 }, (_, i) => span[0] + i);
  tide = meta.papers_by_year;
  terms = t.map(r => ({ ...r, group: +r.group, papers: +r.papers, papers_start: +r.papers_start, growth: +r.growth || null, excess: +r.excess || null, by: r.by_year.split(" ").map(Number), links: [] }));
  const byId = new Map(terms.map(x => [x.id, x]));
  links = l.map(r => ({ ...r, A: byId.get(r.a), B: byId.get(r.b), shared: +r.shared, lift: +r.lift, strength: +r.strength, by: r.by_year.split(" ").map(Number) }));
  for (const k of links) { k.A.links.push(k); k.B.links.push(k); }
  for (const x of terms) x.links.sort((p, q) => q.strength - p.strength);
  strongest = Math.max(...links.map(k => k.strength));
  const g = new Map();
  for (const x of terms) { if (!g.has(x.group)) g.set(x.group, { id: x.group, name: x.group_label, terms: [] }); g.get(x.group).terms.push(x); }
  groups = [...g.values()].sort((a, b) => a.id - b.id);
  for (const q of groups) for (const x of q.terms) x.G = q;
  state.year = years.length - 1;
  get("keyword_papers.csv").then(parseCSV).then(rows => {
    papers = new Map(); for (const r of rows) { const k = `${r.a}|${r.b}`; papers.has(k) ? papers.get(k).push(r) : papers.set(k, [r]); }
    if (state.sel || state.path) renderPanel(true);
  }).catch(() => {});
}

const other = (l, t) => l.A === t ? l.B : l.A;
const at = (by, y) => { const i = Math.floor(y), f = y - i; return by[i] + ((by[i + 1] ?? by[i]) - by[i]) * f; };

// ---------- panel ----------

function spark(t) {
  const share = t.by.map((n, i) => n / tide[years[i]]), max = Math.max(...share), w = 280, h = 58;
  const x = i => i / (years.length - 1) * w, y = v => h - v / max * (h - 6);
  const c = groupColor(t.group), pts = share.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const pct = v => `${(v * 100).toFixed(v < 0.01 ? 2 : 1)}%`;
  return `<svg viewBox="0 0 ${w} ${h + 16}" role="img" aria-label="Share of AI healthcare papers using this keyword: ${pct(share[0])} in ${years[0]}, ${pct(share.at(-1))} in ${years.at(-1)}">
    <polygon points="0,${h} ${pts} ${w},${h}" fill="${c}" opacity=".16"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>
    <text x="0" y="${h + 14}">${years[0]}</text><text x="${w}" y="${h + 14}" text-anchor="end">${pct(share.at(-1))} of AI papers in ${years.at(-1)}</text></svg>`;
}

function bar(l) { const b = el("span", { className: "bar", ariaHidden: "true" }, el("i")); b.firstChild.style.width = `${Math.min(100, l.strength / strongest * 100)}%`; return b; }

function evidence(l, from) {
  const d = el("details");
  const to = from ? other(l, from) : null;
  const s = el("summary", {}, el("span", { textContent: to ? to.label : `${l.A.label} and ${l.B.label}` }), bar(l));
  const [a, b] = meta.window;
  d.append(s, el("p", { textContent: `${fmt(l.shared)} papers from ${a} to ${b} use both, ${l.lift.toFixed(1)} times what chance would give.` }));
  const rows = papers?.get(`${l.a}|${l.b}`) || [];
  for (const r of rows) d.append(el("p", {}, el("a", { href: `https://openalex.org/${r.paper}`, target: "_blank", rel: "noopener", textContent: r.title }), ` ${r.year}`));
  if (to) d.append(el("button", { type: "button", textContent: `Go to ${to.label}`, onclick: () => select(to) }));
  return d;
}

function renderPanel(keepFocus) {
  const p = $("#panel"), t = state.sel;
  const openLinks = keepFocus ? [...p.querySelectorAll("details")].map(d => d.open) : [];
  p.replaceChildren();
  p.hidden = !(t || state.path);
  document.body.classList.toggle("with-panel", !p.hidden);
  if (p.hidden) return;
  p.append(el("button", { type: "button", className: "close", ariaLabel: "Close", textContent: "×", onclick: clear }));
  if (state.path) {
    const { from, to, steps } = state.path;
    p.append(el("h2", { textContent: `${from.label} to ${to.label}` }));
    p.append(el("p", { className: "grp", textContent: steps.length === 1 ? "Directly linked." : `${steps.length} steps, along the strongest links. Open a step for the papers behind it.` }));
    let cur = from;
    for (const l of steps) {
      const here = cur; p.append(el("button", { type: "button", className: "step", textContent: here.label, onclick: () => select(here) }));
      const d = evidence(l); d.querySelector("summary").firstChild.textContent = `${fmt(l.shared)} shared papers`; p.append(d); cur = other(l, cur);
    }
    p.append(el("button", { type: "button", className: "step", textContent: to.label, onclick: () => select(to) }));
    p.append(el("p", { className: "acts" }, el("button", { type: "button", textContent: "Try another", onclick: surprise })));
  } else {
    const [s, e] = meta.growth_window, dot = el("i"); dot.style.background = groupColor(t.group);
    p.append(el("h2", { textContent: t.label }), el("p", { className: "grp" }, dot, t.G.name));
    p.append(el("p", { className: "num", textContent: `${fmt(t.papers)} AI papers in ${e}` }));
    const say = t.rising === "new" ? `Too new to compare: ${fmt(t.papers_start)} papers in ${s}`
      : `${t.excess >= 1.05 ? `Grew ${t.excess.toFixed(1)} times as fast as AI in medicine` : t.excess <= 0.95 ? `Grew slower than AI in medicine (${t.excess.toFixed(1)} of its pace)` : "Kept pace with AI in medicine"} since ${s}`;
    p.append(el("p", { className: t.rising ? "num gold" : "num", textContent: say }));
    p.insertAdjacentHTML("beforeend", spark(t));
    p.append(el("h3", { textContent: "Strongest links" }));
    for (const l of t.links.slice(0, 8)) p.append(evidence(l, t));
    p.append(el("p", { className: "acts" },
      el("button", { type: "button", textContent: "Connect to another", onclick: () => { state.connect = t; hint(`Pick a second keyword to connect with ${t.label}`); if (phone()) { p.hidden = true; } } }),
      el("a", { href: `atlas.html?q=${encodeURIComponent(`"${t.label}"`)}#explore`, textContent: "Count it live" })));
  }
  if (keepFocus) p.querySelectorAll("details").forEach((d, i) => { d.open = !!openLinks[i]; });
  else p.scrollTop = 0;
}

function hint(text) { const h = $("#hint"); h.hidden = !text; h.textContent = text || ""; }

// ---------- selection ----------

function setHash(h) { history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search); }

function select(t, { fly = true } = {}) {
  if (state.connect && t !== state.connect) return connect(state.connect, t);
  Object.assign(state, { sel: t, path: null, connect: null, hover: null }); hint("");
  setHash(t.id); renderPanel(); sky?.refresh(); if (fly) sky?.focus([t, ...t.links.map(l => other(l, t))]);
}
function connect(from, to) {
  const steps = pathBetween(terms, from, to);
  state.connect = null; hint("");
  if (!steps) { hint(`No chain of links joins ${from.label} and ${to.label}`); setTimeout(() => hint(""), 4000); return; }
  Object.assign(state, { sel: null, hover: null, path: { from, to, steps, set: new Set(steps), terms: new Set(steps.flatMap(l => [l.A, l.B])) } });
  setHash(`${from.id}~${to.id}`); renderPanel(); sky?.refresh(); sky?.focus([...state.path.terms]);
}
function clear() {
  Object.assign(state, { sel: null, path: null, connect: null, hover: null }); hint(""); setHash("");
  renderPanel(); sky?.refresh(); sky?.home();
}
/** Two well-known keywords from different groups, three to five steps apart. */
function surprise() {
  setYear(years.length - 1); stop();
  const big = terms.filter(t => t.links.length > 1).sort((a, b) => b.papers - a.papers).slice(0, 90);
  for (let i = 0; i < 200; i++) {
    const a = big[Math.floor(Math.random() * big.length)], b = big[Math.floor(Math.random() * big.length)];
    if (a.group === b.group) continue;
    const s = pathBetween(terms, a, b);
    if (s && s.length >= 3 && s.length <= 5) return connect(a, b);
  }
}
function fromHash() {
  const [a, b] = decodeURIComponent(location.hash.slice(1)).split("~").map(id => terms.find(t => t.id === id));
  if (a && b) connect(a, b); else if (a) select(a);
}

// ---------- years ----------

let timer = 0;
function setYear(i) {
  state.year = i; const y = years[Math.round(i)];
  $("#year").value = y; $("#year-say").textContent = `${y} · ${fmt(tide[y])} papers`;
  sky?.refresh();
}
function stop() { state.playing = false; cancelAnimationFrame(timer); $("#play").textContent = "▶"; $("#play").ariaLabel = "Play the years"; }
function play() {
  if (state.playing) return stop();
  if (state.sel || state.path) clear();
  state.playing = true; $("#play").textContent = "❚❚"; $("#play").ariaLabel = "Pause";
  const from = state.year >= years.length - 1 ? 0 : state.year, began = performance.now();
  const step = now => {
    if (!state.playing) return;
    const v = Math.min(years.length - 1, from + (now - began) / 1100);
    setYear(reduced.matches ? Math.floor(v) : v);
    if (v >= years.length - 1) return stop();
    timer = requestAnimationFrame(step);
  };
  timer = requestAnimationFrame(step);
}

// ---------- search and list ----------

function wireSearch() {
  const q = $("#q"), box = $("#hits"); let hits = [], cur = -1;
  const show = () => {
    const s = q.value.trim().toLowerCase();
    hits = !s ? [] : terms.filter(t => t.label.toLowerCase().includes(s) || t.id.replaceAll("-", " ").includes(s))
      .sort((a, b) => b.label.toLowerCase().startsWith(s) - a.label.toLowerCase().startsWith(s) || b.papers - a.papers).slice(0, 8);
    cur = hits.length ? 0 : -1;
    box.replaceChildren(...hits.map((t, i) => { const li = el("li", { id: `hit-${i}`, role: "option" }, t.label, el("span", { textContent: fmt(t.papers) })); li.onpointerdown = e => { e.preventDefault(); choose(t); }; return li; }));
    if (s && !hits.length) {
      const li = el("li", { className: "none" }, el("a", { href: `atlas.html?q=${encodeURIComponent(q.value.trim())}#explore`, textContent: "Not on the map. Count it live" }));
      li.onpointerdown = e => e.stopPropagation(); box.append(li);
    }
    box.hidden = !s; q.setAttribute("aria-expanded", !box.hidden); mark();
  };
  const mark = () => { [...box.children].forEach((li, i) => li.setAttribute("aria-selected", i === cur)); cur >= 0 ? q.setAttribute("aria-activedescendant", `hit-${cur}`) : q.removeAttribute("aria-activedescendant"); };
  const choose = t => { q.value = ""; show(); q.blur(); select(t); };
  q.oninput = show; q.onfocus = show;
  q.onblur = () => setTimeout(() => { box.hidden = true; q.setAttribute("aria-expanded", false); }, 150);
  q.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) { cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; mark(); } }
    else if (e.key === "Escape") { q.value = ""; show(); }
  };
  $("#find").onsubmit = e => { e.preventDefault(); if (hits[cur]) choose(hits[cur]); };
}
function wireList() {
  const dlg = $("#list"), body = $("#list-body");
  $("#list-open").onclick = () => {
    body.replaceChildren(...groups.flatMap(g => {
      const dot = el("i"); dot.style.background = groupColor(g.id);
      return [el("h3", {}, dot, g.name), el("ul", {}, ...g.terms.map(t => el("li", {}, el("button", { type: "button", textContent: t.label, onclick: () => { dlg.close(); select(t); $("#panel .close")?.focus(); } }), el("span", { textContent: fmt(t.papers) }))))];
    }));
    dlg.showModal();
  };
  dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
}
function wireTheme() {
  const b = $("#theme-toggle"), say = () => { b.textContent = isDay() ? "Night" : "Day"; };
  b.onclick = () => { const t = isDay() ? "dark" : "light"; document.documentElement.dataset.theme = t; try { localStorage.setItem("theme", t); } catch (e) {} say(); sky?.recolor(); if (state.sel || state.path) renderPanel(true); };
  say();
}

async function main() {
  try { await load(); } catch (e) { console.error(e); $("#scene").append(el("p", { className: "s-fail", textContent: "The keyword data did not load. Try again in a moment." })); return; }
  const y = $("#year"); y.min = span[0]; y.max = span[1]; setYear(years.length - 1);
  y.oninput = () => { stop(); setYear(y.value - span[0]); };
  $("#play").onclick = play; $("#surprise").onclick = surprise;
  $("#source").innerHTML = `${fmt(meta.papers)} AI papers in health, OpenAlex snapshot of ${meta.snapshot}. Keywords are OpenAlex's own. <a href="atlas.html#constellation-method">Method</a>, <a href="data/keyword_terms.csv">data</a>.`;
  if (phone()) $("#q").placeholder = "Search";
  wireSearch(); wireList(); wireTheme();
  addEventListener("keydown", e => { if (e.key === "Escape" && !$("#list").open && document.activeElement !== $("#q")) clear(); });
  addEventListener("hashchange", fromHash);
  try {
    const { mount } = await import("./constellation-sky.js");
    sky = mount($("#scene"), $("#labels"), { terms, links, groups, state, layout, SHAPES, emblemOf, palette, groupColor, isDay, at, other, reduced, phone, select, clear, linkMin: meta.link_min_per_year });
  } catch (e) { // no WebGL, or three.js did not load: the list carries the same content
    console.error(e); document.body.classList.add("no-sky");
    $("#scene").append(el("p", { className: "s-fail", textContent: "The 3D sky can't run here. Open List for every keyword and its links." }));
  }
  fromHash();
}
main();
