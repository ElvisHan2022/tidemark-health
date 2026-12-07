# Context and decisions so far

Carried over from the first working session (December 2026), so new sessions start from here.

## Goal
An open-source public site and database built on paper-atlas's research landscape: the
crowding/momentum 2x2 map, transparency about how it was built and how long it took, academia
and industry side by side, eventually a 3D view along the patient care cycle (MeSH/UMLS for the
stages), and in the long run connecting PhD researchers with companies. Value proposition:
tools such as Paperclip help you read what has been published; Tidemark shows what is gaining
ground faster than everything around it, and shows its working.

## What exists (in paper-atlas, branch claude/sharp-albattani-19w0nl, not yet merged)
- `refresh_counts.py`: OpenAlex (Life and Health Sciences only) and arXiv counts per field.
- `yearly_counts.py`: yearly counts 2010 on for all of medicine, AI in medicine, 26 fields (all
  and AI papers) and 38 backtest terms, articles and reviews only. It runs the whole chain.
- `baseline_growth.py`: growth divided by the baseline's growth (1.0 = kept pace).
  2021-2025: medicine x1.18, AI in medicine x3.18 (2.7 times the tide).
- `trend_shapes.py`: emerging, s-curve, steady, absorbed, burst-plateau, fad, from each count's
  share of its baseline; re-read on every refresh, changes logged, so absorption is continuous.
- `backtest_report.py`: first result 20 of 38 shapes, 21 of 33 take-off years within a year.
  Known weaknesses are listed in paper-atlas `docs/ROADMAP.md` section 8.
- `landscape/backtest_terms.json`: predictions frozen before counting, with logged amendments.

## Measurement notes
- AI papers = field query AND (machine learning OR deep learning OR artificial intelligence OR
  large language model OR neural network).
- OpenAlex stems quoted single words ("agentic" -> agent); use multi-word phrases.
- Misdated records: COVID-19 has ~167 papers dated 2015. Small pre-existence counts are noise.
- OpenAlex added ~800k deposited datasets in 2024-25; counting articles and reviews avoids it.
- Whitespace (large field, little AI) can mean "limited" as well as "ripe"; the opportunity
  weights (0.45 momentum, 0.35 whitespace, 0.20 uncrowded) are hand-chosen. Both belong in the
  Methodology tab.

## Tabs
- Academia: 2x2 map, yearly charts, shape histories.
- Methodology: baselines, excess growth, whitespace, weights, shape rules, backtest and misses,
  known noise.
- Media (separate at first): health trade press by RSS (STAT, Fierce, MobiHealthNews, Endpoints,
  Rock Health); NYT Article Search API and GDELT; incubators and VC funds (YC, a16z, a16z
  speedrun, Accel, Lightspeed: portfolio pages, theses, requests for startups, saved with dates);
  SEC Form D via EDGAR. Crunchbase/PitchBook optional and paid. No LinkedIn scraping.
- Timing (later): do papers lead announcements and funding rounds, by a few months?

## Paperclip (James Zou / GXL)
Overlaps with paper-atlas's search and reading, not with Tidemark. Possible uses: a better
absorption test (word gone from abstracts but still in methods sections, via full-text grep), a
second counter to cross-check OpenAlex, full text for paper-atlas's verifier. Pricing, limits
and reuse terms not yet checked.

## Next steps
1. Logged revision of the shape rules, then re-run the backtest.
2. Public export from paper-atlas into `data/` (no private scores).
3. Rebuild the 2x2 map (the v0 source was lost) and the Academia and Methodology tabs.
4. Licence (e.g. MIT for code, CC-BY for data) and GitHub Pages.
5. Scheduled refresh on the owner's laptop so shape history persists.
