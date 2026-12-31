# Haiku 5.5 with and without Goldbeater

What Claude Haiku 5.5 at medium effort made from `test/evals/briefs/wine.md` on 31 December 2026, at commit `d49c834`. One run in each arm, kept here with its pages. It is not counted in `results/haiku/results.md`.

| Whole session | Alone | With Goldbeater |
|---|---|---|
| All tokens | 134,798 | 44,833 |
| Output, thinking included | 18,530 | 4,822 |
| Cost | $0.0159 | $0.0070 |
| Seconds | 72.7 | 22.6 |

Both arms show all 36 facts that `check.py` looks for, read from the page source. No page was opened in a browser.

Seen in the code of the Goldbeater pages:

- The site and the guide do not match. The site was composed for the brand; documents still use one of the eight looks, here `oxblood`.
- The site does not link to the guide.
- The site gives the 18 walk-in seats four times.

To run it again: `node test/evals/run.mjs --arm alone --model haiku --effort medium --only wine --smoke --out DIR`, then the same with `--arm goldbeater --goldbeater .`.
