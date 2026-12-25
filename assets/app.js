// Tidemark: reads the CSV/JSON files in data/ and draws every chart from them.
// No build step and no libraries here; the 3D map (map3d.js) loads three.js only when shown.

const $ = (s, root = document) => root.querySelector(s);
const SVGNS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, ...kids) {
  const svg = ["svg", "g", "path", "line", "circle", "rect", "text", "polyline", "title"].includes(tag);
  const node = svg ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}

// ---------- data ----------

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const num = v => (v === "" || v == null ? null : Number(v));

async function load() {
  const get = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.text(); });
  const [meta, terms, fields, growth, shapes, history, yearly, backtest] = await Promise.all([
    get("meta.json").then(JSON.parse), get("backtest_terms.json").then(JSON.parse),
    ...["fields", "growth", "shapes", "shape_history", "yearly_counts", "backtest"].map(f => get(`${f}.csv`).then(parseCSV)),
  ]);
  // yearly series by "level|id|kind" -> [{year, count, partial}]
  const series = {}, termLabels = {};
  for (const r of yearly) {
    const k = `${r.level}|${r.id}|${r.kind}`;
    (series[k] ||= []).push({ year: +r.year, count: +r.count, partial: r.partial_year === "True", query: r.query });
    if (r.level === "term") termLabels[r.id] = r.label;
  }
  for (const s of Object.values(series)) s.sort((a, b) => a.year - b.year);
  // Files added later are optional, so an older export still loads.
  const opt = f => get(f).then(parseCSV).catch(() => []);
  const checks = await get("absorption_checks.json").then(JSON.parse).catch(() => ({ checks: [] }));
  const [topics, termLog] = await Promise.all([opt("topics.csv"), opt("term_log.csv")]);
  for (const t of topics) for (const k of ["n_start", "n_end", "growth", "excess", "ai_start", "ai_end", "ai_growth", "ai_excess", "ai_share_end", "momentum", "crowding", "whitespace"]) t[k] = num(t[k]);
  for (const f of fields) for (const k of ["momentum", "crowding", "whitespace", "evidence_maturity", "growth", "ai_growth", "arxiv_growth", "ai_share_2025", "rct_index", "opportunity"]) f[k] = num(f[k]);
  return { meta, terms, fields, growth, shapes, history, series, backtest, termLabels, topics, termLog, checks };
}

// ---------- formatting ----------

const fmtX = v => (v == null ? "–" : `×${v >= 100 ? Math.round(v).toLocaleString() : v >= 10 ? v.toFixed(0) : v.toFixed(v >= 1.95 ? 1 : 2)}`);
const fmtPct = (v, d = 0) => (v == null ? "–" : `${(v * 100).toFixed(d)}%`);
const fmtN = v => (v == null ? "–" : Math.round(v).toLocaleString());
const fmtR = v => (v == null ? "–" : Math.round(v).toString());

const REGIONS = [
  // bcg: the same quadrant in the growth-share ("cash cow") matrix, with momentum as growth
  // and crowding (AI papers) as share; `role` is the one line a reader needs
  { key: "Blooming", name: "Blooming", bcg: "Question mark", v: "--q-bloom", say: "growing fast, little AI work yet", role: "growing fast with little AI yet: the open bet" },
  { key: "Hot and contested", name: "Hot and contested", bcg: "Star", v: "--q-hot", say: "growing fast, already crowded with AI work", role: "growing fast and already full of AI work" },
  { key: "Crowded, decelerating", name: "Crowded, decelerating", bcg: "Cash cow", v: "--q-crowd", say: "crowded with AI work, growing more slowly than the rest", role: "lots of AI work, growth slowing: mature" },
  { key: "Dormant whitespace (ML gap)", name: "Dormant whitespace", bcg: "Dog", v: "--q-dorm", say: "slow, little AI work, a big field per AI paper", role: "slow, little AI yet: a gap, or a field where AI is hard to use" },
  { key: "Quiet niche", name: "Quiet niche", bcg: "Dog", v: "--q-quiet", say: "slow and uncrowded", role: "slow and uncrowded" },
];
const region = q => REGIONS.find(r => r.key === q) || REGIONS[4];
const cssVar = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

const SHAPE_SAY = {
  "emerging": "too new to have a shape yet",
  "s-curve": "rose fast and is still near its peak share",
  "steady": "near its peak share, grew at an even pace",
  "absorbed": "its share fell while papers stayed high: the word fades as the practice spreads",
  "burst-plateau": "jumped, fell back, and settled above where it started",
  "fad": "rose, then fell and is still falling",
  "too few": "too few papers to read a shape",
};

// ---------- small line chart ----------

function lineChart({ lines, w = 640, h = 220, pad = [14, 44, 24, 40], yfmt = fmtN, xticks, yticks = 4, mini = false, label }) {
  const [pt, pr, pb, pl] = mini ? [6, 6, 6, 6] : pad;
  const all = lines.flatMap(l => l.points);
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys) || 1;
  const X = x => pl + (x - x0) / (x1 - x0 || 1) * (w - pl - pr);
  const Y = y => h - pb - y / y1 * (h - pt - pb);
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": label });
  if (!mini) {
    for (let i = 0; i <= yticks; i++) {
      const v = y1 * i / yticks;
      svg.append(el("line", { x1: pl, x2: w - pr, y1: Y(v), y2: Y(v), class: i ? "grid" : "ax" }));
      svg.append(el("text", { x: pl - 6, y: Y(v) + 4, "text-anchor": "end", text: yfmt(v) }));
    }
    for (const t of xticks || [x0, Math.round((x0 + x1) / 2), x1]) svg.append(el("text", { x: X(t), y: h - 6, "text-anchor": "middle", text: t }));
  } else {
    svg.append(el("line", { x1: pl, x2: w - pr, y1: Y(0), y2: Y(0), class: "ax" }));
  }
  for (const l of lines) {
    const full = l.points.filter(p => !p[2]), part = l.points.filter((p, i, a) => p[2] || (a[i + 1] && a[i + 1][2]));
    const d = pts => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
    if (l.area && full.length) svg.append(el("path", { class: "area", d: `${d(full)}L${X(full.at(-1)[0])},${Y(0)}L${X(full[0][0])},${Y(0)}Z` }));
    svg.append(el("path", { class: `line ${l.cls || ""}`, d: d(full) }));
    if (part.length > 1) svg.append(el("path", { class: `line partial ${l.cls || ""}`, d: d(part) }));
    if (l.end && !mini) {
      const p = full.at(-1);
      svg.append(el("text", { x: X(p[0]) + 6, y: Y(p[1]) + 4, class: "endlabel", text: l.end }));
    }
  }
  return svg;
}

// ---------- tabs and theme ----------

