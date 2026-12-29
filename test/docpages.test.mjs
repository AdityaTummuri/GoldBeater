// Documents: tables on narrow screens, the coloured section, the insides that belong to one look, and the phone cover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { doc } from '../lib/doc.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { CONTENT } from '../lib/samples-extra.mjs';
import { tongue } from '../lib/words.mjs';
import { contrast, rgb } from '../lib/color.mjs';

const looks = Object.keys(LOOKS), ODD = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b', '#cf1020', '#ff69b4'];
const page = (c, look = 'alloy', color = '', lang = '') => doc(tongue(resolve({ look, color }), lang), { name: 'Test' }, { title: 'T', ...c });
const main = (h) => h.match(/<main>[\s\S]*<\/main>/)[0], css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1], NB = '\u00a0';
// The value of a rule's property where the last matching rule wins; media: '' for the plain part of the sheet.
const block = (s, open) => { const i = s.indexOf(open); assert.ok(i >= 0, open); let n = 0; for (let j = s.indexOf('{', i); ; j++) { if (s[j] === '{') n++; else if (s[j] === '}' && !--n) return s.slice(s.indexOf('{', i) + 1, j); } };
const FIVE = { columns: ['Wave', 'Leaves', 'Pace', 'Riders', 'Last <one> "home"'], rows: [['Fast', '00:15', '26 to 32 km/h', '600', '01:50'], ['Slow', '00:55', '12 to 16 km/h', '1,400', '04:40'], ['Total', '', '', '2,000', '']] };

