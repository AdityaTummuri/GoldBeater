import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { app, chip, late, tone } from '../lib/app.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { contrast, rgb } from '../lib/color.mjs';
import { dashboard, fromCsv } from '../lib/dashboard.mjs';
import { doc } from '../lib/doc.mjs';
import { banner } from '../lib/readme.mjs';

const looks = Object.keys(LOOKS), ODD = ['', '#ffff00', '#000000', '#ffffff', '#cf1020', '#7a1fa2'], css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1], vars = (h, n) => h.match(new RegExp(`--${n}:(#[0-9a-f]{6})`))[1];
const page = (c, look = 'alloy', color = '') => app(resolve({ look, color }), { name: 'Test' }, c);

// Runs the app's own script against a small stand-in for the browser and returns the elements it filled.
function run(html) {
  const ids = {}, el = (x = {}) => ({ dataset: {}, style: {}, classList: { toggle() {} }, innerHTML: '', textContent: '', value: '', className: '', contains: () => false, addEventListener() {}, setAttribute() {}, removeAttribute() {}, focus() {}, querySelector: () => el(), querySelectorAll: () => [], ...x });
  const heads = [...html.matchAll(/<th role="columnheader" scope="col" data-i="(\d+)" class="([^"]*)"/g)].map(([, i, className]) => el({ dataset: { i }, className }));
  const document = { getElementById: (i) => (ids[i] ??= el()), body: el(), documentElement: { lang: 'en', dir: '' }, querySelector: (s) => heads.find((h) => s === `#head th[data-i="${h.dataset.i}"]`) || null, querySelectorAll: (s) => (s === '#head th' ? heads : []) };
  vm.runInNewContext(html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1].replace(/\n\{const FX=[\s\S]*$/, ''), { document, localStorage: { getItem: (k) => (k.endsWith('-view') ? 'table' : null), setItem() {} }, matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1440, Event: class {}, dispatchEvent() {} });
  return ids;
}
const bills = (rows) => ({ title: 'Invoices', item: 'invoice', fields: [{ name: 'Client' }, { name: 'Status', type: 'status', options: ['Draft', 'Sent', 'Overdue', 'Paid'] }, { name: 'Amount', type: 'money' }, { name: 'Due', type: 'date' }], rows });

