// The three page plans of a dashboard, and the faults a blind review found in the old single one.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { dashboard, fromCsv } from '../lib/dashboard.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { tongue } from '../lib/words.mjs';
import { contrast } from '../lib/color.mjs';

const looks = Object.keys(LOOKS), ODD = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b'], one = { front: 'press', wide: 'signal', wall: 'oxblood' };
const page = (c, look = 'press', color = '', lang) => dashboard(lang ? tongue(resolve({ look, color }), lang) : resolve({ look, color }), { name: 'Test' }, { title: 'T', ...c });
const css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1], words = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''), plan = (h) => h.match(/<main class="(\w+)">/)[1], told = (h) => (h.match(/<p class="tl">([\s\S]*?)<\/p>/) || ['', ''])[1];
const color = (h, name) => h.match(new RegExp(`--${name}:(#[0-9a-f]{6})`))[1];
// Runs the page's script against a stand-in for the browser and returns the chart it drew.
function draw(html, width = 900, height = 420) {
  const el = () => ({ dataset: {}, innerHTML: '', clientWidth: width, clientHeight: height, addEventListener() {}, setAttribute() {}, removeAttribute() {}, append() {} }), ids = { chart: el(), when: el(), say: el(), lines: el(), data: el() };
  vm.runInNewContext(html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1], { document: { getElementById: (i) => ids[i] || null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ dataset: {}, getContext: () => null }) }, matchMedia: () => ({ matches: true }), addEventListener() {}, ResizeObserver: class { constructor(f) { this.f = f; } observe() { this.f(); } }, IntersectionObserver: class { observe() {} }, requestAnimationFrame() {}, console });
  return ids.chart.innerHTML;
}
const tags = (svg) => [...svg.matchAll(/<text class="e" style="fill:var\(--series-(\d)\)" x="([\d.-]+)" y="([\d.-]+)">([^<]*)</g)].map(([, i, x, y, t]) => ({ i: +i, x: +x, y: +y, t }));
const chart = (labels, lines) => ({ series: { title: 'By month', labels, lines: Object.entries(lines).map(([name, values]) => ({ name, values })) } }), L = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);

