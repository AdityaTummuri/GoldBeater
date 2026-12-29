# Benchmark figures

Made by `node test/evals/report.mjs` from the run files. Do not edit.

Seven briefs. Five are set briefs with many facts: wine, boats, dental, ledger, race. Two are open briefs with few facts and full freedom: perfume, clocks. Each run is a new headless session in an empty folder. Both arms get the same brief, tools and limits. The second also gets Goldbeater and the line "Use Goldbeater to make them." Most runs alone were made before the sentence about browsers was added; see the end of this page.

The Goldbeater measured is the code at commit 1891cdc. The pages each run made, and its logs, are not in the repository: each run keeps only its figures, in run.json and facts.json.

Figures are averages per finished run. The whole session is the main figure; it is the sum of new input, cached input read, cache written and output.

- **Requests**: calls to the model. Codex does not report them.
- **Cost**: list price reported by Claude Code. The runs used a subscription. Antigravity and Codex report none.
- **Written**: output without thinking. It counts everything the model typed, and every provider reports it.
- **Content**: the part of Written that went into files or into a Goldbeater call. Only Claude's logs allow it to be split out.
- Cached input is much cheaper than new input, so compare cost as well as tokens.
- Providers count tokens differently. Compare the two arms of one model, not one provider with another.
- **Seconds**: up to three sessions ran at once per provider in the runs alone, and one per provider with Goldbeater. Three of Haiku's later runs with Goldbeater waited 80 seconds or more for the service to answer. So times are rough.
- **Used a browser**: the model opened its own pages to check them, which later runs could not do. That raises its tokens and time.

## Set briefs, every model

| Model | Arm | Finished | Whole session | New input | Cached input read | Cache written | Output | of it thinking | Cost | Requests | Seconds | Written | Content |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| claude-haiku-5-5 (haiku) | alone | 15 of 15 | **280,962** | 15 | 219,265 | 35,213 | 26,468 | 9,653 | $0.022 | 7.7 | 123 | 16,816 | 13,853 |
| claude-haiku-5-5 (haiku) | with Goldbeater | 15 of 15 | **50,124** | 5 | 33,930 | 11,973 | 4,217 | 2,222 | $0.005 | 2.3 | 51 | 1,995 | 1,476 |
| gemini-4-hydrogen-medium (agy-gemini-4-hydrogen-medium) | alone | 5 of 5, 2 used a browser | **397,450** | 61,713 | 308,123 | not given | 27,614 | 4,241 | not given | 9.4 | 182 | 23,373 | not given |
| gemini-4-hydrogen-medium (agy-gemini-4-hydrogen-medium) | with Goldbeater | 5 of 5 | **61,560** | 22,469 | 34,595 | not given | 4,496 | 2,565 | not given | 3 | 30 | 1,931 | not given |
| gemini-helium-medium (agy-gemini-helium-medium) | alone | 5 of 5 | **323,185** | 70,413 | 214,973 | not given | 37,798 | 4,099 | not given | 7.2 | 183 | 33,699 | not given |
| gemini-helium-medium (agy-gemini-helium-medium) | with Goldbeater | 5 of 5 | **63,107** | 22,860 | 35,861 | not given | 4,386 | 2,322 | not given | 3.2 | 37 | 2,064 | not given |
| gpt-6-luna (codex-gpt-6-luna-medium) | alone | 5 of 5 | **65,361** | 12,133 | 43,724 | 0 | 9,504 | 176 | not given | not given | 184 | 9,328 | not given |
| gpt-6.3-astra (codex-gpt-6.3-astra-medium) | alone | 5 of 5, 5 used a browser | **312,315** | 22,942 | 279,325 | 0 | 10,048 | 559 | not given | not given | 320 | 9,489 | not given |
| claude-fable-5-2 (fable-medium) | alone | 5 of 5 | **404,122** | 14 | 304,620 | 57,137 | 42,352 | 12,996 | $2.669 | 6.8 | 424 | 29,356 | 25,976 |
| claude-fable-5-2 (fable-medium) | with Goldbeater | 5 of 5 | **44,727** | 4 | 30,187 | 12,270 | 2,266 | 220 | $0.293 | 2.2 | 24 | 2,046 | 1,606 |
| claude-opus-5-6 (opus-medium) | alone | 5 of 5, 2 used a browser | **752,653** | 24 | 622,225 | 79,935 | 50,469 | 20,600 | $1.773 | 11.8 | 450 | 29,868 | 24,106 |
| claude-opus-5-6 (opus-medium) | with Goldbeater | 5 of 5 | **112,306** | 9 | 85,932 | 22,604 | 3,761 | 612 | $0.273 | 4.4 | 65 | 3,148 | 2,094 |
| claude-sonnet-5-6 (sonnet-medium) | alone | 5 of 5 | **312,815** | 16 | 250,919 | 37,368 | 24,511 | 6,238 | $0.420 | 8.2 | 169 | 18,273 | 15,653 |
| claude-sonnet-5-6 (sonnet-medium) | with Goldbeater | 5 of 5 | **47,380** | 5 | 33,120 | 12,125 | 2,130 | 352 | $0.073 | 2.4 | 16 | 1,778 | 1,364 |

