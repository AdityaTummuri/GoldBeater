import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { call } from '../lib/tools.mjs';
import { fromCsv, parseCsv, dashboard, fmt } from '../lib/dashboard.mjs';
import { LOOKS, resolve, workLook } from '../lib/looks.mjs';
import { contrast, ensure, hex } from '../lib/color.mjs';

const from = (text, c = {}) => fromCsv({ csv: 'dir/a.csv', ...c }, text);
const total = (d) => d.series.lines[0].values, page = (c, look = 'alloy', color = '') => dashboard(resolve({ look, color }), { name: 'Test' }, { title: 'T', ...c });
const words = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');

// Runs the page's own script against a tiny stand-in for the browser and returns what it drew.
function draw(html, width = 800, act) {
  const el = (x = {}) => ({ on: {}, dataset: {}, attrs: {}, innerHTML: '', textContent: '', clientWidth: width, clientHeight: 400, addEventListener(t, f) { this.on[t] = f; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute() {}, append() {}, getBoundingClientRect: () => ({ left: 0 }), ...x });
  const ids = { chart: el(), when: el(), say: el(), tip: el(), lines: el(), data: el() }, n = (html.match(/data-v="\d"/g) || []).length, vals = Array.from({ length: n }, () => el()), btns = (html.match(/<button[^>]*data-i="\d"/g) || []).map((_, i) => el({ dataset: { i: String(i) } }));
  const document = { getElementById: (i) => ids[i] || null, querySelector: () => null, querySelectorAll: (s) => (s === '[data-v]' ? vals : s === '.lg button' ? btns : []), createElement: () => el({ getContext: () => null }) };
  const js = html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1];
  vm.runInNewContext(js, { document, matchMedia: () => ({ matches: true }), addEventListener() {}, ResizeObserver: class { constructor(f) { this.f = f; } observe() { this.f(); } }, IntersectionObserver: class { observe() {} }, requestAnimationFrame() {}, console });
  act?.({ ids, btns, vals }); return { svg: ids.chart.innerHTML, say: ids.say.textContent + ids.tip.innerHTML, vals: vals.map((v) => v.textContent), when: ids.when.textContent, ids, btns };
}
const key = (k) => ({ ids }) => ids.chart.on.keydown({ key: k, preventDefault() {} });

// 3. Dates
test('dates: unpadded, slashed, month-only and written-out forms land in the right order', () => {
  const a = from('date,v\n2026-1-5,100\n2026-10-5,300\n2026-2-5,200\n'); assert.equal(a.series.labels[0], 'Jan 2026'); assert.equal(a.series.labels.at(-1), 'Oct 2026'); assert.match(a.title, /rose 50\.0% in Oct 2026/);
  assert.deepEqual(from('date,v\n2026/3/1,3\n2026/01/1,1\n2026/2/1,2\n').series.labels, ['Jan 2026', 'Feb 2026', 'Mar 2026']);
  assert.deepEqual(total(from('month,v\n2026-05,1\n2026-06,2\n2026-07,4\n')), [1, 2, 4]);
  assert.deepEqual(from('month,v\nMay 2026,1\nJune 2026,2\n').series.labels, ['May 2026', 'Jun 2026']);
  assert.deepEqual(from('when,v\n05/2026,1\n06/2026,2\n').series.labels, ['May 2026', 'Jun 2026']);
  assert.deepEqual(from('date,v\n5 Jan 2026,1\n"Jan 6, 2026",2\n').series.labels, ['5 Jan', '6 Jan']);
  assert.deepEqual(from('date,v\n2026-01-05T09:30:00Z,1\n2026-01-06 10:00,2\n').series.labels, ['5 Jan', '6 Jan']);
});
test('dates: day first or month first is worked out from the column, never guessed', () => {
  assert.deepEqual(from('date,v\n05/01/2026,1\n12/02/2026,2\n25/03/2026,3\n').series.labels, ['Jan 2026', 'Feb 2026', 'Mar 2026']);
  assert.deepEqual(from('date,v\n01/05/2026,1\n02/12/2026,2\n03/25/2026,3\n').series.labels, ['Jan 2026', 'Feb 2026', 'Mar 2026']);
  assert.throws(() => from('date,v\n05/01/2026,1\n12/02/2026,2\n03/03/2026,3\n', { date: 'date' }), /05\/01\/2026.*YYYY-MM-DD/);
  assert.throws(() => from('date,v\n25/01/2026,1\n01/25/2026,2\n', { date: 'date' }), /25\/01\/2026.*01\/25\/2026.*YYYY-MM-DD/);
  assert.deepEqual(from('date,v\n04/04/2026,1\n05/05/2026,2\n').series.labels, ['Apr 2026', 'May 2026'], 'both readings agree, so there is nothing to ask');
});
test('dates: only real calendar dates are accepted', () => {
  for (const d of ['2026-02-30', '2026-13-01', '2026-00-10', '05/01/26', 'soon']) assert.throws(() => from(`date,v\n2026-01-01,1\n${d},2\n`, { date: 'date' }), (e) => e.message.includes(`"${d}"`) && /YYYY-MM-DD/.test(e.message), d);
  assert.equal(from('date,v\n2028-02-28,1\n2028-02-29,2\n').series.labels[1], '29 Feb');
});
test('total rows and rows with no date are left out and counted', () => {
  const base = 'date,region,v\n2026-01-31,N,100\n2026-02-28,N,110\n2026-03-31,S,120\n';
  const a = from(base + 'Total,,330\n', { date: 'date' }); assert.equal(total(a).reduce((x, y) => x + y), 330); assert.match(a.source, /a\.csv, 3 rows.*1/); assert.match(a.source, /total/);
  const b = from(base + ',,55\nGrand Total,,330\n'); assert.equal(total(b).reduce((x, y) => x + y), 330); assert.match(b.source, /2 skipped/); assert.doesNotMatch(JSON.stringify(b), /undefined|NaN/);
  const c = from(base + '2026-03-31,Total,330\n'); assert.equal(total(c).reduce((x, y) => x + y), 330, 'a total in the group column');
  assert.doesNotMatch(from(base).source, /skipped/); assert.throws(() => from('date,v\n,1\n,2\n', { date: 'date', value: 'v' }), /no row with a date/);
});

