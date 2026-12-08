# Tidemark IA and copy (redesign round 1)

For laypeople: a curious patient, a journalist, a PhD applicant. Each Academia section opens
with one or two plain sentences. The method lives in Methodology. Built on design/AUDIT.md.
Headings use Cambria and body text uses Source Sans Light. Copy reads like a research note:
no hype and no exclamation marks.

**Placeholders.** All are filled from `data/` at load time and never typed in by hand:
`{start}`/`{end}` = meta.topics.window (2021/2025) · `{ai_growth}`, `{med_growth}`, `{ai_excess}`,
`{ai_n_start}`, `{ai_n_end}` = growth.csv row `ai_medicine`, start={start}, end={end} (growth,
baseline_growth, excess, n_start, n_end) · `{share_start}`/`{share_end}` and their years = yearly_counts.csv
ai_medicine ÷ medicine · `{n_topics}` = rows in topics.csv · `{n_fields}` = rows in fields.csv ·
`{bt_ok}`/`{bt_n}` = backtest.csv shape_ok=True / rows · `{exported}`, `{last_full_year}` = meta.json.

## 1. Site map

```
/ (index.html) LANDING: one long page over the animated gradient, no tabs
  #hero        What Tidemark is                    palette hero
  #how-fast    The tide (one big number)           palette tide
  #spreading   Where AI is spreading fastest (top 3)  palette topics
  #journey     Built in the lab, rarely at the bedside palette journey
                 └ #journey-slot  ← SLOT for the 3D patient-journey visual (full width, l-wide)
  #how         How it works: Count / Compare / Check  palette how
  #look        Look for yourself (primary CTA)     palette end
  header: Tidemark · Academia · Explore a term · Methodology · theme

/atlas.html: THE MAP PAGE. Header "← Tidemark home", tabs. Media and Hiring show as "soon"
  #academia (tab)
    #tide            The tide                (new id)
    #topics-sec      Picked by the data      top 5 + switch; "Show all {n_topics} topics"
      #topics-all    full ranking: map + table (new id; a link to it opens the list expanded)
    #watchlist-map   Watchlist map           (new id) 2D/3D, legend, "How to read the map"
    #field-sec       Field                   detail; deep link #field=<id>
    #watchlist-table All watchlist fields    (new id) top 5 + "Show all {n_fields} fields"
    #shapes          Shapes                  (new id) top 6 + filter
  #explore (tab)     Your term (#ex-out) · Tips · Limits · Suggest
  #methodology (tab)
    #in-short · #who-chooses · #term-log · #counted (new) · #baselines (new) · #map-method (new)
    #shape-rules · #backtest (#bt-score) · #weaknesses (new) · #change-log · #files
/404.html  "This page has moved or never existed." → Tidemark home · Open the research map
```

Routing rule: any hash that is not an id on the landing redirects to `atlas.html` with its
query and hash (this fixes audit P1-1). Landing ids above must never be reused on atlas.html.
The landing's redirect list can then be replaced by "not one of my ids".

## 2. User flows

**(a) First visit: landing → Academia → a field**
1. Opens `/`. The hero says what Tidemark is, with one primary button and a scroll cue.
2. Scrolls. The gradient shifts colour per section: the tide number, the top 3 topics, the
   patient-journey visual, the three steps.
3. At `#look`, presses **Open the research map** → `atlas.html#academia`.
4. Reads The tide, then the top 5 in Picked by the data. Ignores "How this works" for now.
5. Picks a dot on the Watchlist map, e.g. ECG AI. The URL becomes `#field=ecg` and the page
   scrolls to Field. The table opens out if that row was hidden.
6. Reads the two yearly charts and the shape line. "← Tidemark home" goes back.

**(b) An old shared link**
1. `/?q="federated learning"&base=ai#academia` hits the landing. The head script sees `?q=`
   and replaces the URL with `atlas.html?q=...#academia`. Nothing flashes and the back button skips it.
2. The hash wins, so Academia shows. Explore is pre-filled but does not run (as on main).
3. NEW: a one-line notice above The tide reads: *This link includes a search for "federated learning".
   [Run it in Explore a term]*. Pressing it opens `#explore` and runs the search.
