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

- **Site:** hero with live artwork, features, steps, menus or price lists, plans, questions, opening hours. Every section is optional.
- **App:** a records app with search, filters, undo and CSV export. It saves in the visitor's browser.
- **Dashboard:** from finished numbers, or straight from a CSV. The tool does the sums and ignores an unfinished month.
- **Document:** a report, proposal or guide that prints cleanly.
- **README:** clean Markdown and a banner in the brand's own lettering, for light and dark mode. This page was made with it.
- **Game:** a stacking game with real physics, built from the brand's own words.
- **Art:** one script that adds the brand's moving artwork to any page you already have.

## Commands

| Command | What it does |
|---|---|
| `brand` | Sets the name, look and colour, writes `DESIGN.md`, and restyles everything already made |
| `slots` | Shows what content a kind needs |
| `make` | Renders it, or edits one line with `set` |
| `check` | Scores a page or README for generated-looking design and fixes the safe problems |

## What it saves

We gave Claude Haiku one brief twice: a website, a dashboard from a CSV and a README.

| | With Goldbeater | Alone |
|---|---|---|
| Content the model wrote | about 600 tokens | about 7,200 tokens |
| Time | 28 seconds | 76 seconds |
| Slop check, site | 100 | 58 |

This is one run, with tokens estimated at four characters each. Reading the brief and the tool's instructions costs tokens in both cases, so the saving on a whole session is smaller. The slop check is our own; an outside checker, Unslop, was less kind to both. [All results](results/README.md) are in this repository.

## Six looks

`porcelain`, `oxblood`, `signal`, `lagoon`, `alloy` and `press`. Each sets the colour, type, page structure and artwork. The artwork is seeded by the brand name, so two brands on one look still get different pictures. Any lead colour works: text is corrected until it is readable.

## One file holds the brand

`DESIGN.md` follows the open [design.md format](https://github.com/google-labs-code/design.md), so other agents can read it. Change `look`, `color` or `art` at the top, make `all`, and every output follows. If a project already has a `DESIGN.md`, Goldbeater keeps it and uses its main colour.

## Without an agent

```sh
node cli.mjs brand --name "Second Shutter" --what "camera repair shop"
node cli.mjs slots site
node cli.mjs make site content.json
node cli.mjs check index.html --fix
```

`check --min 80` exits with code 2 below that score, for use in CI.

## Safe by default

It will not replace a file it did not make, or one you have edited, unless you allow it. It then keeps the old copy in `.goldbeater/backup`. The server makes no network calls. The pages it makes load typefaces, and Matter.js for the game, from jsDelivr.

## Known limits

Each kind has a fixed set of sections. For a layout it does not offer, write your own page and use `art` and `check`. Forms, payments and logins are not included. Apps keep data in one browser. Dates in a CSV must look like 2026-05-31.

## Credits

[NOTICE](NOTICE) lists the typefaces, formats and open-source design work this learned from.

## Contributing

Run `npm test` before you open a pull request. A new look needs readable contrast with any lead colour, and the tests check that.

## Licence

MIT. See [LICENSE](LICENSE).
