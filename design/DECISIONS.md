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
