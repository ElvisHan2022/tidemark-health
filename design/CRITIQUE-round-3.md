# Critique, round 3 (final; branch claude/project-thread-dcnr5n, draft PR #4 at 88d3163)

Fresh read by a Critic that had not seen the build. No site file was changed. Method: Python
`http.server` on the repo root (and on `/tidemark-health/` for 404.html's absolute paths),
Playwright Chromium with SwiftShader WebGL. GSAP 3.15.1, ScrollTrigger, Lenis 1.3.30 and three
0.187.0 came from local copies. OpenAlex was blocked, so Explore shows its "could not be reached"
text. Google Fonts was blocked. The Gate-2 set uses Source Sans 3 from `@fontsource` and a
system Caladea, so its type matches the live site. The critique shots use fallback type.
Contrast was measured on pixels for the landing (text hidden, box scored at its 5th
percentile) and on computed colours for atlas and 404. Not tested: real GPUs, Safari/iOS,
screen readers, live OpenAlex.
Screenshots: the project files folder `redesign/critique-round-3/` and `redesign/gate2/`.
`build_tokens.py --check` passes, and `check_contrast.py` passes all four rows (lowest is
deepwater muted at 5.14:1).

## Round-2 P0/P1 status
| id | sev | status | evidence |
|---|---|---|---|
| N1 | P1 | **Fixed.** `/#academia`, `/atlas.html#academia` (fresh page), `/#methodology` and `/#explore` open at scrollY 0, with the tab bar at 298 px (1440) and 320 px (390). Section links still scroll to their section. | `link-1440_academia.png`, `link-390_atlas_html_academia.png` |
| N1/D1 | P1 | **Fixed.** On `/?q="federated learning"&base=ai#academia` the notice is in view (top 352 px at 1440, 432 px at 390). Its link opens Explore with the term and base=ai and runs the search. | `link-1440_q_22federated…png`, `link-1440-federated-after-run.png` |
| J1 | P0 | **Owner: hospital thread** (PR #9, open, not merged). Not counted against this PR. | `gh api …/pulls/9`: open |
| J2 | P1 | **Owner: hospital thread** (PR #9). Not counted. | as above |
| L6 | P1 | **Deferred explicitly** (DECISIONS round 3: resolves when #9 merges). Still true on this branch: at 390 the landing's "See the draft" and atlas's "Patient journey (draft)" tab both link to journey.html. Accepted on one condition: **merge #9 before #4, or in the same release.** | `m390.js`: both links shown at 390 |

Round-2 P2s also checked: N2 is fixed (no notice on Academia after `/?q="digital twin"`). A6 is
fixed (on `?palette=shallows`, Dark mode switches to deepwater and the pixels change, and a
second click returns to shallows). C3 is fixed. T1 is partly fixed: the labels now differ, but
the first pill still says "Show all 1,065 topics" and opens a chart and 25 rows. S1: see F1.
T2, C2, P3, M1 and L7 are deferred to Gate 2, as DECISIONS says.

## Final pass (verified this round)
- **Landing contrast (pixels):** shallows ≥ 6.06:1 in both themes, deepwater ≥ 7.36:1, and at 390 ≥ 6.34:1. The lowest is "scroll" in shallows.
- **Focus:** the keyboard reaches all 19 landing stops in each of the four palette × theme combinations, each visible and in view. Ring contrast is ≥ 10.25:1. The skip link shows in all four.
- **Atlas, 404 and tile:** the atlas skip link and focus ring are visible in both themes (`#2f4470` and `#9db4e6`). A computed scan of every tab with every pill open, in both themes, found 0 text below AA, and 0 SVG labels below 4.5:1 in dark. On 404, text is 16.5:1 (light) and 15.3:1 (dark), with a 2px ring.
- **Disclosures:** all five pills have `aria-expanded` and valid `aria-controls`. Enter and Space both toggle them, and focus stays on the pill.
- **Reduced motion:** no `.motion` class, 0 hidden reveals, Lenis off.
- **No CDN + no WebGL (1440 and 390):** the canvas stays off and the CSS gradient shows. The numbers and the top 3 render, with 0 hidden reveals. The atlas map falls back to 2D (26 dots) with a hint. There are no page errors.
- **390×844:** no horizontal overflow on the landing, Academia, Methodology or Explore, in either theme. The only target under 24 px is Explore's labelled 13 px checkbox (AA 2.1 has no target-size rule).

## Deep links (fresh page each; about:blank between)
| Link | Lands on |
|---|---|
| `/#academia`, `/atlas.html#academia` | Academia at the top: title, data stamp and tabs in view |
| `/#field=ecg` | Academia, "ECG AI" drawn, Field section at the top |
| `/#field=nope` | Academia, "There is no field called "nope" on the watchlist." Field at the top, URL `#academia` |
| `/#topics-all` | full ranking open (`aria-expanded=true`), scrolled to its chart |
| `/#backtest` | Methodology, Backtest at the top |
| `/#how` | landing, "Three steps, all in the open" |
| `/?q=%22federated%20learning%22&base=ai#academia` | Academia at the top, notice visible; Run it → Explore runs it (base=ai) |
| `/?q=%22digital%20twin%22` | `atlas.html?q=…#explore`, search runs, no stale Academia notice |

## New findings
| id | sev | page | finding | evidence | fix |
|---|---|---|---|---|---|
| F1 | **P1** | style-tile | **The palette swatches show no colour.** `site.css:105` defines `.sw` as the 0.7 rem legend dot, and the tile reuses the class name. Each swatch box is therefore 11 px tall, its colour chip is 2 px, and the "ok"/"miss" labels still print over the next row. This is the real cause of S1, and the h3 fix did not reach it. Gate 2 cannot judge the site or three colours from this page. It is not visible to the public. | `style-tile-swatches-1440.png`; `ih:2, sh:11` (HEAD~1 is the same) | Rename the tile's class (for example `.swatch`), or add `height:auto; border-radius:0; width:7.5rem` to the tile's own `.sw` rule. |
| F2 | P2 | style-tile | At 1440 the page is 1,586 px wide (header, h1 and p overflow), and at 390 it is 1,466 px. | `tile4.js` | Clamp the scaled journey frame, and give `.tile` `min-width:0`. |
| F3 | P2 | atlas | After "Run it" (and on `/?q=…` at 390), Explore scrolls to the result at y≈372–451, so the tab bar is out of view. The result itself is visible, so this is acceptable. Noted against N1's rule that a tab opens at the top. | `link-1440-federated-after-run.png` | Optional: scroll to `.tabs` rather than to the result. |
| F4 | P2 | atlas | In the full-ranking scatter, the "Hot and contested" corner label sits under the dots. | `link-1440_topics_all.png` | Give the label a halo (paint-order stroke), or move it outside the plot. |
| F5 | P2 | atlas | At 1440×900 the top of Academia shows The tide, but none of "Picked by the data" (it starts at y 941). This follows the IA, so it is a note for Gate 2, not a defect. | `gate2-academia-top-1440.png` | None needed; or shorten The tide's chart. |

## Verdict
Any P0/P1 left on this PR: **yes, one: F1**, on the style tile only. It is a one-line CSS fix and
not visible to the public. Every page a visitor sees (index, atlas, 404) has no P0/P1 left. L6
is accepted only if #9 merges first or together with this PR.