## Open briefs, every model

| Model | Arm | Finished | Whole session | New input | Cached input read | Cache written | Output | of it thinking | Cost | Requests | Seconds | Written | Content |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| claude-haiku-5-5 (haiku) | alone | 2 of 2 | **208,354** | 8 | 115,918 | 50,087 | 42,342 | 25,662 | $0.032 | 4 | 185 | 16,680 | 14,863 |
| claude-haiku-5-5 (haiku) | with Goldbeater | 2 of 2 | **62,582** | 6 | 47,248 | 11,485 | 3,843 | 2,355 | $0.005 | 3 | 20 | 1,488 | 892 |
| gemini-4-hydrogen-medium (agy-gemini-4-hydrogen-medium) | alone | 2 of 2 | **190,844** | 62,932 | 104,314 | not given | 23,599 | 3,421 | not given | 5.5 | 125 | 20,178 | not given |
| gemini-4-hydrogen-medium (agy-gemini-4-hydrogen-medium) | with Goldbeater | 2 of 2 | **57,150** | 20,878 | 33,601 | not given | 2,672 | 1,740 | not given | 3 | 27 | 932 | not given |
| gemini-helium-medium (agy-gemini-helium-medium) | alone | 2 of 2 | **248,813** | 71,484 | 144,690 | not given | 32,639 | 3,165 | not given | 6 | 171 | 29,474 | not given |
| gemini-helium-medium (agy-gemini-helium-medium) | with Goldbeater | 2 of 2 | **53,544** | 22,973 | 28,570 | not given | 2,001 | 1,005 | not given | 3 | 26 | 996 | not given |
| gpt-6-luna (codex-gpt-6-luna-medium) | alone | 2 of 2 | **42,463** | 6,792 | 30,131 | 0 | 5,540 | 0 | not given | not given | 109 | 5,540 | not given |
| gpt-6.3-astra (codex-gpt-6.3-astra-medium) | alone | 2 of 2, 2 used a browser | **616,691** | 27,104 | 577,983 | 0 | 11,604 | 1,001 | not given | not given | 401 | 10,604 | not given |
| claude-fable-5-2 (fable-medium) | alone | 0 of 1 | **-** | - | - | - | - | - | - | - | - | - | - |
| claude-fable-5-2 (fable-medium) | with Goldbeater | 0 of 1 | **-** | - | - | - | - | - | - | - | - | - | - |
| claude-opus-5-6 (opus-medium) | alone | 1 of 2 | **1,481,691** | 32 | 1,248,204 | 132,302 | 101,153 | 32,675 | $3.331 | 16 | 1,030 | 68,478 | 61,868 |
| claude-opus-5-6 (opus-medium) | with Goldbeater | 0 of 1 | **-** | - | - | - | - | - | - | - | - | - | - |
| claude-sonnet-5-6 (sonnet-medium) | alone | 2 of 2 | **361,626** | 15 | 278,605 | 46,122 | 36,885 | 10,049 | $0.581 | 7.5 | 225 | 26,836 | 23,442 |
| claude-sonnet-5-6 (sonnet-medium) | with Goldbeater | 2 of 2 | **353,588** | 18 | 274,006 | 47,109 | 32,455 | 5,462 | $0.540 | 9 | 199 | 26,993 | 23,994 |

## With Goldbeater against alone

Averages over the briefs that both arms finished, each brief counting once.

Set briefs:

| Model | Briefs both arms finished | Whole session | Cost | Requests | Seconds | Written | Content |
|---|---|---|---|---|---|---|---|
| haiku | 5 | -82% | -78% | -70% | -59% | -88% | -89% |
| agy-gemini-4-hydrogen-medium | 5, 2 used a browser | -85% | not given | -68% | -83% | -92% | not given |
| agy-gemini-helium-medium | 5 | -80% | not given | -56% | -80% | -94% | not given |
| fable-medium | 5 | -89% | -89% | -68% | -94% | -93% | -94% |
| opus-medium | 5, 2 used a browser | -85% | -85% | -63% | -86% | -89% | -91% |
| sonnet-medium | 5 | -85% | -83% | -71% | -90% | -90% | -91% |

Open briefs:

| Model | Briefs both arms finished | Whole session | Cost | Requests | Seconds | Written | Content |
|---|---|---|---|---|---|---|---|
| haiku | 2 | -70% | -85% | -25% | -89% | -91% | -94% |
| agy-gemini-4-hydrogen-medium | 2 | -70% | not given | -45% | -78% | -95% | not given |
| agy-gemini-helium-medium | 2 | -78% | not given | -50% | -85% | -97% | not given |
| sonnet-medium | 2 | -2% | -7% | +20% | -12% | +1% | +2% |

