# Redesign decisions

Dated log of design decisions for the Tidemark redesign (draft PR #4). Newest round last.

## Stack and constraints
- Plain HTML/CSS/JS, no build step, GitHub Pages from `main` root. Libraries from jsdelivr,
  pinned to exact versions: GSAP 3.15.1 (+ ScrollTrigger), Lenis 1.3.30, three 0.187.0.
  Elvis named GSAP, ScrollTrigger and Lenis in his request, so no other dependency was added.
- shadergradient needs React and react-three-fiber, so its idea (three colours, speed, strength,
  density, grain over a warped plane) is rewritten as one WebGL fragment shader
  (`assets/gradient.js`, ~100 lines). Credit is on the landing page; it is MIT.
- Work is on `claude/project-thread-dcnr5n` (the session cannot push `ui/redesign`).

## Round 0 (2026-12-08): prototype before the gate
- `index.html` became the landing; the old page moved to `atlas.html`.
- Academia lists show a top five (Shapes six) with a Show all pill; one plain sentence per section.

## Gate 1 (2026-12-08): approved by Elvis
Audit (`AUDIT.md`), IA (`IA.md`) and grayscale wireframes (`wireframes/`) approved as is.
The builder is the lead session; each critique goes to a new Critic agent that has not seen the build.

## Round 1 (2026-12-08)
**Tokens.** `design/tokens.json` is the only place colours live. `scripts/build_tokens.py`
writes `assets/tokens.css` (CSS variables) and `assets/tokens.js` (for the gradient, the 3D
field map's lights and any three.js scene). `--check` fails if they are stale.

**Two palettes, both tide-themed.**
| Palette | Mood | Why it suits Academia |
|---|---|---|
| shallows (default by day) | sea glass, sand, shell; low chroma; warm coral only on the "where AI is spreading fastest" section | Stays pale next to Academia's white page and navy accent `#2f4470`, so moving from landing to map feels like the same paper. Dark text. |
| deepwater (default at night, or `?palette=deepwater`) | night sea: navy, kelp green, an ember section | Its navy is a darker cousin of Academia's accent. Light text. |
Each section has its own three colours and speed; speed rises toward the topics section
(the "fast" part of the story) and falls for the method, so motion follows the content.

**Contrast.** `scripts/check_contrast.py` checks the text and muted colours against every
gradient colour with grain at both extremes (the shader only blends those). Worst cases:
shallows text 9.1:1, muted 5.3:1; deepwater text 6.7:1, muted 5.1:1 (muted was raised from
`#b9c3cd`, which failed at 4.2:1 on the tide section).

**One effect.** The gradient is the only ambient effect, landing only. Academia stays white.

**Performance.** The canvas starts after first paint (idle callback), renders at half size
(0.35 on phones), caps the pixel ratio at 1.5 (1 on phones), pauses when the tab is hidden,
and draws a single frame with reduced motion. Until it starts, a CSS gradient of the same
palette shows. No WebGL also means the CSS gradient.

**Motion.** Lenis smooths the scroll and drives ScrollTrigger. Each section blends from the
previous palette to its own, scrubbed to scroll (`scrub_seconds`). Reveals use the same ease
and duration from tokens. Reduced motion: native scroll, no reveals, palettes switch instantly.

**Links.** Any hash that is not a landing section, and any `?q=`, forwards to `atlas.html`
(audit P1-1). Unknown `#field=` ids show a notice. `#topics-all` opens the full ranking.
`404.html` added.

**Disclosures.** Every Show all button is the same pill with `aria-expanded` and
`aria-controls`; labels name what you get ("Show all 26 fields" / "Show the top five").
The backtest now opens at six charts, and the term log and topic table use the same pill.

**Copy.** IA summaries applied; the topic counts and the two-baselines detail moved to
Methodology > Who chooses what is counted.

**Hospital pipeline (journey.html).** Merged from PR #6 (three 0.187.0, ACESFilmic, matte
MeshStandardMaterial roughness 0.65, white background and fog). Its values are recorded in
`tokens.three`; its white matches the shallows "journey" scene colour, so the render sits in
the same air. Still open: journey.html keeps its own literal colours rather than importing
`assets/tokens.js`, it runs its own WebGL context and does not yet share the gradient's grain
or ScrollTrigger timeline. That is for the hospital-visual thread; see `style-tile.html`.

## Round 2 (2026-12-08): fixes from CRITIQUE-round-1.md
- L1: the landing nav now sits on the palette's glass with a blur, so text no longer runs under it.
- A1, A2: the skip link and focus ring on the landing use the palette's own text and button
  colours, so they stay visible with either palette in either theme.
- D1: old `?q=…#academia` links show "This link includes a search for … Run it in Explore a term".
- C1: growth reads the same everywhere (×3.2, ×1.18).
- A5: the theme toggle says "Dark mode" / "Light mode". X1: Explore's repeated paragraph cut.
  L3: the no-JS and no-data fallback sentence sits in the landing's big number. P2x: fonts load
  by `<link>` in each page head instead of a chained `@import`. V2: the style tile shows journey
  at 1440×810, scaled.
- J1–J4 and V1 (journey.html: phone layout, DPR cap, literal colours, dark scene) are the
  hospital-visual thread's file; sent to that thread with the token paths. Not fixed here.
- Left as is: A3 (flat heading tree on atlas, unchanged from main), L2 (placeholder until the
  visual ships), L4, L5, P1x (a smaller landing.json would need a paper-atlas export change),
  X2 (404 paths must be absolute on GitHub Pages; noted).

## Round 3 (2026-12-08): fixes from CRITIQUE-round-2.md
- N1: a tab link (`#academia`, `#methodology`, `#explore`) opens the tab at the top, with the
  title and tab bar in view; section links still scroll to their section. This also makes the
  shared-search notice visible.
- N2: the notice is not added when the link runs on Explore. T1: the table's own pill now says
  "Show all 1,065 rows of the table", so the two disclosures no longer share a label.
- A6: choosing a theme by hand overrides a `?palette=` preview; the fallback observer is
  replaced, not stacked. C3: the journey section's claim now matches journey's own finding
  (most AI papers never say where in care they would be used). S1: style tile swatch headings.
- J1/J2 (journey.html, P0/P1): fixed by the hospital-visual thread in PR #9 (stacked layout
  below 700px, DPR cap 1 / 1.5, smaller shadow map), waiting for Elvis's approval. L6 resolves
  when #9 merges. J5 (tokens import, dark scene) follows after this PR merges.
