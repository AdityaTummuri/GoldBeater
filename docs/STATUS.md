# Status

29 December 2026, version 0.2.0 in progress, not released.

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
- Site, app, dashboard, document, README, game, and artwork for existing pages, in eight looks and any language, with labels built in for 11
- Your own logo and photos
- 3D scenes, transitions and optional sound
- Slop checker for HTML, CSS, JSX, Vue, Svelte, Astro and Markdown
- Studio page: one sentence in, six matching outputs, every word editable

## Not checked
- Safari, Firefox, real phones, screen readers, Windows
- How fast the 3D scenes run on a real graphics card or phone
- The sounds: measured, but nobody has listened to them
- The translations: no native speaker has read them
- The studio's writing with the real Claude connection

## Not done
- Blind comparison with people
- Benchmark runs with browsers blocked, on every model
