# Tidemark data

Exported by `public_export.py` in [paper-atlas](https://github.com/ElvisHan2022/paper-atlas); do not edit by hand. `meta.json` says when, from which commit, and with which settings.

Every column below is on an allowlist; anything not listed never leaves paper-atlas.

## absorption_checks.json

Pairs of counts that test whether a word is being absorbed by another, copied as is from paper-atlas's landscape/absorption_checks.json.

## backtest.csv

The shape detector scored against expectations frozen before any count was fetched (backtest_terms.json). Misses stay as misses.

| Column | Meaning |
|---|---|
| `id` | backtest term, as in yearly_counts.csv |
| `group` | kind of term, e.g. AI methods; AI methods are measured against AI in medicine, the rest against all of medicine |
| `expect` | the shape expected in advance |
| `shape` | the shape detected today |
| `shape_ok` | True when they match |
| `rise` | the take-off year expected in advance, empty when none was expected |
| `takeoff` | the take-off year detected |
| `rise_ok` | True when within the tolerance in meta.json; empty when either is missing |
| `flagged` | first year the replay would have called it rising |
| `lead` | rise - flagged: years of warning (negative = late) |
| `path` | how the shape read as of each year |

## backtest_terms.json

The frozen expectations, with the reason they were frozen and any logged amendments, copied as is from paper-atlas's landscape/backtest_terms.json.

## fields.csv

The crowding/momentum map: count-based metrics for each mapped research field. Percentiles are among the mapped fields only (0-100).

| Column | Meaning |
|---|---|
| `id` | field id, as in yearly_counts.csv level=field |
| `label` | field name |
| `momentum` | percentile of growth 2021-25 (all papers, AI papers, arXiv where there are enough), averaged |
| `crowding` | percentile of AI papers in 2025 |
| `whitespace` | percentile of all papers per AI paper in 2025; high can mean 'open' or 'limited' |
| `evidence_maturity` | percentile of randomised trials per paper |
| `growth` | papers 2025 / papers 2021 |
| `ai_growth` | AI papers 2025 / AI papers 2021 |
| `arxiv_growth` | arXiv growth adjusted for arXiv's own growth; empty with too few papers |
| `ai_share_2025` | AI papers / all papers in 2025 |
| `rct_index` | randomised trials / papers in 2025 |
| `opportunity` | 0.45 momentum + 0.35 whitespace + 0.20 (100 - crowding); the weights are hand-chosen |
| `quadrant` | where the field sits on the 2x2 map |
| `query` | the PubMed query that defines the field |

## growth.csv

Growth of each count over fixed windows, divided by the growth of its baseline. 1.0 = kept pace with the level it belongs to, 2.0 = grew twice as fast.

| Column | Meaning |
|---|---|
| `level` | as in yearly_counts.csv |
| `id` | as in yearly_counts.csv |
| `label` | as in yearly_counts.csv |
| `kind` | as in yearly_counts.csv |
| `baseline` | the id it is measured against: medicine or ai_medicine |
| `start` | first year of the window |
| `end` | last year of the window |
| `n_start` | papers in the start year |
| `n_end` | papers in the end year |
| `growth` | n_end / n_start; empty when n_start is below the minimum count |
| `baseline_growth` | the same ratio for the baseline |
| `excess` | growth / baseline_growth |
| `share_end` | n_end as a fraction of the baseline's papers in the end year |
| `note` | new = too few papers at the start to make a ratio but enough at the end; too few = too few at both ends |

## keyword_links.csv

Pairs of keywords that share papers far more often than chance would give. A link means 'studied together', never 'causes'.

| Column | Meaning |
|---|---|
| `a` | id of one keyword |
| `b` | id of the other |
| `shared` | papers with both, over the link window in meta.json |
| `lift` | shared / the number expected if the two keywords were unrelated |
| `strength` | normalised pointwise mutual information, 0 to 1; ranks the links |
| `by_year` | papers with both per year, space-separated |

## keyword_papers.csv

The two most cited papers behind each link, so it can be checked.

| Column | Meaning |
|---|---|
| `a` | as in keyword_links.csv |
| `b` | as in keyword_links.csv |
| `paper` | OpenAlex id (https://openalex.org/W...) |
| `title` | title of the paper |
| `year` | publication year |

## keyword_terms.csv

The keyword constellation: OpenAlex keywords on the most AI-in-health papers in the last full year, plus the fastest growers. Spellings are merged and words that say nothing about the subject are left out; every such choice is in keyword_words.json.

| Column | Meaning |
|---|---|
| `id` | stable identifier, used in the page's links |
| `label` | the keyword as shown |
| `group` | group found by community detection on the links; 1 has the most papers |
| `group_label` | a hand-written name for the group |
| `papers` | AI papers with this keyword, last year of the growth window |
| `papers_start` | the same, first year of the growth window |
| `growth` | papers / papers_start; empty when papers_start is below the minimum count |
| `excess` | growth / growth of all AI papers over the same years |
| `rising` | yes = grew at least twice as fast as AI in medicine; new = too few papers at the start to compare |
| `why` | why it is on the map: its rank by papers, or among the fastest growers |
| `by_year` | papers per year, space-separated, for the years in meta.json |

## keyword_words.json

The hand choices behind the constellation, copied as is from paper-atlas's landscape/keyword_words.json: merged spellings, words left out and why, group names.

## meta.json

When and from what this export was made, and every setting the numbers depend on.

## shape_history.csv

Every shape change seen by a scheduled refresh, appended, never rewritten.

| Column | Meaning |
|---|---|
| `date` | date of the refresh that first saw it |
| `level` | as in yearly_counts.csv |
| `id` | as in yearly_counts.csv |
| `kind` | as in yearly_counts.csv |
| `shape` | the new shape |
| `previous` | the shape before; empty the first time a count was seen |

## shapes.csv

The shape of each count's history, read from its share of its baseline year by year.

| Column | Meaning |
|---|---|
| `level` | as in yearly_counts.csv |
| `id` | as in yearly_counts.csv |
| `label` | as in yearly_counts.csv |
| `kind` | as in yearly_counts.csv |
| `baseline` | as in growth.csv |
| `shape` | too few, emerging, s-curve, steady, absorbed, burst-plateau or fad |
| `takeoff` | first year the share reached a quarter of its peak |
| `peak_year` | year of the highest share |
| `share_vs_peak` | latest share as a fraction of the peak share |
| `papers_vs_peak` | latest papers as a fraction of the most papers in any year |
| `path` | how the shape read as of each year since 2013, changes only |

## term_log.csv

Every addition to what is counted, with its date and reason: hand-picked watchlist fields and backtest terms (from landscape/term_log.csv) and topics entering or leaving the data-picked list (logged by topic_scan.py). Appended, never rewritten.

| Column | Meaning |
|---|---|
| `date` | when it was added, changed or removed |
| `list` | watchlist (chosen by hand), backtest (chosen by hand to test the rules), absorption-check (an old word and its possible replacement, chosen by hand), data-picked (chosen by rank) or suggested (proposed by a visitor) |
| `id` | as in yearly_counts.csv |
| `label` | human-readable name |
| `action` | added, changed or removed |
| `reason` | why, in plain words |
| `source` | hand, topic_scan.py, or the link to the public suggestion |

## topics.csv

Every OpenAlex topic in the Life and Health Sciences with enough papers, ranked the same way with nobody choosing. Growth is over the last window in meta.json; percentiles are among these topics only (0-100).

| Column | Meaning |
|---|---|
| `id` | OpenAlex topic id, e.g. T10001 (https://openalex.org/T10001) |
| `label` | OpenAlex's name for the topic |
| `subfield` | OpenAlex subfield the topic belongs to |
| `field` | OpenAlex field the topic belongs to |
| `n_start` | papers whose primary topic it is, first year of the window |
| `n_end` | the same, last year of the window |
| `growth` | n_end / n_start; empty when n_start is below the minimum count |
| `excess` | growth / growth of all of medicine over the same years |
| `ai_start` | of those papers, the ones using an AI term, first year |
| `ai_end` | the same, last year |
| `ai_growth` | ai_end / ai_start; empty when ai_start is below the minimum count |
| `ai_excess` | ai_growth / growth of all AI in medicine |
| `ai_share_end` | ai_end / n_end |
| `momentum` | percentile of growth and of AI growth, averaged where both exist |
| `crowding` | percentile of ai_end |
| `whitespace` | percentile of papers per AI paper in the last year |
| `quadrant` | where the topic sits on the 2x2 map, by the same rules as the fields |
| `picked` | why it was picked for yearly counts, e.g. '#3 by growth'; empty if not |

## yearly_counts.csv

Papers per publication year, 2010 on, at every level growth is compared against. OpenAlex articles and reviews in the Life and Health Sciences only.

| Column | Meaning |
|---|---|
| `level` | medicine (every paper), ai_medicine (papers using any AI term), field (a hand-picked watchlist field), term (a backtest term), check (one side of an absorption check: an old word or the new word that may replace it) or topic (an OpenAlex topic picked by the data, see topics.csv) |
| `id` | stable identifier within its level |
| `label` | human-readable name |
| `kind` | all = every matching paper; ai = only those that also use an AI term |
| `year` | publication year |
| `count` | number of papers (0 where OpenAlex found none) |
| `partial_year` | True for the current year, which is still filling up; never compared with full years |
| `query` | the OpenAlex title-and-abstract search used, empty for all of medicine; primary_topic.id:T... for a topic, counted by OpenAlex's own topic label |
