# Critique, round 2 (branch claude/project-thread-dcnr5n, draft PR #4)

Fresh read by a Critic that had not seen the build. No site file was changed. Method: Python
`http.server` on the repo root and Playwright Chromium (SwiftShader WebGL). GSAP 3.15.1,
ScrollTrigger and Lenis 1.3.30 came from local copies, three 0.187.0 from an `npm pack` copy.
Google Fonts and OpenAlex were blocked, so the screenshots show fallback type and Explore shows its
"could not be reached" text. Contrast was measured on pixels: text was hidden (with transitions
off), the same view was captured again, and each text box was scored at its 5th-percentile pixel.
Focus rings were scored the same way, on the band just outside the ring. Performance figures are
**estimates** (Performance API, 4x CPU throttle at 390 px, DPR 3, no Lighthouse). Not tested:
real GPUs, Safari/iOS, screen readers, live font loading, live OpenAlex.
Screenshots: the project files folder `redesign/critique-round-2/`, kept out of the repo.
`scripts/build_tokens.py --check` passes, and `scripts/check_contrast.py` passes all four rows.

## Fixed since round 1 (verified)
- **L1 nav:** the glass nav is in place, and section text no longer collides with it at 1440 or 390 (`landing-*-how.png`, `m390-landing-journey.png`).
- **A1 skip link:** it uses the palette's button colours: shallows `#17202b` on `#fff`, deepwater `#0f1a2b` on `#eef2f6`. It is visible in all four palette × theme combinations (`landing-skiplink-*.png`).
- **A2 focus ring:** the ring uses `--l-text` at 2px with a 3px offset. Every landing stop scores ≥ 9.98:1 in all four combinations (lowest: "See it year by year", deepwater). On atlas it is `#2f4470` (light) or `#9db4e6` (dark), and atlas's skip link uses `--bg`/`--text` in both themes.
- **C1:** the landing and Academia now use the same formatter, so both read "×3.2 … ×1.18".
- **D1 (partly):** the notice exists, and its link (`atlas.html?q=…&base=ai`) opens Explore with the term and base filled in and runs it. **But it lands off screen** (see N1).
- **A5:** the toggle reads "Dark mode" / "Light mode". **X1:** the repeated paragraph is gone. **L3:** the fallback sentence is in the h2. **P2x:** fonts load through `<link>`. **V2:** the tile shows journey at 1440 wide, scaled.
- **Still holding from round 1:** text contrast over the gradient. The lowest reading is 6.07:1 ("scroll", shallows); deepwater is ≥ 7.37:1 and 390 px is ≥ 6.42:1, with no failures. Reduced motion: no `.motion` class, 0 hidden reveals, a static gradient. No CDN + no WebGL: the canvas is hidden, the CSS gradient shows, the numbers and the top 3 render, atlas falls back to 2D with a hint, and there are no JS errors. The landing canvas is capped at 137×295 (390 px) and 720×450 (1440). The keyboard reaches all 19 landing stops, every one visible (opacity 1) and in view.
- **Deferred with a reason in DECISIONS.md (accepted):** A3, L2, L4, L5, P1x and X2. J1–J4 and V1 went to the hospital thread.

## Findings

