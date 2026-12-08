# Critique, round 1 (branch claude/project-thread-dcnr5n, draft PR #4)

Fresh read by a Critic that had not seen the build. No site file was changed. How it was checked:
Python `http.server` on the repo root and Playwright Chromium (SwiftShader WebGL). GSAP 3.15.1,
ScrollTrigger and Lenis 1.3.30 were routed to local copies, three 0.187.0 to an `npm pack` copy,
and Google Fonts was blocked, so the type shown is the fallback type. Contrast was measured on
pixels: each section was captured with the text hidden, and each text box was scored at the
5th-percentile pixel. Performance figures are **estimates** from the Performance API and CDP
(Lighthouse is not installed here; 4x CPU throttle on the 390 px runs). Not tested: real GPUs,
Safari/iOS, screen readers, the live font load.

Screenshots: `the project files folder redesign/critique-round-1/ (kept out of the repo)` (landing-{shallows,deepwater}-1440-*, landing-shallows-390-*,
landing-focus-*, landing-skiplink-*, landing-reduced-full, landing-nocdn-nogl-full(-390),
atlas-{1440,390}-academia-top, atlas-1440-topics-all-open, atlas-1440-watchlist-open-focus,
journey-{1440,390,dark-1440}, style-tile-1440).

## What works (verified)
- **Text contrast over the gradient passes everywhere measured.** The lowest real text reading
  was 6.1:1 ("scroll", shallows). Deepwater body text is ≥ 6.9:1 and dark theme the same. That
  covers 6 sections × shallows, deepwater and dark at 1440, plus shallows and deepwater at 390.
- **Reduced motion:** no `.motion` class, every `.reveal` at opacity 1, and the gradient draws a
  single frame (`animate:false`). No text is hidden.
- **No CDN + no WebGL:** the canvas is hidden, the CSS fallback gradient shows, the numbers,
  the top 3 and all CTAs render, and there are no JS errors (`landing-nocdn-nogl-full.png`).
- **DPR cap and lazy start:** the canvas is 137×295 at 390 px with DPR 3 (cap 1 × 0.35) and
  720×450 at 1440 (0.5). It starts on idle, after first paint. Frames reach about 60 fps.
- **Academia:** all 7 visible sections open with a `.plainer` summary. The lists default to
  top 5 topics, top 5 fields and 6 shapes; the backtest opens at 6 of 38 and the term log at
  12 of 107. All five `.more` pills have `aria-expanded`, and each `aria-controls` points to an
  existing id. Enter and Space both toggle them, focus stays on the pill, the label flips
  ("Show the top five"), and the table caption follows ("All 26 fields, sortable").
- **Deep links:** all of them land correctly (see the table at the end).

## Findings

