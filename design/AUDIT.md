# Audit: round-0 landing/atlas split (branch claude/project-thread-dcnr5n, commit 0b0c1a5)

Read-only audit against origin/main. Checked by reading the code and by loading the pages in
Playwright (Chromium, local server, GSAP/Lenis from local copies, Google Fonts, three.js and
OpenAlex blocked). Nothing other than this file was changed.

## 1. Section inventory

**index.html (landing)**: `landing.js` `fillNumbers()` reads meta.json, growth.csv (`id,start,end,growth,
baseline_growth,excess,n_start,n_end`), topics.csv (`picked,label,ai_start,ai_end,ai_excess`), backtest.csv (`shape_ok`).

| Section | Heading | Shows | Drawn by |
|---|---|---|---|
| hero | Where AI in healthcare research is moving. | lede, CTAs to atlas.html#academia, #how | static |
| (h-tide) | `#l-ai-growth` number | AI vs medicine growth for meta.topics.window | fillNumbers |
| (h-topics) | Where AI is spreading fastest | top 3 topics by "#n by ai growth"; link "See all 1,065 topics" -> atlas.html#topics-sec | fillNumbers |
| (h-journey) | Built in the lab, rarely at the bedside | placeholder `#journey-slot` | static |
| `#how` | Three steps, all in the open | Count / Compare / Check, backtest score "20 of 38" | fillNumbers |
| (h-end) | Look for yourself. | CTAs, export stamp | fillNumbers |

Background: `gradient.js` `startGradient` (WebGL, DPR capped 1 on mobile / 1.5 desktop, pauses when hidden), palettes blended by `blendOnScroll` (GSAP) or `switchOnScroll` (IntersectionObserver fallback).

**atlas.html, Academia** (`app.js load()` reads all of data/; optional topics.csv, term_log.csv)

| id | Heading | Shows | Data (columns) | Function | Plain summary? |
|---|---|---|---|---|---|
| (none) | The tide | headline, sub, AI share chart | growth.csv (ai_medicine 2021-2025, hardcoded), yearly_counts.csv (medicine, ai_medicine) | drawTide | yes |
| `#topics-sec` | Picked by the data | AI/overall switch, top 5, "Show all 1,065 topics" -> map + table | topics.csv (picked, label, ai_*, n_*, excess, momentum, crowding, quadrant, subfield), shapes.csv (level=topic) | drawTopics, drawAllTopics | yes |
| (none) | Watchlist map | 2D/3D map, legend, "How to read" | fields.csv (momentum, crowding, whitespace, quadrant) | setupMapViews, drawMap2D, map3d.js, legend | yes |
| `#field-sec` | Field | detail of picked field | fields.csv, growth.csv, shapes.csv, yearly_counts.csv (field) | drawDetail | **no** |
| (none) | All watchlist fields | sortable table, top 5 | fields.csv, growth.csv, shapes.csv | drawTable | yes |
| (none) | Shapes | filter + small multiples, top 6 | shapes.csv, yearly_counts.csv | drawFieldShapes, multiples | yes |

**atlas.html, Explore a term** (`#explore`, explore.js `mount`): Your term (form, `#ex-out`, live OpenAlex, meta.json counts/growth/shapes), Tips, Limits (key), Suggest. Unchanged from main.

**atlas.html, Methodology** (`#methodology`, `drawMethod`, `drawLog`): In short; `#who-chooses` (meta.topics: min_papers, picks, window); `#term-log` (term_log.csv all columns, drawLog); What is counted (meta.counts.ai_terms); Baselines (growth.csv ai_medicine 2021); The map (meta.map.opportunity_weights); Shapes (`#shape-rules`, meta.shapes); `#backtest` (backtest.csv, backtest_terms.json, yearly_counts term level); Known weaknesses (static); Change log (`#change-log`, hardcoded + amendments); Data (`#files`, meta.files/source_commit). None of these has the new `.plainer` summary (not required: the ask was for Academia).

## 2. Lists and top-N disclosures

| List | Length | Default shown | Disclosure | Notes |
|---|---|---|---|---|
| Landing top topics | 1,065 | 3 | link to atlas | link says "See all 1,065" but lands on a top 5 |
| Picked by the data | 1,065 | 5 | `button.more` "Show all 1,065 topics", aria-expanded OK | expands to map + table of 25 with a second, lowercase "show all 1,065" (`button.tool`, **no aria-expanded**) |
| Watchlist table | 26 | 5 | "Show all 26 fields", aria-expanded OK; auto-expands for a picked field | visually-hidden caption still says "All 26 fields" |
| Watchlist map | 26 points | all | none | inherent to a map; fine |
| Shapes | 26 | 6 (by momentum) | "Show all 26 fields", aria-expanded OK; hidden when filter has <=6 | text "Show only 6" |
| Backtest multiples | 38 | **38** | **none** | longest unbounded list left; table is inside `<details>` |
| Term log | 105 | 12 | "show all 105" `button.tool`, **no aria-expanded**, old style | |
| Change log, files | 3+, 10 | all | none | short; fine |
| Explore results | one result, 4 examples | | n/a | |

