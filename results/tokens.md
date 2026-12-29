# Do token-saving skills save tokens?

Tested 29 December 2026 with Claude Code 2.1.358, `claude-haiku-5-5` and `claude-sonnet-5-6`.

## Recommendation

- **To spend less, write "Be brief."** It was as good as or better than every skill on Haiku, about 20% cheaper at the median. The ranges overlap the baseline's, so treat that as likely, not proven.
- **Caveman is worth trying for coding on Sonnet.** It was 28% cheaper there and all three runs were below all three baseline runs. On Haiku it saved nothing.
- **Do not add Ponytail for this purpose.** On Haiku its median cost was higher on the sandboxed coding task (0.87 against 0.56 cents, 3 runs, ranges just overlapping). It was not run on Sonnet. Its main aim is less code, which this test does not measure.
- **We did not add a general token-saving skill.** We wrote three versions. The first two each lost some quality; the third kept it but saved nothing on Haiku and 13% on Sonnet, within the spread.
- **The Goldbeater skill was tightened.** On Haiku it now takes 3 requests every time instead of 3 to 4, with shorter final messages. Cost is unchanged within noise.

Why the savings are small: in the Haiku coding baseline the final message is 324 words, roughly 8% of output tokens and under 1% of the session. About half the output is thinking, and most of the session is context being read again on each request.

## What was found