test('every look names one of three plans, and neighbours never share one', () => {
  const B = looks.map((x) => LOOKS[x].board); assert.deepEqual([...new Set(B)].sort(), ['front', 'wall', 'wide']); B.forEach((x, i) => i && assert.notEqual(x, B[i - 1], looks[i]));
  const c = { kpis: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }], ...chart(L(4), { x: [1, 2, 3, 4] }), breakdown: { title: 'B', items: [{ name: 'N', value: 3 }, { name: 'S', value: 2 }] } }; for (const x of looks) assert.equal(plan(page(c, x)), LOOKS[x].board, x);
});
test('every plan takes hard data: nothing missing, nothing broken, nothing unescaped', () => {
  const X = '<b onload="x">&\'', long = 'Donaudampfschifffahrtsgesellschaftskapitän '.repeat(3), names = (n) => Array.from({ length: n }, (_, i) => (i === 1 ? X : i === 2 ? long : `Group ${i}`)), val = (i) => (i % 5 === 3 ? null : (i % 4 === 1 ? -1 : 1) * (i * 37 % 90 + 0.5) * 1e4);
  const K = [0, 1, 2, 5], S = [0, 1, 2, 60], B = [0, 1, 2, 12, 20], seen = new Set();
  for (const look of looks) for (const lang of ['', 'ar', 'de']) for (const k of K) for (const s of S) for (const b of B) {
    const c = { kpis: names(k).map((label, i) => ({ label, value: i ? -1234567.89 : `${X} 12,345,678 kr`, change: i % 2 ? '-3%' : '' })), text: X, source: X, table: { columns: ['Name', X], rows: names(s || 1).map((x, i) => [x, val(i)]) } };
    if (s) c.series = { title: `Series ${X}`, unit: 'kr', labels: L(s).map((x, i) => (i ? x : X)), lines: names(Math.min(5, b || 1)).map((name, j) => ({ name, values: L(s).map((_, i) => val(i + j)) })) }; if (b) c.breakdown = { title: `Bars ${X}`, items: names(b).map((name, i) => ({ name, value: val(i) })) };
    const h = page(c, look, '', lang), t = words(h), at = [look, lang, k, s, b].join(); seen.add(plan(h));
    assert.doesNotMatch(t, /NaN|undefined|Infinity|\[object|<b onload/, at); assert.doesNotMatch(css(h), /NaN|undefined|Infinity/, at);
    assert.equal((t.match(/<dt>/g) || []).length, k, at); assert.equal((t.match(/<section class="c"/g) || []).length, s ? 1 : 0, at); assert.equal((t.match(/<section class="b"/g) || []).length, b ? 1 : 0, at); assert.equal((t.match(/<li style="--a/g) || []).length, b, at); assert.equal((t.match(/<section class="t"/g) || []).length, 1, at); assert.match(t, /<footer>/, at);
    for (const x of ['div', 'section', 'dl', 'p', 'main']) assert.equal(t.split(new RegExp(`<${x}[ >]`)).length, t.split(`</${x}>`).length, `${x} ${at}`);
    if (s && k === 1) for (const w of [350, 780, 1440]) { const d = draw(h, w, 300); assert.doesNotMatch(d, /NaN|undefined|Infinity|<b onload/, `${at} ${w}`); assert.match(d, /<svg/, at); }
  }
  assert.equal(seen.size, 3); assert.doesNotMatch(words(page({ title: 'Only this' }, 'oxblood')), /class="(?:g|k|tl)/, 'a title alone leaves no empty boxes');
});
test('bars stand up only when their figures fit; otherwise the wall steps aside', () => {
  const b = (n, name = 'N', value = 5) => page({ breakdown: { items: Array.from({ length: n }, (_, i) => ({ name: name + i, value: value + i })) } }, 'oxblood');
  assert.equal(plan(b(1)), 'front'); assert.equal(plan(b(12)), 'wall'); assert.equal(plan(b(13)), 'front'); assert.equal(plan(page({ breakdown: { unit: 'kronor', items: Array.from({ length: 12 }, (_, i) => ({ name: 'N' + i, value: 5555 + i })) } }, 'oxblood')), 'front');
  const at = (h) => +css(h).match(/@media\(min-width:(\d+)px\)\{\.b ul/)[1]; assert.ok(at(b(12)) > at(b(4)) && at(b(4)) >= 701);
});
test('line labels sit at their own last point, in their own colour, clear of each other', () => {
  const h = page(chart(L(7), { Total: [9, 30, 39, 81, 88, 28, 11], Skerry: [9, 20, 21, 54, 54, 19, 11], Outer: [null, 7, 14, 23, 23, 9, null], Cape: [null, 3, 4, 4, 11, null, null] })), svg = draw(h), T = tags(svg), ends = [6, 6, 5, 4]; assert.deepEqual(T.map((x) => x.i), [1, 2, 3, 4]);
  const X = [...svg.matchAll(/<text x="([\d.]+)" y="[\d.]+" text-anchor="\w+">P\d</g)].map((m) => +m[1]); T.forEach((x, k) => assert.ok(Math.abs(x.x - X[ends[k]] - 12) < 1, `${x.t} ${x.x} ${X}`));
  for (const a of T) for (const b of T) if (a !== b && a.x < b.x + b.t.length * 8 && b.x < a.x + a.t.length * 8) assert.ok(Math.abs(a.y - b.y) >= 16.9, `${a.t} ${b.t}`);
  for (const look of looks) for (const c of ODD) { const p = page({}, look, c); for (let i = 1; i < 6; i++) assert.ok(contrast(color(p, `series-${i}`), color(p, 'bg')) >= 4.45, `${look} ${c}`); }
});
test('a line name is shortened only past 140 pixels', () => {
  const T = tags(draw(page(chart(L(3), { Total: [9, 8, 9], 'Mill Square stall': [5, 5, 5], 'The very long name of a market stall': [1, 2, 1] })))).map((x) => x.t); assert.ok(T.includes('Mill Square stall'), String(T)); assert.match(T[2], /^The very long .*…$/);
});
test('lines that lie on each other get a strip each, on one scale', () => {
  const near = chart(L(6), { Total: [300, 310, 320, 330, 340, 350], Fri: [80, 81, 82, 83, 84, 85], Sat: [81, 80, 83, 82, 85, 84], Sun: [82, 82, 81, 84, 83, 86] });
  for (const look of ['press', 'signal']) for (const w of [360, 900]) { const h = page(near, look), svg = draw(h, w, 560); assert.match(h, /class="pl mp" style="--m:3"/); const T = tags(svg); assert.deepEqual(T.map((x) => x.t), ['Total', 'Fri', 'Sat', 'Sun']); for (let i = 1; i < 4; i++) assert.ok(T[i].y - T[i - 1].y > 30, `${w} ${T.map((x) => x.y)}`); assert.equal(svg.split('>86<').length, 4, 'each strip has the same top'); }
  assert.doesNotMatch(page(chart(L(4), { Total: [30, 40, 50, 60], A: [20, 25, 30, 40], B: [10, 15, 20, 20] })), /class="pl mp"/);
});
test('the comma of the big figure is clear of the line below it', () => {
  for (const look of looks) { const c = css(page({ kpis: [{ label: 'Total', value: '3,274', change: '252 a month' }, { label: 'b', value: 1 }] }, look)); const [, lh, pad] = c.match(/\.k \.l1 dd:not\(\.ch\)\{[^}]*line-height:([\d.]+)[^}]*padding-bottom:([\d.]+)em/); assert.ok(+lh / 2 - 0.4 + +pad >= 0.22, look); }
});
test('bars keep one step, and the room beside them holds a sentence from the data', () => {
  const c = css(page({ breakdown: { items: [{ name: 'a', value: 1 }] } })); assert.doesNotMatch(c, /space-between[^}]*padding-bottom|\.b ul\{[^}]*flex:1/); assert.match(c, /\.b ul\{display:grid;gap:10px/);
  const s = (values, x = {}, lang) => told(page({ series: { labels: ['Jan', 'Feb', 'Mar', 'Apr'], values, unit: '$', ...x } }, 'press', '', lang));
  assert.equal(s([5, 9, 2, 4]), 'Feb was the highest, at $9, and Mar the lowest, at $2.'); assert.equal(s([5, 9, 2, 2]), 'Feb was the highest, at $9.'); assert.equal(s([9, 9, 2, 4]), ''); assert.equal(s([null, 9, null, null]), ''); assert.equal(s([5, 9, 4, 1], { partial: true }), 'Feb was the highest, at $9, and Mar the lowest, at $4.', 'a month that is not over is not the lowest');
  assert.match(s([5, 9, 2, 4], {}, 'de'), /Feb/); assert.doesNotMatch(s([5, 9, 2, 4], {}, 'de'), /highest|lowest/i);
  const b = (items, x) => told(page({ breakdown: { items: items.map(([name, value]) => ({ name, value })), ...x } }, 'oxblood')); assert.equal(b([['A & B', 7], ['C', 3]]), 'A &amp; B led with 7, and C came last with 3.'); assert.equal(b([['A', 7], ['B', 3], ['8 others', 50]], { tail: true }), 'A led with 7, and B came last with 3.');
  let t = 'date,g,v\n'; for (let i = 1; i <= 15; i++) t += `2026-01-05,G${i},${i}\n2026-02-05,G${i},${i}\n`; assert.equal(fromCsv({ csv: 'a.csv' }, t).breakdown.tail, true);
});
test('the hint in the search field reads on its own ground', () => {
  for (const look of looks) for (const c of ODD) { const h = page({ table: { columns: ['a'], rows: L(9).map((x) => [x]) } }, look, c); assert.match(css(h), /\.q input::placeholder\{color:var\(--hint\);opacity:1\}/); assert.ok(contrast(color(h, 'hint'), color(h, 'soft')) >= 4.5, `${look} ${c}`); }
});
test('on the front page the labels of both columns hang from the same rule', () => {
  const c = css(page({ kpis: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }] })); assert.match(c, /\.st div:first-child,\.front \.so div,\.front \.y \.b\{border-top:3px solid var\(--ink\)\}\.front \.so div,\.front \.y \.b\{padding-top:14px\}/); assert.match(c, /\.st div,\.st div\+div\{[^}]*padding:14px 0 18px\}/);
});