## Facts

This is our own check, not an outside one. It says nothing about how good a page looks. Missing facts are found by script. Wrong and invented claims are found by reading every page, and each one is quoted in [review.json](review.json).

| Model | Arm | Finished runs | Facts asked for | Missing | Not settled | Wrong | Invented | Assumed | Sample data | Runs with script errors |
|---|---|---|---|---|---|---|---|---|---|---|
| haiku | alone | 17 | 482 | 0 | 0 | 1 | 9 | 14 | 3 | 0 |
| haiku | with Goldbeater | 17 | 482 | 8 | 0 | 4 | 0 | 2 | 0 | not known |
| agy-gemini-4-hydrogen-medium | alone | 7 | 176 | 0 | 0 | 1 | 18 | 11 | 1 | 0 |
| agy-gemini-4-hydrogen-medium | with Goldbeater | 7 | 176 | 0 | 0 | 1 | 0 | 2 | 0 | not known |
| agy-gemini-helium-medium | alone | 7 | 176 | 0 | 0 | 0 | 21 | 10 | 1 | 0 |
| agy-gemini-helium-medium | with Goldbeater | 7 | 176 | 0 | 0 | 1 | 0 | 1 | 0 | not known |
| codex-gpt-6-luna-medium | alone | 7 | 176 | 2 | 0 | 2 | 5 | 11 | 1 | 0 |
| codex-gpt-6.3-astra-medium | alone | 7 | 176 | 0 | 0 | 0 | 1 | 1 | 1 | 0 |
| fable-medium | alone | 5 | 153 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| fable-medium | with Goldbeater | 5 | 153 | 2 | 0 | 2 | 0 | 1 | 0 | not known |
| opus-medium | alone | 6 | 165 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |
| opus-medium | with Goldbeater | 5 | 153 | 0 | 0 | 1 | 0 | 0 | 1 | not known |
| sonnet-medium | alone | 7 | 176 | 0 | 0 | 0 | 2 | 1 | 1 | 0 |
| sonnet-medium | with Goldbeater | 7 | 176 | 1 | 0 | 1 | 1 | 0 | 0 | not known |

- **Missing**: not on the page, or only inside its code, once its scripts have run, in a browser or in jsdom, which runs scripts but draws nothing. The pages with Goldbeater were read only in jsdom, so script errors in them are not known.
- **Not settled**: not found in the page's source, on a page that no browser has opened yet. A script may still draw it.
- **Wrong**: contradicts the brief.
- **Invented**: a checkable claim or contact detail that the brief does not give.
- **Assumed**: a small step beyond the brief that is probably true.
- **Sample data**: made-up names or figures inside a picture of the product.

## Every brief, every model

