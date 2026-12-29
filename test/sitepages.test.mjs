// Websites: text inside rounded panels on phones, the sound switch, short titles and the sticker cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LOOKS } from '../lib/looks.mjs';
import { call } from '../lib/tools.mjs';

const NB = '\u00a0', ITEMS = [{ name: 'Safety curtain, Porto', price: '1' }, { name: 'Hedge honey', price: '2' }, { name: 'Salt and pepper', price: '3' }];
const page = (look, content) => { const dir = mkdtempSync(join(tmpdir(), 'gb-')); try { call('brand', { dir, name: 'Test', look }); call('make', { dir, kind: 'site', content }); return readFileSync(join(dir, 'index.html'), 'utf8'); } finally { rmSync(dir, { recursive: true }); } };
const FULL = { hero: { title: 'T' }, steps: { title: 'S', items: [{ title: 'a', text: 'b' }] }, list: { items: ITEMS }, faq: [{ q: 'q', a: 'a' }], visit: { title: 'V', address: 'x', hours: [['Mon', '9']] }, close: { title: 'Read something hard' } };
const css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1];

test('no rounded panel keeps its words closer than 20 px to its edge', () => {
  for (const look of Object.keys(LOOKS)) {
    const s = css(page(look, FULL));
    assert.match(s, /--pi:max\(20px,var\(--g\) - var\(--in\)\)/);
    for (const rule of s.match(/[^{}]+\{[^{}]*border-radius:var\(--br\)[^{}]*\}/g) || []) assert.doesNotMatch(rule, /padding[^;}]*var\(--g\) - var\(--in\)/, `${look} ${rule}`);
  }
});
test('the sound switch under a footer panel stands on the text margin', () => {
  const h = page('lagoon', FULL); assert.match(css(h), /footer \.gm-s\{margin-inline-start:calc\(var\(--g\) - var\(--in\)\)\}/);
});
test('a short title keeps its phrase together without adding markup', () => {
  for (const look of Object.keys(LOOKS)) {
    const h = page(look, FULL), end = h.match(/<section class="end[\s\S]*?<h2[^>]*>(.*?)<\/h2>/)[1];
    assert.equal(end, `Read${NB}something hard`, look); assert.ok(h.includes(`<h3>Safety${NB}curtain, Porto</h3>`), look); assert.ok(h.includes('<h3>Hedge honey</h3>'), look);
  }
  const end = (title) => page('press', { ...FULL, close: { title } }).match(/<section class="end[\s\S]*?<h2[^>]*>(.*?)<\/h2>/)[1];
  assert.equal(end('Salt and pepper'), `Salt and${NB}pepper`); assert.equal(end('Internationalisation departments everywhere'), 'Internationalisation departments everywhere', 'a long pair still breaks');
});
test('a sticker card starts at its top, however tall its neighbour is', () => {
  assert.match(css(page('orchard', FULL)), /\.list\.l-stickers li\{[^}]*justify-content:flex-start/);
});