function setupTheme() {
  const btn = $("#theme-toggle");
  const eff = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const paint = () => { btn.textContent = eff() === "dark" ? "Light mode" : "Dark mode"; };
  btn.addEventListener("click", () => {
    const next = eff() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    paint(); document.dispatchEvent(new Event("themechange"));
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paint(); document.dispatchEvent(new Event("themechange")); });
  paint();
}

function setupTabs() {
  const show = () => {
    const h = location.hash.slice(1);
    const target = h && document.getElementById(h);
    const tab = target ? (target.closest(".tab")?.id || "academia") : "academia";
    for (const s of document.querySelectorAll(".tab")) s.hidden = s.id !== tab;
    for (const a of document.querySelectorAll(".tabs a")) {
      if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    // A tab name (or no hash) opens the tab at the top, with the title and tabs in view;
    // a section id scrolls to that section.
    if (target && !target.classList.contains("tab")) target.scrollIntoView();
    else {
      scrollTo(0, 0);
      // The browser jumps to a tab's anchor again when loading finishes; undo that once.
      if (document.readyState !== "complete") addEventListener("load", () => requestAnimationFrame(() => scrollTo(0, 0)), { once: true });
    }
    document.dispatchEvent(new Event("tabchange"));
  };
  addEventListener("hashchange", show);
  show();
}

// ---------- Academia ----------

function drawTide(D) {
  const g = D.growth.find(r => r.id === "ai_medicine" && r.start === "2021" && r.end === "2025");
  const med = D.series["medicine|medicine|all"], ai = D.series["ai_medicine|ai_medicine|all"];
  const share = ai.map((p, i) => [p.year, p.count / med[i].count, p.partial]).filter(p => !p[2]);
  $("#tide-headline").textContent =
    `AI in medicine grew ${fmtX(+g.growth)} from 2021 to 2025, ${(+g.excess).toFixed(1)} times as fast as medicine (${fmtX(+g.baseline_growth)}).`;
  const s0 = share[0], s1 = share.at(-1);
  for (const n of document.querySelectorAll(".med-growth")) n.textContent = fmtX(+g.baseline_growth);
  $("#tide-chart").replaceChildren(lineChart({
    lines: [{ points: share, cls: "ai", area: true, end: fmtPct(s1[1], 1) }], yfmt: v => fmtPct(v, 1),
    xticks: [2010, 2013, 2016, 2019, 2022, 2025], label: `AI share of medical papers rose from ${fmtPct(s0[1], 1)} in ${s0[0]} to ${fmtPct(s1[1], 1)} in ${s1[0]}`,
  }));
}

function legend() {
  $("#legend").replaceChildren(...REGIONS.map(r => el("li", { title: r.say }, el("i", { style: `background:var(${r.v})` }), el("b", { text: r.bcg }), ` · ${r.name.toLowerCase()}`)));
}

function drawMap2D(D, state) {
  // Drawn at the container's real size so labels stay at a readable 11.5px on any screen.
  const box = $("#map2d");
  const w = Math.max(320, box.clientWidth || 760), narrow = w < 600;
  const h = Math.round(narrow ? w * 1.2 : w * 0.66), pad = narrow ? 34 : 52;
  const X = v => pad + v / 100 * (w - 2 * pad), Y = v => h - pad - v / 100 * (h - 2 * pad);
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "group", "aria-label": "Field map: crowding across, momentum up" });
  svg.append(
    el("rect", { x: X(0), y: Y(100), width: X(100) - X(0), height: Y(0) - Y(100), class: "frame" }),
    el("line", { x1: X(50), x2: X(50), y1: Y(0), y2: Y(100), class: "mid" }),
    el("line", { x1: X(0), x2: X(100), y1: Y(50), y2: Y(50), class: "mid" }),
    el("text", { x: X(1.5), y: Y(97.5), class: "qlabel", text: "Question marks" }),
    el("text", { x: X(98.5), y: Y(97.5), class: "qlabel", "text-anchor": "end", text: "Stars" }),
    el("text", { x: X(1.5), y: Y(1.5), class: "qlabel", text: "Dogs" }),
    el("text", { x: X(98.5), y: Y(1.5), class: "qlabel", "text-anchor": "end", text: "Cash cows" }),
    el("text", { x: w / 2, y: h - (narrow ? 8 : 14), "text-anchor": "middle", text: narrow ? "Crowding →" : "Crowding: rank of AI papers in 2025 →" }),
    el("text", { x: narrow ? 12 : 16, y: h / 2, "text-anchor": "middle", transform: `rotate(-90 ${narrow ? 12 : 16} ${h / 2})`, text: narrow ? "Momentum →" : "Momentum: rank of growth 2021–25 →" }),
  );
  const fields = [...D.fields].sort((a, b) => b.momentum - a.momentum);
  const boxes = fields.map(f => [X(f.crowding) - 8, Y(f.momentum) - 8, 16, 16]);   // dots, then labels
  const hits = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  for (const f of fields) {
    const cx = X(f.crowding), cy = Y(f.momentum), tw = 6.3 * f.label.length, th = 13;
    const right = [cx + 10, cy - th / 2], left = [cx - 10 - tw, cy - th / 2];
    const tries = [];
    for (const dy of narrow ? [0, -12, 12] : [0, -13, 13, -26, 26, -39, 39]) for (const [x, y] of f.crowding > 60 ? [left, right] : [right, left]) tries.push([x, y + dy]);
    const fits = ([x, y]) => x >= X(0) + 2 && x + tw <= X(100) - 2 && y >= Y(100) + 14 && y + th <= Y(0) - 14 && !boxes.some(b => hits([x, y, tw, th], b));
    const spot = tries.find(fits);       // no room: the dot stays unlabelled; its name shows on hover and select
    const [lx, ly] = spot || tries[0];
    if (spot) boxes.push([lx, ly, tw, th]);
    const near = Math.abs(ly + th / 2 - cy) < 2;
    const g = el("g", {
      class: "pt", tabindex: 0, role: "button", "data-id": f.id,
      "aria-label": `${f.label}: ${region(f.quadrant).name}, momentum ${fmtR(f.momentum)}, crowding ${fmtR(f.crowding)}`,
      onclick: () => state.select(f.id, false),
      onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.select(f.id, false); } },
    },
      el("title", { text: f.label }),
      !spot || near ? null : el("line", { class: "lead", x1: cx, y1: cy, x2: lx < cx ? lx + tw : lx, y2: ly + th / 2 }),
      el("circle", { cx, cy, r: 6.5, style: `fill:var(${region(f.quadrant).v})` }),
      spot ? el("text", { x: lx, y: ly + 10, text: f.label }) : null);
    svg.append(g);
  }
  box.replaceChildren(svg);
  for (const g of box.querySelectorAll(".pt")) g.classList.toggle("sel", g.dataset.id === state.id);
}

function hasWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
}