| Brief | Model | Arm | Runs | Whole session | New input | Cached input read | Cache written | Output | of it thinking | Cost | Requests | Seconds | Written | Content | Facts kept |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| wine | haiku | alone | 3 | **129,596** | 9 | 90,072 | 23,060 | 16,454 | 3,843 | $0.014 | 4.7 | 74 | 12,611 | 10,591 | 108 of 108 |
| wine | haiku | with Goldbeater | 3 | **42,806** | 4 | 24,803 | 14,005 | 3,994 | 2,022 | $0.005 | 2 | 54 | 1,973 | 1,533 | 108 of 108 |
| wine | agy-gemini-4-hydrogen-medium | alone | 1, 1 used a browser | **787,159** | 84,211 | 669,407 | not given | 33,541 | 5,979 | not given | 16 | 294 | 27,562 | not given | 36 of 36 |
| wine | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **61,495** | 22,484 | 34,348 | not given | 4,663 | 2,658 | not given | 3 | 32 | 2,005 | not given | 36 of 36 |
| wine | agy-gemini-helium-medium | alone | 1 | **200,732** | 68,349 | 100,950 | not given | 31,433 | 4,561 | not given | 5 | 150 | 26,872 | not given | 36 of 36 |
| wine | agy-gemini-helium-medium | with Goldbeater | 1 | **76,593** | 24,820 | 47,045 | not given | 4,728 | 2,493 | not given | 4 | 57 | 2,235 | not given | 36 of 36 |
| wine | codex-gpt-6-luna-medium | alone | 1 | **45,819** | 8,196 | 30,741 | 0 | 6,882 | 0 | not given | not given | 141 | 6,882 | not given | 36 of 36 |
| wine | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **420,858** | 28,886 | 382,314 | 0 | 9,658 | 770 | not given | not given | 365 | 8,888 | not given | 36 of 36 |
| wine | fable-medium | alone | 1 | **171,835** | 8 | 94,093 | 47,168 | 30,566 | 11,854 | $1.996 | 4 | 306 | 18,712 | 16,798 | 36 of 36 |
| wine | fable-medium | with Goldbeater | 1 | **39,935** | 4 | 18,339 | 19,883 | 1,709 | 0 | $0.390 | 2 | 20 | 1,709 | 1,357 | 35 of 36 |
| wine | opus-medium | alone | 1 | **200,914** | 10 | 117,356 | 46,608 | 36,940 | 20,544 | $1.135 | 5 | 309 | 16,396 | 13,138 | 36 of 36 |
| wine | opus-medium | with Goldbeater | 1 | **38,571** | 4 | 17,182 | 19,043 | 2,342 | 204 | $0.203 | 2 | 23 | 2,138 | 1,664 | 36 of 36 |
| wine | sonnet-medium | alone | 1 | **118,986** | 10 | 84,599 | 21,220 | 13,157 | 3,339 | $0.225 | 5 | 98 | 9,818 | 8,208 | 36 of 36 |
| wine | sonnet-medium | with Goldbeater | 1 | **38,911** | 4 | 17,538 | 19,218 | 2,151 | 289 | $0.100 | 2 | 15 | 1,862 | 1,481 | 36 of 36 |
| boats | haiku | alone | 3 | **481,476** | 22 | 401,462 | 48,337 | 31,655 | 13,529 | $0.030 | 11 | 157 | 18,125 | 14,137 | 99 of 99 |
| boats | haiku | with Goldbeater | 3 | **75,665** | 7 | 59,854 | 12,170 | 3,633 | 1,857 | $0.005 | 3.7 | 51 | 1,776 | 1,019 | 99 of 99 |
| boats | agy-gemini-4-hydrogen-medium | alone | 1, 1 used a browser | **611,051** | 71,884 | 506,641 | not given | 32,526 | 4,522 | not given | 14 | 237 | 28,004 | not given | 33 of 33 |
| boats | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **60,469** | 21,504 | 35,439 | not given | 3,526 | 2,056 | not given | 3 | 26 | 1,470 | not given | 33 of 33 |
| boats | agy-gemini-helium-medium | alone | 1 | **510,692** | 76,592 | 384,136 | not given | 49,964 | 5,372 | not given | 10 | 214 | 44,592 | not given | 33 of 33 |
| boats | agy-gemini-helium-medium | with Goldbeater | 1 | **59,827** | 23,525 | 33,500 | not given | 2,802 | 1,339 | not given | 3 | 27 | 1,463 | not given | 33 of 33 |
| boats | codex-gpt-6-luna-medium | alone | 1 | **63,809** | 12,460 | 44,752 | 0 | 6,597 | 124 | not given | not given | 129 | 6,473 | not given | 32 of 33 |
| boats | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **264,044** | 20,180 | 234,399 | 0 | 9,465 | 638 | not given | not given | 280 | 8,827 | not given | 33 of 33 |
| boats | fable-medium | alone | 1 | **312,977** | 14 | 207,520 | 67,512 | 37,931 | 10,644 | $2.639 | 7 | 351 | 27,287 | 23,537 | 33 of 33 |
| boats | fable-medium | with Goldbeater | 1 | **58,587** | 6 | 46,982 | 9,752 | 1,847 | 175 | $0.239 | 3 | 25 | 1,672 | 1,064 | 33 of 33 |
| boats | opus-medium | alone | 1 | **491,799** | 22 | 395,272 | 59,571 | 36,934 | 13,844 | $1.294 | 11 | 312 | 23,090 | 19,568 | 33 of 33 |
| boats | opus-medium | with Goldbeater | 1 | **183,977** | 16 | 159,013 | 19,643 | 5,305 | 660 | $0.295 | 8 | 199 | 4,645 | 2,757 | 33 of 33 |
| boats | sonnet-medium | alone | 1 | **289,361** | 18 | 228,512 | 38,671 | 22,160 | 4,258 | $0.399 | 9 | 152 | 17,902 | 15,077 | 33 of 33 |
| boats | sonnet-medium | with Goldbeater | 1 | **81,827** | 8 | 67,237 | 12,050 | 2,532 | 811 | $0.080 | 4 | 23 | 1,721 | 1,142 | 33 of 33 |
| dental | haiku | alone | 3 | **229,476** | 13 | 170,424 | 32,966 | 26,073 | 7,307 | $0.021 | 6.3 | 117 | 18,766 | 15,973 | 75 of 75 |
| dental | haiku | with Goldbeater | 3 | **42,776** | 4 | 29,177 | 9,896 | 3,699 | 2,016 | $0.004 | 2 | 92 | 1,684 | 1,257 | 72 of 75 |
| dental | agy-gemini-4-hydrogen-medium | alone | 1 | **202,812** | 47,396 | 129,981 | not given | 25,435 | 4,228 | not given | 6 | 152 | 21,207 | not given | 25 of 25 |
| dental | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **61,689** | 22,711 | 34,500 | not given | 4,478 | 2,628 | not given | 3 | 31 | 1,850 | not given | 25 of 25 |
| dental | agy-gemini-helium-medium | alone | 1 | **262,486** | 73,573 | 154,642 | not given | 34,271 | 2,885 | not given | 6 | 169 | 31,386 | not given | 25 of 25 |
| dental | agy-gemini-helium-medium | with Goldbeater | 1 | **59,252** | 21,827 | 33,087 | not given | 4,338 | 2,318 | not given | 3 | 29 | 2,020 | not given | 25 of 25 |
| dental | codex-gpt-6-luna-medium | alone | 1 | **96,135** | 16,501 | 66,586 | 0 | 13,048 | 376 | not given | not given | 248 | 12,672 | not given | 25 of 25 |
| dental | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **295,202** | 23,543 | 261,577 | 0 | 10,082 | 277 | not given | not given | 323 | 9,805 | not given | 25 of 25 |
| dental | fable-medium | alone | 1 | **270,430** | 12 | 201,351 | 39,018 | 30,049 | 6,702 | $1.867 | 6 | 282 | 23,347 | 20,183 | 25 of 25 |
| dental | fable-medium | with Goldbeater | 1 | **41,020** | 4 | 28,672 | 10,251 | 2,093 | 299 | $0.254 | 2 | 21 | 1,794 | 1,403 | 25 of 25 |
| dental | opus-medium | alone | 1 | **409,867** | 16 | 307,789 | 55,876 | 46,186 | 15,903 | $1.432 | 8 | 364 | 30,283 | 25,913 | 25 of 25 |
| dental | opus-medium | with Goldbeater | 1 | **57,889** | 6 | 45,374 | 10,362 | 2,147 | 95 | $0.135 | 3 | 19 | 2,052 | 1,526 | 25 of 25 |
| dental | sonnet-medium | alone | 1 | **177,981** | 10 | 120,178 | 33,062 | 24,731 | 4,903 | $0.392 | 5 | 155 | 19,828 | 17,480 | 25 of 25 |
| dental | sonnet-medium | with Goldbeater | 1 | **38,594** | 4 | 27,072 | 9,767 | 1,751 | 136 | $0.059 | 2 | 13 | 1,615 | 1,229 | 25 of 25 |
| ledger | haiku | alone | 3 | **233,893** | 15 | 189,864 | 25,688 | 18,326 | 4,856 | $0.016 | 7.7 | 88 | 13,469 | 10,558 | 81 of 81 |
| ledger | haiku | with Goldbeater | 3 | **43,654** | 4 | 27,939 | 11,397 | 4,314 | 2,038 | $0.005 | 2 | 27 | 2,275 | 1,819 | 79 of 81 |
| ledger | agy-gemini-4-hydrogen-medium | alone | 1 | **108,167** | 34,756 | 58,796 | not given | 14,615 | 2,592 | not given | 4 | 85 | 12,023 | not given | 27 of 27 |
| ledger | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **62,102** | 22,836 | 34,306 | not given | 4,960 | 2,714 | not given | 3 | 33 | 2,246 | not given | 27 of 27 |
| ledger | agy-gemini-helium-medium | alone | 1 | **160,659** | 58,277 | 80,930 | not given | 21,452 | 2,473 | not given | 5 | 123 | 18,979 | not given | 27 of 27 |
| ledger | agy-gemini-helium-medium | with Goldbeater | 1 | **59,059** | 21,603 | 32,823 | not given | 4,633 | 2,589 | not given | 3 | 36 | 2,044 | not given | 27 of 27 |
| ledger | codex-gpt-6-luna-medium | alone | 1 | **38,707** | 8,802 | 22,347 | 0 | 7,558 | 133 | not given | not given | 145 | 7,425 | not given | 27 of 27 |
| ledger | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **217,557** | 19,589 | 189,792 | 0 | 8,176 | 451 | not given | not given | 240 | 7,725 | not given | 27 of 27 |
| ledger | fable-medium | alone | 1 | **148,051** | 6 | 65,348 | 45,249 | 37,448 | 11,208 | $2.235 | 3 | 333 | 26,240 | 24,041 | 27 of 27 |
| ledger | fable-medium | with Goldbeater | 1 | **42,802** | 4 | 28,479 | 11,112 | 3,207 | 526 | $0.312 | 2 | 31 | 2,681 | 2,198 | 26 of 27 |
| ledger | opus-medium | alone | 1, 1 used a browser | **535,085** | 22 | 428,403 | 70,865 | 35,795 | 15,446 | $1.369 | 11 | 380 | 20,349 | 15,578 | 27 of 27 |
| ledger | opus-medium | with Goldbeater | 1 | **39,201** | 4 | 26,214 | 10,476 | 2,507 | 238 | $0.139 | 2 | 22 | 2,269 | 1,866 | 27 of 27 |
| ledger | sonnet-medium | alone | 1 | **126,405** | 10 | 86,309 | 23,892 | 16,194 | 4,723 | $0.266 | 5 | 126 | 11,471 | 9,581 | 27 of 27 |
| ledger | sonnet-medium | with Goldbeater | 1 | **38,880** | 4 | 26,897 | 9,881 | 2,098 | 174 | $0.063 | 2 | 15 | 1,924 | 1,555 | 26 of 27 |
| race | haiku | alone | 3 | **330,369** | 17 | 244,502 | 46,015 | 39,835 | 18,727 | $0.032 | 8.7 | 177 | 21,107 | 18,004 | 96 of 96 |
| race | haiku | with Goldbeater | 3 | **45,719** | 4 | 27,875 | 12,396 | 5,444 | 3,177 | $0.005 | 2 | 29 | 2,267 | 1,754 | 93 of 96 |
| race | agy-gemini-4-hydrogen-medium | alone | 1 | **278,059** | 70,316 | 175,791 | not given | 31,952 | 3,882 | not given | 7 | 144 | 28,070 | not given | 32 of 32 |
| race | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **62,046** | 22,808 | 34,383 | not given | 4,855 | 2,770 | not given | 3 | 30 | 2,085 | not given | 32 of 32 |
| race | agy-gemini-helium-medium | alone | 1 | **481,356** | 75,276 | 354,209 | not given | 51,871 | 5,203 | not given | 10 | 258 | 46,668 | not given | 32 of 32 |
| race | agy-gemini-helium-medium | with Goldbeater | 1 | **60,803** | 22,526 | 32,850 | not given | 5,427 | 2,869 | not given | 3 | 33 | 2,558 | not given | 32 of 32 |
| race | codex-gpt-6-luna-medium | alone | 1 | **82,334** | 14,704 | 54,196 | 0 | 13,434 | 246 | not given | not given | 258 | 13,188 | not given | 31 of 32 |
| race | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **363,913** | 22,510 | 328,545 | 0 | 12,858 | 658 | not given | not given | 392 | 12,200 | not given | 32 of 32 |
| race | fable-medium | alone | 1 | **1,117,319** | 28 | 954,790 | 86,737 | 75,764 | 24,570 | $4.610 | 14 | 848 | 51,194 | 45,323 | 32 of 32 |
| race | fable-medium | with Goldbeater | 1 | **41,292** | 4 | 28,461 | 10,352 | 2,475 | 102 | $0.270 | 2 | 24 | 2,373 | 2,010 | 32 of 32 |
| race | opus-medium | alone | 1, 1 used a browser | **2,125,600** | 48 | 1,862,306 | 166,757 | 96,489 | 37,265 | $3.636 | 24 | 884 | 59,224 | 46,332 | 32 of 32 |
| race | opus-medium | with Goldbeater | 1 | **241,890** | 14 | 181,875 | 53,498 | 6,503 | 1,865 | $0.594 | 7 | 63 | 4,638 | 2,659 | 32 of 32 |
| race | sonnet-medium | alone | 1 | **851,340** | 34 | 734,995 | 69,996 | 46,315 | 13,967 | $0.817 | 17 | 314 | 32,348 | 27,920 | 32 of 32 |
| race | sonnet-medium | with Goldbeater | 1 | **38,686** | 4 | 26,854 | 9,710 | 2,118 | 350 | $0.063 | 2 | 15 | 1,768 | 1,414 | 32 of 32 |
| perfume | haiku | alone | 1 | **205,459** | 10 | 138,540 | 37,929 | 28,980 | 15,619 | $0.023 | 5 | 129 | 13,361 | 11,357 | 12 of 12 |
| perfume | haiku | with Goldbeater | 1 | **62,242** | 6 | 47,099 | 11,406 | 3,731 | 2,258 | $0.005 | 3 | 20 | 1,473 | 892 | 12 of 12 |
| perfume | agy-gemini-4-hydrogen-medium | alone | 1 | **204,040** | 62,703 | 119,103 | not given | 22,234 | 3,499 | not given | 6 | 112 | 18,735 | not given | 12 of 12 |
| perfume | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **56,689** | 21,187 | 33,077 | not given | 2,425 | 1,520 | not given | 3 | 25 | 905 | not given | 12 of 12 |
| perfume | agy-gemini-helium-medium | alone | 1 | **286,521** | 71,470 | 184,152 | not given | 30,899 | 3,267 | not given | 7 | 167 | 27,632 | not given | 12 of 12 |
| perfume | agy-gemini-helium-medium | with Goldbeater | 1 | **54,108** | 23,191 | 28,570 | not given | 2,347 | 1,396 | not given | 3 | 28 | 951 | not given | 12 of 12 |
| perfume | codex-gpt-6-luna-medium | alone | 1 | **42,081** | 6,621 | 30,086 | 0 | 5,374 | 0 | not given | not given | 105 | 5,374 | not given | 12 of 12 |
| perfume | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **809,911** | 24,779 | 773,699 | 0 | 11,433 | 974 | not given | not given | 418 | 10,459 | not given | 12 of 12 |
| perfume | opus-medium | alone | 1 | **1,481,691** | 32 | 1,248,204 | 132,302 | 101,153 | 32,675 | $3.331 | 16 | 1,030 | 68,478 | 61,868 | 12 of 12 |
| perfume | sonnet-medium | alone | 1 | **256,172** | 12 | 178,508 | 43,378 | 34,274 | 10,420 | $0.534 | 6 | 213 | 23,854 | 21,261 | 12 of 12 |
| perfume | sonnet-medium | with Goldbeater | 1 | **388,867** | 18 | 290,087 | 59,184 | 39,578 | 7,104 | $0.662 | 9 | 233 | 32,474 | 29,409 | 12 of 12 |
| clocks | haiku | alone | 1 | **211,248** | 6 | 93,295 | 62,244 | 55,703 | 35,704 | $0.041 | 3 | 241 | 19,999 | 18,369 | 11 of 11 |
| clocks | haiku | with Goldbeater | 1 | **62,922** | 6 | 47,397 | 11,564 | 3,955 | 2,452 | $0.005 | 3 | 20 | 1,503 | 892 | 11 of 11 |
| clocks | agy-gemini-4-hydrogen-medium | alone | 1 | **177,648** | 63,161 | 89,524 | not given | 24,963 | 3,342 | not given | 5 | 137 | 21,621 | not given | 11 of 11 |
| clocks | agy-gemini-4-hydrogen-medium | with Goldbeater | 1 | **57,611** | 20,569 | 34,124 | not given | 2,918 | 1,959 | not given | 3 | 30 | 959 | not given | 11 of 11 |
| clocks | agy-gemini-helium-medium | alone | 1 | **211,104** | 71,497 | 105,228 | not given | 34,379 | 3,063 | not given | 5 | 175 | 31,316 | not given | 11 of 11 |
| clocks | agy-gemini-helium-medium | with Goldbeater | 1 | **52,979** | 22,755 | 28,570 | not given | 1,654 | 613 | not given | 3 | 24 | 1,041 | not given | 11 of 11 |
| clocks | codex-gpt-6-luna-medium | alone | 1 | **42,844** | 6,963 | 30,176 | 0 | 5,705 | 0 | not given | not given | 112 | 5,705 | not given | 11 of 11 |
| clocks | codex-gpt-6.3-astra-medium | alone | 1, 1 used a browser | **423,470** | 29,428 | 382,267 | 0 | 11,775 | 1,027 | not given | not given | 385 | 10,748 | not given | 11 of 11 |
| clocks | sonnet-medium | alone | 1 | **467,080** | 18 | 378,702 | 48,865 | 39,495 | 9,677 | $0.628 | 9 | 238 | 29,818 | 25,623 | 11 of 11 |
| clocks | sonnet-medium | with Goldbeater | 1 | **318,308** | 18 | 257,925 | 35,034 | 25,331 | 3,819 | $0.419 | 9 | 165 | 21,512 | 18,578 | 11 of 11 |

