import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { call } from '../lib/tools.mjs';
import { check } from '../lib/check.mjs';
import { LOOKS } from '../lib/looks.mjs';
import { fromCsv, parseCsv } from '../lib/dashboard.mjs';
import { num } from '../lib/text.mjs';
import { shape } from '../lib/shape.mjs';
import { SAMPLES, EXTRA, DATA, README, csv } from '../lib/samples.mjs';
import { buildAll } from './samples.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-')), ALL = Object.entries(EXTRA), TODAY = '2026-12-29';
// A brand may be written before its look exists; it is then built with another one.
const brandOf = (k) => ({ name: 'Sample', what: 'a sample', ...SAMPLES[k]?.brand, look: Object.hasOwn(LOOKS, k) ? k : 'press' });
const words = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(words) : []);
const sentences = (v) => new Set(words(v).flatMap((t) => t.split(/[.!?;:]+(?:\s|$)|\n/)).map((t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim().replace(/\s+/g, ' ')).filter((t) => t.split(' ').length > 5));
const both = (a, b) => [...a].filter((x) => b.has(x)), sum = (a) => a.reduce((x, y) => x + y, 0), files = (k) => parseCsv(csv(k)), add = (rows, f) => sum(rows.map((r) => +r[f]));
const tables = (d) => d.sections.filter((s) => s.table).map((s) => s.table), chart = (k) => sum(EXTRA[k].doc.sections.find((s) => s.chart).chart.items.map((x) => x.value));

test('every kind builds for every brand with nothing to improve', () => {
  for (const [k, e] of ALL) {
    const dir = tmp(); call('brand', { dir, ...brandOf(k) }); fs.writeFileSync(path.join(dir, DATA[k].use.csv), csv(k));
    for (const [kind, content] of [...Object.entries(e), ['dashboard', DATA[k].use], ...(README[k] ? [['readme', README[k]]] : [])]) {
      const r = call('make', { dir, kind, content }), at = `${k} ${kind}: ${r}`; assert.ok(+r.match(/Check (\d+)/)[1] >= 95, at); assert.doesNotMatch(r, /Not used|Improve|Confirm|kept/, at);
      const s = shape(kind, content); assert.deepEqual([s.content, s.notes, s.unused], [content, [], []], at); // nothing had to be repaired
    }
  }
});
test('every sample brand has its own content, and the sample folder builds', () => {
  for (const k of Object.keys(SAMPLES)) { assert.deepEqual(Object.keys(EXTRA[k]), ['app', 'doc', 'game'], k); assert.ok(DATA[k] && (SAMPLES[k].readme || README[k]), k); }
  const dir = tmp(); buildAll(dir); for (const k of Object.keys(SAMPLES)) for (const f of ['index.html', 'app.html', 'dashboard.html', 'document.html', 'game.html', 'README.md', DATA[k].use.csv]) assert.ok(fs.existsSync(path.join(dir, k, f)), `${k} ${f}`);
});
test('a document never says the same thing twice, and never copies the website', () => {
  for (const [k, { doc }] of ALL) {
    const { summary, ...rest } = doc; assert.deepEqual(both(sentences(summary), sentences(rest)), [], k);
    const all = words(doc.sections).join('\n').split(/[.!?]+(?:\s|$)|\n/).filter((t) => t.trim().split(/\s+/).length > 5); assert.equal(new Set(all).size, all.length, k);
    if (SAMPLES[k]) assert.deepEqual(both(sentences(doc), sentences(SAMPLES[k].site)), [], k);
    assert.ok(tables(doc).length && doc.sections.some((s) => s.chart), `${k} has a table and a chart`);
    if (k !== 'alloy') assert.equal(doc.footer, 'Sample content for a made-up brand.');
  }
});
test('sums in the documents are right', () => {
  let n = 0;
  for (const [k, { doc }] of ALL) for (const t of tables(doc)) { const at = t.rows.findIndex((r) => r[0] === 'Total'); if (at < 0) continue; t.rows[at].forEach((x, i) => { if (i && x) { n++; assert.equal(sum(t.rows.slice(0, at).map((r) => num(r[i]))).toFixed(2), num(x).toFixed(2), `${k} ${t.columns[i]}`); } }); }
  assert.ok(n > 3, `${n} totals checked`);
  assert.equal(chart('oxblood'), 40); assert.equal(chart('velvet'), 40); assert.equal(chart('orchard'), 13900); // each total is written in words nearby
  for (const [w, glass, carafe, bottle] of EXTRA.oxblood.doc.sections.at(-1).table.rows) assert.ok(num(bottle) > num(glass) * 5 && (carafe === '-' || (num(carafe) < num(glass) * 4 && num(carafe) < num(bottle))), w);
});
test('prices match the website', () => {
  let n = 0;
  for (const [k, { doc }] of ALL) for (const t of tables(doc)) { const i = t.columns.findIndex((c) => /^(?:Price|Each)$/.test(c)); if (i > 0) for (const r of t.rows) { const p = SAMPLES[k]?.site.list?.items.find((x) => x.name === r[0])?.price; if (p) { n++; assert.equal(num(r[i]), num(p), `${k} ${r[0]}`); } } }
  assert.ok(n > 3, `${n} prices checked`);
  const P = Object.fromEntries(SAMPLES.porcelain.site.list.items.map((x) => [x.name, num(x.price)])); for (const r of EXTRA.porcelain.app.rows) assert.equal(r[5], (P[r[1]] || 0) * r[2], r[0]);
  for (const r of EXTRA.signal.app.rows) assert.equal(r[5], /, \d+$/.test(r[0]) ? 0 : r[3] === 'Tandem' ? 40 : 25, r[0]);
});
test('each app keeps its own kind of record', () => {
  const heads = new Set(), names = new Map();
  for (const [k, { app }] of ALL) {
    assert.ok(app.rows.length > 9 && app.rows.length < 13, k); heads.add(app.fields.map((f) => f.name).join()); for (const r of app.rows) assert.equal(r.length, app.fields.length, `${k} ${r[0]}`);
    const st = app.fields.findIndex((f) => f.type === 'status'), opt = app.fields[st].options; for (const r of app.rows) assert.ok(opt.includes(r[st]), `${k} ${r[st]}`); for (const o of opt) assert.ok(app.rows.some((r) => r[st] === o), `${k} never uses ${o}`);
    assert.ok(app.rows.some((r) => /overdue|unpaid|failed|broken|blocked/i.test(r[st])), `${k} has a row that needs someone`);
    for (const n of new Set(app.rows.map((r) => r[0]))) { assert.ok(!names.has(n), `${n} is in ${k} and ${names.get(n)}`); names.set(n, k); }
    for (const [i, f] of app.fields.entries()) if (f.type === 'date') assert.ok(app.rows.some((r) => r[i] >= '2026-12-15' && r[i] < '2027-02-01') || /Departs/.test(f.name), `${k} ${f.name}`);
  }
  assert.equal(heads.size, ALL.length);
  for (const [who, , , status, , due] of EXTRA.alloy.app.rows) assert.equal(status === 'Overdue', status !== 'Paid' && !!due && due < TODAY, who);
});
test('each dashboard has its own subject, and its headline is true', () => {
  const D = Object.fromEntries(ALL.map(([k]) => [k, fromCsv(DATA[k].use, csv(k))])), F = Object.fromEntries(ALL.map(([k]) => [k, files(k)]));
  for (const key of ['csv', 'group', 'label']) assert.equal(new Set(ALL.map(([k]) => DATA[k].use[key])).size, ALL.length, key);
  for (const [k] of ALL) { assert.equal(csv(k), csv(k)); assert.ok(csv(k).length < 12000 && !/NaN|undefined/.test(csv(k)), k); assert.equal(D[k].caveat, '', k); assert.equal(sum(D[k].series.lines[0].values), add(F[k], DATA[k].use.value), k); assert.ok(F[k].every((r) => r[DATA[k].use.date] <= '2026-12-28'), k); }
  const of = (k, f) => F[k].filter(f), day = (k, d, f) => add(of(k, (r) => r[DATA[k].use.date].startsWith(d)), f);
  const mondays = (m) => add(of('oxblood', (r) => r.weekday === 'Monday' && r.date.startsWith(m)), 'covers'); assert.ok(mondays('2026-12') > 2 * mondays('2026-02')); const months = D.oxblood.series.lines[0].values; assert.ok(Math.max(...months) === months[9] && months[9] > 1.5 * months[0]);
  assert.ok(of('oxblood', () => true).every((r) => +r.at_tables <= 13 && +r.at_tables + +r.at_the_counter === +r.covers));
  assert.ok(sum(D.signal.series.lines[0].values.slice(0, 10)) > add(F.signal, 'riders') / 2);
  assert.ok(day('lagoon', '2026-07', 'sold') + day('lagoon', '2026-08', 'sold') > add(F.lagoon, 'sold') / 2); assert.ok(F.lagoon.every((r) => +r.sold <= 6));
  const sept = (v) => add(of('press', (r) => r.month === '2026-09' && (v ? r.version === '2.0' : r.version !== '2.0')), 'downloads'); assert.ok(sept(true) > sept(false));
  assert.equal(Math.max(...D.orchard.series.lines[0].values), D.orchard.series.lines[0].values.at(-1)); assert.equal(D.orchard.series.labels.at(-1), '19 Dec');
  assert.equal(D.velvet.breakdown.items[0].name, '19:00'); assert.ok(F.velvet.every((r) => +r.tickets <= 12));
  assert.equal(D.porcelain.series.lines[0].values[D.porcelain.series.labels.indexOf('Mar 2026')], null); assert.ok(F.porcelain.every((r) => +r.sold + +r.cracked <= +r.fired));
});
test('games have a named goal and short words', () => {
  for (const [k, { game }] of ALL) { assert.match(game.title, /^Stack the /); assert.ok(game.words.length > 7 && game.words.length < 15, k); for (const w of game.words) assert.ok(w.length < 17, w); }
});
test('the words are plain', () => {
  for (const s of words([EXTRA, README, Object.values(DATA).map((d) => d.use)])) { assert.doesNotMatch(s, /[\u2013\u2014]|\p{Extended_Pictographic}/u, s); assert.deepEqual(check(s, 'copy', {}).found.map((f) => f.id), [], s); }
});
test('csv still writes plain rows for a list of names, and says so when a brand has no data', () => {
  const t = parseCsv(csv(['A', 'B, C'], 'kind', 'sold', 0.1, 3)); assert.equal(t.length, 48); assert.deepEqual(Object.keys(t[0]), ['date', 'kind', 'sold']); assert.equal(t[2].kind, 'B, C'); assert.equal(parseCsv(csv()).length, 96);
  assert.throws(() => csv('nobody'), /No sample data for "nobody"/);
});