- Left: T2 (wide watchlist table on phones), C2 (mixed precision in one sentence), P3 (atlas
  weight on phones), M1, L7 (placeholder): listed for Elvis at Gate 2.

## Round 3 critique and last fix (2026-12-08)
CRITIQUE-round-3.md: no P0/P1 on the pages a visitor sees. Its one P1 (F1: style tile swatches
collapsed because `.sw` is also site.css's legend dot) is fixed by renaming the class; the tile
no longer overflows sideways. T1's first pill now reads "Show the full ranking of 1,065 topics".
The loop stops here (three rounds). Open items for Gate 2 are in the PR description.

## Minimalist pass (2026-12-17)
Elvis: text dominated; make it very clean, top-down, short headers, lead with the hottest
fields explained against a cash-cow matrix, show only the first few topics, watchlist in 3D only.
- Academia order: tide (one-line headline + chart), Hottest topics, Watchlist, Field (hidden until
  a pick), Shapes, Is a word being absorbed. Section rules replaced by whitespace; one serif line
  per section; sources stay in captions; detail moved behind disclosures or to Methodology.
- Hottest topics: the 1,065-topic matrix is visible again (it was inside "full ranking"), quadrants
  named as the growth-share matrix (stars, question marks, cash cows, dogs) with a one-line key;
  top five only, each with its role and one number; a "hottest subfields" line counts subfields
  among the top 20. Region names, thresholds and data are unchanged: this is a reading aid, noted
  in Methodology > The map > Cash-cow matrix, including why "dog" can mean a gap worth filling.
- Watchlist: 3D only, toggle removed; the 2D map remains only as the no-WebGL / load-failure
  fallback. The 26-field table moved into a disclosure under the map.
- Explore: one question as the header; tips, limits and key behind two disclosures.
- Landing: the journey placeholder replaced by a still render of journey.html
  (`assets/journey-still.jpg`, 133 KB) linking to the live 3D view; copy cut to one line per
  section; topics show their matrix role. Nav gains Patient journey; "Media, soon" dropped.
- journey.html: shorter title and subtitle, legend and sources behind "Key" and "Sources and
  notes" toggles, district buttons moved under the title so they no longer cover labels.

## Constellation (2026-12-25)
Elvis shared an interactive "idea map" of podcast episodes (glowing emblems on a night sky, hover,
search, "explore a connection") and asked what Tidemark could do in that spirit.
- **What it is here.** The reference draws concepts a model picked. Tidemark draws keywords counted
  from papers, so every line opens to the papers behind it. Its own twist is time: play the years
  and the language-model corner appears from nothing.
- **Look.** `constellation.html` opens at night, whatever the system setting, because stars read best
  on dark; a saved choice wins, and Day turns it into a printed star chart. The rest of the site is
  unchanged. Text on screen: one line, three controls, and a key behind a toggle.
- **Emblems.** Each group is a cloud of points hinting at its subject (scan slices, a helix, a
  spiral). They are decoration: no data is encoded in them.
- **Colour.** `design/tokens.json` > `constellation`. Seven group hues in fixed order, checked for
  colour-blind separation; an eighth group is neutral. Groups are also named and set apart in space,
  so colour never carries identity alone. Gold means one thing: growing fast.
- **Size of the job.** three.js 0.187.0 and its MapControls, already used on the site; no new
  dependency. Layout is computed in the browser and is the same every time for the same data.
- **Fallbacks.** List shows every keyword as text and opens the same panel; it is what remains
  without WebGL. Reduced motion stops the drift, twinkle and flights. Drawing stops in a hidden tab.
- **How it was built.** One agent, no orchestrator: the parts share one design and one data shape,
  which is the case where splitting work across agents costs more than it saves.
