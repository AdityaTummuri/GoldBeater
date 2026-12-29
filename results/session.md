# What a whole session costs, and how to make it shorter

29 December 2026. Claude Code 2.1.358, Codex CLI 0.180.0, Antigravity CLI.

## Result

**One `make` call now takes the brand and every file.** The shape of each kind is in the tool text, so no lookup comes first.

| Model | Runs before, after | Requests | Whole session, thousand tokens | Output, thousand | Cents | Seconds |
|---|---|---|---|---|---|---|
| Claude Haiku | 7, 6 | 5 to **3** | 133 (109-147) to **81** (79-82) | 5.7 to 4.0 | 0.76 to 0.53 | 30 to 19 |
| Claude Sonnet | 1, 3 | 5 to **3** | 133 to **77** (77-77) | 3.4 to 2.3 | 11.2 to 7.8 | 60 to 16 |
| Codex gpt-6-luna (smallest listed) | 5, 3 | 7 to **3** | 69 (59-97) to **28** (28-29) | 1.6 to 1.1 | not given | 49 to 28 |
| Codex gpt-6.3-astra (first in its list) | 1, 1 | 10 to **6** | 128 to **61** | 2.2 to 1.1 | not given | 67 to 41 |
| Gemini Helium, medium | 3, 3 | 6 to **3** | 124 (104-181) to **60** (58-61) | 6.6 to 4.7 | not given | 85 to 38 |

Median, with the range in brackets. A row with one run on a side is a single comparison, not a result.

- **The target of 2 requests was not kept as the default.** It works on Haiku (4 of 6 runs) if the client always loads `make`. It cost no less money, and it adds about 1,050 tokens to every request of every other session.
- **No loss in facts.** Haiku showed 204 of 204 facts after and 240 of 240 before.
- **Not covered:** see "Still missing" at the end.

## Where the tokens go

Median context of each request before the change, in thousand tokens, and what was new in it:

| Request | Haiku | Gemini | What happens |
|---|---|---|---|
| 1 | 23.8, 8.5 new | 16.0, 16.0 new | Loads the skill and looks up the tools. About 300 to 400 tokens of output |
| 2 | 25.7, 1.9 new | 17.2, 3.1 new | Haiku: brand and slots. Gemini: more tool files |
| 3 | 27.1, 1.5 new | 18.1, 2.5 new | Haiku: make. Gemini: brand and slots |
| 4 | 29.7, 2.6 new | 19.1, 3.1 new | Haiku: corrections or the final message. Gemini: make |
| 5 and later | 32.4 | 23.5 to 26.4 | Corrections and the final message |

- **The client is the largest part.** Claude Code sends about 23.8 thousand tokens before Goldbeater does anything. Our tool list, slots and skill are under 2 thousand together, but each lookup sends everything again.
- **Tools are looked up first in all three clients.** Claude Code uses tool search, Antigravity opens one file per tool, and Codex spends a request before its first call. That request is outside our control unless the client always loads the tool.
- **On Haiku, output costs more than rereading.** From the reported costs, one output token costs about as much as 50 cached ones. A saved request is worth about 500 output tokens, so thinking (1.7 thousand after the change) matters as much as the number of requests.
- **Codex luna called one or two tools at a time.** Its longest runs then opened the finished files, which added about 4 thousand tokens.

## Designs tried on Haiku

Wine bar (site and document) and running event (site, document and game), in turn, with Claude Code's normal tool set.

| Design | Runs | Requests | Session, thousand | Thinking, thousand | Cents | Seconds | Facts |
|---|---|---|---|---|---|---|---|
| Before: brand, slots, make | 7 | 5 (4-5) | 133 (109-147) | 2.7 | 0.76 (0.53-0.79) | 30 | 240/240 |
| One call, skill loads by itself | 8 | 3 (3-4) | 85 (81-114) | 2.0 | 0.56 (0.52-0.65) | 31 | 267/272 |
| **One call, skill only by name (kept)** | 6 | 3 (3-3) | 81 (79-82) | 1.7 | 0.53 (0.44-0.53) | 19 | 204/204 |
| The same, `make` always loaded | 6 | 2 (2-3) | 60 (58-87) | 2.5 | 0.57 (0.53-0.85) | 24 | 203/204 |

Earlier wordings of the last two gave 81 and 73 thousand tokens. One always-loaded run took 7 requests, because the model edited the finished file by hand. The reply now says to correct words with `set` only.

- **The skill cost more than it gave.** The model loaded it, sometimes in a request of its own, to read what the tool text now says. It still opens when a user types its name.
- **Goldbeater is found without being named.** The same two briefs without "Use Goldbeater" led to `make` in 2 of 2 runs, also with 3 requests.
- **Returning slots from `brand` was not built.** Claude and Gemini already asked for both in one request, so it would save nothing there.

