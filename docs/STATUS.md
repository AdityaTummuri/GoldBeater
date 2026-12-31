# Status

31 December 2026, version 0.2.0 in progress, not released.

## What it is
The model sends words and facts. Goldbeater renders the finished files, all in one matching brand.

## Decisions
- The tool renders the design. The model never writes HTML or CSS.
- One brand file, `DESIGN.md`, in the open design.md format, with W3C design tokens beside it.
- Four MCP tools: `make`, `brand`, `slots`, `check`. One `make` call is enough for a whole job.
- All shaders, scenes, renderers and checker rules are our own code. Other projects' ideas are credited in `NOTICE`.
- MIT licence. Charging for extra looks later was discussed, not decided.
- Goldbeater is a working name.
- Browser checks run on GitHub's machines (`.github/workflows/pages.yml`).

## Working
- Composed website designs for a brand with no look named (`docs/ENGINE.md`): 172 moves, 16 choices. Tried once with Haiku and once with Gemini Helium, not yet reviewed blind; apps, dashboards, documents and games still use the eight looks
- Site, app, dashboard, document, README, game, and artwork for existing pages, in eight looks and any language, with labels built in for 11
- Your own logo and photos
- 3D scenes, transitions and optional sound
- Slop checker for HTML, CSS, JSX, Vue, Svelte, Astro and Markdown
- Studio page: one sentence in, six matching outputs, every word editable
- Board and agenda views in apps, three dashboard page layouts

## Measured
- Token use with and without Goldbeater, at commit 1891cdc: `results/haiku/results.md`. On set briefs a whole session used 80 to 89% fewer tokens.
- Bad news from the same runs: on the two open briefs Sonnet wrote its own page over Goldbeater's and saved almost nothing; Goldbeater pages lost or contradicted some facts; some Opus and Fable runs are missing; GPT models were not run with Goldbeater.

## Not checked
- The newest dashboard, app, document, website and game changes: nobody has looked at them on screen
- Safari, Firefox, real phones, screen readers, Windows
- How fast the 3D scenes run on a real graphics card or phone
- The sounds: measured, but nobody has listened to them
- The translations: no native speaker has read them
- The studio's writing with the real Claude connection

## Not done
- A figure or a very long word can still break mid-word on a composed page
- Blind comparison with people: `results/blind-test.html` is built, nobody has filled it in
- Missing benchmark runs: Opus and Fable on the open briefs, GPT with Goldbeater, small models through a free API
- Rerunning the runs without Goldbeater that opened a browser
- A composed site and the document, app, dashboard or game beside it do not match
- A `backdrop` is dropped without a word when a composed site also has a `product` section, and the checker still gives 100
- Default labels suit shops: a portfolio gets "Visit" and calls its projects "About"