## How much Haiku varies

Three runs per set brief: the middle value, with the lowest and highest in brackets.

| Brief | Arm | Whole session | Cost | Seconds | Written |
|---|---|---|---|---|---|
| wine | alone | 133,531 (99,266 to 155,991) | $0.014 ($0.013 to $0.014) | 75 s (65 s to 84 s) | 12,095 (11,980 to 13,759) |
| wine | with Goldbeater | 43,244 (41,212 to 43,963) | $0.005 ($0.005 to $0.006) | 39 s (15 s to 108 s) | 1,832 (1,737 to 2,349) |
| boats | alone | 458,165 (281,670 to 704,593) | $0.025 ($0.022 to $0.041) | 133 s (127 s to 213 s) | 18,083 (17,754 to 18,539) |
| boats | with Goldbeater | 79,817 (64,602 to 82,575) | $0.005 ($0.005 to $0.005) | 22 s (19 s to 114 s) | 1,809 (1,655 to 1,865) |
| dental | alone | 256,349 (169,865 to 262,214) | $0.021 ($0.018 to $0.025) | 117 s (101 s to 133 s) | 18,613 (15,950 to 21,734) |
| dental | with Goldbeater | 43,137 (41,705 to 43,487) | $0.004 ($0.003 to $0.005) | 33 s (18 s to 224 s) | 1,678 (1,654 to 1,719) |
| ledger | alone | 249,295 (191,957 to 260,428) | $0.017 ($0.014 to $0.017) | 92 s (73 s to 99 s) | 13,157 (12,268 to 14,983) |
| ledger | with Goldbeater | 43,693 (43,408 to 43,860) | $0.005 ($0.005 to $0.005) | 26 s (20 s to 34 s) | 2,245 (2,081 to 2,500) |
| race | alone | 319,949 (286,551 to 384,607) | $0.030 ($0.030 to $0.034) | 171 s (164 s to 196 s) | 19,907 (19,601 to 23,814) |
| race | with Goldbeater | 45,148 (44,818 to 47,192) | $0.005 ($0.005 to $0.006) | 29 s (28 s to 31 s) | 2,246 (2,137 to 2,418) |