// 4. Gaps
test('a missing value is a gap in the line, not zero', () => {
  const h = page({ series: { title: 'S', labels: ['a', 'b', 'c', 'd', 'e'], lines: [{ name: 'x', values: ['1.2M', '900k', null, 5e5, '$1.1M'] }, { name: 'short', values: [1, 2] }] } });
  const d = draw(h), line = d.svg.match(/<path d="([^"]+)" fill="none"[^>]*series-1/)[1]; assert.equal((line.match(/M/g) || []).length, 2, line); assert.equal((line.match(/[ML]/g) || []).length, 4, line);
  const back = draw(h, 800, (x) => { key('ArrowLeft')(x); key('ArrowLeft')(x); }); assert.match(back.say, /no data/); assert.doesNotMatch(back.say, /\$?0\b/);
  assert.match(h, /1200000/);
});
test('a month with no rows, or a blank cell, is a gap in a spreadsheet line', () => {
  const d = from('date,g,v\n2026-01-10,a,5\n2026-02-10,a,6\n2026-04-10,a,8\n2026-05-10,b,9\n2026-06-10,a,\n2026-06-11,b,4\n'); assert.deepEqual(d.series.labels.slice(1, 4), ['Feb 2026', 'Mar 2026', 'Apr 2026']); assert.equal(total(d)[2], null);
  assert.equal(d.series.lines.find((l) => l.name === 'a').values.at(-1), null);
  const wk = from('date,v\n2026-01-08,1\n2026-01-09,2\n2026-01-12,3\n2026-01-13,4\n'); assert.deepEqual(total(wk), [1, 2, 3, 4], 'weekends are not gaps when the file never has them');
});
test('suffixes, currencies and European columns are read as people mean them', () => {
  const h = words(page({ breakdown: { title: 'B', unit: '$', items: [{ name: 'EU', value: '1.2M' }, { name: 'US', value: '900k' }] } })); assert.match(h, /\$1\.2M/); assert.match(h, /\$900k/); assert.match(h, /width:75\.0%/);
  assert.equal(total(from('Datum;Betrag\n2026-01-05;1.234,56\n2026-01-05;2.500\n2026-01-06;12,50\n'))[0], 3734.56);
  assert.deepEqual(total(from('date,v\n2026-01-05,EUR 100\n2026-01-06,EUR 50\n')), [100, 50]);
});

