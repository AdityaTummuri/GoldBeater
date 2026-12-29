# Status

29 December 2026, version 0.1.0. The next steps are in [NEXT-PROMPT.md](NEXT-PROMPT.md).

## What it is
The model sends words and facts. Goldbeater renders the finished files, all in one matching brand.

## Decisions
- The tool renders the design. The model never writes HTML or CSS.
- One brand file, `DESIGN.md`, in the open design.md format, with W3C design tokens beside it.
- Four MCP tools: `brand`, `slots`, `make`, `check`.
- All shaders, renderers and checker rules are our own code. Other projects' ideas are credited in `NOTICE`.
- MIT licence. Charging for extra looks later was discussed, not decided.
- Goldbeater is a working name.

## Working
- Site, app, dashboard, document, README, game, and artwork for existing pages, in six looks
- Slop checker for HTML, CSS, JSX, Vue, Svelte, Astro and Markdown
- Studio page: one sentence in, six matching outputs
- 17 automated tests

## Known problems
- 14 open findings in `results/code-review.md`. The most important: only dates like 2026-05-31 are read safely, and some automatic fixes in `check --fix` can damage valid code.
- Sites score about 7 out of 10 from our own design critic. The game scores 4.5.
- Pages always say they are in English, and banner lettering has no accented letters.
- `.mcp.json` has to be created by hand in this folder. The prompt includes it.

## Not done
- Blind comparison with people
- Small local model test
- The studio's live writing has been tested only with a stand-in for Claude
- Two more looks, `orchard` and `velvet`
