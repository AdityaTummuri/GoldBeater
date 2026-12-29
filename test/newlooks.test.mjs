// The orchard and velvet looks, and the lettering data every look uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { letter } from '../lib/page.mjs';
import { LOOKS, pickLook, resolve } from '../lib/looks.mjs';
import { site } from '../lib/site.mjs';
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