No disclosure has `aria-controls`. The two old-style buttons differ in look and wording from the new `.more` pill.

## 3. Inbound links (tested in Playwright against `/`)

Redirect in index.html head: if `?q=` is present or the hash matches `^#(academia|explore|methodology|field=|who-chooses|term-log|backtest|topics-sec|field-sec)`, `location.replace("atlas.html"+search+hash)`.

| Link | Result |
|---|---|
| `/#academia`, `/index.html#academia` | atlas.html#academia, Academia tab |
| `/#explore`, `/#methodology` | correct tab |
| `/#field=ecg` | atlas, Academia, "ECG AI" detail open, scrolled to it |
| `/#who-chooses`, `/#term-log`, `/#backtest`, `/#topics-sec`, `/#field-sec` | correct tab and position |
| `/?q="federated learning"&base=ai#academia` | atlas, Academia tab, form pre-filled, not run (same as main) |
| `/?q="federated learning"`, `/?q=...#explore` | atlas, Explore, search runs |
| `/?ai=1#explore` | atlas Explore |
| `/#how`, `/#main` | landing's own anchors, work (Lenis anchors) |
| **`/#tide-chart`, `/#change-log`, `/#files`, `/#shape-rules`** (and any other atlas id: `#topics`, `#bt-score`, `#ex-out`, `#map3d`...) | **stay on the landing at the top, silently.** On main, setupTabs resolved any element id. |
| `/?base=ai` or `/?ai=1` without q or hash | stay on landing (harmless) |

README, docs/CONTEXT.md, data/README.md and .github/ISSUE_TEMPLATE contain no hash/query links to the site; the issue template's `explore` field gets `location.href` from atlas.html, so it resolves. Theme carries across pages (localStorage `theme`, verified dark -> dark).

## 4. Other risks

- **Docs stale**: README says "`index.html` is the whole site" with two tabs (also omits Explore); CLAUDE.md "Planned layout" says `index.html` the site with tabs. Neither mentions atlas.html, landing.js, gradient.js or the GSAP/Lenis CDN deps.
- **SEO/meta**: both pages carry the same `description`. The `claude:search` meta added in cc49920 moved to atlas.html; the landing (now `/`) has none. No og:/twitter: tags, canonical or favicon on either page (also true on main, but the landing is now the page people will share).
- **"Tidemark home"** is `./` (fine on Pages). The landing's own `Tidemark` mark is also `./`.
- **CDN failure**: landing degrades well (no `.motion`, all text visible, IntersectionObserver palette switch). Reduced motion: same path, verified. Without three.js, the 3D map shows its fallback text but stays selected as the default view on wide screens (pre-existing behaviour). three.js import map is only on atlas.html, which is correct; landing never imports three.
- **Reveal hiding**: with motion on, below-the-fold `.reveal` text is `opacity:0` until scrolled; printing or a full-page screenshot right after load hid 3 blocks. No-JS visitors see `…` in the big number and an empty top-3 list.
- **Copy mismatch**: the Academia "Picked by the data" summary says topics are ranked "compared with medicine as a whole", but the default list is "AI spreading fastest" (AI vs AI in medicine). Watchlist summary hardcodes "Twenty-six".
- **Method still in Academia**: the method moved to `#who-chooses` in summary form, but expanding the full ranking still shows the long "Two baselines, because AI is itself a rising tide..." paragraph and region counts in Academia.
- **404**: no 404.html; GitHub's default page has no way back to the landing.
- Top-list topic names link straight out to openalex.org in a new tab; a layperson leaves the site from the most prominent list.
- Owner's note on ECG: the ECG field query is `"electrocardiography"[MeSH Terms]` only; "waveform" appears nowhere in fields.csv or term_log.csv (out of scope for the UI, flagged for paper-atlas).

## 5. Issues by priority

**P0**: none found. All listed legacy link forms resolve; no JS errors from the site itself (only blocked-CDN noise).

**P1**
1. Hashes for atlas ids not in the redirect list (`#tide-chart`, `#change-log`, `#files`, `#shape-rules`, ...) strand the visitor on the landing. Fix: redirect any hash that is not an id on the landing.
2. Backtest small multiples (38) have no top-N + disclosure.
3. Term log and full-topic table use old `button.tool` toggles without `aria-expanded`; no disclosure has `aria-controls`. Unify on `.more`.
4. "Picked by the data" summary describes the wrong ranking for the default view.
5. Expanded full ranking still carries method prose that belongs in Methodology.
6. README (and CLAUDE.md planned layout) still describe index.html as the whole tabbed site.

**P2**
1. Field section lacks a 1-2 sentence plain summary.
2. Landing has no `claude:search`/OG tags; descriptions duplicated across pages.
3. `.reveal` hides content in print and without scrolling; no-JS shows `…`.
4. Landing link "See all 1,065 topics" lands on a top-5 view, not the full list.
5. Hardcoded "Twenty-six" and caption "All 26 fields" when 5 are shown.
6. No 404.html back to the landing.
7. "waveform" not yet counted for ECG (data side, paper-atlas).
