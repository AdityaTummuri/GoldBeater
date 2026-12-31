<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img src="assets/banner-light.svg" alt="Goldbeater: Your agent writes the words. This makes the thing." width="100%">
</picture>

# Goldbeater

Give Goldbeater a few hundred words and it makes a finished website, app, dashboard, document, README or game, all in one matching brand. It is an MCP server and Claude Code plugin. The model never writes HTML or CSS, so small models get the same design as large ones, for far fewer tokens. No dependencies, no account, no telemetry.

![First screens of eight websites, one in each look](assets/looks.jpg)

These are sample brands, one in each of the eight looks.

## Install

```sh
claude plugin marketplace add AdityaTummuri/GoldBeater
claude plugin install goldbeater@goldbeater
```

Needs Node 20 or newer.

## Use it

Ask in plain words, in any project:

> Use goldbeater. The brand is Second Shutter, a repair shop for old film cameras. Make a site and a price list document.

For another MCP app, download this repository and point the app at the server:

```json
{ "mcpServers": { "goldbeater": { "command": "node", "args": ["/full/path/goldbeater/server.mjs"] } } }
```

## What it makes

- **Site:** artwork that moves or your own photo, features, steps, menus, prices, questions and opening hours. Every section is optional.
- **App:** records with search, filters, sorting, totals, undo and CSV export, as a table, board or agenda. It saves in the visitor's browser.
- **Dashboard:** from finished numbers or straight from a CSV. The tool does the sums and refuses to guess at mixed currencies.
- **Document:** a report, proposal, menu or guide that prints cleanly.
- **README:** clean Markdown and a banner in the brand's own lettering. This page was made with it.
- **Game:** a stacking game built from the brand's own words.
- **Art:** one script that adds the brand's moving artwork to a page you already have.

## Commands

| Command | What it does |
|---|---|
| `make` | Makes everything asked for in one call, brand included. Later edits send only the changed words with `set` |
| `brand` | Changes the name, look, colour, language or artwork, and restyles everything already made |
| `slots` | Shows more detail on the content a kind can take. Not needed before `make` |
| `check` | Scores a page or README for generated-looking design and fixes the safe problems |

## One brand, everything matches

![A farm stall's website, job board, dashboard, price list and game in the same pink, green and fruit artwork](assets/one-brand.jpg)

Name one of the eight looks and every file follows it: `porcelain`, `oxblood`, `signal`, `lagoon`, `alloy`, `press`, `orchard` or `velvet`. Bring your own colour and the text is corrected until it is readable.

The brand lives in `DESIGN.md`, in the open [design.md format](https://github.com/google-labs-code/design.md). Change `look`, `color` or `art` at the top, call `brand`, and everything already made changes with it. Set `logo` to use your own.

## Or a design of its own

![Four briefs, each with two different composed designs](assets/composed.jpg)

Name no look and the website is composed for your brand. Layout, type, colour, artwork and motion are picked separately, under rules that keep the page readable. Above, each column is one brief dealt twice. `look: "new"` deals another. [How it works](docs/ENGINE.md).

This is new and covers websites only. Other files made for the same brand still use one of the eight looks, so they will not match a composed site. Name a look when you need a set.

## What it saves

Whole session in thousand tokens, average per run, on five briefs that give many facts:

| Model | Runs without and with | Without | With | Saved |
|---|---|---|---|---|
| Claude Haiku 5.5 | 15 each | 281 | 50 | 82% |
| Claude Sonnet 5.6 | 5 each | 313 | 47 | 85% |
| Claude Opus 5.6 | 5 each | 753 | 112 | 85% |
| Claude Fable 5.2 | 5 each | 404 | 45 | 89% |
| Gemini 4 Hydrogen | 5 each | 397 | 62 | 85% |
| Gemini Helium | 5 each | 323 | 63 | 80% |

Measured at commit `1891cdc`. On newer code, one Haiku run of one brief saved 67%, 135 against 45 ([both results, pages included](test/evals/compared/haiku-wine/README.md)).

What went less well:

- With few facts and full freedom, Sonnet set Goldbeater's page aside, wrote its own and saved almost nothing. Haiku and Gemini still saved 70 to 78%. Opus and Fable have no finished runs of that kind with Goldbeater.
- Goldbeater pages missed 11 of 1,316 facts and contradicted the brief 10 times. Hand-written pages missed none of 1,328 and contradicted it twice, but invented 51 claims against 1.
- 2 of the 5 Opus and 2 of the 5 Gemini Hydrogen runs without Goldbeater opened a browser, which adds tokens.
- Nobody has judged which pages look better. GPT models were not run with Goldbeater.

[All figures and missing runs](results/haiku/results.md).

## Motion, 3D and sound

Six looks open with a 3D scene that loads after the page is showing. The still artwork stays if 3D is blocked, the device is weak or the visitor prefers less motion. Sound is off until the visitor turns it on.

## Languages

Send `lang`, such as `fr` or `ar`. Labels are built in for French, Spanish, German, Portuguese, Italian, Arabic, Hebrew, Japanese, Chinese (simplified and traditional) and Hindi, and right-to-left pages are mirrored. No native speaker has checked the translations yet.

## Without an agent

```sh
node cli.mjs brand --name "Second Shutter" --what "camera repair shop"
node cli.mjs slots site    # what to put in content.json
node cli.mjs make site content.json
node cli.mjs check index.html --fix
```

`check --min 80` exits with code 2 below that score, for use in CI.

## Safe by default

It will not replace a file it did not make, or one you have edited, unless you allow it. It then keeps the old copy in `.goldbeater/backup`, and so does `check --fix` before it rewrites a file. The server makes no network calls. The pages it makes load typefaces, Matter.js for the game and three.js for 3D scenes from jsDelivr.

## Known limits

- Each kind has a fixed set of sections. For anything else, write your own page and use `art` and `check`. The [interactive portfolio](examples/portfolio/README.md) shows how far a hand-written page can go from a Goldbeater design.
- A composed site can drop a `backdrop` without saying so when the content also has a `product` section.
- Forms, payments and logins are not included. Apps keep data in one browser.
- Tested in Chrome only: not yet in Safari, Firefox or with a screen reader.

## Credits

[NOTICE](NOTICE) lists the typefaces, formats and open-source design work this learned from.

## Contributing

Run `npm test` before you open a pull request. A new look needs readable contrast with any lead colour, and the tests check that.

## Licence

MIT. See [LICENSE](LICENSE).