function setupMapViews(D, state) {
  const gl = hasWebGL();
  // 3D only (Elvis, 2026-12-17); the flat map stays as the fallback when WebGL is missing or fails
  let map3d = null, loading = null;
  const hint = $("#map-hint");
  const use = async view => {
    if (view === "3d" && !gl) view = "2d";
    $("#map2d").hidden = view !== "2d";
    if (view === "2d") drawMap2D(D, state);
    $("#map3d").hidden = view !== "3d";
    if (view === "3d") {
      hint.textContent = "Drag to turn, scroll to zoom. Arrow keys turn it when focused.";
      if (!map3d) {
        loading ||= import("./map3d.js").then(m => m.mount($("#map3d"), D.fields, {
          color: q => cssVar(region(q).v), onSelect: id => state.select(id, false), selected: state.id,
          axes: { x: "Crowding →", y: "Momentum", z: "Whitespace →" },
        })).catch(err => {
          console.error(err);
          $("#map3d").replaceChildren(el("p", { class: "map-fallback", text: "The 3D map could not load here. Showing the 2D map, which has the same data." }));
          setTimeout(() => { use("2d"); hint.textContent = "The 3D map could not load here. Showing the 2D map, which has the same data."; }, 0);
          return null;
        });
        map3d = await loading; state.map3d = map3d;
      } else map3d.resume();
    } else {
      hint.textContent = gl ? "" : "The 3D map needs WebGL, which this browser has turned off, so this is the flat version.";
      map3d?.pause();
    }
  };
  let lastW = 0;
  new ResizeObserver(() => { const w = $("#map2d").clientWidth; if (w && Math.abs(w - lastW) > 20) { lastW = w; drawMap2D(D, state); } }).observe($("#map2d"));
  use(gl ? "3d" : "2d");
  document.addEventListener("themechange", () => state.map3d?.recolor(q => cssVar(region(q).v)));
  document.addEventListener("tabchange", () => { if ($("#academia").hidden) state.map3d?.pause(); else if (!$("#map3d").hidden) state.map3d?.resume(); });
}

function fieldGrowth(D, id, kind) {
  return D.growth.find(r => r.level === "field" && r.id === id && r.kind === kind && r.start === "2021" && r.end === "2025");
}
const fieldShape = (D, id, kind) => D.shapes.find(r => r.level === "field" && r.id === id && r.kind === kind);

function excessText(g) {
  if (!g) return "–";
  if (g.note === "new") return "new since 2021";
  if (g.note) return `${g.note} papers`;
  return fmtX(+g.excess);
}

function drawDetail(D, f) {
  const box = $("#field-detail");
  const all = D.series[`field|${f.id}|all`] || [], ai = D.series[`field|${f.id}|ai`] || [];
  const ga = fieldGrowth(D, f.id, "all"), gi = fieldGrowth(D, f.id, "ai");
  const sa = fieldShape(D, f.id, "all"), si = fieldShape(D, f.id, "ai");
  const r = region(f.quadrant);
  const pts = s => s.map(p => [p.year, p.count, p.partial]);
  const stat = (v, s) => el("div", { class: "stat" }, el("b", { text: v }), el("span", { text: s }));
  const cap = t => t ? t[0].toUpperCase() + t.slice(1) + "." : "";
  const shapeLine = (s, what) => s ? el("p", {}, el("b", { text: `${what}: ${s.shape}. ` }), cap(SHAPE_SAY[s.shape]), s.path ? el("span", { class: "muted small", text: ` History: ${s.path.replaceAll(" -> ", " → ")}.` }) : null) : null;
  box.replaceChildren(
    el("div", { class: "fd-head" }, el("h3", { text: f.label }), el("span", { class: "tag" }, el("i", { class: "sw", style: `background:var(${r.v})` }), `${r.name}: ${r.say}`)),
    el("div", { class: "stats" },
      stat(fmtR(f.momentum), "momentum rank (of 100)"),
      stat(fmtR(f.crowding), "crowding rank"),
      stat(fmtR(f.whitespace), "whitespace rank"),
      stat(excessText(ga), "growth 2021–25 vs all of medicine"),
      stat(excessText(gi), "AI papers' growth vs all AI in medicine"),
      stat(fmtPct(f.ai_share_2025), "of its 2025 papers use AI (PubMed)"),
    ),
    el("div", { class: "pair" },
      el("figure", { class: "mult" }, el("h3", { text: "All papers per year" }), lineChart({ lines: [{ points: pts(all) }], w: 340, h: 170, pad: [10, 18, 22, 46], yticks: 3, xticks: [2010, 2018, 2026], label: `${f.label}: all papers per year` })),
      el("figure", { class: "mult" }, el("h3", { text: "AI papers per year" }), lineChart({ lines: [{ points: pts(ai), cls: "ai" }], w: 340, h: 170, pad: [10, 18, 22, 46], yticks: 3, xticks: [2010, 2018, 2026], label: `${f.label}: AI papers per year` })),
    ),
    shapeLine(sa, "Shape of all papers"),
    shapeLine(si, "Shape of AI papers"),
    el("details", { class: "read" }, el("summary", { text: "Searches behind these numbers" }),
      el("p", { class: "muted small", text: "Dashed: the current year, still filling up. Yearly charts are OpenAlex counts." }),
      el("p", { class: "query" }, "OpenAlex search: ", el("code", { text: all[0]?.query || "" })),
      el("p", { class: "query" }, "PubMed search for the map: ", el("code", { text: f.query }))),
  );
}

