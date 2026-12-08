// Explore: any visitor counts their own term against the same baseline as the map.
// The browser asks OpenAlex directly; nothing goes through Tidemark, nothing is saved by it,
// and the results never touch the map. Rules and settings are the published ones (meta.json),
// and shapes.js is checked against every published shape.
import { classify, compare } from "./shapes.js";

const API = "https://api.openalex.org/works";
const CACHE_DAYS = 7;
const ISSUES = "https://github.com/ElvisHan2022/tidemark-health/issues/new";

// OpenAlex reads a comma as the start of the next filter, so commas go (as in paper-atlas).
export const clean = q => q.replace(/,/g, " ").replace(/\s+/g, " ").trim();

export function filterFor(meta, terms, toYear) {
  const c = meta.counts;
  const parts = terms ? [`title_and_abstract.search:${terms}`] : [];
  parts.push(`publication_year:${c.years[0]}-${toYear}`, `primary_topic.domain.id:${c.openalex_domain_ids}`, `type:${c.types}`);
  return parts.join(",");
}

export const aiTerms = meta => meta.counts.ai_terms.map(t => `"${t}"`).join(" OR ");
export const withAI = (meta, q) => `(${q}) AND (${aiTerms(meta)})`;

function urlFor(filter, key) {
  const u = new URL(API);
  u.searchParams.set("filter", filter);
  u.searchParams.set("group_by", "publication_year");
  if (key) u.searchParams.set("api_key", key);
  return u.toString();
}

export function parseYears(data) {
  const out = {};
  for (const g of data?.group_by || []) if (/^\d+$/.test(String(g.key))) out[+g.key] = +g.count;
  return out;
}

class Budget extends Error {}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function store() { try { return window.localStorage; } catch (e) { return null; } }

async function counts(filter, key) {
  const id = `oa:${filter}`, ls = store();
  const hit = ls && JSON.parse(ls.getItem(id) || "null");
  if (hit && Date.now() - hit.t < CACHE_DAYS * 864e5) return hit.c;
  for (let attempt = 0; attempt < 3; attempt++) {
    let r;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
    try { r = await fetch(urlFor(filter, key), { signal: ctl.signal }); }
    catch (e) {
      if (e.name === "AbortError") throw new Error("OpenAlex took too long to answer. Try again in a minute.");
      if (attempt < 2) { await sleep(1500); continue; }   // a rate-limit answer without CORS headers reads as a network error
      throw new Error("OpenAlex could not be reached from this browser. A network filter or an extension may be blocking api.openalex.org.");
    } finally { clearTimeout(timer); }
    if (r.ok) {
      const c = parseYears(await r.json());
      try { ls?.setItem(id, JSON.stringify({ t: Date.now(), c })); } catch (e) { /* storage full: fine */ }
      return c;
    }
    const body = await r.json().catch(() => ({}));
    if (r.status === 429 && body.reason !== "daily_budget" && attempt < 2) {   // per-second limit: free to wait
      await sleep(1000 * (+r.headers.get("Retry-After") || 1)); continue;
    }
    if (r.status === 429 || r.status === 409 || r.status === 402) throw new Budget();
    if (r.status === 401 || r.status === 403) throw new Error("OpenAlex did not accept the key saved in this browser. Remove it below and try again.");
    throw new Error(`OpenAlex answered with an error (${r.status}). Check the search for unmatched quotes or brackets.`);
  }
  throw new Budget();
}