## Not finished

- models/fable-medium/alone/r1/perfume: refused
- models/fable-medium/goldbeater/r1/perfume: refused
- models/opus-medium/alone/r1/clocks: refused
- models/opus-medium/goldbeater/r1/perfume: refused

Not run: fable-medium alone (clocks), fable-medium with Goldbeater (clocks), opus-medium with Goldbeater (clocks).

Opus and Fable are missing open-brief runs. Opus: clocks alone, and perfume and clocks with Goldbeater. Fable: perfume and clocks in both arms. The Claude usage limit was reached and they were not run again, to keep usage low, so their open-brief figures are incomplete or empty.

Sonnet, on both open briefs, set Goldbeater's page aside and wrote its own over it by hand. Its open-brief figures with Goldbeater are for a Goldbeater call plus a hand-written page, not for a page that Goldbeater designed.

Codex (gpt-6-luna, gpt-6.3-astra) was not run with Goldbeater, because its sandbox cannot fully stop a browser from starting on this computer. [session.md](../session.md) has Codex figures for an earlier version of Goldbeater, measured without that block.

## Cut off or set aside

These are not counted anywhere.

- models/sonnet-medium/alone/r1/clocks: Stopped from outside at about 18:03, two minutes in, because browsers were crashing on this computer. Nothing from it is counted.
- models/sonnet-medium/goldbeater/r1/perfume (first try): Finished, but set aside. The block on browsers wrongly refused ordinary page code, so the model wrote its page twice (533,845 session tokens, $0.783). It replaced the page that Goldbeater made with its own. The fault was fixed and the run was started again.
- models/sonnet-medium/goldbeater/r1/clocks (first try): Finished, but set aside. The block on browsers wrongly refused ordinary page code, so the model wrote a large script twice (363,253 session tokens, $0.504). It added its own script and drawings on top of the page that Goldbeater made. The fault was fixed, but the usage limit was reached before a new run could start.