| id | sev | page | finding | evidence | suggested fix |
|---|---|---|---|---|---|
| J1 | **P0** | journey.html | At 390 px the page cannot be used. The legend, the H1, the lede, the 3D labels, the district buttons and the footnotes are drawn on top of each other. `body{overflow:hidden}`, so nothing scrolls. The landing ("See the draft") and the atlas tab both link to it. | `journey-390.png` | Before Gate 2, either add a narrow layout (stack the legend under the title, put the labels below the canvas, let the page scroll) or stop linking it on narrow screens and show "best viewed on a wide screen" with a still image. |
| J2 | P1 | journey.html | `setPixelRatio(devicePixelRatio)` has no cap, the shadow map is 4096², and `preserveDrawingBuffer:true` is set. On a DPR 3 phone that is a 1170×2532 backbuffer. This ignores `tokens.effects.dpr_cap_*`. | `canvas: 1170x2532` (Playwright, 390 @3x); journey.html line 62/67 | Use `Math.min(dpr, cap)` from tokens.js, a 2048 (or 1024 on mobile) shadow map, and drop preserveDrawingBuffer. |
| L1 | P1 | index | The fixed nav has no background, so the section text scrolls under it and collides with it. "COMING NEXT" sits on top of "Tidemark" at 1440, and "PICKED BY THE DATA, NOT BY US" sits against the nav at 390. | `landing-shallows-1440-journey.png`, `landing-shallows-390-spreading.png` | Give the nav a glass background (`--l-glass` + blur) once scrolled past the hero, or hide it on scroll down and show it on scroll up. Also add `scroll-padding-top`. |
| A1 | P1 | index | With deepwater in light theme (`?palette=deepwater`, which DECISIONS offers as "the bolder option for light mode"), the **skip link is invisible**: text `#eef2f6` on `--bg #fff`, 1.12:1. | `landing-skiplink-deepwater.png` | Style `.landing .skip:focus` with `--l-button`/`--l-button-text`. |
| A2 | P1 | index | The focus ring is `--accent` `#2f4470`. On deepwater in light theme it measures 1.09 to 1.85:1 against the gradient. Under WCAG 2.4.7/1.4.11 it is effectively invisible. The reverse case, dark theme with `?palette=shallows`, gives 1.7:1 (`#9db4e6` on pale). | `landing-focus-deepwater.png` (the ring round "dark" is barely seen); ratios computed from tokens | Add a landing focus token per palette (for example `--l-focus` = `--l-text`, with a 2px offset and a contrasting halo) in tokens.json. |
| D1 | P1 | atlas | The IA flow (b) step 3 notice is missing. `/?q="federated learning"&base=ai#academia` lands on Academia with Explore pre-filled, but no "This link includes a search for … [Run it in Explore a term]" line, so a shared search silently does nothing. | grep finds no such string in assets; link test `q` is filled and `#ex-out` is empty | Add the notice above The tide when `?q=` is present and the tab is not explore (IA §5 copy). |
| C1 | P1 | index ↔ atlas | The same fact is written two ways. The landing says "AI in medicine grew **3.2×** … Medicine grew **1.2×**". Academia says "grew **×3.2**. All of medicine grew **×1.18**". The format and the precision both differ, which can confuse a layperson. | `landing-*-how-fast.png` vs `atlas-1440-academia-top.png` | Use one formatter (`3.2×`, one decimal) on both pages. |
| A3 | P2 | atlas | The heading tree is flat. The visually hidden tab title "Academia" is an h2, and every section is also an h2, so the sections are not nested under it. | heading dump | Make section headings h3, or drop the hidden h2 and rely on the tab name in `aria-labelledby`. |
| A4 | P2 | journey.html | No `<main>`, and the headings go from h1 straight to h4 ("Layer 1 · How much is AI"). The source line `#8a8f94` on white is 3.26:1 and `.lab span` `#7a7f84` is 4.04:1, both under AA. No `prefers-reduced-motion` check. Always white, even in dark theme. | DOM dump; computed ratios; `journey-dark-1440.png` | Add `main` and h2/h3. Use token `muted` `#666`. Honour reduced motion. Add a dark-theme scene from tokens. |
| A5 | P2 | index | The theme toggle shows a bare italic word ("dark") next to the nav links. Its aria-label never says the current state. | screenshots, kb dump | Use "Dark mode" / "Light mode" with `aria-pressed`, or an icon plus visually hidden text. |
| V1 | P2 | journey ↔ tile | The tone mapping (ACES), the matte material (roughness 0.65), the white background and the fog all match `tokens.three`. But the colours are typed in, not imported. The text greys (`#1b1d1f`/`#5f646a`) are not the site's (`#1f1f1f`/`#666`). The teal `#139085` accent appears nowhere else on the site, where AI is navy/green `#2a7f62`. A white scene would sit as a hard white block inside the deepwater "journey" section (`#0f1626`). | journey.html lines 8–35, 62–72; `style-tile-1440.png` | Import `assets/tokens.js`. Add a deepwater `three` variant (background/fog = deepwater journey c2), or keep the render in a glass card. Decide on teal vs the token accent. |
| V2 | P2 | style-tile | The journey iframe in the tile is narrower than journey's layout, so it shows the same overlap as J1. The tile cannot judge the render. | `style-tile-1440.png` | Fix the iframe to 1440×900 and scale it, or show a still. |
| P1x | P2 | index | The landing downloads all of `topics.csv` (164 KB of the 241 KB total) to show 3 rows. | resource timing: 14 requests, 241 KB | Export a small `landing.json` (top 3, growth row, backtest score) from paper-atlas's public export. |
| P2x | P2 | all | Fonts are loaded through `@import` inside `site.css`, which chains a render-blocking request (Google CSS, then the font files) behind site.css. Blocked here, so the cost is estimated, not measured. FCP was 56 ms (1440) and 148 ms (390, 4x CPU) with fonts aborted. Long tasks were 52/84/65 ms on mobile. | perf run | Move it to `<link rel=stylesheet>` in the head (keep `display=swap`), or self-host the two weights. |
| L2 | P2 | index | A placeholder shows on the public landing: a dashed box reading "Patient-journey visual goes here" with `role=img` and the label "Placeholder…". | `landing-*-journey.png` | Show a still of the draft render with "Coming next", or shrink the slot to one line until the visual ships. |
| L3 | P2 | index | If the data fetch fails, `#l-ai-growth` and `#l-tide-say` both show the same fallback sentence. With no JS, the h2 shows "…" (IA §3 asks for the fallback sentence). | landing.js 148–151, index.html | Put the fallback sentence in the h2 markup and leave `#l-tide-say` empty. |
| L4 | P2 | index | At 390 px the nav keeps only "Academia" and the theme toggle. Explore and Methodology can only be reached from the page body. | `landing-shallows-390-*.png` | That is acceptable, but consider "Map" plus a small "Menu" disclosure. |
| L5 | P2 | index | The no-WebGL CSS fallback is fixed to the hero palette, so sections do not change colour (the palette blend runs only on the canvas). | `landing-nocdn-nogl-full.png` | Optional: set `--l-fallback` per section from tokens. |
| X1 | P2 | atlas Explore | The `.plainer` summary is followed by a paragraph that says nearly the same thing ("Count any term… Your browser asks OpenAlex directly…"). | atlas.html Your term | Remove the second paragraph, or keep only its "never changes the map" clause. |
| X2 | P2 | 404 | Paths are absolute (`/tidemark-health/...`). This works on github.io, but the 404 page is unstyled and its links break on a custom domain or a local server. | 404.html | Accept and note it, or use `<base href>` from one place. |

