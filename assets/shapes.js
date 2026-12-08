// The shape rules and the baseline comparison, line for line as paper-atlas's
// trend_shapes.classify and baseline_growth.compare, so a visitor's own search is read
// exactly like the published counts. Settings come from data/meta.json.

// counts, base: {year: papers}; last: last full year
export function classify(counts, base, last, s, minCount) {
  const share = {};
  for (const y of Object.keys(base).map(Number).sort((a, b) => a - b)) {
    if (y <= last && base[y]) share[y] = (counts[y] || 0) / base[y];
  }
  const years = Object.keys(share).map(Number);
  const eligible = years.filter(y => (counts[y] || 0) >= minCount);
  if (!eligible.length) return ["too few", {}];
  const first = eligible[0];
  if (first > last - s.emerging_years) return ["emerging", { takeoff: first }];
  const span = {};
  for (const y of years) if (y >= first) span[y] = share[y];   // earlier years are misdated noise
  const spanYears = Object.keys(span).map(Number);
  const peakYear = spanYears.reduce((a, y) => (span[y] > span[a] ? y : a), spanYears[0]);
  const peakPapers = Math.max(...spanYears.map(y => counts[y] || 0));
  const d = {
    peak_year: peakYear, takeoff: takeoff(span),
    share_vs_peak: span[last] / span[peakYear], papers_vs_peak: (counts[last] || 0) / peakPapers,
  };
  if (d.share_vs_peak >= s.near_peak) {
    const step = Math.min(s.rise_span, last - first);
    let best = 0;
    for (const y of spanYears) if (y + step <= last && span[y]) best = Math.max(best, span[y + step] / span[y]);
    return [best >= s.rise_ratio ? "s-curve" : "steady", d];
  }
  if (d.papers_vs_peak >= s.hold) return ["absorbed", d];
  const recent = [last - 2, last - 1, last].filter(y => y in span).map(y => span[y]);
  const settled = Math.min(...recent) > 0 && Math.max(...recent) / Math.min(...recent) <= s.settled;
  if (d.share_vs_peak >= s.fad_floor && settled) return ["burst-plateau", d];
  return ["fad", d];
}

function takeoff(span) {
  const peak = Math.max(...Object.values(span));
  return Number(Object.keys(span).find(y => span[y] >= peak / 4));
}

// Growth over one window against the baseline's growth; mirrors baseline_growth.compare.
export function compare(counts, base, start, end, minCount) {
  const n0 = counts[start] || 0, n1 = counts[end] || 0, b0 = base[start] || 0, b1 = base[end] || 0;
  const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  const row = { start, end, n_start: n0, n_end: n1, growth: null, baseline_growth: b0 ? round(b1 / b0, 3) : null,
    excess: null, share_end: b1 ? round(n1 / b1, 6) : null, note: "" };
  if (n0 < minCount) { row.note = n1 >= minCount ? "new" : "too few"; return row; }
  row.growth = round(n1 / n0, 3);
  if (row.baseline_growth) row.excess = round(row.growth / row.baseline_growth, 3);
  return row;
}
