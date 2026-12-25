# Tidemark

**Status: beta, under construction.**

An open map of where AI in healthcare research is moving: which areas grow faster than the
literature around them, which are crowded, which are taking off, and which are fading or being
absorbed into everyday practice. Every number comes with how it was made, and the predictions
behind the method are written down before the data is counted, then scored in public.

The numbers are produced by [paper-atlas](https://github.com/ElvisHan2022/paper-atlas) from open
sources (OpenAlex, arXiv) and exported here. This repository holds the website and the open data.

## The site

Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages as is. Every page
reads the files in `data/` when it loads, so a new export updates every chart.

- `index.html`: the landing page, a short scrolling introduction over an animated gradient
  (plain WebGL after ruucm/shadergradient; GSAP 3.15.1 ScrollTrigger and Lenis 1.3.30 for the
  scroll, both pinned). It works without them, with reduced motion, and without WebGL.
- `atlas.html`: the research map. **Academia** (the tide, the data-picked topic ranking, the
  watchlist map in 2D or 3D with three.js 0.187.0, a page per field, shapes), **Explore a term**
  and **Methodology** (every formula in plain language, the backtest with every miss, known
  weaknesses and a dated change log). Old links such as `/#academia` or `/?q=...` forward here.
- `constellation.html`: the keyword constellation, a 3D star map (three.js 0.187.0) of which
  keywords share papers. Hover, search, trace a path between two ideas, or play the years. Data
  in `data/keyword_*.csv`; a text list replaces the map where WebGL is missing.
- `journey.html`: a draft 3D view of AI papers along a patient's path through care.
- `design/`: the redesign's audit, IA, wireframes, decisions and style tile. Colours and effect
  settings live only in `design/tokens.json`; after editing it run
  `python scripts/build_tokens.py` (and `python scripts/check_contrast.py` for the landing text).

To look at it locally, serve the folder (the charts are read with `fetch`, which browsers block
for files opened directly):

    python -m http.server 8000      # then open http://127.0.0.1:8000

## Licence

Code: MIT (`LICENSE`). Data in `data/`: CC BY 4.0 (`data/LICENSE`).

Planned tabs: **Academia** (the field map and yearly trends), **Methodology** (how every number is
made, including what it gets wrong), **Media** (news, incubators, VC funds, funding rounds), and
later **Timing** (whether research leads funding, and by how much).