## Repairs that removed a second call

Each came from a real run:

- Facts strung on middle dots are joined with commas (Gemini, Codex).
- A menu of more than six rows sent as a software screen becomes a list. Before, two dishes were lost (Haiku).
- A button that says "Call" gets the phone link, and "Read the race day sheet" links to the document made in the same call (Haiku).
- An unknown look or unreadable colour is put right and mentioned, so the content need not be sent again. This one is a precaution, not from a run.
- If one file fails, the others are still made and the reply names the one to send again.

## Against the same brief without Goldbeater

The runs without Goldbeater come from the benchmark on `gb/evals`. They had a smaller tool set in Claude Code, which favours them.

| Model | Brief | Without, thousand tokens | With | Cents without, with |
|---|---|---|---|---|
| Haiku | wine, 3 runs each | 134 (99-156) | 80 (79-82) | 1.35, 0.46 |
| Haiku | race, 3 runs each | 320 (287-385) | 81 (81-82) | 3.04, 0.53 |
| Sonnet | wine, single | 119 | 77 | 22.5, 7.5 |
| Sonnet | race, single | 851 | 77 | 81.7, 8.2 |
| Sonnet | dental, single | 178 | 77 | 39.2, 7.8 |
| Codex luna | wine, race, dental, single | 46, 82, 96 | 29, 28, 28 | not given |
| Gemini Helium | wine, race, dental, single | 201, 481, 262 | 58, 61, 60 | not given |

**Browser use may inflate some of the "without" figures.** These logs mention a browser, and the time each spent on it was not separated: Haiku race run 3, Sonnet wine, race and dental, and Gemini race. Checking pages in a browser adds tokens, requests and seconds. The comparison should be repeated with browsers blocked.

## Creative controls

**Nothing new is needed.** `look` (eight), `color` and `art` already steer mood, palette, artwork and first-screen layout, and the scene and motion work follows the look. `make` takes `look` and `color` in `brand`, and the `brand` tool changes all three later. The extra cost is 0 tokens.

## Method

- Each run was a new session in its own folder, with no permission bypass and no change to saved settings. One Claude session ran at a time.
- User settings and plugins were kept out of Claude. The start event of a run made after caveman and ponytail were installed lists only Goldbeater and Claude Code's own plugins, and neither name appears in its log.
- Antigravity cannot hide the user's own plugins, so compare its rows only with each other.
- Tokens are the client's own figures. Facts are the benchmark's rules. The first 56 runs were checked in a browser. The rest were checked from the file text, which gave the same count on all 56.
- "Before" is the code at `14c3c73` for Haiku, luna and Gemini, and `main` at `3112709` for Sonnet and astra.
- **The new design was measured with new server instructions that are not in this branch**, because `server.mjs` belongs to another task. The old text still says "Order: brand, slots, make". The figures hold only once it is replaced.
- The luna and astra rows after the change, and the astra row before it, had the extra line about browsers. The luna row before it did not.
- The tool and skill text measured is the text committed. The code behind it was trimmed after the runs, and those trims were tested but not measured with a model.

## Failures

- **Our runs started the user's Chrome, which was crashing at those times.** Crash reports from 17:53 to 18:02 fall inside runs that called Chrome or Playwright to look at their pages.
  - Old design on gpt-6.3-astra, two finished runs: `wine-104f7f` (15 requests, 265 thousand tokens) and `race-68a405` (29 requests, 764 thousand). They are left out of the tables, because the browser work inflates them.
  - Cut off: `wine-36bd11` and `dental-2ca614` on gpt-6.3-astra, and `race-76ef7f` on Sonnet with the old design.
  - No other run here has a browser command in its log, so no row in the tables includes browser work on the Goldbeater side.
- The last Codex runs were told "There is no browser on this computer". That is a request to the model, not a block. The Sonnet runs were not told.
- **Eight runs were cut off and none is counted:** six on gpt-6.3-astra (two of them are in the log as "failed"), one on Sonnet and one on Haiku.
- No provider refused for quota.

## Still missing

These wait until browsers are blocked in the shared runner:

- **Dashboard and README through a model.** No run of the new design made either. A test proves that every part named in the tool text has a slot.
- **Sonnet before the change:** one run, wine only.
- **Codex gpt-6.3-astra:** one clean pair, wine only.
- **Any "without Goldbeater" run with browsers blocked.**
- **How the pages look.** Nothing was judged on screen. To look at: `wine-1ad9d0`, `race-6e2bbf`, `wine-d112b2`, `race-d7ecab`, `dental-e3de59`, `wine-6c1e3c`, `dental-fb5a25`, `dental-366455`.

Three to eight runs per row on a few briefs, on one day. Costs are Claude Code's own estimates.
