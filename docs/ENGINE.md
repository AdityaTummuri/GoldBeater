# The designer

A brand that names no look gets a website designed for it alone. The model still sends only words and facts. The code is in `lib/compose/`; the eight looks in `lib/looks.mjs` are untouched and are used whenever one is named.

A design is **one move on every axis**. A move is a small, complete decision: a ground colour recipe, a type pairing, a way to build the first screen. Variety comes from the product of the axes, not from a list of finished pages.

## Axes

| Group | Axis | Decides |
|---|---|---|
| Skin (needs no content) | `ground` | what the page stands on |
| | `scheme` | how the second colour relates to the first |
| | `type` | display and text faces, weight, tracking, scale |
| | `shape` | corners, and how a card is told from its ground |
| | `texture` | what lies behind the words |
| | `art` | live shader artwork, a drawing made from the seed, or a backdrop the content names |
| | `motion` | how the page moves, when motion is allowed |
| Page (needs the content) | `flow` | the order of the sections |
| | `nav` | the header |
| | `hero` | the first screen, often with choices of its own (side, ratio, inset, frame shape) |
| | `head` | where every section's heading sits |
| | `seam` | how sections meet |
| | `close`, `foot` | the closing call and the footer |
| Each section | `comp` | how its items are arranged |
| | `surface` | its ground: plain, soft, inverted, or the brand colour |

## Move names

These are the names `moves` stores and accepts.

| Axis | Moves |
|---|---|
| `ground` | paper chalk tint sand pastel night deep drench stone mist graphite dusk |
| `scheme` | mono analog complement split triad inked tonal earth slate |
| `type` | didone fatface gloock book poster reed redhat schibsted franklin thin round flare flare-heavy hair work figtree |
| `shape` | sharp soft round hairline slab cut leaf ticket double |
| `texture` | none grain ledger dots columns pinstripe linen arcs |
| `art` | letters flow survey blocks weave sunprint silk reeded contour liquid halftone overprint nap rings rays tiles bars storm stars embers waves |
| `motion` | still rise slide rule settle unmask highlight roll drift |
| `flow` | story offer proof guide slow |
| `nav` | bar split stack rail pill mast band ruled dock |
| `hero` | split poster stage ledge corridor frame index figure billboard cover offset spine plaque proscenium |
| `head` | top side centre split bar double end chip |
| `seam` | open ruled sheets tight slant arch offset tick |
| `close` | centre split giant band art frame offset wide ruled |
| `foot` | columns centre giant line halves index block sign |
| `comp` | rows grid bento zig rail index timeline duo fold pair ledger stack table masonry giant bars q-big q-side q-rule q-columns v-wide v-card v-week v-ticket |
| `surface` | plain soft flip field |

Two drawn artworks hear the brand's own words (`draw(rng, colours, { name, what })`): `letters` crops letters from the name, and `sunprint` draws the things of the trade when the description plainly names bread, wine, bikes, boats, teeth, books, clocks or flowers, and fronds otherwise.

Two numbers are drawn beside the moves: `pace` (space between sections) and the section heading size. `count()` in `lib/compose/index.mjs` gives the live totals.

## From brief to design

1. **Words to qualities.** `traits()` reads the brand's name and one-line description into six values from -1 to 1: bold, warm, lux, formal, tech, dark. The trade is found through the word lists the eight looks already keep; plain adjectives (calm, loud, night) add to it.
2. **Anchor colour.** The brand's colour if it gave one, else a hue drawn from the seed, leaning warm or cool with the words. Every colour is then built in OKLCH from that anchor (`oklch.mjs`).
3. **The deal.** Axes are dealt in a fixed order, each with its own random stream (`rng(seed, axis)`), so adding an axis or a move never disturbs the others. A move's `fits` tilts its odds by the qualities; it never fixes the result. Later axes can see earlier picks.
4. **Sections.** The content is reduced to an outline (which sections, how many items, whether they have prices or sentences), never its words. Each section takes a composition and a surface.

## What keeps any combination good

