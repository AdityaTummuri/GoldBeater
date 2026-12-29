// Websites and documents: faults found in the screenshot review of the eight brands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { doc } from '../lib/doc.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { call } from '../lib/tools.mjs';

const site = (look, content, name = 'Test') => { const dir = mkdtempSync(join(tmpdir(), 'gb-')); try { call('brand', { dir, name, look }); call('make', { dir, kind: 'site', content }); return readFileSync(join(dir, 'index.html'), 'utf8'); } finally { rmSync(dir, { recursive: true }); } };
const paper = (look, sections) => doc(resolve({ look }), { name: 'Test' }, { title: 'T', sections });
// A brand's name picks which of a look's two heroes it gets, so try names until the wanted one turns up.
const hero = (look, kind) => { for (let i = 0; i < 12; i++) { const h = site(look, FULL, `Test ${i}`); if (h.includes(`<div class="hero ${kind}`)) return h; } assert.fail(`no ${kind}`); };
const css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1];
const menu = (names, chart) => paper('oxblood', [{ title: 'S', table: { columns: ['Dish', 'Price'], rows: names.map((n) => [n, '$14']) }, chart }]);
const FULL = { hero: { title: 'T' }, plans: [{ name: 'a', price: '$1' }, { name: 'b', price: '$2', best: true }], features: { items: [{ title: 'a', text: 'b' }] }, close: { title: 'Set the table properly' } };

test('oxblood takes its currency signs from the body face, in every page, and keeps its heading face', () => {
  for (const h of [site('oxblood', FULL), menu(['Bavette'])]) {
    const s = css(h);
    assert.match(s, /@font-face\{font-family:'gb-signs';[^}]*hanken-grotesk-latin[^}]*unicode-range:U\+24,[^}]*\}:root\{--display:'gb-signs','Gloock',/);
    assert.ok(s.indexOf("--display:'gb-signs'") > s.indexOf("--display:'Gloock'"), 'the later rule wins');
  }
  assert.equal(resolve({ look: 'oxblood' }).display.stack.split(',')[0], "'Gloock'");
  for (const look of Object.keys(LOOKS).filter((x) => x !== 'oxblood')) assert.doesNotMatch(site(look, FULL), /gb-signs/, look);
});
test('a menu never makes four columns, and long names get one', () => {
  const short = menu(Array(8).fill('Monkfish on the bone')), long = menu(Array(8).fill('Slow-roasted shoulder of hogget with anchovy, rosemary and white beans'));
  assert.match(short, /class="sc mn two"/); assert.match(long, /class="sc mn"/);
  assert.match(css(short), /\.two:not\(\.mn\)\{columns:2/, 'the wrapper does not add columns to those of the body'); assert.doesNotMatch(css(short), /[{}]\.two\{columns:2;column-gap:64px\}\.mn/);
  assert.match(css(short), /\.duo \.mn\.two tbody\{columns:auto\}/, 'beside a chart there is room for one');
});
test('a short command in a table is not broken at a hyphen', () => {
  const h = paper('press', [{ title: 'S', table: { columns: ['Type', 'Find'], rows: [['`after:2026-11`', 'x'], ['`a command that is far too long for one cell of a phone`', 'y']] } }]);
  assert.match(h, /<code class="k">after:2026-11<\/code>/); assert.match(h, /<code>a command that/); assert.match(css(h), /code\.k\{white-space:nowrap\}/);
});
test('the last row of a closing table draws no rule against the next one', () => {
  assert.match(css(menu(['a'])), /section>div>\.sc:last-child tbody tr:last-child>\*\{border-bottom:0\}/);
});
test('a velvet note beside a heading shares its first baseline', () => assert.match(css(paper('velvet', [{ title: 'S', text: 't' }])), /main>\.lone\{align-items:first baseline\}/));
test('descenders of the closing line clear the button', () => assert.match(css(site('porcelain', FULL)), /\.end h2\{line-height:var\(--dl\);padding-bottom:\.12em\}/));
test('the closing disc is cut along a ruled edge, not flat against the section above', () => assert.match(css(site('porcelain', FULL)), /\.e-dish \.pic\{border-top:1px solid var\(--field\)\}/));
test('the press headline is not set so tight that letters touch', () => assert.ok(parseFloat(LOOKS.press.track) >= -0.035));
test('a splash hero leaves its headline inside the first screen', () => assert.match(css(hero('press', 'front splash')), /minmax\(330px,38svh\) auto\/minmax\(0,1fr\) minmax\(0,1\.9fr\);padding-top:0;min-height:0/));
test('the curtain leaves the phone screen room for the buttons', () => assert.match(css(hero('oxblood', 'curtain')), /\.curtain \.copy\{padding-top:30svh\}/));
test('patchwork tiles are not stretched far past their words', () => assert.match(css(site('orchard', FULL)), /min-height:clamp\(210px,18vw,290px\)/));
test('a favoured plan is wider than its neighbours, not out of proportion', () => assert.match(site('alloy', FULL), /minmax\(0,1fr\) minmax\(0,1\.15fr\)/));
test('visit cards stand on the page margin where nothing else is inset', () => {
  assert.match(css(site('orchard', { ...FULL, visit: { address: 'x' } })), /section\.visit\{padding-inline:var\(--g\)\}/);
  assert.doesNotMatch(css(site('lagoon', { ...FULL, visit: { address: 'x' } })), /section\.visit\{/);
});
test('a translated page keeps the look\'s own rules, so its price signs stay readable', async () => {
  const { tongue } = await import('../lib/words.mjs'), { resolve } = await import('../lib/looks.mjs'), own = resolve({ look: 'oxblood' }).css;
  assert.match(own, /gb-signs/); for (const lang of ['de', 'nl', 'vi', 'el', 'ja']) assert.ok(tongue(resolve({ look: 'oxblood' }), lang).css.includes(own), lang);
});