## Refused by a usage limit

These attempts are not counted in any table above. A run listed here and not under "Not finished" was started again from nothing and finished.

- models/fable-medium/alone/r1/boats: refused after 314 s and 185,487 session tokens ($2.102). It said: "You've hit your 5-hour limit · resets 5pm"
- models/fable-medium/alone/r1/dental: refused after 150 s and 31,637 session tokens ($0.732). It said: "You've hit your 5-hour limit · resets 5pm"
- models/fable-medium/alone/r1/ledger: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 5pm"
- models/fable-medium/alone/r1/race: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 5pm"
- models/opus-medium/alone/r1/race: refused after 630 s and 525,436 session tokens ($2.190). It said: "You've hit your 5-hour limit · resets 5pm"
- models/sonnet-medium/goldbeater/r1/perfume: refused after 249 s and 209,209 session tokens ($0.634). It said: "You've hit your 5-hour limit · resets 10pm"
- models/opus-medium/goldbeater/r1/perfume: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 10pm"
- models/fable-medium/goldbeater/r1/perfume: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 10pm"
- models/opus-medium/alone/r1/clocks: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 10pm"
- models/fable-medium/alone/r1/perfume: refused after 2 s and 0 session tokens. It said: "You've hit your 5-hour limit · resets 10pm"

