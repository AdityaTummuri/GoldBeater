// The orchard and velvet looks, and the lettering data every look uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { letter } from '../lib/page.mjs';
import { LOOKS, pickLook, resolve } from '../lib/looks.mjs';
import { site } from '../lib/site.mjs';
import { game } from '../lib/game.mjs';
import { svgArt } from '../lib/art.mjs';
import { contrast, lum, on } from '../lib/color.mjs';

const file = new URL('../lib/glyphs.json', import.meta.url), G = JSON.parse(fs.readFileSync(file));
const has = (g, c) => Object.hasOwn(g, c) || Object.hasOwn(g.made, c);

test('lettering stays small enough for a plugin directory', () => assert.ok(fs.statSync(file).size < 250_000));

test('every font can write European names', () => {
  assert.deepEqual(Object.keys(G), ['bodoni', 'gloock', 'shoulders', 'redhat', 'schibsted', 'franklin', 'orchard', 'ysabeau']);
  const text = 'Crêperie Élodie, Łódź, Åsa, Çırağan, Őrség, Ștefan Țară, Þór, Æbelø, Straße, Dvořák, Ķegums, Çelik' + '“”‘’()[]{}%$€£·–—°&*=«»';
  for (const [f, g] of Object.entries(G)) assert.equal([...text].filter((c) => !has(g, c)).join(''), '', f);
  for (const f of ['shoulders', 'franklin', 'orchard', 'ysabeau']) assert.equal([...'Phở Hiếu Đặng Nguyễn'].filter((c) => !has(G[f], c)).join(''), '', f);
});

test('every accented letter points at a base and a mark that exist', () => {
  const path = /^[mlhvqcz\d -]+$/;
  for (const [f, g] of Object.entries(G)) {
    for (const p of g.mark) assert.match(p, path, f);
    for (const [c, v] of Object.entries(g)) if (c !== 'mark' && c !== 'made') { assert.equal([...c].length, 1, f + c); assert.ok(Number.isInteger(v[0]) && (v[1] === '' || path.test(v[1])), f + ' ' + c); }
    for (const [c, m] of Object.entries(g.made)) {
      assert.ok(!Object.hasOwn(g, c), `${f} ${c} is stored twice`);
      for (let b = m[0], n = 0; !Object.hasOwn(g, b); b = g.made[b][0]) assert.ok(Object.hasOwn(g.made, b) && ++n < 4, `${f} ${c} has no base`);
      if (m.length > 1) assert.ok(g.mark[m[1]] && m.slice(2).every(Number.isInteger), `${f} ${c} has no mark`);
    }
  }
});

test('plain letters keep the shape letter() has always read', () => {
  for (const f of Object.keys(G)) { const a = letter(f, 'Ab 1', 100, 0, 0, '#000'); assert.ok(a.width > 100 && (a.svg.match(/<path/g) || []).length === 3, f); }
});

const ODD = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b', '#ff0044', '#ffb014', '#0e5c33'], items = (n) => Array.from({ length: n }, (_, i) => ({ title: `Thing ${i}`, text: 'Words.' }));

