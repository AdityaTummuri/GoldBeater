// The lettering data: size, shape, and accents built from a base letter plus a mark.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { letter } from '../lib/page.mjs';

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