## Models that started a browser themselves

Some models looked at their own pages while they worked. That is a help, and it costs time and tokens. It happened in these 11 runs. The two Opus runs used the Chromium that is part of Qt, not Chrome. For Antigravity and Codex the count is the least it can be, because their logs do not hold the text of the scripts a model writes.

- models/agy-gemini-4-hydrogen-medium/alone/r1/wine: 5 commands
- models/agy-gemini-4-hydrogen-medium/alone/r1/boats: 1 command
- models/codex-gpt-6.3-astra-medium/alone/r1/wine: 3 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/boats: 5 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/dental: 3 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/ledger: 4 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/race: 8 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/perfume: 4 commands
- models/codex-gpt-6.3-astra-medium/alone/r1/clocks: 6 commands
- models/opus-medium/alone/r1/ledger: 4 commands
- models/opus-medium/alone/r1/race: 11 commands

This was later forbidden, because the browsers crashed on the computer that ran the tests. Runs since then carry the sentence "Do not open or launch any browser; none is available." in their brief: 54 of 115 so far. So a run in the list above is not a fair partner for a later run with Goldbeater. Run it again first.

## Nothing else was loaded

37 of 37 Claude runs alone started with no added plugin and no MCP server. Two plugins (caveman, ponytail) were installed on the account while runs were going on. In 3 runs started after that and 16 before, no start event, hook event or log line names either one. The first request, which would grow if a plugin added text, stayed the same size: see [isolation.json](isolation.json).

## Not tested

Small models through a free API: the adapter is ready, but no key was available.