No P0 or P1 problem was found in the landing's contrast, reduced motion, CDN or WebGL
fallback, DPR cap, or disclosure ARIA.

## Deep links (Playwright, served at `/`)

| Link | Lands on |
|---|---|
| `/#academia` | atlas.html#academia, Academia tab |
| `/#methodology` | atlas.html#methodology, Methodology tab |
| `/#field=ecg` | atlas.html#field=ecg, Academia, "ECG AI" detail drawn, Field section at the top |
| `/#field=nope` | atlas.html#academia, notice "There is no field called "nope" on the watchlist. Pick one below.", scrolled to Field |
| `/#who-chooses` | atlas Methodology, section at the top |
| `/#backtest` | atlas Methodology, section at the top; 6 of 38 charts + "Show all 38 terms" |
| `/#topics-all` | atlas Academia, full ranking open (pill `aria-expanded=true`), scrolled to it |
| `/?q=%22federated%20learning%22&base=ai#academia` | atlas Academia, Explore pre-filled, not run, **no notice** (D1) |
| `/?q=%22digital%20twin%22` | atlas.html?q=…#explore, search runs (OpenAlex blocked here, so the error text shows) |
| `/#change-log` | atlas Methodology, scrolled to the bottom (the change log is near the end) |
| `/#how` | stays on the landing, scrolled to "Three steps, all in the open" |
