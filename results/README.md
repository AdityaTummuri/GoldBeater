# Test results

29 December 2026.

| File | What it is |
|---|---|
| `unit-tests.txt` | 17 automated tests, all passing |
| `stress-text-over-art.txt` | Text over artwork, measured from pixels: 42 brands x 3 pages x 2 screen sizes. 251 of 252 pass. The last is a rounding hair under 4.5 |
| `browser-readability.txt` | Contrast, field labels, aligned numbers and tap targets on 24 sample pages. No faults |
| `code-review.md` | 20 findings from a separate reviewer. 1, 2, 5, 6, 9 and 16 are fixed |
| `design-critique/` | Scores, 12 changes and tested CSS from a separate design critic. Not applied yet |
| `six-sites.png` | First screen of each look, photographed before the last contrast fixes |
| `apps-dashboards-documents-games.png` | The other kinds in each look |
| `haiku-bikes-comparison.png` | Same brief, Haiku alone and with Goldbeater |
| `everything.zip` | Full sample brands, all Haiku runs, screenshots, outside audit data and earlier stress runs |

## Haiku runs
One run each. Content tokens are estimated at four characters each.

| Brief | Made | Session tokens | Time | Result |
|---|---|---|---|---|
| Bike shop, with Goldbeater | site, dashboard, README | 86,516 | 28 s | All made first time. About 600 tokens of content |
| Bike shop, Haiku alone | same | 101,217 | 76 s | Worked, sums correct, typical AI look. About 7,200 tokens |
| Pottery classes | site, app, document | 84,857 | 22 s | All made first time. Given the software look, since fixed |
| Pagewise | site, README, dashboard, game | 87,820 | 32 s | All made first time |
| Clean up its own page | one page | 93,141 | 53 s | 47 to 100 in one round. Invented claims were missed, since fixed |

The saving on a whole session is far smaller than the saving on content, because reading instructions costs tokens either way.

## Outside check: Unslop 2.1.2
Our samples first scored 41 out of 100, below Haiku alone at 55. After fixes they score 52 to 55. Haiku's set had two pages and ours five.

We measured the disputed points in a real browser. Most were false alarms: it reads code without opening the page, so it missed inherited styles and labels. It takes points off for every repeat, and lists some faults twice. These points were fair and are fixed: raw colour codes, missing pressed states and small links. The browser check also found one faint label.