4. `/#field=ecg` → `atlas.html#field=ecg` → Academia. The ECG AI detail is drawn and scrolled
   into view, and the URL stays `#field=ecg` so it can be shared again.
5. An unknown field `#field=xyz` opens Academia with the field notice (section 5).

**(c) A skeptic checks the method**
1. On the landing, scrolls to `#how` (or uses the hero link "How it works").
2. The "Check" step shows "{bt_ok} of {bt_n} right so far". Presses **See the misses** →
   `atlas.html#backtest`.
3. Reads the score sentence and the misses list. Opens the top 6 charts, then
   **Show all {bt_n} terms**, or the table inside "All {bt_n} terms as a table".
4. Moves on to Known weaknesses, the Change log (dated reasons), and Data, where every CSV
   comes with its source commit.
5. Optional: **Methodology** at the top of the tab → In short → Who chooses what is counted.

## 3. Landing sections

| # | id | Job | Headline (exact) | Body (exact) | Number shown | CTA |
|---|---|---|---|---|---|---|
| 1 | hero | Say what this is in one breath | Where AI in healthcare research is moving. | Tidemark counts medical research papers every year and asks one question of each count: is it growing faster than the tide of medicine around it? | none (kicker "Beta · open data") | **Open the research map** → atlas.html#academia · link "How it works" → #how |
| 2 | how-fast | One fact that makes the idea concrete | AI in medicine grew {ai_growth}× from {start} to {end}. Medicine grew {med_growth}×. | That is {ai_excess} times as fast as the field around it: {ai_n_end} AI papers in {end}, up from {ai_n_start}. Medicine's own growth is the baseline, the yardstick every number here is measured against. | growth.csv ai_medicine row; source line "OpenAlex · growth.csv" | link "See it year by year" → atlas.html#tide |
| 3 | spreading | Show that the data, not us, picks the topics | Where AI is spreading fastest | All {n_topics} health research topics are ranked the same way, by how fast their AI papers grew compared with AI in medicine overall. Nobody chose these three. | top 3 of topics.csv by "#n by ai growth": label + "AI papers {ai_start} → {ai_end}, {ai_excess} times the pace of AI in medicine" | link "See the full ranking" → atlas.html#topics-all |
| 4 | journey | Put the numbers on a human path (visual slot) | Built in the lab, rarely at the bedside | Most AI tools in medicine are built and tested, but few reach a patient's path through care. This view follows that path, stage by stage. | none yet; the visual thread decides (kicker "Coming next" until it ships) | none until the visual ships; then "Follow the path" |
| 5 | how | Earn trust: say how it is done and that it is checked | Three steps, all in the open | **Count.** Papers per year from OpenAlex, an open index of research, from 2010 on. **Compare.** Every count is set against the growth of medicine as a whole, so a field only stands out if it outgrows the tide. **Check.** Predictions were written down before counting, then scored: {bt_ok} of {bt_n} right so far, and the misses are published too. | backtest.csv | **Read the method** → atlas.html#methodology · link "See the misses" → atlas.html#backtest |
| 6 | look | Hand off to Academia | Look for yourself. | Explore the map, count your own term, or download every number under CC BY 4.0. | stamp: "Data exported {exported}, counting papers through {last_full_year}." | **Open the research map** (primary) · "Count your own term" → #explore · "Code and data" → GitHub |

Kickers stay as they are: "The tide", "Picked by the data, not by us", "How it works". The
footer line keeps the author credit and the shadergradient credit. With no JS, `#how-fast`
shows the fallback sentence "AI research in medicine is growing several times faster than
medicine itself." The top 3 list is hidden, and the link reads "See the ranking".

## 4. Plain-language summaries (`.plainer`, ≤35 words)

- **The tide.** How much of medical research uses AI, year by year. Medicine as a whole is the
  *baseline*, the yardstick everything here is measured against. AI is rising much faster than it.