| id | sev | page | finding | evidence | fix |
|---|---|---|---|---|---|
| J1 | **P0** | journey.html | **Still open (owner: hospital thread).** At 390 px the H1, lede, legend, 3D labels, district buttons and footnotes are drawn on top of each other, and `body{overflow:hidden}` (document height 844) means nothing scrolls. Both the landing and the atlas tab still link to it. | `m390-journey_htmltop.png` | As in round 1: a stacked narrow layout, or a still image with "best on a wide screen". |
| N1 | **P1** | atlas | **Every arrival at `atlas.html#academia` scrolls past the title, data stamp and tab bar.** That covers both landing buttons and `/#academia`. The browser jumps to `section#academia` (scrollY 372 at 1440). A layperson lands on "The tide" with no tabs in view, so Explore and Methodology cannot be seen. The same cause **hides the D1 notice**: on `/?q="federated learning"&base=ai#academia`, scroll anchoring leaves the notice at top −50 → bottom −0.4 (1440) and top −74 (390), fully above the viewport. The shared search is still silent unless the reader scrolls up. | `link_academia.png`, `link_q_…federated….png` vs `atlas-notice-top-1440.png` (scrollY 0) | In `setupTabs`, when the hash names a `.tab`, `scrollTo(0,0)` (or scroll to `.tabs`). Also add the notice before `setupTabs` runs. Optional: link the landing CTAs to `atlas.html` with no hash. |
| J2 | **P1** | journey.html | **Still open (owner: hospital thread).** The canvas is 1170×2532 at 390 @3x, and at 4x CPU long tasks of 206–692 ms run without stopping (16 in 4 s). On a mid-range phone the page stays janky the whole time it is open. | `mobile.js` run: `lt:[234,603,692,274,…]` | Cap the DPR from `tokens.effects`, use a 1024–2048 shadow map, drop `preserveDrawingBuffer`, and render on demand. |
| L6 | **P1** | index | The landing's "See the draft" link sends phone readers to the page J1 says is unusable. The landing team can stop this without touching journey.html. | `m390-landing-journey.png` → `m390-journey_htmltop.png` | Below 820 px, hide the link or label it "Best on a larger screen" until J1 lands. |
| T1 | P2 | atlas | There are two stacked disclosures with the same label. "Show all 1,065 topics" opens a scatter and a table of only 25 rows, followed by a second "Show all 1,065 topics" pill (`aria-controls=topics-table`). The first label promises something it does not deliver, against the round-1 rule that labels name what you get. | `atlas-light-topics-all(-2).png` | Rename the first pill "Show the full ranking" (or "Show the top 25 and a chart"), or open the table at all rows with a filter. |
| T2 | P2 | atlas | At 390 px the watchlist table is 1,119 px wide inside a 355 px scroller. Only Field and Region are visible, while the plain summary explains the "vs medicine" column three screens to the right. Nothing shows the table scrolls, and the scroller has no `tabindex`, label or sticky first column. | `m390-atlas-watchlist-table.png`; `scrollWidth 1119 / clientWidth 355` | Show Field, vs medicine and Shape on narrow screens and put the rest behind "More columns". Or give it `tabindex=0`, `role=region`, an aria-label, a sticky first column and an edge fade. |
| N2 | P2 | atlas | On `/?q="digital twin"` (which runs on Explore), the notice is also added to Academia, because `sharedSearchNotice` reads the hash before explore.js sets `#explore`. Opening Academia afterwards shows "This link includes a search for "digital twin". Run it…" for a search that has already run. | `notice.js`: Academia notice visible after the tab click | Skip the notice when the hash is empty (explore.js runs it), or remove it once the search runs. |
| C2 | P2 | index, atlas | One sentence mixes three precisions and framings: "grew **×3.2** … Medicine grew **×1.18** … **2.7** times as fast". A layperson has to work out that 3.2 ÷ 1.18 = 2.7. Journey frames the same idea as "47% year on year, against 13%". | `landing-*-how-fast.png`, `journey-1440-light.png` | Use one decimal for headline multipliers (×1.2), and say "so AI grew 2.7 times as fast as medicine". Agree one headline framing with the hospital thread. |
| C3 | P2 | index | "Most AI tools in medicine are built and tested, but few reach a patient's path through care" is a factual claim with no source on the landing. Journey's own finding is narrower: most AI papers name no care setting. | `index.html` #journey | Match journey's wording ("most AI papers never say where in care they would be used") and add a source line. |
| A6 | P2 | index | With `?palette=` set, the theme toggle changes its label but nothing on the page (`paletteName()` prefers `forced`). It looks broken. Each toggle in switch mode also adds a new IntersectionObserver without disconnecting the old one. | `shallows-dark` and `shallows-light` contrast runs give identical pixels | Hide the toggle, or drop `?palette` once the user toggles. Disconnect the old observer. |
| P3 | P2 | atlas | Atlas at 390 transfers about **764 KB** (landing 244 KB), with one 228 ms long task at 4x CPU. The 3D map module appears to load on phones too. These are estimates. | `mobile.js` perf line | Load three only when 3D is shown, and default to 2D below 821 px (already the rule). Confirm in DevTools. |
| L7 | P2 | index | The placeholder box (L2, deferred) is the tallest element of the journey section at 390 and reads as unfinished. | `m390-landing-journey.png` | As round 1: a still image, or a one-line "coming next". |
| S1 | P2 | style-tile | In the palette grid, the "ok"/"miss" rows overlap the next group's heading ("Site, dark", "Three AI tiers" print over `#2a7f62`). | `style-tile-1440.png` | Give each swatch group heading its own row (`grid-column:1/-1`). |
| J5 | P2 | journey.html | **Owner: hospital thread** (round-1 A4/V1, unchanged). There is no `<main>`, headings go h1 → h4, there is no reduced-motion check, no tokens import, and the page stays white in dark theme. The teal `#139085` is still the only teal on the site. On the plus side, the 1440 layout matches the tile's ACES, matte look and white air. | `journey.js` DOM dump; `journey-1440-dark.png` | As round 1 (import `assets/tokens.js`, add a deepwater `three` variant). |
| M1 | P2 | atlas | `/#change-log` scrolls to the page end, so "Known weaknesses" sits at the top and the log is lower down. This is acceptable, but the id is on the `ul`, not its section. | `link_change_log.png` | Put `id="change-log"` on the section, or add bottom padding. |

## Top-N + Show all
Academia: topics 5 → pill, fields table 5 → pill, shapes 6 → pill, full topic table 25 → pill.
Methodology: backtest 6/38 → pill, term log 12/107 → pill, backtest table inside `<details>`.
All five pills have `aria-expanded` and valid `aria-controls`. Enter and Space toggle them, focus
stays on the pill, and the labels flip. The one gap is the label clash in T1.
Not capped: `#bt-misses` (11 items) and the files list (11), both acceptable.

## Deep links (served at `/`)
| Link | Lands on |
|---|---|
| `/#academia` | atlas Academia, **scrolled past the header and tabs** (N1) |
| `/#field=ecg` | Academia, "ECG AI" detail drawn, Field section at the top |
| `/#field=nope` | Academia, "There is no field called "nope" on the watchlist. Pick one below.", Field section at the top |
| `/#topics-all` | Academia, full ranking open (`aria-expanded=true`), scrolled to it |
| `/#backtest` | Methodology, Backtest at the top |
| `/#change-log` | Methodology, page end (M1) |
| `/#how` | stays on the landing, "Three steps, all in the open" |
| `/?q=%22federated%20learning%22&base=ai#academia` | Academia, Explore filled in (base=ai). The notice exists but is **above the viewport** (N1). Its link opens `#explore` and runs the search. |
| `/?q=%22digital%20twin%22` | `atlas.html?q=…#explore`, the search runs (blocked here, so the error text shows); stale notice left on Academia (N2) |
