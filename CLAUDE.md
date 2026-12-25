# Tidemark

Public website and open dataset showing where AI in healthcare research is moving, measured
against baselines. Beta. The numbers come from paper-atlas (ElvisHan2022/paper-atlas), which
stays the engine; this repo only presents them. Background and decisions so far:
`docs/CONTEXT.md`. Read it before larger changes.

## Rules
- IMPORTANT: the repo is public. Never commit API keys, `.env`, personal fit or entry scores,
  career targets or anything from paper-atlas's `landscape/private/`. Data arrives here only
  through paper-atlas's public export.
- Commits are authored as the repo owner (ElvisHan2022), with no AI co-author or
  "Generated with" lines.
- Plain HTML/CSS/JS, no build step, so the site can be served by GitHub Pages as is. External
  libraries pinned to exact versions. Data as plain CSV/JSON files under `data/`.
- Every chart says where its numbers come from; the Methodology tab explains each formula in
  plain language, including known weaknesses and backtest misses.
- Methods change only with a dated, logged reason (never silently), as in paper-atlas's
  `landscape/backtest_terms.json`.
- Ask before adding a paid data source or one that needs a key. Never scrape sites whose terms
  forbid it (LinkedIn, news paywalls); use official APIs, RSS or open data.

## Planned layout
- `index.html` landing page; `atlas.html` the map (tabs: Academia, Explore a term, Methodology;
  Media and Timing later); `constellation.html` keyword map;
  `journey.html` patient-journey draft; `404.html`
- `design/tokens.json` the only place colours live; `python scripts/build_tokens.py` regenerates
  `assets/tokens.css` and `assets/tokens.js`
- `data/` exported counts, growth, shapes and backtest from paper-atlas
- `docs/CONTEXT.md` decisions, plan and open questions