| Project | Licence | Created, version read | What it really is | What it claims |
|---|---|---|---|---|
| [caveman](https://github.com/JuliusBrussee/caveman) | Apache-2.0 (MIT before 3.0.0) | 4 Apr 2026, `95227c7` | A terse writing style. The repository now also has a proxy, a command line tool and more; only the style text was used here | Style alone: 3% shorter than "Answer concisely." The 42.9% cheaper sessions come from the proxy, not the style |
| [ponytail](https://github.com/DietrichGebert/ponytail) | MIT | 12 Jun 2026, `c018488` | Rules for writing the least code that works | 53% less code, 45% fewer tokens, 26% lower cost (Opus 5.5) |
| [claude-token-efficient](https://github.com/drona23/claude-token-efficient) | MIT | 30 Mar 2026, `20a86d7` | A 352-byte CLAUDE.md | Headline 63% is one run of word counts; its own repeat shows 4% on Haiku, 12% on Sonnet, 7% on Opus |
| [caveman-micro](https://github.com/kuba-guzik/caveman-micro) | MIT | 7 Apr 2026, `e8c4904` | Six lines taken from caveman | 14% (Sonnet) and 21% (Opus) below "Be concise" |
| [Chisle](https://github.com/JayPokale/Chisle) | MIT | 30 Jun 2026, `801235a` | A merge of caveman and ponytail, plus filters for command output | 9% (Haiku) to 49% (Opus) less output |

Both names match many forks and unrelated projects. We used the most-starred original of each. Only the first two were measured; the other three were read.

Independent tests by JetBrains are reported as 8.5% less output for [caveman](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/) and 10.3% lower cost for [ponytail](https://blog.jetbrains.com/ai/2026/07/ponytail-skill-claude-tested/). We saw these in search summaries only; the ponytail page refused our request and the caveman page was not opened.

Safety: only instruction text was downloaded, and it was read before use. No script, hook or installer was run, nothing was installed, and no saved setting was changed. Neither measured skill asked for anything beyond style and coding habits.

## Method

- Every run was a new `claude -p` session in its own folder, with user settings, plugins, skills and other MCP servers kept out (`--restricted --strict-mcp-config --disable-slash-commands`). No permission bypass was used. Output was `stream-json`, which ends with the same totals as `json` and also shows each call.
- The skill text was added to the system prompt, so its size counts on every request: "Be brief." 14 tokens, our last general draft about 180, old Goldbeater skill 411, new 489, ponytail 975, caveman 1,625. This also means the test does not show whether a skill would load by itself.
- **Coding task:** fix a number parser, cut down from a real bug in this project, so that a failing test passes without editing the test. Eleven hidden cases were then checked.
- **Goldbeater task:** a website and a one-page proposal for a made-up upholstery workshop, with this project's server as the only MCP server. Ten facts had to appear in each file. The dates in the brief could not be right, which gave the answer something important to report.
- Order was shuffled within each repeat, up to three sessions at once. 130 sessions in total, no refusals or limit warnings, $2.91 at list price.
- The Haiku answers from round 1 were read without their option names. The rest were sampled.

## Results

Median, with the range in brackets. Tokens in thousands, cost in US cents at list price. "In" is uncached input, which was under 0.03 thousand in every run and is left out. "Correct" means tests and hidden cases pass, or all facts are present.

### Coding task

| Model | Option | Runs | Output | Cache read | Cache write | Whole session | Cost | Requests | Final words | Correct |
|---|---|---|---|---|---|---|---|---|---|---|
| Haiku | none | 6 | 5.4 (3.9-6.0) | 70 (45-95) | 10.9 (8.8-11.5) | 86 (58-112) | 0.56 (0.42-0.62) | 6 (4-7) | 324 | 6/6 |
| Haiku | "Be brief." | 6 | 3.8 (3.2-4.7) | 53 (43-62) | 9.5 (8.2-11.5) | 66 (57-77) | 0.45 (0.37-0.50) | 5 (4-5) | 228 | 5/6 |
| Haiku | caveman | 3 | 5.6 (4.8-6.2) | 88 (85-88) | 11.3 (10.9-15.7) | 105 (101-110) | 0.59 (0.54-0.71) | 6 (6-6) | 254 | 3/3 |
| Haiku | ponytail | 3 | 8.9 (5.8-9.4) | 106 (82-117) | 15.1 (11.4-18.6) | 134 (99-141) | 0.87 (0.60-0.95) | 7 (6-7) | 336 | 3/3 |
| Haiku | our draft 2 | 3 | 4.6 (4.0-5.0) | 60 (46-63) | 10.2 (9.3-12.0) | 77 (60-79) | 0.52 (0.43-0.53) | 5 (4-5) | 229 | 2/3 |
| Haiku | our draft 3 | 6 | 5.8 (4.3-7.8) | 63 (46-104) | 11.0 (9.5-13.6) | 81 (60-126) | 0.58 (0.45-0.76) | 5 (4-7) | 278 | 6/6 |
| Sonnet | none | 3 | 6.6 (6.4-7.6) | 134 (115-137) | 15.3 (13.8-16.7) | 154 (138-160) | 14.5 (13.2-15.1) | 9 (8-9) | 311 | 3/3 |
| Sonnet | "Be brief." | 3 | 5.8 (3.3-7.0) | 111 (92-144) | 12.6 (12.1-15.1) | 129 (107-166) | 11.9 (9.0-14.4) | 8 (7-9) | 293 | 3/3 |
| Sonnet | caveman | 3 | 4.7 (3.9-6.0) | 120 (98-126) | 12.8 (11.3-13.6) | 136 (116-145) | 10.4 (10.3-12.4) | 8 (7-8) | 239 | 3/3 |
| Sonnet | our draft 3 | 3 | 6.5 (6.5-6.9) | 98 (95-116) | 12.7 (12.3-16.6) | 118 (113-140) | 12.5 (12.4-14.8) | 7 (7-8) | 288 | 3/3 |

### Goldbeater task

| Model | Option | Runs | Output | Cache read | Cache write | Whole session | Cost | Requests | Final words | Correct | Warned about the dates |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Haiku | none | 6 | 4.3 (3.0-5.4) | 24 (17-44) | 6.4 (4.9-12.3) | 34 (31-56) | 0.40 (0.27-0.46) | 3 (3-5) | 214 | 6/6 | 6/6 |
| Haiku | "Be brief." | 6 | 3.2 (2.6-4.7) | 32 (23-46) | 5.6 (4.2-8.5) | 43 (30-55) | 0.31 (0.24-0.44) | 4 (3-5) | 170 | 5/6 | 5/6 |
| Haiku | caveman | 3 | 3.6 (3.2-5.6) | 28 (25-38) | 7.4 (5.1-8.7) | 38 (37-51) | 0.38 (0.29-0.47) | 3 (3-4) | 155 | 3/3 | 2/3 |
| Haiku | ponytail | 3 | 5.1 (3.1-5.4) | 39 (24-41) | 7.1 (7.1-7.9) | 52 (35-53) | 0.44 (0.34-0.45) | 4 (3-4) | 255 | 3/3 | 2/3 |
| Haiku | our draft 1 | 3 | 4.4 (4.3-6.1) | 37 (24-37) | 6.4 (6.2-10.1) | 47 (35-53) | 0.38 (0.37-0.54) | 4 (3-4) | 213 | 2/3 | 3/3 |
| Haiku | our draft 2 | 3 | 2.8 (2.4-4.0) | 24 (22-24) | 4.6 (4.1-7.7) | 31 (30-34) | 0.25 (0.23-0.38) | 3 (3-3) | 174 | 3/3 | 1/3 |
| Haiku | our draft 3 | 6 | 4.1 (3.2-6.4) | 36 (23-67) | 6.6 (4.7-8.8) | 46 (32-83) | 0.36 (0.28-0.56) | 4 (3-6) | 267 | 6/6 | 6/6 |
| Haiku | Goldbeater skill, old | 6 | 3.8 (3.1-4.6) | 36 (25-37) | 5.7 (4.8-6.6) | 45 (33-49) | 0.34 (0.29-0.40) | 4 (3-4) | 227 | 6/6 | 4/6 |
| Haiku | Goldbeater skill, new | 6 | 3.7 (2.3-4.6) | 25 (23-25) | 6.0 (4.3-7.1) | 34 (31-36) | 0.32 (0.23-0.38) | 3 (3-3) | 147 | 6/6 | 4/6 |
| Sonnet | none | 3 | 3.0 (2.8-3.2) | 31 (16-34) | 5.1 (4.7-11.1) | 39 (30-42) | 5.6 (5.0-7.6) | 4 (3-4) | 235 | 3/3 | 3/3 |
| Sonnet | "Be brief." | 3 | 2.4 (2.2-2.9) | 23 (21-34) | 4.8 (4.3-5.7) | 29 (29-41) | 4.7 (4.4-5.2) | 3 (3-4) | 183 | 3/3 | 3/3 |
| Sonnet | caveman | 3 | 2.6 (2.6-2.8) | 28 (24-40) | 4.8 (4.4-7.7) | 35 (34-48) | 5.1 (4.6-5.9) | 3 (3-4) | 156 | 3/3 | 3/3 |
| Sonnet | our draft 3 | 3 | 2.9 (2.7-3.1) | 23 (21-23) | 4.8 (4.6-6.1) | 31 (30-31) | 5.2 (5.0-5.4) | 3 (3-3) | 260 | 3/3 | 3/3 |
| Sonnet | Goldbeater skill, old | 3 | 2.6 (2.6-2.6) | 24 (22-35) | 4.7 (4.3-6.4) | 31 (31-42) | 4.9 (4.6-5.4) | 3 (3-4) | 219 | 3/3 | 3/3 |
| Sonnet | Goldbeater skill, new | 3 | 2.7 (2.7-2.8) | 24 (17-35) | 4.7 (4.3-11.3) | 31 (31-43) | 5.0 (4.7-7.4) | 3 (3-4) | 196 | 3/3 | 3/3 |

The answers we read were clear to an ordinary reader under every option, caveman included. Its Sonnet answers drop some articles but read easily.

## Failures and corrections

- **Round 1 of the coding task is not in the table.** The permission list refused extra `node -e` checks, 5 to 8 times in each baseline run, so the baseline paid for retries and savings looked larger than they were. Medians that round, 3 runs each: none 0.61, "Be brief." 0.36, our draft 1 0.46, caveman 0.49, ponytail 0.54 cents. Later rounds ran inside Claude Code's sandbox. A few checks were still refused there, 1 to 3 per Sonnet run and at most 1 per Haiku run.
- **Shorter answers can drop the important part.** Our draft 2 was the cheapest Goldbeater option on Haiku but warned about the impossible dates in only 1 of 3 runs.
- **A small bug appeared in three Haiku fixes:** `1,234` read as 1.234. One was with "Be brief.", one with our draft 1 (round 1) and one with our draft 2. The visible test did not catch it.
- **Missing fact:** the three-week turnaround was left off the website once each with "Be brief.", our draft 1 and the old finisher agent.
- **Our second Goldbeater draft caused a wasted call.** Two of three runs sent all content in one `make` with kind `all`, which failed. The new wording asks for one call per kind, and none of its nine runs did this.
- **Some answers wrongly said the quote button had no link.** Goldbeater links it to the contact section. The new skill says so, and none of its nine runs made the mistake; with the old skill one of nine did, and another removed a working button for that reason.
- **A tighter `agents/finisher.md` was tried and dropped.** It cost 0.39 cents (0.38-0.39) against 0.31 (0.29-0.33), three runs each on Haiku, so the original stays.

## Limits

Three to six runs per option, two small tasks, one day. Differences under about 25% are within the spread seen here. Drafts were changed after seeing results, then tested on new runs of the same two tasks, so they may suit these tasks better than others. Long sessions with large command output were not tested, and that is where the projects above claim their largest savings. `skills/engines` was not measured or changed.
