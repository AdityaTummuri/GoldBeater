// The extra first screens and headers: each one forced onto many seeds, briefs, colours and languages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES } from '../lib/samples.mjs';
import { MOVES, design, faults } from '../lib/compose/index.mjs';
import { composed, outline } from '../lib/compose/site.mjs';

const HEROES = ['cover', 'offset', 'spine', 'plaque', 'proscenium'], NAVS = ['band', 'ruled', 'dock'];
const BRIEFS = Object.values(SAMPLES), seeds = (n, from = 2) => Array.from({ length: n }, (_, i) => from + i * 37);
const page = (axis, id, brand, site, seed, lang, pics) => composed({ ...brand, design: seed, moves: `loud=${axis} ${axis}=${id}` }, site, pics, lang);
const words = (html) => html.replace(/<script>[\s\S]*?<\/script>/g, ''), sheet = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)[1];
const pics = new Map([['a.jpg', { url: 'a.jpg', size: [1200, 800] }], ['l.png', { url: 'l.png', size: [300, 100] }]]);
const shot = { hero: { title: 'Pots fired on Thursdays', image: { src: 'a.jpg', alt: 'A kiln' } }, features: ['One', 'Two', 'Three'] };

test('each new move is dealt, readable, whole and drawn with its own rules', () => {
  for (const [axis, ids] of [['hero', HEROES], ['nav', NAVS]]) for (const id of ids) {
    const m = MOVES[axis].find((x) => x.id === id); assert.ok(m, id);
    assert.doesNotMatch([m.css, m.small].join(''), /overflow-wrap:anywhere|word-break|hyphens|100vw|opacity|#[0-9a-f]{3}|(?:margin|padding|border)-(?:left|right)|[^-](?:left|right):/, `${id} splits no word, names no colour and no side`);
    assert.doesNotMatch([m.css, m.small].join('').replace(/minmax\(0,[^()]*\)/g, ''), /grid-template-columns:[^;}]*\dfr/, `${id} tracks shrink`);
    let dealt = 0; const tags = new Set();
    for (const s of BRIEFS) for (const seed of seeds(20)) {
      const { html, design: D } = page(axis, id, s.brand, s.site, seed); if (D.picks[axis].id !== id) continue;
      dealt++; tags.add(D.fp[axis]); assert.deepEqual(faults(D), [], `${id} ${s.brand.name} ${seed}`);
      assert.match(html, new RegExp(axis === 'hero' ? `class="hero x-${id}[ "]` : `class="nav n-${id}[ "]`)); assert.ok(sheet(html).includes(m.css.slice(0, 40).split(/#/)[0]), `${id} rules are on the page`);
      assert.equal((html.match(/<h1/g) || []).length, 1); assert.doesNotMatch(words(html), /NaN|undefined|Infinity|\[object|\bnull\b/, `${id} ${seed}`);
    }
    assert.ok(dealt >= 20, `${id} was dealt ${dealt} times`); if (id === 'cover' || id === 'spine' || id === 'proscenium') assert.ok(tags.size >= 2, `${id} has choices of its own`);
  }
});

test('new moves keep text safe in any colour and language, with nothing but a headline, and with hostile words', () => {
  const bad = '<img src=x onerror=1>"\'><script>alert(1)</script>', s = SAMPLES.orchard;
  const soil = (v) => (typeof v === 'string' ? v + bad : Array.isArray(v) ? v.map(soil) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'best' ? x : soil(x)])) : v);
  for (const id of HEROES) {
    for (const color of ['#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b']) for (const seed of seeds(6, 5)) assert.deepEqual(faults(page('hero', id, { ...s.brand, color }, s.site, seed).design), [], `${id} ${color}`);
    for (const lang of ['ar', 'he', 'ja', 'zh', 'ko', 'hi', 'th', 'de', 'fr', 'es', 'ru']) { const { html, design: D } = page('hero', id, s.brand, s.site, 41, lang); assert.equal(D.picks.hero.id, id); assert.doesNotMatch(words(html), /NaN|undefined/); }
    const only = page('hero', id, { name: 'Kiln' }, { hero: { title: 'Rindfleischetikettierungsüberwachung für 1.299,00 €' } }, 7); assert.equal(only.design.picks.hero.id, id); assert.match(only.html, /1\.299,00 €<\/(?:bdi><\/)?span><\/h1>/); assert.doesNotMatch(words(only.html), /class="sub"|undefined/);
    for (const seed of seeds(8, 3)) { const html = words(page('hero', id, { ...s.brand, name: s.brand.name + bad }, soil(s.site), seed).html); assert.ok(!html.includes('<img src=x') && !html.includes('<script>alert'), `${id} ${seed}`); }
  }
});

test('a photo or a product panel is never dropped, and headers only appear where they work', () => {
  const p = SAMPLES.alloy;
  for (const id of HEROES) for (const seed of seeds(12)) {
    const photo = page('hero', id, { name: 'Kiln', what: 'pottery' }, shot, seed, '', pics); assert.match(photo.html, /<img src="a\.jpg" alt="A kiln"/, `${id} keeps the photo`);
    assert.equal(photo.design.picks.hero.id === id, ['offset', 'proscenium'].includes(id), `${id} with a photo`);
    const made = page('hero', id, p.brand, p.site, seed); assert.match(made.html, /<figure class="panel"/); assert.notEqual(made.design.picks.hero.id, id);
  }
  for (const id of NAVS) for (const seed of seeds(12)) {
    assert.equal(design({ name: 'Kiln', design: seed, moves: `nav=${id}` }, outline({ name: 'Kiln' }, { hero: { title: 'Pots' } })).picks.nav.id === id, id === 'band', `${id} with no links`);
    const marked = design({ name: 'Kiln', logo: 'l.png', design: seed, moves: `nav=${id}` }, outline({ name: 'Kiln', logo: 'l.png' }, shot, pics)); assert.equal(marked.picks.nav.id === id, id !== 'band', `${id} with a logo file`);
  }
  for (const id of NAVS) assert.doesNotMatch(MOVES.nav.find((m) => m.id === id).css.replace(/@media(?:\(min-width:901px\)| print)\{(?:[^{}]*\{[^{}]*\})*\}/g, ''), /\S/, `${id} leaves phones alone`);
  assert.match(MOVES.nav.find((m) => m.id === 'dock').css, /@media print\{[^]*position:static/);
});