export function mount(box, D, ui) {
  const { el, lineChart, fmtX, fmtPct, fmtN, SHAPE_SAY } = ui;
  const m = D.meta, ls = store();
  const thisYear = new Date().getUTCFullYear(), last = thisYear - 1;
  const [ws, we] = m.growth.windows.at(-1);
  const form = box.querySelector("form"), out = box.querySelector("#ex-out");
  const q = form.elements.q, onlyAI = form.elements.ai, base = form.elements.base, keyIn = box.querySelector("#ex-key");

  keyIn.value = ls?.getItem("openalexKey") || "";
  box.querySelector("#ex-key-save").addEventListener("click", () => {
    const k = keyIn.value.trim();
    try { k ? ls.setItem("openalexKey", k) : ls.removeItem("openalexKey"); } catch (e) {}
    box.querySelector("#ex-key-note").textContent = k ? "Saved in this browser only." : "Removed.";
  });
  for (const b of box.querySelectorAll("[data-example]")) b.addEventListener("click", () => { q.value = b.dataset.example; form.requestSubmit(); });

  const params = new URLSearchParams(location.search);
  if (params.get("q")) {
    q.value = params.get("q"); onlyAI.checked = params.get("ai") === "1"; base.value = params.get("base") === "ai" ? "ai" : "medicine";
    if (!location.hash || location.hash === "#explore") { location.hash = "#explore"; run(); }
  }
  form.addEventListener("submit", e => { e.preventDefault(); run(); });

  async function run() {
    const term = clean(q.value);
    if (!term) { q.focus(); return; }
    const p = new URLSearchParams({ q: term });
    if (onlyAI.checked) p.set("ai", "1");
    if (base.value === "ai") p.set("base", "ai");
    history.replaceState(null, "", `?${p}#explore`);
    const key = keyIn.value.trim() || null;
    const query = onlyAI.checked ? withAI(m, term) : term;
    const baseAI = base.value === "ai";
    out.replaceChildren(el("p", { class: "muted", text: "Asking OpenAlex…" }));
    form.querySelector("button[type=submit]").disabled = true;
    try {
      // one after the other: OpenAlex limits requests per second, and both are cached for a week
      const b = await counts(filterFor(m, baseAI ? aiTerms(m) : null, thisYear), key);
      const c = await counts(filterFor(m, query, thisYear), key);
      show(term, query, c, b, baseAI);
    } catch (err) {
      out.replaceChildren(err instanceof Budget
        ? el("p", { class: "warn" }, "Today's free OpenAlex allowance for your connection is used up. OpenAlex resets it every day at midnight UTC. You can also add your own free OpenAlex key below, which gives you ten times as many searches.")
        : el("p", { class: "warn", text: err.message }));
    } finally { form.querySelector("button[type=submit]").disabled = false; }
  }

  function show(term, query, c, b, baseAI) {
    const said = /^".*"$/.test(term) ? term : `“${term}”`;
    const baseName = baseAI ? "all AI in medicine" : "all of medicine";
    const full = o => Object.fromEntries(Object.entries(o).filter(([y]) => +y <= last));
    const cf = full(c), bf = full(b);
    const g = compare(cf, bf, ws, we, m.growth.min_count);
    const [shape, d] = classify(cf, bf, last, m.shapes, m.growth.min_count);
    const total = Object.values(c).reduce((a, v) => a + v, 0);
    const years = Object.keys(b).map(Number).sort((x, y) => x - y);
    const head = total === 0
      ? `OpenAlex found no papers for ${said} in the Life and Health Sciences.`
      : g.note === "new" ? `${said} had fewer than ${m.growth.min_count} papers in ${ws}, so there is no fair growth ratio yet: it went from ${fmtN(g.n_start)} to ${fmtN(g.n_end)} papers by ${we}.`
      : g.note ? `${said} has too few papers (${fmtN(g.n_end)} in ${we}) to measure growth.`
      : `From ${ws} to ${we}, papers matching ${said} grew ${fmtX(g.growth)}. ${baseName[0].toUpperCase() + baseName.slice(1)} grew ${fmtX(g.baseline_growth)}, so it grew ${g.excess.toFixed(2)} times as fast as its baseline.`;
    const sharePts = years.filter(y => y <= last && b[y]).map(y => [y, (c[y] || 0) / b[y]]);
    const countPts = years.map(y => [y, c[y] || 0, y > last]);
    const link = new URL(location.href);
    const suggest = new URL(ISSUES);
    suggest.searchParams.set("template", "suggest-a-term.yml");
    suggest.searchParams.set("title", `Suggest: ${term}`);
    suggest.searchParams.set("term", term);
    suggest.searchParams.set("explore", link.toString());
    out.replaceChildren(
      el("p", { class: "big", text: head }),
      total ? el("p", {}, el("b", { text: `Shape: ${shape}. ` }), `${SHAPE_SAY[shape][0].toUpperCase()}${SHAPE_SAY[shape].slice(1)}.`,
        d.takeoff ? ` Took off around ${d.takeoff}.` : "") : null,
      total ? el("div", { class: "pair" },
        el("figure", { class: "mult" }, el("h3", { text: `Share of ${baseName}` }),
          lineChart({ lines: [{ points: sharePts, cls: "ai", area: true }], w: 340, h: 170, pad: [10, 18, 22, 52], yticks: 3, xticks: [years[0], 2018, last], yfmt: v => fmtPct(v, v < 0.01 ? 2 : 1), label: `${term}: share of ${baseName} per year` })),
        el("figure", { class: "mult" }, el("h3", { text: "Papers per year" }),
          lineChart({ lines: [{ points: countPts }], w: 340, h: 170, pad: [10, 18, 22, 52], yticks: 3, xticks: [years[0], 2018, thisYear], label: `${term}: papers per year` }))) : null,
      total ? el("p", { class: "muted small", text: `Dashed: ${thisYear}, still filling up, left out of growth and shape. Counted live from OpenAlex just now, so numbers can differ slightly from the exported files.` }) : null,
      el("p", { class: "query" }, "Sent to OpenAlex: ", el("code", { text: filterFor(m, query, thisYear) }), " · ",
        el("a", { href: urlFor(filterFor(m, query, thisYear)), target: "_blank", rel: "noopener", text: "raw answer" })),
      el("p", {}, "This is your search, not part of the map. ",
        el("a", { href: link.toString(), text: "Link to this result" }), " · ",
        el("a", { href: suggest.toString(), target: "_blank", rel: "noopener", text: "Suggest it for the watchlist" }), "."),
    );
  }
}