- **Picked by the data.** Every health research topic, ranked by how fast its AI papers grew
  compared with AI in medicine overall. Switch to rank all papers against medicine as a whole.
  Nobody chose this list. [How this works](#who-chooses)
  - Switch labels stay "AI spreading fastest" (default) / "Growing fastest overall". Each row's
    line already says which yardstick it uses.
  - Expanded `#topics-all` keeps only the lede, the map, the table and one line: *Ranks compare
    these topics with each other. [How this works](#who-chooses)*. The "Two baselines…" paragraph
    and the region counts move to `#who-chooses` (audit P1-5).
- **Watchlist map.** {n_fields} areas chosen by hand to follow. Higher means more *momentum*
  (growing faster than the others). Further right means more *crowding* (more AI papers already).
  Pick a dot to see its history.
- **Field.** One watchlist area up close: papers per year, AI papers per year, and the *shape*
  of its growth, meaning whether it is still taking off, levelling out or fading.
- **All watchlist fields.** The same {n_fields} areas as a table you can sort, fastest-growing
  first. Under "vs medicine", 1.0 means a field kept pace with medicine. 2.0 means it grew twice as fast.
- **Shapes.** Is each area still taking off, levelling out or fading? Each small chart is its
  slice of all medical papers each year. The shape names the pattern that line makes.
- **Explore a term.** Type any word or phrase to see how many papers used it each year, and
  whether it grew faster than medicine. Your browser asks OpenAlex directly, and nothing is saved here.
- **Methodology (top).** How every number here is made: what is counted, what it is compared
  with, and how the rules were tested before the results were known, misses included.

## 5. Microcopy

**Disclosures.** All of these use the `.more` pill with `aria-expanded` and `aria-controls`. Counts
come from the data. The label names what you will get.
| List | Closed | Open |
|---|---|---|
| Picked by the data | Show all {n_topics} topics | Show the top five |
| Full topic table | Show all {n} topics | Show the first 25 |
| Watchlist table | Show all {n_fields} fields | Show the top five |
| Shapes (per filter) | Show all {n} fields | Show the top six |
| Backtest charts (new) | Show all {bt_n} terms | Show the top six |
| Term log | Show all {n} entries | Show the latest 12 |
The hidden caption follows the state: "Top 5 of {n_fields} fields, sortable" / "All {n_fields} fields, sortable".

**Landing CTAs:** "Open the research map" (primary, hero and end) · "How it works" · "See it
year by year" · "See the full ranking" · "Read the method" · "See the misses" · "Count your own
term" · "Code and data". The scroll cue keeps "scroll" (aria-hidden).

**Empty and error states**
- Field, nothing picked: "Pick a field on the map or in the table to see its history here."
- Unknown `#field=xyz`: "There is no field called "xyz" on the watchlist. Pick one below."
- Topics not exported: "The ranking of every health topic arrives with the next data refresh.
  Until then, the watchlist below is the only map."
- Topic search, no match: "No topic matches "{q}". Try a shorter word, or clear the search."
- Shared search notice (flow b): "This link includes a search for "{q}". [Run it in Explore a term]"
- Data failed (landing): "The numbers could not load here. The map and method are one click
  away." If the page was opened as a file, add: "Serve the folder instead (python -m http.server)."
- Data failed (atlas): keep the current stamp text.
- 3D map failed: "The 3D map could not load here. Showing the 2D map, which has the same data."
  The 2D map is then switched on.
- Explore: keep "Asking OpenAlex…" and the allowance and key messages. The load error becomes
  "The search could not start in this browser. The map and method still work."
- 404: "This page has moved or never existed." → "Tidemark home" · "Open the research map".

## 6. Open questions for Elvis

1. **Naming.** A layperson may not read "Academia" as "research papers". Should the tab stay
   "Academia" (it matches Media and Hiring later) with the CTA "Open the research map", or be renamed?
2. **A topic about our own subject.** "Artificial Intelligence in Healthcare and Education" is #2
   on the AI-growth list and #1 overall. Keep it in the landing's top 3, or show it with a note?
3. **Old search links.** For `?q=...#academia`, is the "Run it in Explore" notice right? Or should
   these links open Explore and run the search straight away, as `?q=` alone already does?
4. **Leaving the site.** Topic names link out to openalex.org in a new tab. Keep that, or open
   the topic's row in the full ranking and put the OpenAlex link there?
5. **Soon tabs.** Should Media and Hiring (the hiring signal you raised: postdoc, assistant and
   tenured posts, weighted by rank) appear as greyed "soon" tabs now, or stay hidden until they have data?
