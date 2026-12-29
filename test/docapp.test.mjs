import { mark } from '../lib/words.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { call } from '../lib/tools.mjs';
import { resolve, LOOKS } from '../lib/looks.mjs';
import * as A from '../lib/app.mjs';
import * as D from '../lib/doc.mjs';
import { contrast } from '../lib/color.mjs';
import { num } from '../lib/text.mjs';

const look = resolve({ look: 'alloy' }), B = { name: 'Tally' };
const app = (c, l = look) => A.app(l, B, c), page = (c, l = look) => D.doc(l, B, { title: 'T', ...c });
const body = (h) => h.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ''), main = (h) => body(h).match(/<main[\s\S]*<\/main>/)[0];
const seed = (h) => JSON.parse(h.match(/\)\((\{"F":.*\})\);\}/)?.[1] ?? 'null');
const X = '"><img src=x onerror=alert(1)></script><script>alert(1)</script>';

test('doc chart: suffixes, brackets and missing values', () => {
  const h = main(page({ sections: [{ title: 'S', chart: { title: 'C', unit: '$', items: [{ name: 'EU', value: '1.2M' }, { name: 'US', value: '900k' }, { name: 'Gone', value: null }, { name: 'Blank', value: '' }, { name: 'Dash', value: 'n/a' }, { name: 'Zero', value: 0 }] } }] }));
  const row = (n) => h.match(new RegExp(`<div><span>${n}</span>[\\s\\S]*?</div>`))[0];
  assert.match(row('EU'), /width:calc\([^"]*\*1\.0000\)/); assert.match(row('US'), /\*0\.7500\)/); assert.match(row('EU'), /\$1\.20?M/);
  for (const n of ['Gone', 'Blank', 'Dash']) { assert.match(row(n), /no data/); assert.doesNotMatch(row(n), /<i|\$?0</); }
  assert.match(row('Zero'), /\$0</); assert.doesNotMatch(row('Zero'), /no data/);
});
test('doc chart: negatives go the other way from one zero line, and the author\'s own unit is kept', () => {
  const h = main(page({ sections: [{ title: 'S', chart: { items: [{ name: 'Up', value: 30 }, { name: 'Down', value: '(10)' }] } }, { title: 'U', chart: { items: [{ name: 'A', value: '41 days' }] } }] }));
  assert.match(h, /Up<\/span><p><i class="top" style="margin-inline-start:calc\([^"]*\*0\.2500\);width:calc\([^"]*\*0\.7500\)/); assert.match(h, /Down<\/span><p><i style="margin-inline-start:calc\([^"]*\*0\.0000\);width:calc\([^"]*\*0\.2500\)/);
  assert.match(h, />41 days</);
});
test('doc text: fenced and inline code', () => {
  const h = main(page({ sections: [{ title: 'S', text: 'Run:\n\n```bash\nnpm i <thing>\n  --dsn “postgres://x” ‘y’\n\n- not a list\n```\nThen `a && b`.' }] }));
  assert.match(h, /<pre[^>]*><code>npm i &lt;thing&gt;\n {2}--dsn &quot;postgres:\/\/x&quot; &#39;y&#39;\n\n- not a list<\/code><\/pre>/); assert.match(h, /<p>Then <code>a &amp;&amp; b<\/code>\.<\/p>/); assert.doesNotMatch(h, /```|bash/);
  assert.match(main(page({ sections: [{ text: '```\nnever closed\nstill code' }] })), /<code>never closed\nstill code<\/code>/);
  assert.match(main(page({ sections: [{ title: 'S', code: { lang: 'js', code: 'if (a < 1) {\n    b("x");\n}' } }] })), /if \(a &lt; 1\) \{\n {4}b\(&quot;x&quot;\);\n\}/);
});
test('doc text: single line breaks stay, wrapped prose does not', () => {
  const h = main(page({ sections: [{ title: 'Pay', text: 'Account 12345678\nSort code 00-00-00\nReference INV-014' }] })); assert.match(h, /<p>Account 12345678\nSort code 00-00-00\nReference INV-014<\/p>/); assert.match(page({}), /main p,main li,footer\{white-space:pre-line\}/);
  const w = main(page({ sections: [{ title: 'W', text: 'This sentence was wrapped by an editor at a fixed column width and then\ncarries on over here.' }] })); assert.match(w, /width and then carries on/);
  assert.match(main(page({ sections: [{ title: 'N', note: 'One\nTwo' }] })), /One\nTwo/);
});
test('doc text: numbered lists, headings and links', () => {
  const h = main(page({ sections: [{ title: 'S', text: '### Steps\n1. One\n2. Two\n- Dot\n12. March was wet.\n[Guide](https://a.b/c?d=1&e=2) [bad](javascript:alert(1)) [bad2](data:text/html,x)' }] }));
  assert.match(h, /<h3>Steps<\/h3><ol><li>One<\/li><li>Two<\/li><\/ol><ul><li>Dot<\/li><\/ul><p>12\. March/); assert.match(h, /<a href="https:\/\/a\.b\/c\?d=1&amp;e=2">Guide<\/a>/); assert.doesNotMatch(h, /href="(?:javascript|data)/);
});
test('doc tables: rows keyed by heading, gaps in number columns, dates left alone, totals marked', () => {
  const h = main(page({ sections: [{ title: 'S', table: { columns: ['Item', 'Cost', 'When'], rows: [{ Cost: '$1,200', Item: 'Board', When: '12 May' }, ['Cable', 'n/a', '3 Jun'], ['Labour', '(50)', '4 Jul', 'extra'], ['Total', '$1,150', '']] } }] }));
  assert.match(h, /<th scope="row"[^>]*>Board<\/th><td class="n"[^>]*><span>\$1,200<\/span><\/td><td class="s"[^>]*><span>12\u00a0May<\/span><\/td>/); assert.match(h, /<tr[^>]* class="tot"><th scope="row"[^>]*>Total/); assert.match(h, />extra</);
});
test('doc and app: wrong types do not throw or print as objects', () => {
  const junk = [null, undefined, 3, 'x', true, [], {}, [null], [3], ['x'], [[]], [{}], { items: [null, 'x'] }];
  for (const j of junk) {
    for (const k of ['subtitle', 'author', 'date', 'summary', 'points', 'sections', 'next', 'footer']) { const h = body(page({ [k]: j })); assert.doesNotMatch(h, /undefined|\[object|NaN|>null</, `${k} ${JSON.stringify(j)}`); }
    for (const k of ['title', 'text', 'chart', 'table', 'note', 'code']) assert.doesNotMatch(body(page({ sections: [{ title: 'S', [k]: j }] })), /undefined|\[object|NaN|>null</, `section.${k} ${JSON.stringify(j)}`);
    for (const k of ['items', 'columns', 'rows', 'unit']) page({ sections: [{ chart: { items: [{ name: 'a', value: 1 }], [k]: j }, table: { rows: [['a', 1]], [k]: j } }] });
    for (const k of ['title', 'item', 'items_name', 'unit', 'fields', 'rows', 'text']) assert.doesNotMatch(body(app({ fields: ['A', { name: 'M', type: 'money' }], rows: [['a', 1]], [k]: j })), /undefined|\[object|NaN|>null</, `app ${k} ${JSON.stringify(j)}`);
  }
  assert.match(main(page({ sections: ['Just words'], next: ['Call them'], points: ['12 staff'] })), /12 staff[\s\S]*Just words[\s\S]*Call them/);
});
test('app: money, dates and ticks as people write them', () => {
  const { F, R } = A.normalFields({ fields: ['Who', { name: 'Owed', type: 'money' }, { name: 'Due', type: 'date' }, { name: 'Paid', type: 'check' }], rows: [['a', '(50)', '31/05/2026', 'No'], ['b', '1.234,56 €', '31.5.2026', 'yes'], ['c', '−50', 'May 31, 2026', false], ['d', 'n/a', '31 May 2026', 'false'], ['e', null, '2026-05-31T10:00:00Z', 0], ['f', '1.2M', '05/06/2026', true]] });
  assert.deepEqual(R.map((r) => r[1]), [-50, 1234.56, -50, '', '', 1200000]); assert.deepEqual(R.map((r) => r[2]), [...Array(5).fill('2026-05-31'), '05/06/2026']); assert.deepEqual(R.map((r) => r[3]), [false, true, false, false, false, true]);
  assert.equal(F[1].type, 'money');
  const s = seed(app({ fields: ['Who', 'Owed'], rows: [['a', '1.234,56 €'], ['b', '12,50 €']] })); assert.equal(s.F[1].type, 'money'); assert.equal(s.U, '€'); assert.deepEqual(s.SEED.map((r) => r[1]), [1234.56, 12.5]);
  assert.equal(seed(app({ item: 'repairs', rows: [] })).ONE, 'repair'); assert.equal(seed(app({ item: 'repairs', rows: [] })).MANY, 'repairs');
  assert.deepEqual(A.normalFields({ fields: [{ name: 'S', type: 'status', options: 'Open, Done' }] }).F[0].options, ['Open', 'Done']);
});
test('app: status tone follows meaning, not order', () => {
  for (const s of ['Overdue', 'Late', 'Payment failed', 'Blocked', 'Unpaid', 'überfällig', 'Vencido']) assert.equal(A.tone(s), 's', s);
  for (const s of ['Paid', 'Done', 'Closed', 'Collected', 'Bezahlt', 'Pagado', 'Cancelled']) assert.equal(A.tone(s), 'q', s);
  for (const s of ['Sent', 'Draft', 'Latest', 'Not done', 'Part paid', 'To be paid', 'In progress', 'Incomplete', 'Waiting for parts', 'Unresolved', 'No problems', '', null]) assert.equal(A.tone(s), 'r', String(s));
  for (const id of Object.keys(LOOKS)) for (const color of ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b']) {
    const h = app({}, resolve({ look: id, color })), v = (n) => { const m = h.match(new RegExp(`--${n}:(#[0-9a-f]{6}|var\\(--([\\w-]+)\\))`)); return m[2] ? v(m[2]) : m[1]; };
    for (const [a, b] of [['hot-ink', 'hot'], ['fresh-ink', 'fresh'], ['quiet', 'paper'], ['quiet', 'picked'], ['act-ink', 'act'], ['bar-ink', 'bar'], ['mut', 'paper'], ['mut', 'picked'], ['link', 'paper'], ['hot-text', 'paper'], ['hot-text', 'bg']]) assert.ok(contrast(v(a), v(b)) >= 4.5, `${id} ${color} ${a} on ${b}`);
    assert.match(h, /\.t-s::before\{[^}]*clip-path/); assert.match(h, /\.t-q::before\{[^}]*clip-path/);
  }
});
test('app: CSV cells cannot run as formulas', () => {
  for (const s of ['=1+1', '+44 20', '-2+3', '@SUM(A1)', ' =1', '\t=1', '\uFF1D1']) assert.equal(A.cell(s), `"'${s}"`);
  assert.equal(A.cell('say "hi"'), '"say ""hi"""'); assert.equal(A.cell(-50), '-50'); assert.equal(A.cell('a-b'), '"a-b"'); assert.equal(A.cell(null), '""');
});
test('app: saved records survive a changed set of fields, and junk is refused', () => {
  const F = [{ name: 'Who', type: 'text' }, { name: 'City', type: 'text' }, { name: 'Owed', type: 'money' }, { name: 'Paid', type: 'check' }], old = { f: ['Who', 'Owed', 'Bike'], r: [{ id: 4, v: ['Ann', '1.234,56', 'Trek'] }, null, { id: 4, v: ['Bob'] }, { v: 'x' }] };
  const got = A.restore(F, old, num); assert.deepEqual(got[0], { id: 4, v: ['Ann', '', 1234.56, false], x: [['Bike', 'Trek']] }); assert.equal(got.length, 2); assert.notEqual(got[1].id, 4);
  const back = A.restore([...F, { name: 'Bike', type: 'text' }], { f: F.map((f) => f.name), r: got }, num); assert.equal(back[0].v[4], 'Trek'); assert.equal(back[0].x, undefined);
  assert.deepEqual(A.restore(F, { f: ['Who'], r: [] }, num), []); assert.equal(A.restore(F, [{ id: 1, v: ['a', 'b', 3, true] }], num)[0].v[2], 3);
  for (const j of [null, 5, 'x', [1], [null], {}, { r: 3 }, { f: ['Who'], r: [1] }, { f: ['Zed'], r: [{ id: 1, v: ['a'] }] }]) assert.equal(A.restore(F, j, num), null, JSON.stringify(j));
  const key = (fields) => seed(app({ item: 'client', fields, rows: [] })).KEY; assert.equal(key(['Who']), key(['Who', 'City', { name: 'Owed', type: 'money' }]));
});
test('app and doc: nothing a field holds can become markup or script', () => {
  const deep = (v) => ({ title: v, item: v, items_name: v, unit: v, text: v, fields: [{ name: v }, { name: v + 1, type: 'status', options: [v, v + 2] }, { name: v + 3, type: 'money' }, { name: v + 4, type: 'long' }], rows: [[v, v, 1, v]] });
  for (const x of [X, "';alert(1);//${alert(1)}`\\", '\u2028</SCRIPT ><svg onload=alert(1)>']) {
    const a = A.app(look, { name: x }, deep(x)); assert.equal((a.match(/<script/gi) || []).length, 1); assert.equal((a.match(/<\/script/gi) || []).length, 1); assert.doesNotMatch(body(a), /<img|<svg/);
    new vm.Script(a.match(/<script>([\s\S]*)<\/script>/)[1]);
    const h = D.doc(look, { name: x }, { title: x, subtitle: x, author: x, date: x, summary: `${x}\n\`${x}\``, points: [{ value: x, label: x }], sections: [{ title: x, text: '```' + x + '\n' + x + '\n```\n- ' + x + '\n### ' + x + `\n[${x}](https://a.b/"onclick=alert(1)) [a](javascript:alert(1))`, code: x, note: x, chart: { title: x, unit: x, items: [{ name: x, value: `3${x}` }] }, table: { columns: [x], rows: [[x, x]] } }], next: [{ what: x, who: x, when: x }], footer: x });
    assert.doesNotMatch(body(h), /<img|<script|<svg|href="javascript|<a [^>]*onclick/i); assert.equal((h.match(/<script/gi) || []).length, 1);
  }
  // The running total was once written into the page without escaping the unit.
  assert.match(app({}), /B\(cash\(total\(L\)\)\)/); assert.match(app({}), /B = \(s\) => mark\(s, RTL\)/); for (const rtl of [true, false]) assert.equal(mark('<b>&"\'', rtl).replace(/&#\d+;|<\/?bdi[^>]*>/g, ''), 'b');
});
test('doc: the press cover art shows with a white, black or yellow brand colour', () => {
  for (const color of ['#ffffff', '#000000', '#ffff00', '#cf1020']) { const [a, b] = page({}, resolve({ look: 'press', color })).match(/data-c="([^"]+)"/)[1].split(','); assert.ok(contrast(a, b) >= 1.6, `${color}: ${a} ${b}`); }
});
// The same promises, kept through make(): the shaping and tidying steps run before the renderers.
const made = (kind, content) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-docapp-')), said = call('make', { dir, kind, content }); return { said, html: fs.readFileSync(path.join(dir, kind === 'doc' ? 'document.html' : 'app.html'), 'utf8') }; };
test('through make: a chart gap is shown as no data, and code, breaks and their fields arrive', () => {
  const { said, html } = made('doc', { title: 'T', sections: [{ title: 'A', chart: { title: 'C', unit: '$', items: [{ name: 'EU', value: '1.2M' }, { name: 'Gone', value: null }, { name: 'Dash', value: 'n/a' }] } }, { title: 'B', text: 'Run:\n\n```sh\npump --dsn "x" \'y\'\n```\nCheck `a "b"`.', code: '<div class="a">\n    "kept"\n</div>', note: 'One\nTwo' }, { title: 'P', text: 'Account 12345678\nSort code 00-00-00' }], footer: 'Mill Lane\nHarrow' }), h = main(html);
  for (const n of ['Gone', 'Dash']) assert.match(h, new RegExp(`<div><span>${n}</span><p><b class="none"[^>]*>no data</b>`)); assert.match(h, /EU<\/span><p><i class="top"[^>]*\*1\.0000\)/);
  assert.match(h, /<code>pump --dsn &quot;x&quot; &#39;y&#39;<\/code><\/pre>/); assert.match(h, /<code>a &quot;b&quot;<\/code>/); assert.match(h, /<code>&lt;div class=&quot;a&quot;&gt;\n {4}&quot;kept&quot;\n&lt;\/div&gt;<\/code>/);
  assert.match(h, /Account 12345678\nSort code/); assert.match(h, /One\nTwo/); assert.match(body(html), /Mill Lane\nHarrow/); assert.doesNotMatch(said, /Not used|not shown/);
  assert.match(main(made('doc', { title: 'T', sections: [{ code: 'only code' }] }).html), /<code>only code<\/code>/); assert.match(call('slots', { kind: 'doc' }), /"code"/);
});
test('through make: app amounts, unit, dates and statuses', () => {
  const { said, html } = made('app', { item: 'client', fields: ['Who', { name: 'Owed', type: 'money' }, { name: 'Due', type: 'date' }, { name: 'Status', type: 'status', options: ['Paid', 'Overdue'] }], rows: [['a', '(50)', '31/05/2026', 'Overdue'], ['b', '1.234,56 €', 'May 31, 2026', 'Paid'], ['c', '', '', '']] }), s = seed(html);
  assert.deepEqual(s.SEED.map((r) => r[1]), [-50, 1234.56, '']); assert.deepEqual(s.SEED.map((r) => r[2]), ['2026-05-31', '2026-05-31', '']); assert.equal(s.U, '€'); assert.doesNotMatch(said, /Not used/);
});
test('through make: hostile words in every new place stay words', () => {
  for (const x of [X, '```' + X, '`' + X + '`', '[a](javascript:alert(1))', '<!--<script>', '\n```\n</code></pre>' + X]) {
    const h = made('doc', { title: x, sections: [{ title: x, text: x, code: { lang: x, code: x }, note: x, chart: { unit: x, items: [{ name: x, value: x }] }, table: [[x, x]] }], next: [x], footer: x }).html; assert.equal((h.match(/<script/gi) || []).length, 1, x); assert.doesNotMatch(body(h), /<img|<!--|href="javascript/i, x);
    const a = made('app', { title: x, item: x, unit: x, fields: [{ name: x }, { name: 'S', type: 'status', options: [x] }], rows: [[x, x]] }).html; assert.equal((a.match(/<script/gi) || []).length, 1, x); assert.doesNotMatch(body(a), /<img|<!--/i, x); new vm.Script(a.match(/<script>([\s\S]*)<\/script>/)[1]);
  }
});
test('inline code opens only where code can start', () => {
  const h = (text) => main(page({ sections: [{ title: 'S', text }] }));
  for (const t of ['Run `x` now', '(`x`)', '\u4f7f\u7528`x`\u547d\u4ee4', 'the `x`s']) assert.match(h(t), /<code>x<\/code>/, t); for (const t of ['${a}`+b+`', 'word`x`']) assert.doesNotMatch(h(t), /<code>/, t);
});