function drawTable(D, state) {
  const cols = [
    { k: "label", t: "Field", s: f => f.label, f: f => f.label, l: true },
    { k: "quadrant", t: "Region", s: f => region(f.quadrant).name, f: f => region(f.quadrant).name, l: true },
    { k: "momentum", t: "Momentum", s: f => f.momentum, f: f => fmtR(f.momentum) },
    { k: "crowding", t: "Crowding", s: f => f.crowding, f: f => fmtR(f.crowding) },
    { k: "whitespace", t: "Whitespace", s: f => f.whitespace, f: f => fmtR(f.whitespace) },
    { k: "growth", t: "Growth", s: f => +(fieldGrowth(D, f.id, "all")?.growth || Infinity), f: f => { const g = fieldGrowth(D, f.id, "all"); return g?.growth ? fmtX(+g.growth) : g?.note || "–"; } },
    { k: "excess", t: "vs medicine", s: f => +(fieldGrowth(D, f.id, "all")?.excess || Infinity), f: f => excessText(fieldGrowth(D, f.id, "all")) },
    { k: "share", t: "AI share", s: f => f.ai_share_2025, f: f => fmtPct(f.ai_share_2025) },
    { k: "shape", t: "Shape", s: f => fieldShape(D, f.id, "all")?.shape || "", f: f => fieldShape(D, f.id, "all")?.shape || "–", l: true },
    { k: "opportunity", t: "Opportunity", s: f => f.opportunity, f: f => fmtR(f.opportunity) },
  ];
  let sortK = "momentum", asc = false, all = false;
  const t = $("#fields-table");
  const more = el("button", { type: "button", class: "more", "aria-expanded": "false", "aria-controls": "fields-table", onclick: () => { all = !all; render(); } });
  t.closest(".table-wrap").after(more);
  const render = () => {
    const c = cols.find(c => c.k === sortK);
    let rows = [...D.fields].sort((a, b) => { const x = c.s(a), y = c.s(b); return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1); });
    if (!all && state.id && rows.findIndex(f => f.id === state.id) >= 5) all = true;   // keep a picked field visible
    if (!all) rows = rows.slice(0, 5);
    more.textContent = all ? "Show the top five" : `Show all ${D.fields.length} fields`;
    const caption = all ? `All ${D.fields.length} fields, sortable` : `Top 5 of ${D.fields.length} fields, sortable`;
    more.setAttribute("aria-expanded", all);
    t.replaceChildren(
      el("caption", { class: "visually-hidden", text: caption }),
      el("thead", {}, el("tr", {}, cols.map(c => el("th", { scope: "col", class: c.l ? "l" : null, "aria-sort": c.k === sortK ? (asc ? "ascending" : "descending") : null },
        el("button", { type: "button", text: c.t, onclick: () => { asc = sortK === c.k ? !asc : !!c.l; sortK = c.k; render(); } }))))),
      el("tbody", {}, rows.map(f => el("tr", { "data-id": f.id, class: f.id === state.id ? "sel" : null, onclick: () => state.select(f.id, true) },
        cols.map((c, i) => i === 0
          ? el("th", { scope: "row", class: "l" }, el("a", { href: `#field=${f.id}`, onclick: e => { e.preventDefault(); state.select(f.id, true); }, text: f.label }))
          : el("td", { class: c.l ? "l" : null }, c.k === "quadrant" ? el("i", { class: "sw", style: `background:var(${region(f.quadrant).v})` }) : null, c.f(f)))))),
    );
  };
  render();
  state.onSelect.push(() => {
    if (!all && !t.querySelector(`tbody tr[data-id="${state.id}"]`)) { all = true; render(); }
    for (const tr of t.querySelectorAll("tbody tr")) tr.classList.toggle("sel", tr.dataset.id === state.id);
  });
}

function shareSeries(D, level, id, kind, baseKey) {
  const s = D.series[`${level}|${id}|${kind}`] || [], b = D.series[baseKey];
  return s.filter(p => !p.partial).map((p, i) => [p.year, p.count / b[i].count]);
}

const WORDS = { 5: "five", 6: "six", 12: "12", 25: "25" };
function multiples({ box, filterBox, items, filters, limit = 0, noun = "charts" }) {
  let active = filters[0].key, all = !limit;
  const more = limit ? el("button", { type: "button", class: "more", "aria-controls": box.id, onclick: () => { all = !all; render(); } }) : null;
  if (more) box.after(more);
  const render = () => {
    for (const b of filterBox.children) b.setAttribute("aria-pressed", b.dataset.key === active);
    const f = filters.find(f => f.key === active);
    const shown = items.filter(f.test);
    box.replaceChildren(...(all ? shown : shown.slice(0, limit)).map(it => it.node));
    if (more) {
      more.hidden = shown.length <= limit;
      more.textContent = all ? `Show the top ${WORDS[limit] || limit}` : `Show all ${shown.length} ${noun}`;
      more.setAttribute("aria-expanded", all);
    }
  };
  filterBox.replaceChildren(...filters.map(f => el("button", { type: "button", "data-key": f.key, text: `${f.label} (${items.filter(f.test).length})`, onclick: () => { active = f.key; render(); } })));
  render();
}

function drawFieldShapes(D, state) {
  const items = [...D.fields].sort((a, b) => b.momentum - a.momentum).map(f => {
    const s = fieldShape(D, f.id, "all");
    const pts = shareSeries(D, "field", f.id, "all", "medicine|medicine|all");
    return {
      shape: s?.shape,
      node: el("figure", { class: "mult" }, el("button", { type: "button", "aria-label": `${f.label}, ${s?.shape}. Show details`, onclick: () => state.select(f.id, true) },
        el("h3", { text: f.label }), el("p", { text: s ? `${s.shape}${s.takeoff ? `, took off ${s.takeoff}` : ""}` : "–" }),
        lineChart({ lines: [{ points: pts, cls: "ai", area: true }], w: 220, h: 70, mini: true, label: `${f.label}: share of medical papers, 2010 to 2025, ${s?.shape}` }))),
    };
  });
  const shapes = [...new Set(items.map(i => i.shape))].sort();
  multiples({
    box: $("#field-shapes"), filterBox: $("#shape-filter"), items, limit: 6, noun: "fields",
    filters: [{ key: "all", label: "All", test: () => true }, ...shapes.map(s => ({ key: s, label: s, test: f => f.shape === s }))],
  });
}

