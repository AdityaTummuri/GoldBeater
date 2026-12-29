<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img src="assets/banner-light.svg" alt="Goldbeater: Your agent writes the words. This makes the thing." width="100%">
</picture>

# Goldbeater

Goldbeater is an MCP server and Claude Code plugin that turns a few hundred words into a finished website, app, dashboard, document, README or game, all in one matching brand. The model never writes HTML or CSS, so small models get the same design as large ones. It has no dependencies, no account and no telemetry.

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

- **Site:** hero with live or 3D artwork or your own photo, features, steps, menus or price lists, plans, questions, opening hours. Every section is optional, and each look has two opening layouts.
- **App:** a records app with search, filters, sorting, totals, undo and CSV export. Records with a status also show as a board, and dated ones as an agenda. It saves in the visitor's browser.
- **Dashboard:** from finished numbers, or straight from a CSV, in one of three page layouts. The tool does the sums, shows missing months as gaps and refuses to guess at mixed currencies, or at unclear dates when no language settles them.
- **Document:** a report, proposal, menu or guide with tables and charts that prints cleanly.
- **README:** clean Markdown and a banner in the brand's own lettering, for light and dark mode. This page was made with it.
- **Game:** a stacking game with real physics, built from the brand's own words.
- **Art:** one script that adds the brand's moving artwork to any page you already have.

## Commands

| Command | What it does |
|---|---|
| `make` | Makes everything asked for in one call, brand included. Later edits send only the changed words with `set` |
| `brand` | Changes the name, look, colour, language or artwork, and restyles everything already made |
| `slots` | Shows more detail on the content a kind can take. Not needed before `make` |
| `check` | Scores a page or README for generated-looking design and fixes the safe problems |

## What it saves

The same briefs, given to the same models with and without Goldbeater, measured at commit `1891cdc` (the code has changed since). These are the five briefs that give many facts. Whole session, thousand tokens, average per run:

| Model | Runs without and with | Without | With |
|---|---|---|---|
| Claude Haiku 5.5 | 15 each | 281 | 50 |
| Claude Sonnet 5.6 | 5 each | 313 | 47 |
| Claude Opus 5.6 | 5 each | 753 | 112 |
| Claude Fable 5.2 | 5 each | 404 | 45 |
| Gemini 4 Hydrogen | 5 each | 397 | 62 |
| Gemini Helium | 5 each | 323 | 63 |

What went less well:

- On two open briefs, with few facts and full freedom, Sonnet set Goldbeater's page aside and wrote its own, saving almost nothing (362 against 354). Haiku and Gemini still used 70 to 78% fewer tokens there. Opus and Fable have no finished open-brief runs with Goldbeater.
- Goldbeater pages lost facts. Over all briefs, 11 of 1,316 facts were missing and 10 claims contradicted the brief. Hand-written pages from the same models missed none of 1,328 and had 2 wrong claims. They did invent more: 51 claims against 1. This is our own check.
- 2 of the 5 Opus runs and 2 of the 5 Gemini Hydrogen runs without Goldbeater opened a browser, which adds tokens. Later runs were told not to.
- GPT models were not run with Goldbeater.
- Nobody has judged which pages look better. A [blind test](results/blind-test.html) is ready and not yet filled in.

[All figures and missing runs](results/haiku/results.md).

## A design of its own

Name one of the eight looks and a website uses it. Name none and it is composed for your brand: layout, type, colour, artwork and motion are picked separately from a seed, under rules that keep the page readable. The design is kept in `DESIGN.md`, so remaking gives the same page; `look: "new"` deals another. This is new, covers websites only, and nobody has reviewed it yet. How it works: `docs/ENGINE.md`.

## Eight looks

`porcelain`, `oxblood`, `signal`, `lagoon`, `alloy`, `press`, `orchard` and `velvet`. Each sets the colour, type, page structure, artwork, motion and sound. The brand name picks the artwork and one of two opening layouts, so two brands on one look still differ. Any lead colour works: text is corrected until it is readable.

Six looks open with a 3D scene. It loads after the page is showing, and the still artwork stays if 3D is blocked, the device is weak or the visitor prefers less motion. Sound is off until the visitor turns it on.

## Languages

Send `lang`, such as `fr` or `ar`. The page's own labels are built in for French, Spanish, German, Portuguese, Italian, Arabic, Hebrew, Japanese, Chinese (simplified and traditional) and Hindi, and right-to-left pages are mirrored. For other languages, send the labels too. No native speaker has checked the translations yet.

## One file holds the brand

`DESIGN.md` follows the open [design.md format](https://github.com/google-labs-code/design.md), so other agents can read it. Change `look`, `color` or `art` at the top, call `brand`, and the file's colours and every output follow. If a project already has a `DESIGN.md`, Goldbeater keeps it and uses its main colour. Set `logo` to a picture in the project and it takes the place of the name at the top of every page except the game.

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

Each kind has a fixed set of sections. For a layout it does not offer, write your own page and use `art` and `check`. Forms, payments and logins are not included. Apps keep data in one browser. Tested in Chrome only: not yet in Safari, Firefox or with a screen reader.

## Credits

[NOTICE](NOTICE) lists the typefaces, formats and open-source design work this learned from.

## Contributing

Run `npm test` before you open a pull request. A new look needs readable contrast with any lead colour, and the tests check that.

## Licence

MIT. See [LICENSE](LICENSE).
