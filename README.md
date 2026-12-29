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
- **App:** a records app with search, filters, sorting, totals, undo and CSV export. It saves in the visitor's browser.
- **Dashboard:** from finished numbers, or straight from a CSV. The tool does the sums, shows missing months as gaps and refuses to guess at unclear dates or mixed currencies.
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

The same briefs, given to the same models with and without Goldbeater. Whole sessions, thousand tokens:

| Model | Brief | Without | With |
|---|---|---|---|
| Claude Haiku | Wine bar, 3 runs each | 134 | 80 |
| Claude Haiku | Running event, 3 runs each | 320 | 81 |
| Claude Sonnet | Wine bar, 1 run each | 119 | 77 |
| Codex gpt-6-luna | Wine bar, 1 run each | 46 | 29 |
| Gemini Helium | Wine bar, 1 run each | 201 | 58 |

On Haiku the wine bar cost 0.46 cents instead of 1.35. These are few runs on one day. Some runs without Goldbeater also checked their pages in a browser, which adds tokens. [Method, all rows and failures](results/session.md).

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

It will not replace a file it did not make, or one you have edited, unless you allow it. It then keeps the old copy in `.goldbeater/backup`. The server makes no network calls. The pages it makes load typefaces, Matter.js for the game and three.js for 3D scenes from jsDelivr.

## Known limits

Each kind has a fixed set of sections. For a layout it does not offer, write your own page and use `art` and `check`. Forms, payments and logins are not included. Apps keep data in one browser. Tested in Chrome only: not yet in Safari, Firefox or with a screen reader.

## Credits

[NOTICE](NOTICE) lists the typefaces, formats and open-source design work this learned from.

## Contributing

Run `npm test` before you open a pull request. A new look needs readable contrast with any lead colour, and the tests check that.

## Licence

MIT. See [LICENSE](LICENSE).