// Every ranked topic on the growth-share matrix: small dots, the picked ones larger.
function topicMatrix(D, box) {
  const T = D.topics, tip = $("#tip");
  // map of every ranked topic: small dots, the picked ones larger
  const w = Math.max(320, box.clientWidth || 760), narrow = w < 600;
  const h = Math.round(narrow ? w * 1.1 : w * 0.6), pad = narrow ? 30 : 46;
  const X = v => pad + v / 100 * (w - 2 * pad), Y = v => h - pad - v / 100 * (h - 2 * pad);
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: "topicmap", role: "img", "aria-label": `${T.length} topics placed by crowding and momentum` },
    el("rect", { x: X(0), y: Y(100), width: X(100) - X(0), height: Y(0) - Y(100), class: "frame" }),
    el("line", { x1: X(50), x2: X(50), y1: Y(0), y2: Y(100), class: "mid" }),
    el("line", { x1: X(0), x2: X(100), y1: Y(50), y2: Y(50), class: "mid" }),
    el("text", { x: X(0), y: Y(100) - 8, class: "qlabel", text: "Question marks" }),
    el("text", { x: X(100), y: Y(100) - 8, class: "qlabel", "text-anchor": "end", text: "Stars" }),
    el("text", { x: X(0), y: Y(0) + 16, class: "qlabel", text: "Dogs" }),
    el("text", { x: X(100), y: Y(0) + 16, class: "qlabel", "text-anchor": "end", text: "Cash cows" }),
    el("text", { x: w / 2, y: h - 8, "text-anchor": "middle", text: "Crowding: rank of AI papers →" }),
    el("text", { x: 12, y: h / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${h / 2})`, text: "Momentum: rank of growth →" }));
  const order = [...T].filter(t => t.momentum != null).sort((a, b) => (a.picked ? 1 : 0) - (b.picked ? 1 : 0));
  for (const t of order) {
    const c = el("circle", { cx: X(t.crowding), cy: Y(t.momentum), r: t.picked ? 4.5 : 2, class: t.picked ? "tp picked" : "tp", style: `fill:var(${region(t.quadrant).v})` });
    const say = `${t.label}${t.picked ? ` (${t.picked})` : ""}: ${region(t.quadrant).bcg} (${region(t.quadrant).name.toLowerCase()}), growth ${excessT(t.excess, t.n_start, t.n_end)} vs medicine`;
    c.addEventListener("pointerenter", ev => { tip.textContent = say; tip.hidden = false; tip.style.left = `${ev.clientX + 12}px`; tip.style.top = `${ev.clientY + 12}px`; });
    c.addEventListener("pointerleave", () => { tip.hidden = true; });
    c.append(el("title", { text: say }));
    svg.append(c);
  }
  return svg;
}

// ---------- Picked by the data ----------

// Academia shows a short top list; the whole ranking opens on request (built only then).
const rankOf = (t, key) => +((t.picked || "").match(new RegExp(`#(\\d+) by ${key}(;|$)`))?.[1] || Infinity);

function drawTopics(D) {
  const box = $("#topics-body"), T = D.topics;
  if (!T.length) {
    box.replaceChildren(el("p", { class: "muted", text: "The first ranking of every OpenAlex topic has not been exported yet. It arrives with the next data refresh; until then the watchlist below is the only map." }));
    return;
  }
  const [s, e] = (D.meta.topics || { window: D.meta.growth.windows.at(-1) }).window;
  const LISTS = {
    ai: { name: "AI spreading fastest", key: "ai growth",
      say: t => `AI papers grew ${t.ai_excess.toFixed(1)}× as fast as all medical AI (${fmtN(t.ai_start)} → ${fmtN(t.ai_end)})` },
    all: { name: "Growing fastest overall", key: "growth",
      say: t => `papers grew ${t.excess.toFixed(1)}× as fast as medicine (${fmtN(t.n_start)} → ${fmtN(t.n_end)})` },
  };
  let which = "ai", open = false;
  const top = el("ol", { class: "toplist" });
  const pick = el("div", { class: "switch", role: "group", "aria-label": "Which ranking" });
  const full = el("div", { class: "topics-full", id: "topics-all", hidden: true });
  const more = el("button", { type: "button", class: "more", "aria-expanded": "false", "aria-controls": "topics-all" });
  const render = () => {
    const L = LISTS[which];
    for (const b of pick.children) b.setAttribute("aria-pressed", b.dataset.key === which);
    const rows = T.filter(t => rankOf(t, L.key) < Infinity).sort((a, b) => rankOf(a, L.key) - rankOf(b, L.key)).slice(0, 5);
    top.replaceChildren(...rows.map(t => { const r = region(t.quadrant); return el("li", {},
      el("span", { class: "tl-head" },
        el("a", { href: `https://openalex.org/${t.id}`, target: "_blank", rel: "noopener", class: "tl-name", text: t.label }),
        el("span", { class: "tl-sub", text: t.subfield })),
      el("span", { class: "tl-say" }, el("i", { class: "sw", style: `background:var(${r.v})` }), el("b", { text: r.bcg }), ` · ${L.say(t)}, ${s}–${e}.`)); }));
    // subfields: which ones hold the most of the top 20 on this list
    const top20 = T.filter(t => rankOf(t, L.key) <= 20), bySub = {};
    for (const t of top20) bySub[t.subfield] = (bySub[t.subfield] || 0) + 1;
    const subs = Object.entries(bySub).sort((a, b) => b[1] - a[1]).slice(0, 3);
    subline.replaceChildren(el("b", { text: "Hottest subfields: " }), subs.map(([n, c]) => `${n} (${c})`).join(", "), ` hold the most of the top 20, ${s}–${e}.`);
  };
  const subline = el("p", { class: "muted small subline" });
  pick.replaceChildren(...Object.entries(LISTS).map(([k, L]) => el("button", { type: "button", "data-key": k, text: L.name, onclick: () => { which = k; render(); } })));
  more.textContent = `Show the full ranking of ${T.length.toLocaleString()} topics`;
  const toggle = () => {
    open = !open;
    full.hidden = !open;
    if (open && !full.childElementCount) drawAllTopics(D, full);
    more.setAttribute("aria-expanded", open);
    more.textContent = open ? "Show the top five" : `Show the full ranking of ${T.length.toLocaleString()} topics`;
  };
  more.addEventListener("click", toggle);
  render();
  const fig = el("figure", { class: "chart topic-matrix" }, topicMatrix(D, box),
    el("figcaption", { text: `${T.length.toLocaleString()} health topics; larger dots are the top picks. Up: growth against medicine. Right: AI papers already. Source: OpenAlex, topics.csv.` }));
  // the matrix in one line per quadrant, laid out like the chart
  const key = el("ul", { class: "mkey" }, ["Blooming", "Hot and contested", "Dormant whitespace (ML gap)", "Crowded, decelerating"].map(k => {
    const r = region(k); return el("li", {}, el("i", { class: "sw", style: `background:var(${r.v})` }), el("b", { text: r.bcg }), ` ${r.role}.`); }));
  box.replaceChildren(fig, key, pick, top, subline, more, full);
  if (location.hash === "#topics-all") { toggle(); requestAnimationFrame(() => full.scrollIntoView()); }
}

function drawAllTopics(D, box) {
  const T = D.topics;
  const tm = D.meta.topics || { window: D.meta.growth.windows.at(-1) };
  const [s, e] = tm.window;



  // table: top by default, every topic searchable
  const cols = [
    { k: "label", t: "Topic", l: true, s: t => t.label, f: t => el("span", {}, el("a", { href: `https://openalex.org/${t.id}`, target: "_blank", rel: "noopener", text: t.label }), el("span", { class: "sub", text: t.subfield })) },
    { k: "n_end", t: `Papers ${e}`, s: t => t.n_end, f: t => fmtN(t.n_end) },
    { k: "excess", t: "Growth vs medicine", s: t => t.excess ?? -1, f: t => excessT(t.excess, t.n_start, t.n_end) },
    { k: "ai_excess", t: "AI growth vs AI tide", s: t => t.ai_excess ?? -1, f: t => excessT(t.ai_excess, t.ai_start, t.ai_end) },
    { k: "ai_share_end", t: "AI share", s: t => t.ai_share_end, f: t => fmtPct(t.ai_share_end) },
    { k: "quadrant", t: "Region", l: true, s: t => region(t.quadrant).name, f: t => el("span", {}, el("i", { class: "sw", style: `background:var(${region(t.quadrant).v})` }), region(t.quadrant).name) },
    { k: "shape", t: "Shape", l: true, s: t => topicShape(D, t.id) || "", f: t => topicShape(D, t.id) || "" },
  ];
  let sortK = "excess", asc = false, limit = 25, find = "";
  const table = el("table", { class: "data static" });
  const more = el("button", { type: "button", class: "more", "aria-controls": "topics-table" });
  table.id = "topics-table";
  const search = el("input", { type: "search", placeholder: "Find a topic", "aria-label": "Find a topic", class: "find" });
  const only = el("div", { class: "filter", role: "group", "aria-label": "Which topics" });
  let view = "all";
  const aiTide = t => t.ai_excess != null && t.ai_excess > 1;
  const views = [["all", "All topics"], ["ai-tide", "Outpacing the AI tide"], ["picked", "Picked"], ...REGIONS.slice(0, 2).map(r => [r.key, r.name])];
  only.replaceChildren(...views.map(([k, t]) => el("button", { type: "button", "data-key": k, text: t, onclick: () => { view = k; if (k === "ai-tide") { sortK = "ai_excess"; asc = false; } render(); } })));
  search.addEventListener("input", () => { find = search.value.trim().toLowerCase(); render(); });
  more.addEventListener("click", () => { limit = limit ? 0 : 25; render(); });
  function render() {
    for (const b of only.children) b.setAttribute("aria-pressed", b.dataset.key === view);
    const c = cols.find(c => c.k === sortK);
    let rows = T.filter(t => view === "all" || (view === "ai-tide" ? aiTide(t) : view === "picked" ? t.picked : t.quadrant === view))
      .filter(t => !find || `${t.label} ${t.subfield} ${t.field}`.toLowerCase().includes(find))
      .sort((a, b) => { const x = c.s(a), y = c.s(b); return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1); });
    const n = rows.length;
    if (limit) rows = rows.slice(0, limit);
    table.replaceChildren(
      el("caption", { class: "visually-hidden", text: "Every ranked topic, sortable" }),
      el("thead", {}, el("tr", {}, cols.map(c => el("th", { scope: "col", class: c.l ? "l" : null, "aria-sort": c.k === sortK ? (asc ? "ascending" : "descending") : null },
        el("button", { type: "button", text: c.t, onclick: () => { asc = sortK === c.k ? !asc : !!c.l; sortK = c.k; render(); } }))))),
      el("tbody", {}, rows.map(t => el("tr", {}, cols.map((c, i) => el(i ? "td" : "th", { class: c.l ? "l" : null, scope: i ? null : "row" }, c.f(t)))))));
    more.textContent = limit ? `Show all ${n.toLocaleString()} rows of the table` : "Show the first 25 rows";
    more.setAttribute("aria-expanded", !limit);
    more.hidden = n <= 25;
  }
  render();
  box.replaceChildren(
    el("div", { class: "map-bar" }, only, search),
    el("div", { class: "table-wrap" }, table), more,
    el("p", { class: "muted small" }, "Growth is papers in ", String(e), " divided by papers in ", String(s), ", then divided by the same ratio for its baseline: 1.0 kept pace. Source: ", el("a", { href: "data/topics.csv", text: "topics.csv" }), "."));
}