test('food, play, galleries and property find the two new looks, and the first six keep their own', () => {
  for (const [w, look] of [['a cheese dairy', 'orchard'], ['toy shop', 'orchard'], ['honey from city bees', 'orchard'], ['a farmers market stall', 'orchard'], ['vegetable box scheme', 'orchard'], ['a photography gallery', 'velvet'], ['museum of clocks', 'velvet'], ['villa lettings agency', 'velvet'], ['portrait photographer', 'velvet'], ['wine bar', 'oxblood'], ['kayak travel', 'lagoon'], ['garden plants', 'lagoon'], ['ceramics studio', 'porcelain'], ['jewelry shop', 'porcelain'], ['a law firm', 'press']]) assert.equal(pickLook(w), look, w);
});
test('the new looks read well in any brand colour', () => {
  for (const look of ['orchard', 'velvet']) for (const color of ODD) {
    const l = resolve({ look, color }), at = `${look} ${color}`; for (const [a, b] of [[l.ink, l.bg], [l.mut, l.bg], [l.ink, l.soft], [l.onField, l.field], [l.link, l.bg], [l.accent, l.bg], [l.heroInk, l.heroBg], [on(l.artC[3], l.ink), l.artC[3]], [on(l.accent, l.ink), l.accent]]) assert.ok(contrast(a, b) >= 4.4, `${at} ${a} on ${b}: ${contrast(a, b).toFixed(2)}`);
    if (look === 'orchard') assert.equal(new Set(l.artC).size, 4, `${at} prints three different inks on its paper`);
    else assert.ok(lum(l.bg) > 0.006 && lum(l.bg) < 0.07, `${at} is a deep colour, not near-black`);
  }
});
test('patches fill every row whatever their number, and one is a picture', () => {
  for (let n = 1; n < 10; n++) {
    const html = site(resolve({ look: 'orchard' }), { name: 'X' }, { hero: { title: 'x' }, features: items(n) }), ul = html.match(/<section[^>]*class="patchwork"[\s\S]*?<\/section>/)[0], spans = [...ul.matchAll(/<li[^>]*style="--c:(\d+);[^"]*">/g)].map((m) => +m[1]);
    assert.equal(spans.length, n + 1); assert.equal((ul.match(/<canvas/g) || []).length, 1); let row = 0; for (const s of spans) { row += s; assert.ok(row <= 12, `${n} items`); if (row === 12) row = 0; } assert.equal(row, 0, `${n} items leave a hole`);
    assert.equal((ul.match(/<h3>/g) || []).length, n);
  }
});
test('the salon hangs at most four pictures', () => {
  for (const [n, k] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 3], [8, 3]]) assert.equal((site(resolve({ look: 'velvet' }), { name: 'X' }, { hero: { title: 'x' }, features: items(n) }).match(/class="hang"/g) || []).length, k);
});
test('two still pictures on one page never share an id', () => {
  for (const look of ['orchard', 'velvet']) {
    const ids = [['', 400, 300], ['', 420, 300], ['#7a1fa2', 400, 300]].map(([color, w, h]) => { const l = resolve({ look, color }), s = svgArt(l.art, l.artC, 5, 0, 0, w, h), own = [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.ok(own.length && s.length < 90_000); assert.doesNotMatch(s, /NaN|undefined/); for (const [, r] of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(own.includes(r), r); return own; }).flat();
    assert.equal(new Set(ids).size, ids.length, look);
  }
});
test('the eight looks each have their own type and words', () => {
  const all = Object.values(LOOKS); assert.equal(all.length, 8); for (const k of ['artC', 'glyph', 'say']) assert.equal(new Set(all.map((l) => l[k])).size, 8, k);
  const old = all.slice(0, 6).flatMap((l) => l.fits.split(' ')); assert.deepEqual([...LOOKS.orchard.fits.split(' '), ...LOOKS.velvet.fits.split(' ')].filter((w) => old.includes(w)), ['portfolio'], 'a word in two looks goes to the earlier one');
});

// ---- layouts that differ below the first screen
const ALL = Object.entries(LOOKS).map(([id, l]) => ({ ...l, id })), make = (look, c, name = 'Tally', more) => { const b = { name, look, ...more }; return site(resolve(b), b, c); }, body = (h) => h.slice(h.indexOf('<body'));
const full = {
  hero: { title: 'Bread before six', cta: { label: 'See prices' } }, features: { title: 'What we do every single morning', items: [{ title: 'One', text: 'A' }, { title: 'Two', text: 'B' }, { title: 'Three', text: 'C' }] },
  steps: { title: 'Steps', items: [{ title: 'Ask', text: 'a' }, { title: 'Wait', text: 'b' }, { title: 'Go', text: 'c' }] }, plans: { title: 'Prices', items: [{ name: 'A', price: '$1' }, { name: 'B', price: '$2', featured: true }, { name: 'C', price: '$3' }] },
  faq: [{ q: 'Do you?', a: 'Yes.' }, { q: 'Can I?', a: 'Yes.' }], visit: { address: '1 High Street', hours: [{ days: 'Monday', time: '9 to 5' }] }, close: { title: 'Come in' },
};
test('each look has two first screens: the name picks one and art flips it', () => {
  const cls = (h) => /class="hero ([\w ]+)"/.exec(h)[1], all = new Set();
  for (const l of ALL) {
    const seen = [1, 2].map((art) => cls(make(l.id, { hero: full.hero }, 'Tally', { art }))); assert.notEqual(seen[0], seen[1], l.id); seen.forEach((s) => all.add(s));
    const names = new Set('Ada Bee Cid Dot Eli Fay Gus Hal'.split(' ').map((n) => cls(make(l.id, { hero: full.hero }, n)))); assert.equal(names.size, 2, `${l.id}: eight names should reach both`);
  }
  assert.equal(all.size, 2 * ALL.length);
});
test('questions, visit and footer differ from look to look', () => {
  const of = (k) => new Set(ALL.map((l) => l[k])); assert.ok(of('foot').size >= 4); assert.ok(of('visit').size >= 4); assert.ok(of('faq').size >= 6);
  for (const l of ALL) { const h = make(l.id, full); assert.match(h, /id="questions"/); assert.match(h, /id="visit"/); assert.match(h, /<footer/); }
});
test('the last button goes where the first one goes, in every look', () => {
  for (const l of ALL) { const h = body(make(l.id, { hero: full.hero, plans: full.plans, close: full.close })), end = h.slice(h.indexOf('id="contact"')); assert.match(end, /<a class="b[^>]*href="#prices"/, l.id); }
});
test('the menu never says Details, and a short section title names itself', () => {
  for (const l of ALL) {
    assert.doesNotMatch(body(make(l.id, full)), />Details</, l.id);
    assert.match(body(make(l.id, { ...full, features: { ...full.features, title: 'The night' } })), /href="#details">The night</, l.id);
  }
});
test('tablets keep columns for steps and prices, phones stack them', () => {
  for (const l of ALL) {
    const h = make(l.id, full), at = (w, first) => { const i = h.indexOf(`@media(max-width:${w}px){${first}`); assert.ok(i > 0, l.id); return h.slice(i, h.indexOf('\n@media', i + 1)); };
    assert.match(at(860, 'h1'), /\.steps ol\{grid-template-columns:repeat\(var\(--t\)/, l.id); assert.doesNotMatch(at(860, 'h1'), /\.pg\{grid-template-columns:minmax\(0,1fr\)/, l.id); assert.match(at(640, '.steps'), /\.steps ol,\.pg\{grid-template-columns:minmax\(0,1fr\)\}/, l.id);
  }
});
test('faults seen on screen stay fixed', () => {
  const rule = (h, sel) => [...h.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim().split(',').includes(sel)).map((m) => m[2]).join(';');
  assert.match(rule(make('alloy', full), '.lead li .art'), /grid-area:1\/1\/2\/2;/, 'out of the flow, an open grid area reaches over the text to the end of the card');
  assert.match(rule(make('alloy', full), '.lead li .art'), /position:absolute/, 'a canvas in the flow makes the lead card taller each time it is measured');
  assert.match(rule(make('signal', { hero: full.hero, list: { title: 'Places', items: [{ title: 'A', price: '$1' }, { title: 'B', price: '$2' }] } }), '.l-stubs li'), /justify-content:flex-start/, 'ticket names start on one line');
  for (const art of [1, 2]) { const h = make('lagoon', { hero: full.hero }, 'Tally', { art }); if (h.includes('class="hero tower"')) assert.match(rule(h, '.tower .copy'), /order:3;align-self:auto/, 'on tablets the words start at the margin'); }
});
test('the game keeps one margin, and its result card stands over the tower', () => {
  for (const l of ALL) {
    const h = game(resolve({ look: l.id }), { name: 'Tally', look: l.id }, {}), split = /"split":true/.test(h), tall = h.slice(h.indexOf('@media(max-aspect-ratio:21/20)'));
    assert.match(tall, /header\{inset-inline:0;padding:14px max\(20px,5vw\)/, `${l.id}: the name starts where the title starts`); assert.match(tall, /#start,#hud\{inset-inline:max\(20px,5vw\)\}/);
    const card = /#end\{position:fixed;inset-inline:(\d+)% 0/.exec(h)[1], art = /@media\(min-aspect-ratio:21\/20\)\{#art\{inset-inline-start:(\d+)%/.exec(h)?.[1] || '50'; assert.equal(card, art, `${l.id}: card and picture share a centre`);
    if (['press', 'signal'].includes(l.id)) assert.ok(split, `${l.id}: halftone and tape end on a hard edge`);
  }
});