- **Eligibility comes from the content.** A move's `ok(x)` sees the outline: a photo or product panel is only given to a first screen with a place for it; a figure hero needs a short figure; bento needs three to five items; a rail needs four. A section with nothing in it does not exist.
- **Compatibility.** `ok(x)` also sees earlier picks. A serif never lands on a cream ground; a giant footer name is not used under a giant masthead.
- **One loud move.** Moves marked `loud` (drenched ground, poster type, billboard hero, giant close) are allowed on one axis per page, drawn first; quiet words often leave it unused.
- **Rhythm.** Neighbouring sections never share a composition; the inverted and the brand-colour surface appear at most once each.
- **Contrast by construction, then measured.** Text never lies on artwork. Each surface gets its own text, quiet text, control, link and accent colours, each pushed to its ratio against that surface (`surface()`), and `faults()` measures every pair on the finished design. A design with a fault is not used.
- **Layout by construction.** Every grid track is `minmax(0, ...)`; column counts never leave one item alone on a row; every heading, title, quote and name is sized from its longest word and the column it stands in (`whole()` in `site.mjs`, with `fit()` for the headline), so a word is broken only when it would otherwise fall under the smallest readable size, and prices do not break; sides are named by reading direction, so right to left needs nothing extra. Motion only shifts or draws what is already visible and sits inside the "motion allowed" rule.

## Stored, stable, re-rolled

`DESIGN.md` carries two lines: `design`, the seed, and `moves`, every pick by name (`hero=ledge features=bento/soft ...`). Remaking reads the moves back, so a design stays the same when the content is edited and when new moves are added to the engine. A stored move that no longer suits the content is dealt again from the seed. `brand` with `look: "new"` deals another design; naming one of the eight looks puts the design away; `design: 123` in the brand asks for that seed.

## Fingerprint

Every design has a structural fingerprint: nav, hero and its variant, head, seam, close, foot, and the sequence of section compositions; plus a skin part: type class, ground class, shape, texture, art. Two designs are **alike** when fewer than three structural parts differ (`alike()`): a new colour or typeface on the same skeleton does not count as new. `fresh()` passes over seeds whose design is alike any it was told to avoid; "new" avoids the design the brand had, and `tools/compose.mjs` avoids every design it has made so far.

## Adding moves

Put a file in `lib/compose/moves/`. It is loaded by itself; no other file changes. Its default export is a list of moves:

```js
export default [{
  axis: 'hero',            // one of the axes above
  id: 'ledge',             // unique on its axis, a-z 0-9 and -
  fits: { formal: 0.2 },   // optional: qualities that raise (or, negative, lower) its odds
  loud: 1,                 // optional: counts as the page's one loud move
  ok: (x) => !x.c.product, // optional: x.c the content outline, x.p earlier picks, x.d tokens so far, x.t qualities, x.s the section (comp, surface)
  set: (k) => ({}),        // optional: values merged into the design; k is x plus k.r(), this move's own random numbers
  // the rest depends on the axis; the comment at the top of each file in moves/ says what its axis takes
}];
```

Rules for a move: write CSS with logical properties and the page's variables (`--bg --ink --mut --soft --line --field --on --link --accent --r --br --g --sp`), never a raw colour over which text will sit; put wide-screen rules in `css`, 900px and under in `small`, 600px and under in `phone`; give the column that holds a heading or item title `container-type:inline-size` on an element of definite width (never a shrink-to-fit one), or the words are sized from the window instead; use only the page's own words (`WORDS` in `lib/site.mjs`) so the eleven languages keep working; escape nothing yourself, the parts you are given are already escaped. Every page and skin axis must keep one move with no `ok` and no `loud`. `test/compose.test.mjs` runs every move over many seeds, briefs, colours and languages.

## Checking on screen

`node tools/compose.mjs out 24` builds two dozen designs from the sample briefs and four awkward ones (Arabic, hero only, unbreakable German words on yellow, a black brand). The `composed` part of `.github/workflows/pages.yml` photographs them at 1440, 820 and 390.