// Methodology: how many topics fall where, and the two baselines, in numbers.
function topicCounts(D) {
  const T = D.topics, box = $("#topics-counts");
  if (!T.length || !box) return;
  const tm = D.meta.topics || { window: D.meta.growth.windows.at(-1) };
  const [s, e] = tm.window;
  const med = D.growth.find(r => r.id === "ai_medicine" && +r.start === s && +r.end === e);
  const n = k => T.filter(t => t.quadrant === k).length.toLocaleString();
  const nTide = T.filter(t => t.ai_excess != null && t.ai_excess > 1).length, nAI = T.filter(t => t.ai_excess != null).length;
  box.replaceChildren(`In this export, ${T.length.toLocaleString()} topics were ranked. ${n("Hot and contested")} are hot and contested (fast-growing and already crowded with AI work) and ${n("Blooming")} are blooming (fast-growing, little AI work yet). From ${s} to ${e} all of medicine grew ${med ? fmtX(+med.baseline_growth) : "–"}, but AI in medicine grew ${med ? fmtX(+med.growth) : "–"}. Of the ${nAI.toLocaleString()} topics with enough AI papers to measure, `,
    el("b", { text: `${nTide.toLocaleString()} are outpacing the AI tide` }), ".");
}

const excessT = (v, n0, n1) => (v != null ? fmtX(v) : n1 >= 20 ? "new" : "too few");   // mirrors growth.csv notes
const topicShape = (D, id) => D.shapes.find(r => r.level === "topic" && r.id === id && r.kind === "all")?.shape;

function drawLog(D) {
  const L = D.termLog, t = $("#log-table");
  if (!L.length) { t.replaceChildren(el("li", { class: "muted", text: "The log arrives with the next data export." })); return; }
  const lists = [...new Set(L.map(r => r.list))];
  let active = "all";
  const NAMES = { "data-picked": "Picked by the data", watchlist: "Watchlist", backtest: "Backtest", suggested: "Suggested" };
  let all = false;
  const render = () => {
    for (const b of $("#log-filter").children) b.setAttribute("aria-pressed", b.dataset.key === active);
    const rows = L.filter(r => active === "all" || r.list === active).slice().reverse();
    const shown = all ? rows : rows.slice(0, 12);
    t.replaceChildren(...shown.map(r => el("li", {},
      el("time", { datetime: r.date, text: r.date }),
      el("b", { text: `${r.label || r.id}` }), ` ${r.action}, ${(NAMES[r.list] || r.list).toLowerCase()}. `,
      /^https?:/.test(r.source) ? el("a", { href: r.source, text: r.reason }) : r.reason.replace(/([^.])$/, "$1."))));
    more.hidden = rows.length <= 12;
    more.textContent = all ? "Show the latest 12" : `Show all ${rows.length} entries`;
    more.setAttribute("aria-expanded", all);
  };
  const more = el("button", { type: "button", class: "more", "aria-controls": "log-table", onclick: () => { all = !all; render(); } });
  t.after(more);
  $("#log-filter").replaceChildren(...["all", ...lists].map(k => el("button", { type: "button", "data-key": k,
    text: `${k === "all" ? "All" : NAMES[k] || k} (${k === "all" ? L.length : L.filter(r => r.list === k).length})`, onclick: () => { active = k; render(); } })));
  render();
}

// ---------- Absorption checks ----------