test('app: late follows from the date, never on drafts, finished rows or dates it cannot read', () => {
  for (const [due, s, want] of [['2026-01-01', 'Sent', true], ['2026-01-01', 'Draft', false], ['2026-01-01', 'Paid', false], ['2026-01-01', 'Sold', false], ['2027-01-01', 'Sent', false], ['', 'Sent', false], ['05/06/2020', 'Sent', false]]) assert.equal(late(due, s, '2026-06-01'), want, `${due} ${s}`);
  const { list, figs } = run(page(bills([['A', 'Draft', 1, '2020-01-01'], ['B', 'Sent', 2, '2020-01-01'], ['C', 'Overdue', 4, '2020-01-01'], ['D', 'Paid', 8, '2020-01-01'], ['E', 'Sent', 16, '2999-01-01']])));
  assert.equal(list.innerHTML.match(/class="late"/g).length, 2); assert.match(figs.innerHTML, /<dt>need attention, \$6<\/dt><dd>2</);
});
test('app: a sold thing is finished, a soldering job is not', () => { assert.equal(tone('Sold'), 'q'); assert.equal(tone('Sold to Mara'), 'q'); assert.equal(tone('Soldering'), 'r'); assert.equal(tone('Unsold'), 'r'); });
test('app: new is filled, under way outlined, finished plain, problems strongest, in every look and colour', () => {
  const O = ['Confirmed', 'New', 'Blocked', 'Done']; assert.deepEqual(O.map((o) => chip(o, O)), ['r', 'n', 's', 'q']); assert.deepEqual(['Asked', 'Confirmed'].map((o) => chip(o, ['Asked', 'Confirmed'])), ['n', 'r']);
  assert.match(run(page(bills([['A', 'Draft', 1, '']]))).list.innerHTML, /pill t-n/);
  for (const look of looks) for (const color of ODD) {
    const h = page(bills([['A', 'Sent', 1, '']]), look, color), [fresh, hot] = ['fresh', 'hot'].map((n) => vars(h, n)), at = `${look} ${color} ${fresh} ${hot}`;
    assert.ok(Math.hypot(...rgb(fresh).map((v, i) => v - rgb(hot)[i])) >= 60, at); assert.ok(contrast(fresh, vars(h, 'fresh-ink')) >= 4.5 && contrast(hot, vars(h, 'hot-ink')) >= 4.5, at);
    assert.ok(contrast(fresh, vars(h, 'paper')) >= 2.4 && contrast(vars(h, 'quiet'), vars(h, 'paper')) >= 4.5, at);
  }
});
test('app: columns take their width from what they hold, and a title may run to two lines', () => {
  for (const look of looks) { const h = page({ item: 'issue', fields: ['Issue', 'Version', 'Opened'], rows: [['Copy a note with its page number', '2.0', '2026-12-09']] }, look), c = css(h); assert.doesNotMatch(c, /\.(?:k0|sb)\{[^}]*(?:width:\d+%|max-width:0)/); assert.match(c, /\.two\{[^}]*-webkit-line-clamp:2[^}]*white-space:normal/); assert.match(run(h).list.innerHTML, /<span class="two">Copy a note with its page number<\/span><\/button>/); }
});
test('app: the table panel ends under its last row, and the filled tab starts at the margin', () => {
  for (const look of looks) { const c = css(page(bills([['A', 'Sent', 1, '']]), look)); assert.match(c, /\.li\{align-self:start;max-height:100%/); assert.match(c, /\.ly\{[^}]*grid-template:minmax\(0,1fr\)\//); assert.match(c, /#side\{[^}]*margin-inline-start:-3px;padding:3px/); assert.match(c, /#side\{order:2;[^}]*margin-inline:-20px;padding-inline:20px/); assert.match(c.split('@media print')[1], /\.li\{overflow:visible;max-height:none/); }
});
test('app: the artwork strip has its own place in the title row, so words never sit on it, and press marks its row with a bar', () => {
  for (const look of looks) for (const color of ODD) {
    const h = page(bills([['A', 'Sent', 1, '']]), look, color), c = css(h); assert.match(h, /<h1>[^]*?<\/h1><dl id="figs"><\/dl><div class="sp"><canvas[^>]*><\/canvas><\/div><\/div>/); assert.match(c, /\.sp\{position:relative;flex:1 0 96px;[^}]*min-height:72px;max-height:96px/); assert.match(c, /@media\(max-width:1080px\)\{\.top\{flex-wrap:wrap\}\.sp\{order:-1;flex:1 0 100%;[^}]*\}#figs\{flex:1 0 100%\}/);
    assert.doesNotMatch(c, /\.top\{padding-block/); assert.equal(/mask:linear/.test(c), look !== 'press'); assert.doesNotMatch(c.replace(/@media\(min-width:1081px\)\{\.sp\{[^]*?\}\}/, ''), /\.sp\{[^}]*mask:/); if (look === 'press') { assert.equal(vars(h, 'picked'), vars(h, 'paper')); assert.match(c, /tr\.on>:first-child\{box-shadow:inset 4px 0 var\(--field\)\}\[dir=rtl\][^}]*inset -4px/); }
  }
});

const file = (names, days = 3) => 'date,sales,area\n' + Array.from({ length: days }, (_, d) => names.map((n, i) => `2026-0${d + 1}-01,${100 - i * 10 + d},${n}`).join('\n')).join('\n'), read = (names, c = {}, l) => fromCsv({ csv: 'a.csv', date: 'date', value: 'sales', group: 'area', ...c }, file(names), l), board = (c, look = 'alloy', color = '') => dashboard(resolve({ look, color }), { name: 'Test' }, { title: 'T', ...c });
test('dashboard: the chart draws four groups, adds up the rest, and never loses one the title names', () => {
  assert.deepEqual(read(['North', 'Harbour', 'Online', 'Valley']).series.lines.map((l) => l.name), ['Total', 'North', 'Harbour', 'Online', 'Valley']);
  const six = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], d = read(six); assert.deepEqual(d.series.lines.map((l) => l.name), ['Total', 'Mon', 'Tue', 'Wed', '3 others']);
  for (let i = 0; i < 3; i++) assert.equal(d.series.lines.slice(1).reduce((s, l) => s + l.values[i], 0), d.series.lines[0].values[i]);
  assert.deepEqual(read(six, { title: 'SAT was quiet' }).series.lines.map((l) => l.name), ['Total', 'Mon', 'Tue', 'Sat', '3 others']); assert.deepEqual(read(['A+', 'B', 'C', 'D', '2.0 (x', 'F'], { title: 'Why 2.0 (x fell' }).series.lines.map((l) => l.name)[3], '2.0 (x');
  assert.ok(!read(six, { title: 'Saturated' }).series.lines.some((l) => l.name === 'Sat')); assert.equal(read(six, {}, { lang: 'fr', loc: 'fr-u-ca-gregory-nu-latn' }).series.lines.length, 5);
});
test('dashboard: group lines read on the plot and the fill stays behind them', () => {
  for (const look of looks) for (const color of ODD) { const h = board(read(['A', 'B', 'C', 'D']), look, color); for (let i = 1; i < 6; i++) assert.ok(contrast(vars(h, `series-${i}`), vars(h, 'bg')) >= 4.45, `${look} ${color} ${i}`); assert.match(h, /opacity="'\+\(S\.edge\|\|S\.split\?\.1:\.06\)/); }
});
const paper = (c, look = 'alloy', color = '') => doc(resolve({ look, color }), { name: 'Test' }, { title: 'T', ...c }), TWO = { sections: [{ title: 'One', text: 'a' }, { text: 'no title' }] };
test('document: oxblood text lines up with the title, and signal text starts on the first line of its heading', () => {
  const c = css(paper(TWO, 'oxblood')); assert.match(c, /main>section,main>nav\{[^}]*repeat\(2,/, 'the text takes the right half, not a column with nothing beside it'); assert.doesNotMatch(c, /main>\*\{[^}]*margin-inline:auto/);
  const s = css(paper(TWO, 'signal')); assert.match(s, /main>section,main>nav\{[^}]*align-items:first baseline/); assert.doesNotMatch(s, /main h2\{[^}]*grid-column:1\/-1/);
  for (const look of looks) { const x = css(paper(TWO, look)); assert.match(x, /main>section>div,main>nav>ol\{grid-column:2\}/); assert.match(x.split('@media(max-width:760px)')[1], /grid-column:1!important/); }
});
test('document: a contents list only past two printed pages, and on the front page of press', () => {
  const S = (n, text) => ({ author: 'Mara', date: 'May 2027', sections: Array.from({ length: n }, (_, i) => ({ title: `Part <${i}>`, text })) });
  for (const look of looks.filter((x) => x !== 'press')) { assert.doesNotMatch(paper(S(8, 'One line.'), look), /<nav/); assert.match(paper(S(5, 'word '.repeat(300)), look).split('<main>')[1], /<nav aria-labelledby="contents">[\s\S]*href="#s5">Part &lt;4&gt;</); }
  const h = paper(S(4, 'One line.'), 'press'), [front, main] = h.split('<main>'); assert.match(front, /<nav aria-labelledby="contents">[\s\S]*href="#s4"[\s\S]*<\/nav><p class="by"><span>Mara<\/span><span>May 2027</); assert.doesNotMatch(main, /<nav/); assert.match(css(h), /"a s" auto "a n" minmax\(0,1fr\) "a y" auto/);
  assert.doesNotMatch(paper(S(1, 'x'), 'press'), /<nav/);
});
test('document: a blank first heading keeps its place, wide tables say they scroll, bare key figures sit on the margin', () => {
  const table = { columns: ['', 'Small', 'Large'], rows: [['Cup', '$4', '$6']] }, h = paper({ sections: [{ title: 'S', table }] }); assert.match(h, /<th scope="col"><\/th><th scope="col" class="n">Small<\/th><th scope="col" class="n">Large</); assert.doesNotMatch(paper({ sections: [{ table: { columns: ['', ''], rows: [['a', 'b']] } }] }), /<thead/);
  for (const look of looks) { const c = css(paper(TWO, look)), phone = c.split('@media(max-width:760px)')[1]; assert.match(c, /background-attachment:local,local,scroll,scroll/); assert.match(c.split('@media print')[1], /\.sc\{background:none\}/); assert.match(phone, /tbody th\{min-width:5em;max-width:9em/); assert.ok(phone.includes(`padding-inline:${/oxblood|signal|lagoon/.test(look) ? 24 : 0}px!important`), look); assert.doesNotMatch(c, /section \.sc\{background/); }
});
test('README banner: the line under the name clears its descenders', () => {
  const at = (name) => { const s = banner(resolve({ look: 'signal' }), { name }, 'The route', false), y = [...s.matchAll(/<g transform="translate\([\d.]+ ([\d.]+)\) scale\(([\d.]+)\)/g)].map((m) => [+m[1], m[2] * 1000]); return [y[1][0] - y[0][0], y[0][1], y[1][1]]; };
  const [gap, size, small] = at('Loop map'); assert.ok(gap - small * 0.75 > size * 0.22 + 8, `${gap} ${size}`); assert.ok(at('Loom')[0] < gap);
});
test('dashboard: one or two values still make a trend, the trend fills its column, and the bars keep one step', () => {
  const t = (trends) => board({ table: { columns: ['a', 'b'], rows: trends.map((_, i) => ['r' + i, '1']), trends } }), svg = (h) => h.match(/<svg class="sp"[\s\S]*?<\/svg>/g);
  const [one, two, line] = svg(t([[null, 5, null], [3, null, 4], [1, 2, 3]])); assert.equal(one.match(/h0/g).length, 1); assert.equal(two.match(/h0/g).length, 2); assert.equal(line.match(/h0/g).length, 1); for (const s of [one, two, line]) assert.doesNotMatch(s, /NaN|Infinity/); assert.equal(svg(t([[null, null], [7, 7]])).length, 1);
  for (const look of looks) { const h = board(read(['A', 'B']), look), c = css(h); assert.match(c, /\.b ul\{display:grid;gap:10px;/); assert.doesNotMatch(c, /space-between[^}]*padding-bottom|--foot/); assert.match(c, /\.t \.tr\{width:32%\}/); }
});
test('dashboard: one style of decimals within a column, and no figure is rounded further than it was', () => {
  const rows = [[183000, 'A'], [138930, 'B'], [4315, 'C']].map(([v, n]) => `2026-01-01,${v},${n}`).join('\n'), d = fromCsv({ csv: 'a.csv', date: 'date', value: 'sales', group: 'area', unit: '$' }, `date,sales,area\n${rows}`); assert.deepEqual(d.table.rows.map((r) => r[1]), ['$183.0k', '$138.9k', '$4,315']);
  const list = (V, unit) => [...board({ breakdown: { title: 'x', unit, items: V.map((value, i) => ({ name: 'n' + i, value })) } }).matchAll(/<\/span><b>([^<]*)<\/b><i/g)].map((m) => m[1]); assert.deepEqual(list([12.46, 3, 2.75], ''), ['12.46', '3.00', '2.75']); assert.deepEqual(list([5, 3], ''), ['5', '3']); assert.deepEqual(list([1250000, 12500000], ''), ['1.25M', '12.50M']);
});
test('fades between the artwork and its ground carry fine grain, on screen only', () => {
  for (const look of looks) { assert.match(css(board({}, look)), /\.ha::before\{[^}]*feTurbulence[\s\S]*?mask:linear-gradient\(90deg,#0000,#000 50%\)/, 'grain that starts at full strength draws an upright line through the header'); const c = css(paper(TWO, look)); assert.match(c, /\.ca::after\{[^}]*feTurbulence/); assert.doesNotMatch(c.split('@media print')[1], /feTurbulence/); }
});