// 11. Totals of zero or less
test('zero and negative totals never print NaN, Infinity or silly shares', () => {
  for (const [a, b, c] of [[0, 0, 0], [100, -100, 0], [100, -90, -5], [-5, -10, -20], [0, 50, 0]]) for (const good of ['up', 'down']) { const d = from(`date,g,v\n2026-01-05,a,${a}\n2026-02-05,b,${b}\n2026-03-05,c,${c}\n`, { good }), t = JSON.stringify(d); assert.doesNotMatch(t, /NaN|Infinity|2000%|"-0/, `${a} ${b} ${c}: ${t}`); words(page(d)).match(/NaN|undefined|Infinity/) && assert.fail(`${a} ${b} ${c}`); }
  assert.ok(!from('date,g,v\n2026-01-05,a,100\n2026-02-05,b,-90\n2026-03-05,c,-5\n').kpis.some((k) => /Top/.test(k.label)));
  assert.equal(from('date,g,v\n2026-01-05,a,30\n2026-02-05,b,10\n').kpis.find((k) => /Top/.test(k.label)).value, '75%');
  assert.doesNotMatch(from('date,v\n2026-01-05,-100\n2026-01-06,50\n').title, /%/, 'a percentage of a loss means nothing');
});
test('losses are drawn to the other side of zero', () => {
  const h = words(page({ breakdown: { title: 'B', items: [{ name: 'a', value: 75 }, { name: 'b', value: -25 }] } })); assert.match(h, /margin-inline-start:25\.0%;width:75\.0%/); assert.match(h, /margin-inline-start:0\.0%;width:25\.0%/);
});

// 12. Which column
test('an ID column is never summed, and several possible columns are listed', () => {
  for (const id of ['order_id', 'orderId', 'Invoice No', 'zip', 'year', 'ID']) { const d = from(`${id},date,amount\n1001,2026-01-05,10\n1002,2026-01-06,20\n`); assert.equal(total(d)[1], 20, id); }
  assert.throws(() => from('date,price,quantity\n2026-01-05,10,2\n2026-01-06,20,3\n'), /price, quantity/);
  assert.throws(() => from('order_id,date\n1001,2026-01-05\n1002,2026-01-06\n'), /Say which column is the number/);
  assert.equal(total(from('date,units,revenue\n2026-01-05,1,10\n2026-01-06,2,20\n'))[1], 20); assert.equal(total(from('date,price,quantity\n2026-01-05,10,2\n2026-01-06,20,3\n', { value: 'quantity' }))[1], 3);
  assert.throws(() => from('date,g,v\n2026-01-05,x,1\n', { value: 'g' }), /"g" has no numbers/);
});

// 13. Speed
test('20,000 rows with 2,000 groups take a moment, not seconds', () => {
  let t = 'date,customer,amount\n', want = 0; for (let i = 0; i < 20000; i++) { t += `2026-${String(i % 12 + 1).padStart(2, '0')}-15,Customer ${i * 7 % 2000},${i % 97}\n`; want += i % 97; }
  const at = process.cpuUsage(), d = from(t, { group: 'customer' }), html = page(d), ms = process.cpuUsage(at).user / 1000; assert.ok(ms < 2000, `${ms.toFixed(0)} ms of processor time`); // the old way took about 7 seconds; processor time stays steady on a busy machine
  assert.equal(total(d).reduce((a, b) => a + b), want); assert.equal(d.table.rows.length, 2000); assert.equal(d.breakdown.items.reduce((a, b) => a + b.value, 0), want, 'the bars account for everything'); assert.ok(html.length < 1.5e6, String(html.length));
});

// 19. Labels
test('labels tell the truth', () => {
  const g = from('date,g,v\n2026-01-05,old,10\n2026-01-05,a,10\n2026-02-05,a,10\n2026-03-05,a,20\n2026-03-05,new,5\n'), row = (n) => g.table.rows.find((r) => r[0] === n); assert.equal(row('old').at(-1), 'n/a'); assert.equal(row('new').at(-1), 'New'); assert.equal(row('a').at(-1), '+100.0%');
  const d = from('date,complaints\n2026-01-05,100\n2026-01-06,40\n2026-01-07,5\n2026-01-08,30\n', { good: 'down' }); assert.equal(d.kpis.find((k) => /^Best/.test(k.label)).label, 'Best day: 7 Jan');
  const p = from('date,v\n2026-01-31,1000\n2026-02-28,1000\n2026-03-03,20\n'); assert.match(p.note, /Mar 2026 is not finished/); assert.doesNotMatch(p.title, /fell|Mar/); assert.match(p.title, /Feb 2026/); assert.ok(p.series.partial);
  assert.ok(!p.kpis.some((k) => /Lowest|Best/.test(k.label) && /Mar/.test(k.label)));
  assert.doesNotMatch(from('date,v\n2026-01-31,1\n2026-02-28,2\n2026-03-03,1\n', { good: 'down' }).kpis.map((k) => k.label).join(), /Best month: Mar/);
  assert.match(from('date,v\n2026-01-05,10\n2026-01-06,10\n').title, /did not change/);
  assert.equal(from('date,v\n2026-01-31,1\n2026-02-01,2\n').series.labels[0], '31 Jan', 'two neighbouring days are days');
});

// Files
test('odd files: one period, one row, header only, BOM, CRLF, line breaks in quotes, tabs, stray quotes', () => {
  const one = from('date,g,v\n2026-01-05,a,3\n2026-01-05,b,1\n'); assert.equal(one.series, null); assert.match(one.title, /V came to 4/); assert.equal(one.note, '5 Jan 2026'); assert.doesNotMatch(words(page(one)), /undefined|NaN/);
  const row = from('date,v\n2026-01-05,3\n'); assert.equal(row.kpis.length, 1); assert.match(row.source, /1 row$/); page(row);
  assert.throws(() => from('date,v\n'), /no rows/); assert.throws(() => from(''), /no rows/);
  assert.deepEqual(parseCsv('\uFEFF"date",v\r\n2026-01-05,"a\r\nb"\r\n\r\n'), [{ date: '2026-01-05', v: 'a\nb' }]);
  assert.deepEqual(parseCsv('a\tb\n1,5\t2\n'), [{ a: '1,5', b: '2' }]); assert.deepEqual(parseCsv('"x,y,z";b\n1;2\n'), [{ 'x,y,z': '1', b: '2' }]);
  assert.throws(() => parseCsv('a,b\n"open,1\nx,2\n'), /never closed/);
});
test('more than 12 groups: the bars fold the tail, the table keeps everyone', () => {
  let t = 'date,g,v\n'; for (let i = 1; i <= 15; i++) t += `2026-01-05,G${i},${i}\n2026-02-05,G${i},${i}\n`; const d = from(t); assert.equal(d.breakdown.items.length, 8); assert.deepEqual(d.breakdown.items.at(-1), { name: '8 others', value: 72 }); assert.equal(d.table.rows.length, 15);
});

// Renderer
test('numbers drop a trailing .0 and step up units cleanly', () => {
  for (const [v, u, s] of [[60000, '$', '$60k'], [61500, '$', '$61.5k'], [999960, '', '1M'], [1.5e6, '', '1.5M'], [2.5e9, '€', '€2.5B'], [-12, '%', '-12%'], [-0.0001, '', '0'], [1200, 'kg', '1,200 kg']]) assert.equal(fmt(v, u), s);
  assert.doesNotMatch(draw(page({ series: { unit: '$', labels: ['a', 'b'], lines: [{ name: 'x', values: [1e4, 6e4] }] } })).svg, /\.0k/);
});
test('wrong types in content do not stop the page', () => {
  for (const c of [{ kpis: 'x' }, { kpis: [null, {}] }, { series: { labels: 'x', lines: 3 } }, { series: { labels: ['a', 'b'], lines: [null, { name: 'x' }] } }, { breakdown: { items: 'x' } }, { breakdown: { items: [null, { name: 'a' }] } }, { table: { rows: [null, 'x', ['a', 1]] } }, { table: { columns: 'x', rows: [['a']] } }]) assert.doesNotMatch(words(page(c)), /undefined|NaN|\[object/, JSON.stringify(c));
});
test('chart colours read on every ground and stay apart from each other', () => {
  for (const look of Object.keys(LOOKS)) for (const color of ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b']) {
    const h = page({ series: { labels: ['a', 'b'], lines: [{ name: 'x', values: [1, 2] }] } }, look, color), s = [1, 2, 3, 4, 5].map((i) => hex(h.match(new RegExp(`--series-${i}:(#[0-9a-f]{6})`))[1])), bg = workLook(resolve({ look, color })).bg;
    const paper = [...h.split('@media print')[1].matchAll(/--series-\d:(rgb\([^)]*\))/g)].map((m) => m[1]); assert.equal(new Set(paper).size, 5, `on paper ${look} ${color} ${paper}`);
    assert.equal(new Set(s).size, 5, `${look} ${color} ${s}`); for (const x of s) assert.ok(contrast(x, bg) >= 2.95, `${look} ${color} ${x} on ${bg}`);
  }
});

// Faults seen when real people's files were tried
const STRIPE = `Created (UTC),Customer Email,Amount,Currency,Status,Plan
2026-08-03 14:22,ana@x.example,49.00,usd,Paid,Starter
2026-08-19 09:10,bo@x.example,199.00,usd,Paid,Team
2026-09-02 11:00,ana@x.example,49.00,usd,Paid,Starter
2026-09-14 16:45,cy@x.example,199.00,usd,Refunded,Team
2026-10-11 12:00,di@x.example,199.00,usd,Failed,Team
2026-11-01 08:00,ana@x.example,49.00,usd,Paid,Starter
2026-11-05 12:00,ed@x.example,"1,990.00",usd,Paid,Team Annual
2026-11-28 09:00,bo@x.example,199.00,usd,Paid,Team
`;
test('people are never picked as the group: emails, phones, names, near-unique text', () => {
  const d = from(STRIPE, { unit: '$' }); assert.doesNotMatch(JSON.stringify(d) + page(d), /@x\.example/); assert.equal(d.table.columns[0], 'Plan');
  const many = (h, f) => `date,${h},v\n` + Array.from({ length: 12 }, (_, i) => `2026-0${i % 6 + 1}-05,${f(i)},${i + 1}`).join('\n') + '\n';
  for (const [h, f] of [['who', (i) => `p${i % 3}@x.example`], ['reach', (i) => `+44 7700 90012${i % 3}`], ['Customer', (i) => `Person ${i % 3}`], ['name', (i) => `Person ${i % 3}`], ['memo', (i) => `Note ${i}`]]) assert.equal(from(many(h, f), { value: 'v' }).breakdown, null, h);
  assert.equal(from(many('customer', (i) => `Shop ${i % 3}`), { group: 'customer' }).breakdown.items.length, 3, 'a named column is still used');
  assert.equal(from(many('product_name', (i) => `Cup ${i % 3}`)).breakdown.items.length, 3);
});
test('a field a spreadsheet dashboard cannot use is refused, not ignored', () => {
  for (const x of [{ filter: { Status: 'Paid' } }, { where: 'Paid' }, { kpis: [{ label: 'a', value: 1 }] }]) assert.throws(() => from(STRIPE, x), (e) => e.message.includes(`"${Object.keys(x)[0]}"`) && /csv, date, value, group/.test(e.message));
  assert.doesNotThrow(() => from(STRIPE, { filter: null, text: 'Hello', lang: 'en' })); assert.equal(from(STRIPE, { text: 'Hello' }).text, 'Hello');
});
test('refunded and failed rows stay in the sum and are declared with count and amount', () => {
  const d = from(STRIPE, { unit: '$', group: 'Plan' }); assert.match(d.source, /1 Refunded \(\$199\) and 1 Failed \(\$199\)/); assert.match(d.source, /still include/); assert.equal(total(d).reduce((a, b) => a + (b || 0), 0), 2933); assert.match(words(page(d)), /1 Refunded \(\$199\)/);
  assert.match(d.caveat, /Status/); assert.doesNotMatch(from('date,g,v\n2026-01-05,Paid,1\n2026-01-06,Paid,2\n').source, /include/);
});
test('the chart has a real table that works without JavaScript, and the page has print rules', () => {
  const h = page({ series: { title: 'S', unit: '$', labels: ['Jan', 'Feb'], lines: [{ name: 'x', values: [12345, null] }] } }), t = words(h); assert.match(t, /<details[^>]* open/); assert.match(t, /<th scope="row">Jan<\/th><td class="n">\$12,345<\/td>/); assert.match(t, /<th scope="row">Feb<\/th><td class="n">No data<\/td>/); assert.match(t, /id="chart"[^>]* hidden/);
  assert.match(h, /@media print/); assert.match(draw(h).svg, /<svg[^>]*viewBox="0 0 800 400"/);
  for (const look of Object.keys(LOOKS)) assert.doesNotMatch(page({}, look), /--([\w-]+):var\(--\1\)/, 'a colour that names itself is no colour');
});

test('amounts in different currencies are never added together', () => {
  for (const t of ['date,amount\n2026-01-05,$10\n2026-02-05,€20\n', 'date,amount\n2026-01-05,USD 10\n2026-02-05,EUR 20\n', 'date,amount,Currency\n2026-01-05,10,usd\n2026-02-05,20,eur\n']) assert.throws(() => from(t, { value: 'amount' }), /USD and EUR.*one file for each/);
  assert.deepEqual(total(from('date,amount,currency\n2026-01-05,$10,usd\n2026-02-05,20 USD,USD\n', { value: 'amount' })), [10, 20]);
});
test('one group spelled in two ways is one group', () => {
  const d = from('date,plan,amount\n2026-01-05,Team,10\n2026-01-06,team ,5\n2026-02-05,TEAM,5\n2026-02-05,Solo,3\n', { group: 'plan', value: 'amount' }); assert.deepEqual(d.breakdown.items, [{ name: 'Team', value: 20 }, { name: 'Solo', value: 3 }]);
});
test('the reply says when refunds are in the totals', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-')); fs.writeFileSync(path.join(dir, 's.csv'), 'date,status,amount\n2026-01-05,Paid,10\n2026-02-05,Refunded,20\n2026-02-06,Paid,20\n');
  assert.match(call('make', { dir, kind: 'dashboard', content: { csv: 's.csv', unit: '$' } }), /Confirm[\s\S]*still include 1 Refunded \(\$20\)/);
  assert.match(call('slots', { kind: 'dashboard' }), /rows cannot be filtered/);
});

// Faults from the design review of 30 December
const GROUPS = 'date,g,v\n2026-09-05,a,19\n2026-09-05,b,9\n2026-10-05,a,11\n';
test('gridlines of a full-width chart stop at the page margin', () => {
  const { svg } = draw(page({ series: { labels: ['a', 'b'], lines: [{ name: 'x', values: [1, 2] }] } }, 'velvet'), 1440), xs = [...svg.matchAll(/<line x1="([\d.]+)" x2="([\d.]+)"/g)];
  assert.ok(xs.length); for (const [, a, b] of xs) assert.ok(+a >= 20 && +b <= 1420, `${a} ${b}`);
});
test('a strip that a shared scale would press flat gets its own', () => {
  const lines = [{ name: 'Total', values: [200, 260, 200] }, { name: 'dips', values: [4, 12, 4] }, { name: 'near', values: [11, 12, 10] }, { name: 'rest', values: [10, 90, 10] }];
  const { svg } = draw(page({ series: { labels: ['a', 'b', 'c'], lines } }), 800), ticks = [...svg.matchAll(/<text x="[^"]*" y="[^"]*" text-anchor="(?:start|end)">([^<]*)</g)].map((m) => m[1]);
  assert.ok(ticks.includes('12') && ticks.includes('90'), String(ticks));
});
test('the stock hues come in only after the brand colours', () => {
  const h = page({ series: { labels: ['a', 'b'], lines: [{ name: 'x', values: [1, 2] }] } }, 'velvet'), l = workLook(resolve({ look: 'velvet' })), stock = ['#c2410c', '#0e7490', '#be185d', '#4d7c0f', '#1d4ed8', '#a16207', '#7e22ce', '#e8a33d', '#5eb8d6', '#f08fb0'].map((x) => ensure(x, l.bg, 4.5));
  const s = [1, 2, 3, 4, 5].map((i) => h.match(new RegExp(`--series-${i}:(#[0-9a-f]{6})`))[1]); assert.ok(s.filter((x) => stock.includes(x)).length <= 1, String(s));
});
test('a sparkline that is mostly lone points stands on a baseline', () => {
  const h = page({ table: { columns: ['g', 'v'], rows: [['gaps', 1], ['line', 2]], trends: [[5, null, 6, null, 5], [1, 2, 3, 4, 5]] } }), [a, b] = h.match(/<svg class="sp"[\s\S]*?<\/svg>/g);
  assert.match(a, /class="z"/); assert.doesNotMatch(b, /class="z"/);
});
test('a group missing from the last period is named beside the change', () => {
  const d = from(GROUPS); assert.equal(d.kpis[1].change, '-60.7% on Sep 2026 (b: no data)');
  assert.doesNotMatch(from('date,g,v\n2026-09-05,a,19\n2026-10-05,a,11\n').kpis[1].change, /no data/);
});