function drawAbsorption(D) {
  const pairs = {};
  for (const c of D.checks.checks || []) if (D.series[`check|${c.id}|all`]) (pairs[c.pair] ||= {})[c.role] = c;
  const ready = Object.values(pairs).filter(p => p["old word"] && p["new word"]);
  if (!ready.length) return;
  $("#absorption-sec").hidden = false;
  // each line as a fraction of its own highest share, so a small new word and a big old one
  // can be compared on one scale; it is also how the shape rules read them
  const lastN = (id, kind) => (D.series[`check|${id}|${kind}`] || []).find(p => p.year === D.meta.last_full_year)?.count ?? 0;
  const ofPeak = pts => { const m = Math.max(...pts.map(p => p[1])) || 1; return pts.map(p => [p[0], p[1] / m]); };
  const shape = (id, kind) => D.shapes.find(r => r.level === "check" && r.id === id && r.kind === kind);
  const read = (o, n) => {
    if (!o || !n) return "";
    if (o.shape === "absorbed" && ["s-curve", "emerging", "steady"].includes(n.shape)) return "The old word reads absorbed while the new one holds or rises: the pattern absorption would make.";
    if (o.shape === "absorbed") return "The old word reads absorbed, but the new one is not rising, so something else may be taking its share.";
    return "The old word is not losing ground yet, so there is no sign of absorption in these counts.";
  };
  $("#absorption").replaceChildren(...ready.map(p => {
    const o = p["old word"], n = p["new word"];
    const panel = (kind, base, what) => {
      const so = shape(o.id, kind), sn = shape(n.id, kind);
      return el("figure", { class: "mult" }, el("h3", { text: what }),
        lineChart({ lines: [
          { points: ofPeak(shareSeries(D, "check", o.id, kind, base)), end: "old" },
          { points: ofPeak(shareSeries(D, "check", n.id, kind, base)), cls: "ai", end: "new" }],
          w: 340, h: 170, pad: [10, 34, 22, 44], yticks: 4, xticks: [2010, 2018, 2025], yfmt: v => fmtPct(v),
          label: `${o.label} against ${n.label}, ${what}` }),
        el("p", {}, `Old: ${so?.shape || "–"}, ${fmtN(lastN(o.id, kind))} papers in ${D.meta.last_full_year}. New: ${sn?.shape || "–"}, ${fmtN(lastN(n.id, kind))} papers. ${lastN(n.id, kind) < D.meta.growth.min_count * 5 ? "The new word has so few papers that its line is mostly noise. " : ""}${read(so, sn)}`));
    };
    return el("div", {},
      el("p", {}, el("b", { text: o.label }), " (old word, dark line) against ", el("b", { text: n.label }), " (new word, blue line)."),
      el("div", { class: "pair" },
        panel("all", "medicine|medicine|all", "All papers"),
        panel("ai", "ai_medicine|ai_medicine|all", "AI papers only")),
      el("details", { class: "read" }, el("summary", { text: "The search" }), el("p", { class: "query" }, "New-word search: ", el("code", { text: n.query }))));
  }));
}

// ---------- Methodology ----------

function drawMethod(D) {
  const m = D.meta;
  $("#ai-terms").textContent = m.counts.ai_terms.map(t => `"${t}"`).join(", ");
  $("#min-count").textContent = m.growth.min_count;
  const g = D.growth.find(r => r.id === "ai_medicine" && r.start === "2021");
  $("#baseline-example").textContent = `For example, from ${g.start} to ${g.end} AI papers in medicine went from ${fmtN(+g.n_start)} to ${fmtN(+g.n_end)}, ${fmtX(+g.growth)}. All of medicine grew ${fmtX(+g.baseline_growth)} in the same years, so AI in medicine's excess growth is ${(+g.growth).toFixed(2)} ÷ ${(+g.baseline_growth).toFixed(2)} = ${(+g.excess).toFixed(1)}.`;
  const w = m.map.opportunity_weights;
  $("#weights").textContent = `A single score: ${w.momentum} × momentum + ${w.whitespace} × whitespace + ${w.inverse_crowding} × (100 − crowding).`;

  const s = m.shapes;
  const rules = [
    ["too few", `never reached ${m.growth.min_count} papers in a year.`],
    ["emerging", `first reached ${m.growth.min_count} papers within the last ${s.emerging_years} full years.`],
    ["s-curve", `share is at least ${s.near_peak * 100}% of its peak, and at some point it grew ${s.rise_ratio} times or more within ${s.rise_span} years.`],
    ["steady", `share is at least ${s.near_peak * 100}% of its peak, without ever growing that fast.`],
    ["absorbed", `share has fallen below ${s.near_peak * 100}% of its peak, but papers are still at least ${s.hold * 100}% of their peak: the word is losing ground to the field around it, not disappearing.`],
    ["burst-plateau", `share and papers fell, then the share held within ${s.settled} times of itself over the last three years and stayed above ${s.fad_floor * 100}% of its peak.`],
    ["fad", "share and papers fell and are still falling, or fell below a quarter of the peak."],
  ];
  $("#shape-rules").replaceChildren(...rules.flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: `${v[0].toUpperCase()}${v.slice(1)}` })]));
  const takeoff = el("p", { text: "Take-off is the first year the share reached a quarter of its peak." });
  $("#shape-rules").after(takeoff);

  // backtest
  const bt = D.backtest;
  const NAMES = { mrna_vaccine: "mRNA vaccines", explainable_ai: "Explainable AI", generative_ai: "Generative AI", large_language_model: "Large language models", glp1: "GLP-1 drugs", bert: "BERT models", ai_agent: "AI agents", telemedicine: "Telemedicine", wearable: "Wearables" };
  const termLabel = id => { const l = NAMES[id] || (D.termLabels[id] || id).split(" OR ")[0]; return l[0].toUpperCase() + l.slice(1); };
  const okS = bt.filter(r => r.shape_ok === "True").length;
  const rated = bt.filter(r => r.rise_ok !== ""), okR = rated.filter(r => r.rise_ok === "True").length;
  $("#frozen").textContent = D.terms.frozen;
  $("#bt-score").textContent = `The detector got ${okS} of ${bt.length} shapes right, and ${okR} of ${rated.length} take-off years within ${m.backtest.rise_tolerance} year.`;
  const misses = bt.filter(r => r.shape_ok !== "True");
  const groups = {};
  for (const r of misses) (groups[`Expected ${r.expect}, read ${r.shape}`] ||= []).push(r.id);
  const missList = el("ul", { class: "plain" }, ...Object.entries(groups).sort((a, b) => b[1].length - a[1].length)
    .map(([k, ids]) => el("li", {}, el("b", { text: `${k}: ` }), ids.map(i => termLabel(i)).join(", "), ".")));
  $("#bt-misses").replaceChildren(el("p", { text: `The ${misses.length} shape misses, grouped by what went wrong. Terms read as emerging are too young to have a shape yet; the rest are the cases the rules need to handle better. The shape rules will be revised in public, with the reason logged, and the backtest re-run.` }), missList);

  const items = bt.map(r => {
    const base = r.group === "AI methods" ? "ai_medicine|ai_medicine|all" : "medicine|medicine|all";
    const ok = r.shape_ok === "True";
    return {
      ok, rise: r.rise_ok,
      node: el("figure", { class: "mult" },
        el("h3", { text: termLabel(r.id) }),
        el("p", {}, `expected ${r.expect}, read `, el("span", { class: ok ? "hit" : "no", text: `${r.shape} ${ok ? "✓" : "✗"}` })),
        el("p", { text: `take-off ${r.rise || "none expected"}${r.takeoff ? `, read ${r.takeoff}` : ""}` }),
        lineChart({ lines: [{ points: shareSeries(D, "term", r.id, "all", base), cls: "ai", area: true }], w: 220, h: 64, mini: true, label: `${termLabel(r.id)}: share of ${r.group === "AI methods" ? "AI in medicine" : "medicine"} 2010 to 2025` })),
    };
  });
  multiples({
    box: $("#bt-multiples"), filterBox: $("#bt-filter"), items, limit: 6, noun: "terms",
    filters: [{ key: "all", label: "All", test: () => true }, { key: "hit", label: "Shape right", test: i => i.ok }, { key: "miss", label: "Shape missed", test: i => !i.ok }],
  });

  const t = $("#bt-table"); t.classList.add("static");
  const yes = v => (v === "True" ? "✓" : v === "False" ? "✗" : "");
  t.replaceChildren(
    el("thead", {}, el("tr", {}, ["Term", "Group", "Expected", "Read", "", "Take-off expected", "Read", "", "Warning (years)"].map((h, i) => el("th", { scope: "col", class: i < 4 ? "l" : null, text: h })))),
    el("tbody", {}, bt.map(r => el("tr", {},
      el("th", { scope: "row", class: "l", text: termLabel(r.id) }), el("td", { class: "l", text: r.group }), el("td", { class: "l", text: r.expect }), el("td", { class: "l", text: r.shape }),
      el("td", { class: r.shape_ok === "True" ? "ok" : "miss", text: yes(r.shape_ok), "aria-label": r.shape_ok === "True" ? "right" : "missed" }),
      el("td", { text: r.rise || "–" }), el("td", { text: r.takeoff || "–" }),
      el("td", { class: r.rise_ok === "True" ? "ok" : r.rise_ok === "False" ? "miss" : null, text: yes(r.rise_ok) }),
      el("td", { text: r.lead || "–" })))),
  );

  // change log
  const tm = m.topics || { min_papers: 200, picks: 20, window: m.growth.windows.at(-1) };
  $("#t-min").textContent = tm.min_papers; $("#t-picks").textContent = tm.picks;
  for (const n of document.querySelectorAll(".t-start")) n.textContent = tm.window[0];
  for (const n of document.querySelectorAll(".t-end")) n.textContent = tm.window[1];

  const sky = m.constellation;
  if (sky) for (const [c, v] of [["terms", sky.terms], ["risers", sky.risers], ["min", sky.link_min], ["lift", sky.link_lift], ["each", sky.links_per_term], ["rising", sky.rising], ["floor", m.growth.min_count]]) for (const n of document.querySelectorAll(`.sky-${c}`)) n.textContent = v;

  const log = [
    ...(sky ? [{ date: sky.exported, what: `Added the constellation: which keywords share papers, from ${sky.papers.toLocaleString("en-US")} AI papers in OpenAlex's snapshot of ${sky.snapshot}. A new view; no earlier number changed.` }] : []),
    { date: "2026-12-07", what: "Added a ranking of every OpenAlex health topic, so the list of fast-growing areas no longer depends on which fields were chosen by hand. The 26 hand-chosen fields are now labelled as a watchlist, every addition is logged with its reason, and anyone can count their own term on Explore a term." },
    { date: m.exported, what: "First public export of the counts, growth, shapes and backtest." },
    { date: D.terms.frozen, what: `Backtest expectations frozen for ${D.terms.terms.length} terms, before any count was fetched.` },
    ...(D.terms.amendments || []).map(a => ({ date: a.date, what: `${termLabel(a.term)}: ${a.reason}` })),
  ];
  $("#change-log").replaceChildren(...log.map(l => el("li", {}, el("time", { datetime: l.date, text: l.date }), l.what)));

  $("#files").replaceChildren(...m.files.map(f => el("li", {}, el("a", { href: `data/${f}`, text: f }))));
  $("#provenance").replaceChildren(`Exported ${m.exported} from paper-atlas commit `,
    el("a", { href: `${m.source}/commit/${m.source_commit}`, text: m.source_commit.slice(0, 7) }), `. Schema version ${m.schema_version}.`);
}