test('a table of four columns or more carries its headings to each value and stacks up to 860 px', () => {
  for (const look of looks) {
    const h = page({ sections: [{ title: 'S', table: FIVE }] }, look), m = main(h), s = block(css(h), '@media screen and (max-width:860px)');
    assert.match(m, /class="sc stk"><table role="table">/); assert.match(m, /<td class="n" role="cell" data-l="Riders"><span>600<\/span>/); assert.match(m, /data-l="Last &lt;one&gt; &quot;home&quot;"/);
    assert.match(s, /\.stk tr\{[^}]*\}|\.stk table,\.stk tbody,\.stk tr\{display:block\}/); assert.match(s, /\.stk td\[data-l\]::before\{content:attr\(data-l\)/); assert.match(s, /:has\(>span:empty\)\{display:none\}/, 'an empty cell takes no line');
  }
  assert.doesNotMatch(main(page({ sections: [{ table: { columns: ['A', 'B', 'C'], rows: [['x', '1', '2']] } }] })), /stk|data-l|role=/);
  const bare = main(page({ sections: [{ table: { rows: [['x', '1', '2', '3']] } }] })); assert.match(bare, /stk/); assert.doesNotMatch(bare, /data-l/);
});
test('a number stays with its unit and a currency code with its amount', () => {
  const m = main(page({ points: [{ value: '13.9 tonnes', label: 'fruit' }], sections: [{ table: { columns: ['Work', 'Size'], rows: [['A', '120 by 150 cm'], ['B', 'CHF 1,200'], ['C', '26 to 32 km/h'], ['D', '1,280 °C'], ['E', '1.2 مليون ريال']] } }] }));
  for (const x of [`150${NB}cm`, `CHF${NB}1,200`, `32${NB}km/h`, `1,280${NB}°C`, `13.9${NB}tonnes`, `1.2${NB}مليون`]) assert.ok(m.includes(x), x);
  assert.match(m, new RegExp(`by 150${NB}cm`), 'the size itself may still break');
});
test('a left-aligned column stands 40 px from the figures before it, and a heading may wrap', () => {
  const c = css(page({})); assert.match(c, /tbody th,td\{[^}]*padding-inline-end:20px/); assert.match(c, /\.n\+:not\(\.n\)\{padding-inline-start:20px\}/); assert.match(c, /thead th\.n,thead th\.s\{white-space:normal\}/);
  const small = block(c, '@media(max-width:760px)'); assert.match(small, /thead th,tbody th,td\{padding-inline-end:12px\}/); assert.match(small, /\.n\+:not\(\.n\)\{padding-inline-start:28px\}/); assert.match(small, /td\.s\{white-space:normal\}/);
});
test('prices line up as prices beside a word, and years are names', () => {
  const m = main(page({ sections: [{ table: { columns: ['Work', 'Year', 'Price'], rows: [['A', '2023', '€1,650'], ['B', '2024', '€2,400'], ['C', '2022', 'Sold']] } }] }));
  assert.match(m, /<td class="n">Sold<\/td>/); assert.match(m, /<td class="s">2023<\/td>/);
  assert.doesNotMatch(main(page({ sections: [{ table: { rows: [['A', '€5'], ['B', 'later'], ['C', 'maybe']] } }] })), /class="n"/);
});
test('one section stands on colour: the first chart, else the first table, else the shortest', () => {
  const pick = (c, look) => [...main(page(c, look)).matchAll(/<section( id="s(\d)")? ?class="([^"]*)"/g)].filter((m) => /\bbd\b/.test(m[3])).map((m) => m[2] || m[3]);
  const T = { title: 'T', text: 'long '.repeat(40), table: { rows: [['a', '1']] } }, C = { title: 'C', chart: { items: [{ name: 'a', value: 1 }] } }, A = { title: 'A', text: 'word '.repeat(50) }, B = { title: 'B', text: 'Short.' };
  for (const look of looks) {
    assert.deepEqual(pick({ sections: [A, T, C] }, look), ['3'], look); assert.deepEqual(pick({ sections: [A, T, B] }, look), ['2']); assert.deepEqual(pick({ sections: [A, B] }, look), ['2']); assert.deepEqual(pick({ next: ['Call'], summary: 'x' }, look), ['nx bd']); assert.deepEqual(pick({ summary: 'x' }, look), ['sum bd']);
    assert.match(css(page({}, look)), /main>section\.bd\{[^}]*margin:[^;]*calc\(50% - 50vw\);padding:[^}]*calc\(50vw - 50%\)/); assert.match(block(css(page({}, look)), '@media print'), /main>section\.bd\{margin:5mm 0;padding:8mm 7mm\}/);
    assert.equal(pick(CONTENT[look].doc, look).length, 1, look);
  }
});
test('the coloured section is coloured and readable with any brand colour, and bars are a tint of the brand', () => {
  for (const look of looks) for (const color of ODD) {
    const h = page({ sections: [{ chart: { items: [{ name: 'a', value: 1 }] } }] }, look, color), v = (n) => h.match(new RegExp(`--${n}:(#[0-9a-f]{6})`))[1], at = `${look} ${color}`;
    for (const x of ['ink', 'mut', 'link', 'field']) for (const g of ['band', 'band-soft']) assert.ok(contrast(v(`band-${x}`), v(g)) >= 4.5, `${at} ${x} on ${g} ${contrast(v(`band-${x}`), v(g))}`);
    assert.ok(Math.hypot(...rgb(v('band')).map((x, i) => x - rgb(v('bg'))[i])) >= 40, `${at} band on the page`); assert.ok(contrast(v('band-bar'), v('band')) >= 1.3, `${at} bar in the band`); assert.ok(contrast(v('bar'), v('bg')) >= 1.5, `${at} bar`);
    if (!color) { const [r, g, b] = rgb(v('bar')); assert.ok(Math.max(r, g, b) - Math.min(r, g, b) > 30, `${at} bar is grey: ${v('bar')}`); }
  }
});
test('a code line wraps, so its end is never cut off', () => {
  const h = page({ sections: [{ code: 'x '.repeat(200) }] }); assert.match(css(h), /pre code\{[^}]*white-space:pre-wrap;overflow-wrap:anywhere/); assert.doesNotMatch(css(h), /pre\{[^}]*overflow-x/);
});
test('on a phone the title starts below the picture and the name is clear of the chrome', () => {
  for (const look of looks.filter((x) => !/porcelain|press/.test(x))) { const h = css(page({}, look)), s = block(h, '@media(max-width:760px)'); const pic = +s.match(/\.ca\{inset:0 0 auto;height:(\d+)px/)[1]; assert.match(s, /\.bn\{position:absolute;top:28px\}/); assert.ok(+s.match(/\.cv\{padding-top:(\d+)px\}/)[1] >= pic + 24, look); assert.match(block(h, '@media print'), /\.bn\{position:static\}/); }
  assert.match(block(css(page({}, 'alloy')), '@media(max-width:760px)'), /\/ \.97\) 80%/, 'the ground is solid behind the name');
});
test('oxblood sets names and prices as a menu, in two columns when there are many', () => {
  const rows = (n) => ({ columns: ['Dish', 'With', 'Price'], rows: Array.from({ length: n }, (_, i) => [`Dish ${i}`, 'Bread', `$${i + 10}`]) }), m = (table, look = 'oxblood') => main(page({ sections: [{ title: 'S', table }] }, look));
  assert.match(m(rows(4)), /class="sc mn"><table role="table"><thead role="rowgroup">/); assert.match(m(rows(6)), /class="sc mn two"/); assert.doesNotMatch(m(rows(4), 'press'), / mn/);
  assert.doesNotMatch(m({ columns: ['R', 'Sent', 'Paid'], rows: [['a', '120', '64%']] }), / mn/, 'only prices make a menu'); assert.match(css(page({}, 'oxblood')), /\.mn tr::after\{[^}]*dotted/);
});
test('velvet faces words with their figure, unless the table needs the whole measure', () => {
  const kind = (s) => main(page({ sections: [{ title: 'S', ...s }] }, 'velvet')).match(/<section id="s1" class="([^"]*)"/)[1], T = (w) => ({ rows: [Array(w).fill('x')] }), chart = { items: [{ name: 'a', value: 1 }] };
  assert.match(kind({ text: 'a', chart }), /face/); assert.match(kind({ text: 'a', table: T(3) }), /face/); assert.match(kind({ text: 'a', table: T(5) }), /lone/); assert.match(kind({ text: 'a' }), /lone/);
  assert.match(main(page({ sections: [{ text: 'word '.repeat(150) }] }, 'velvet')), /class="tx two"/);
  const c = css(page({}, 'velvet')); assert.match(block(c, '@media screen and (min-width:1000px)'), /main>\.face,main>\.lone\{grid-template-columns:repeat\(2,/);
});
test('the inside rules hold right to left and in other scripts', () => {
  for (const look of looks) for (const lang of ['ar', 'ja', 'hi', 'de']) { const h = page({ sections: [{ title: 'S', text: 'a', table: FIVE, chart: { items: [{ name: 'a', value: 1 }] } }] }, look, '', lang); assert.match(main(h), /\bbd\b/); assert.match(main(h), /data-l="Riders"/); assert.doesNotMatch(css(h).slice(css(h).indexOf('main>section.bd{')).split('@media')[0], /(?:margin|padding|border)-(?:left|right)/); }
});
test('a whole ISO date reads in the language of the page, and nothing else is touched', () => {
  const D = '2027-06-12', c = { date: D, points: [{ value: D, label: 'Opening' }], sections: [{ title: 'S', chart: { items: [{ name: D, value: 1 }] }, table: { columns: ['Day', D], rows: [[D, 'v2027-06-12'], ['2027-02-30', `report-${D}.csv`], ['`' + D + '`', `ID ${D}`]] }, code: D }], next: [{ what: 'Call', when: D }] };
  const en = main(page(c)) + page(c).match(/<header>[\s\S]*<\/header>/)[0], fr = page(c, 'alloy', '', 'fr');
  for (const x of ['v2027-06-12', '2027-02-30', `report-${D}.csv`, `<code>${D}</code>`, `ID ${D}`]) assert.ok(en.includes(x), x);
  const plain = en.replace(/<pre[\s\S]*?<\/pre>|<code[^>]*>[\s\S]*?<\/code>/g, '').replace(/v2027-06-12|report-2027-06-12\.csv|ID 2027-06-12/g, ''); assert.doesNotMatch(plain, /2027-06-12/);
  assert.match(en, /<span>Jun 12, 2027<\/span>/); assert.match(fr, /<span>12 juin 2027<\/span>/);
});
