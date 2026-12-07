# Tidemark

**Status: beta, under construction.**

An open map of where AI in healthcare research is moving: which areas grow faster than the
literature around them, which are crowded, which are taking off, and which are fading or being
absorbed into everyday practice. Every number comes with how it was made, and the predictions
behind the method are written down before the data is counted, then scored in public.

The numbers are produced by [paper-atlas](https://github.com/ElvisHan2022/paper-atlas) from open
sources (OpenAlex, arXiv) and exported here. This repository holds the website and the open data.

## The site

`index.html` is the whole site: plain HTML, CSS and JavaScript with no build step, served by
GitHub Pages as is. It reads the files in `data/` when it loads, so a new export updates every
chart. Two tabs so far:

- **Academia**: how fast AI in medicine is growing against medicine as a whole, the field map
  (2D, or 3D with whitespace as a third axis, built with three.js 0.187.0 and loaded only when
  shown), a page per field, a sortable table and every field's shape.
- **Methodology**: how every number is made, in plain language, the backtest with every miss,
  known weaknesses and a dated change log.

To look at it locally, serve the folder (the charts are read with `fetch`, which browsers block
for files opened directly):

    python -m http.server 8000      # then open http://127.0.0.1:8000

## Licence

Code: MIT (`LICENSE`). Data in `data/`: CC BY 4.0 (`data/LICENSE`).

Planned tabs: **Academia** (the field map and yearly trends), **Methodology** (how every number is
made, including what it gets wrong), **Media** (news, incubators, VC funds, funding rounds), and
later **Timing** (whether research leads funding, and by how much).