// An old shared link such as ?q="federated learning"#academia opens Academia; say that it
// carries a search, and offer to run it (loading without the hash runs it on Explore).
function sharedSearchNotice() {
  const q = new URLSearchParams(location.search).get("q");
  if (!q || !location.hash || location.hash === "#explore") return;   // no hash: Explore runs it
  const run = el("a", { href: location.pathname + location.search, text: "Run it in Explore a term" });
  $("#academia").prepend(el("p", { class: "notice", role: "note" }, `This link includes a search for ${q}. `, run));
}

// ---------- start ----------

async function main() {
  setupTheme();
  let D;
  try { D = await load(); }
  catch (e) {
    $("#stamp").textContent = "The data files could not be loaded. If you opened this file directly, serve the folder instead (for example: python -m http.server).";
    console.error(e); return;
  }
  $("#stamp").textContent = `Beta. Data exported ${D.meta.exported}, counting papers through ${D.meta.last_full_year}.`;

  const state = {
    id: null, onSelect: [], map3d: null,
    select(id, scroll) {
      const f = D.fields.find(f => f.id === id); if (!f) return;
      this.id = id;
      $("#field-sec").hidden = false;
      drawDetail(D, f);
      for (const g of document.querySelectorAll("#map2d .pt")) g.classList.toggle("sel", g.dataset.id === id);
      this.map3d?.select(id);
      this.onSelect.forEach(fn => fn());
      history.replaceState(null, "", `#field=${id}`);
      $("#map-sel").replaceChildren(el("b", { text: f.label }), ` · ${region(f.quadrant).name} · `, el("a", { href: "#field-sec", text: "details below" }));
      const top = $("#field-sec").getBoundingClientRect().top;
      if (scroll && (top < 0 || top > innerHeight * 0.7)) $("#field-sec").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
  };

  const want = location.hash.match(/^#field=([\w-]+)/)?.[1];
  if (want) history.replaceState(null, "", "#academia");
  setupTabs();
  sharedSearchNotice();
  for (const n of document.querySelectorAll(".n-fields")) n.textContent = D.fields.length;
  drawTide(D); drawTopics(D); topicCounts(D); drawAbsorption(D); legend(); drawTable(D, state); drawFieldShapes(D, state); drawMethod(D); drawLog(D);
  import("./explore.js").then(x => x.mount($("#explore"), D, { el, lineChart, fmtX, fmtPct, fmtN, SHAPE_SAY }))
    .catch(err => { console.error(err); $("#ex-out").textContent = "The search could not load in this browser."; });
  setupMapViews(D, state);
  if (want && D.fields.some(f => f.id === want)) state.select(want, true);
  else if (want) {
    $("#field-sec").hidden = false;
    $("#field-detail").replaceChildren(el("p", { class: "warn", text: `There is no field called "${want}" on the watchlist. Pick one on the map.` }));
    $("#field-sec").scrollIntoView();
  }
}

main();
