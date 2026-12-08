// Tidemark landing page: fills the numbers from data/, runs the background gradient, and
// shifts its colours and speed as each section scrolls in (GSAP ScrollTrigger + Lenis).
// Everything degrades: no WebGL -> CSS gradient; no GSAP or reduced motion -> colours switch
// per section without animation, native scrolling, nothing hidden.

import { startGradient, flat } from "./gradient.js";

const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// One palette per section: three colours and a speed (higher = faster drift).
// Light palettes stay pale and dark ones deep, so text contrast holds over any blend.
const PALETTES = {
  light: {
    hero:    { c1: "#dce8f3", c2: "#f6efe4", c3: "#a9cbd8", speed: 0.35 },
    tide:    { c1: "#e3f1ec", c2: "#f7f3ea", c3: "#a8d5c4", speed: 0.7 },
    topics:  { c1: "#fbe8da", c2: "#fdf6ee", c3: "#f2c4a2", speed: 1.0 },
    journey: { c1: "#e6ecf7", c2: "#ffffff", c3: "#bccbe8", speed: 0.3 },
    how:     { c1: "#eaf2e6", c2: "#faf8f2", c3: "#c6dcb9", speed: 0.25 },
    end:     { c1: "#dce8f3", c2: "#f6efe4", c3: "#b5cbe6", speed: 0.4 },
  },
  dark: {
    hero:    { c1: "#0e1828", c2: "#1a3150", c3: "#235060", speed: 0.35 },
    tide:    { c1: "#0d1f1c", c2: "#163a33", c3: "#1f5a4c", speed: 0.7 },
    topics:  { c1: "#241612", c2: "#4a2a1e", c3: "#6b3b25", speed: 1.0 },
    journey: { c1: "#0f1626", c2: "#1b2944", c3: "#2c4170", speed: 0.3 },
    how:     { c1: "#121a12", c2: "#22331f", c3: "#33502c", speed: 0.25 },
    end:     { c1: "#0e1828", c2: "#1a3150", c3: "#2a4a78", speed: 0.4 },
  },
};
const theme = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

// ---------- data ----------

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

async function fillNumbers() {
  const get = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.text(); });
  const [meta, growth, topics, backtest] = await Promise.all([get("meta.json").then(JSON.parse), get("growth.csv").then(parseCSV), get("topics.csv").then(parseCSV).catch(() => []), get("backtest.csv").then(parseCSV).catch(() => [])]);
  const [s, e] = (meta.topics || { window: meta.growth.windows.at(-1) }).window;
  const g = growth.find(r => r.id === "ai_medicine" && +r.start === s && +r.end === e);
  if (g) {
    const times = v => `${(+v).toFixed(1)}×`;
    $("#l-ai-growth").innerHTML = `AI in medicine grew <b>${times(g.growth)}</b> from ${s} to ${e}. Medicine grew <b>${times(g.baseline_growth)}</b>.`;
    $("#l-tide-say").textContent = `That is ${(+g.excess).toFixed(1)} times as fast as the field around it: ${(+g.n_end).toLocaleString()} AI papers in ${e}, up from ${(+g.n_start).toLocaleString()}.`;
  }
  const rank = t => +((t.picked || "").match(/#(\d+) by ai growth/)?.[1] || Infinity);
  const top = topics.filter(t => rank(t) < Infinity).sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  if (top.length) {
    $("#l-topics-say").textContent = `All ${topics.length.toLocaleString()} health research topics are ranked the same way, by how fast their AI papers grew compared with AI in medicine overall. These three are pulling ahead.`;
    $("#l-top").replaceChildren(...top.map(t => {
      const li = document.createElement("li"); li.className = "reveal";
      const b = document.createElement("b"); b.textContent = t.label;
      const sp = document.createElement("span");
      sp.textContent = `AI papers ${(+t.ai_start).toLocaleString()} → ${(+t.ai_end).toLocaleString()}, ${(+t.ai_excess).toFixed(1)} times the pace of AI in medicine`;
      li.append(b, sp); return li;
    }));
    $("#l-all-topics").textContent = `See all ${topics.length.toLocaleString()} topics`;
  }
  if (backtest.length) {
    const ok = backtest.filter(r => r.shape_ok === "True").length;
    $("#l-backtest").textContent = `${ok} of ${backtest.length} right so far, and the misses are published too`;
  }
  $("#l-stamp").textContent = `Data exported ${meta.exported}, counting papers through ${meta.last_full_year}.`;
}

// ---------- theme toggle (same behaviour as the map page) ----------

function setupTheme(onChange) {
  const btn = $("#theme-toggle");
  const paint = () => { btn.textContent = theme() === "dark" ? "light" : "dark"; };
  btn.addEventListener("click", () => {
    const next = theme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    paint(); onChange();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paint(); onChange(); });
  paint();
}

// ---------- motion ----------

const sections = [...document.querySelectorAll("[data-palette]")];
let bg = null, triggers = [];

// Without GSAP or with reduced motion: switch palettes as a section crosses the middle.
function switchOnScroll() {
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) bg?.setPalette(PALETTES[theme()][e.target.dataset.palette]);
  }, { rootMargin: "-45% 0px -45% 0px" });
  sections.forEach(s => io.observe(s));
}

// With GSAP: each section blends from the previous palette into its own while it scrolls up
// into view, scrubbed to the scroll position, so colour and speed follow the reader.
function blendOnScroll() {
  const { gsap, ScrollTrigger } = window;
  triggers.forEach(t => t.kill()); triggers = [];
  const P = PALETTES[theme()];
  bg.setPalette(P[sections[0].dataset.palette]);
  sections.slice(1).forEach((sec, i) => {
    const from = flat(P[sections[i].dataset.palette]), to = flat(P[sec.dataset.palette]);
    const tw = gsap.fromTo(bg.state, from, { ...to, ease: "none", immediateRender: false, onUpdate: bg.redraw,
      scrollTrigger: { trigger: sec, start: "top bottom", end: "top 30%", scrub: 0.8 } });
    triggers.push(tw.scrollTrigger);
  });
  ScrollTrigger.refresh();
}

function main() {
  const canvas = $("#tide-bg");
  const motionOK = !reduced.matches;
  const libs = window.gsap && window.ScrollTrigger;
  bg = startGradient(canvas, { animate: motionOK, onFail: () => { canvas.hidden = true; } });

  if (libs && motionOK) {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      const lenis = new window.Lenis({ anchors: true, lerp: 0.1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    document.documentElement.classList.add("motion");
    for (const el of document.querySelectorAll(".reveal")) {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    }
    if (bg) blendOnScroll();
  } else if (bg) switchOnScroll();

  setupTheme(() => { if (!bg) return; if (libs && motionOK) blendOnScroll(); else switchOnScroll(); });
  fillNumbers().then(() => {
    // Rows added from data need the same reveal; recompute trigger positions after the text settles.
    if (libs && motionOK) {
      for (const el of document.querySelectorAll("#l-top .reveal")) window.gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 92%" } });
      window.ScrollTrigger.refresh();
    }
  }).catch(err => {
    console.error(err);
    $("#l-ai-growth").textContent = "AI research in medicine is growing faster than medicine itself.";
    $("#l-stamp").textContent = "The data files could not be loaded here. If you opened this file directly, serve the folder instead (python -m http.server).";
  });
}

main();
