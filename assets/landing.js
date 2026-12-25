// Tidemark landing page: fills the numbers from data/, runs the background gradient, and
// shifts its colours and speed as each section scrolls in (GSAP ScrollTrigger + Lenis).
// Everything degrades: no WebGL -> CSS gradient; no GSAP or reduced motion -> colours switch
// per section without animation, native scrolling, nothing hidden.

import { startGradient, flat } from "./gradient.js";
import TOKENS from "./tokens.js";

const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Palettes live in design/tokens.json (two options: shallows and deepwater), never here.
// The head script in index.html picks one: ?palette= wins, otherwise the light or dark theme.
const PALETTES = TOKENS.landing;
let forced = new URLSearchParams(location.search).get("palette");
const theme = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const paletteName = () => (PALETTES[forced] ? forced : theme() === "dark" ? "deepwater" : "shallows");
const palette = () => PALETTES[paletteName()].sections;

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
    // Same format as the map page (app.js fmtX), so a number reads the same everywhere.
    const times = v => (v = +v, `×${v >= 10 ? v.toFixed(0) : v.toFixed(v >= 1.95 ? 1 : 2)}`);
    $("#l-ai-growth").innerHTML = `AI in medicine grew <b>${times(g.growth)}</b> from ${s} to ${e}. Medicine grew <b>${times(g.baseline_growth)}</b>.`;
    $("#l-tide-say").textContent = `${(+g.excess).toFixed(1)} times as fast as the tide: ${(+g.n_end).toLocaleString()} AI papers in ${e}, up from ${(+g.n_start).toLocaleString()}.`;
  }
  const rank = t => +((t.picked || "").match(/#(\d+) by ai growth/)?.[1] || Infinity);
  const top = topics.filter(t => rank(t) < Infinity).sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  if (top.length) {
    $("#l-topics-say").textContent = `The top three of ${topics.length.toLocaleString()} health topics. Nobody chose them.`;
    $("#l-top").replaceChildren(...top.map(t => {
      const li = document.createElement("li"); li.className = "reveal";
      const b = document.createElement("b"); b.textContent = t.label;
      const sp = document.createElement("span");
      // the topic's quadrant in the growth-share ("cash cow") matrix, as on the Academia page
      const role = { "Hot and contested": "Star", "Blooming": "Question mark", "Crowded, decelerating": "Cash cow" }[t.quadrant] || "Dog";
      sp.textContent = `${role} · AI papers ${(+t.ai_start).toLocaleString()} → ${(+t.ai_end).toLocaleString()}, ${(+t.ai_excess).toFixed(1)}× the pace of AI in medicine`;
      li.append(b, sp); return li;
    }));
    $("#l-all-topics").textContent = "See the full ranking";
  }
  if (backtest.length) {
    const ok = backtest.filter(r => r.shape_ok === "True").length;
    $("#l-backtest").textContent = `${ok} of ${backtest.length} right, misses published`;
  }
  if (meta.constellation) $("#l-sky-papers").textContent = meta.constellation.papers.toLocaleString();
  $("#l-stamp").textContent = `Data exported ${meta.exported}, counting papers through ${meta.last_full_year}.`;
}

// ---------- theme toggle (same behaviour as the map page) ----------

function setupTheme(onChange) {
  const btn = $("#theme-toggle");
  const paint = () => { btn.textContent = theme() === "dark" ? "Light mode" : "Dark mode"; };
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

const sections = [...document.querySelectorAll("[data-scene]")];
let bg = null, triggers = [];

// Without GSAP or with reduced motion: switch palettes as a section crosses the middle.
let io = null;
function switchOnScroll() {
  io?.disconnect();
  bg?.setPalette(palette()[sections[0].dataset.scene]);
  io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) bg?.setPalette(palette()[e.target.dataset.scene]);
  }, { rootMargin: "-45% 0px -45% 0px" });
  sections.forEach(s => io.observe(s));
}

// With GSAP: each section blends from the previous palette into its own while it scrolls up
// into view, scrubbed to the scroll position, so colour and speed follow the reader.
function blendOnScroll() {
  const { gsap, ScrollTrigger } = window;
  triggers.forEach(t => t.kill()); triggers = [];
  const P = palette();
  bg.setPalette(P[sections[0].dataset.scene]);
  sections.slice(1).forEach((sec, i) => {
    const from = flat(P[sections[i].dataset.scene]), to = flat(P[sec.dataset.scene]);
    const tw = gsap.fromTo(bg.state, from, { ...to, ease: "none", immediateRender: false, onUpdate: bg.redraw,
      scrollTrigger: { trigger: sec, start: "top bottom", end: "top 30%", scrub: TOKENS.effects.scrub_seconds } });
    triggers.push(tw.scrollTrigger);
  });
  ScrollTrigger.refresh();
}

function main() {
  const canvas = $("#tide-bg");
  const motionOK = !reduced.matches;
  const libs = window.gsap && window.ScrollTrigger;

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
      gsap.to(el, { opacity: 1, y: 0, duration: TOKENS.effects.reveal_seconds, ease: TOKENS.effects.ease, scrollTrigger: { trigger: el, start: "top 90%" } });
    }
  }

  // The canvas is decoration: start it once the text has painted, so it never delays the page.
  // Until then the CSS fallback gradient (same palette) shows.
  const startBg = () => {
    bg = startGradient(canvas, { animate: motionOK, effects: TOKENS.effects, initial: palette()[sections[0].dataset.scene], onFail: () => { canvas.hidden = true; } });
    if (!bg) return;
    if (libs && motionOK) blendOnScroll(); else switchOnScroll();
    canvas.classList.add("on");
  };
  (window.requestIdleCallback || (f => setTimeout(f, 200)))(startBg, { timeout: 800 });

  // Choosing a theme by hand overrides a ?palette= preview, so the toggle always does something.
  setupTheme(() => { forced = null; document.documentElement.dataset.palette = paletteName(); if (!bg) return; if (libs && motionOK) blendOnScroll(); else switchOnScroll(); });
  fillNumbers().then(() => {
    // Rows added from data need the same reveal; recompute trigger positions after the text settles.
    if (libs && motionOK) {
      for (const el of document.querySelectorAll("#l-top .reveal")) window.gsap.to(el, { opacity: 1, y: 0, duration: TOKENS.effects.reveal_seconds, ease: TOKENS.effects.ease, scrollTrigger: { trigger: el, start: "top 92%" } });
      window.ScrollTrigger.refresh();
    }
  }).catch(err => {
    console.error(err);
    $("#l-ai-growth").textContent = "AI research in medicine is growing several times faster than medicine itself.";
    if (meta.constellation) $("#l-sky-papers").textContent = meta.constellation.papers.toLocaleString();
  $("#l-stamp").textContent = `The numbers could not load here. The map and method are one click away.${location.protocol === "file:" ? " Serve the folder instead (python -m http.server)." : ""}`;
  });
}

main();
