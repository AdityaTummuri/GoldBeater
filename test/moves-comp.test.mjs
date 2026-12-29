// The added section compositions: chosen only where the content suits them, and whole whatever it says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, faults } from '../lib/compose/index.mjs';
import { composed } from '../lib/compose/site.mjs';
import { num } from '../lib/compose/moves/facts-quote-visit.mjs';

const NEW = ['ledger', 'stack', 'table', 'masonry', 'giant', 'bars', 'q-columns', 'v-week', 'v-ticket'];
const move = (id) => MOVES.comp.find((m) => m.id === id), seeds = Array.from({ length: 24 }, (_, i) => 3 + i * 41);
const WORD = { de: 'Donaudampfschifffahrtskapitänsmütze', fr: 'anticonstitutionnellement', es: 'electroencefalografista', ar: 'أفاستسقيناكموها', he: 'וכשלכשתפגשוהו', ru: 'превысокомногорассмотрительствующий', ja: '東京特許許可局の早口言葉', zh: '中华人民共和国各族人民', ko: '대한민국헌법재판소', hi: 'किंकर्तव्यविमूढ़ता', th: 'ประชาธิปไตยอันมีพระมหากษัตริย์' };
const BAD = '<img src=x onerror=1>"\'><script>alert(1)</script>';
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const content = (key, n, word = 'Sourdough', extra = '') => {
  const w = (i) => `${word} ${i}${extra}`;
  const S = {
    facts: many(n, (i) => ({ value: `${(i + 1) * 7}%`, label: w(i) })),
    features: many(n, (i) => ({ title: w(i), text: `${word}. ${extra}` })),
    steps: many(n, (i) => ({ title: w(i), text: `${word}. ${extra}` })),
    list: many(n, (i) => ({ name: w(i), text: `${word}${extra}`, price: `€1,2${i}0` })),
    plans: many(n, (i) => ({ name: `P${i}${extra && ' ' + extra}`, price: '€120', per: word, text: word, points: [w(i)], cta: 'Join', best: i === 1 })),
    faq: many(n, (i) => ({ q: w(i), a: `${word}${extra}` })),
    quote: { text: `${word} ${'and then some more of it '.repeat(5)}${extra}`, by: word + extra },
    visit: { address: word + extra, phone: '+962 6 555 0100', hours: many(n, (i) => [w(i), `0${i % 10}:00–18:00${extra}`]) },
  };
  return { hero: { title: 'Open today', cta: 'Visit' }, [key]: S[key] };
};
const KEYS = { ledger: ['features', 'steps', 'list'], stack: ['features', 'steps', 'list'], table: ['plans'], masonry: ['features', 'list', 'faq'], giant: ['facts'], bars: ['facts'], 'q-columns': ['quote'], 'v-week': ['visit'], 'v-ticket': ['visit'] };
const COUNTS = { stack: [3, 6], table: [2, 3, 4], masonry: [4, 7, 12], giant: [2, 3, 4], bars: [3, 4], 'q-columns': [1], default: [1, 2, 5, 11] };
const build = (id, key, c, seed, lang) => composed({ name: 'Kiln', what: 'a shop', design: seed, moves: `${key}=${id}/plain` }, c, undefined, lang);
const body = (html) => html.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, '');

test('each composition holds any count, any seed, without breaking the page', () => {
  for (const id of NEW) for (const key of KEYS[id]) for (const n of COUNTS[id] || COUNTS.default) for (const seed of seeds) {
    const { html, design: D } = build(id, key, content(key, n), seed), at = `${id} ${key} ${n} ${seed}`, s = D.sections.find((x) => x.key === key);
    assert.equal(s.comp.id, id, at); assert.deepEqual(faults(D), [], at); assert.match(html, new RegExp(`c-${id}[ "]`), at);
    assert.doesNotMatch(body(html), /NaN|undefined|Infinity|\[object|\bnull\b/, at);
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
    for (const [, v] of css.matchAll(/grid-template-columns:([^;}]+)/g)) assert.doesNotMatch(v.replace(/minmax\(0,[^()]*(?:\([^()]*\))?[^()]*\)/g, ''), /\dfr/, at);
    assert.doesNotMatch(css, /100vw|opacity:0[;}]|visibility:hidden|(?:margin|padding|border)-(?:left|right)|[^-]left:|[^-]right:|text-align:(?:left|right)/, at);
  }
});

test('long words in eleven languages, right to left, and content that is not to be trusted', () => {
  for (const id of NEW) for (const key of KEYS[id]) for (const [lang, word] of Object.entries(WORD)) for (const seed of seeds.slice(0, 3)) {
    // Compositions with narrow columns turn long names away, so the hostile text goes where it may.
    const n = (COUNTS[id] || COUNTS.default).at(-1), c = content(key, n, word, id === 'table' || id === 'giant' || id === 'bars' ? '' : BAD);
    if (id === 'table') c.plans.forEach((p) => { p.text += BAD; p.per += BAD; p.points.push(BAD); });
    if (id === 'giant' || id === 'bars') c.facts.forEach((f) => { f.label += BAD; });
    const { html, design: D } = build(id, key, c, seed, lang), at = `${id} ${key} ${lang} ${seed}`;
    assert.equal(D.sections.find((x) => x.key === key).comp.id, id, at); assert.match(html, new RegExp(`<html lang="${lang}"${['ar', 'he'].includes(lang) ? ' dir="rtl"' : ''}>`));
    assert.ok(!body(html).includes('<img src=x') && !html.includes('<script>alert'), at);
  }
});

test('a composition is only offered to content that suits it', () => {
  const ok = (id, key, values, more = {}) => !!move(id).ok({ s: { key, n: values.length, len: 40, texts: true, items: values.map((v) => ({ title: v, meta: v })), ...more }, t: {}, c: {}, d: {} });
  assert.ok(ok('bars', 'facts', ['12%', '40%', '7%'])); assert.ok(ok('bars', 'facts', ['€1,200', '€90'])); assert.ok(ok('bars', 'facts', ['3 km', '2.850 km']));
  for (const v of [['46', '1829'], ['12%', '3 km'], ['12%'], ['0%', '5%'], ['24/7', '12/7'], ['many', 'few']]) assert.ok(!ok('bars', 'facts', v), v.join());
  assert.ok(ok('giant', 'facts', ['46', '1829'])); assert.ok(!ok('giant', 'facts', ['a whole sentence, not a figure', '2'])); assert.ok(!ok('giant', 'facts', ['', '2']));
  assert.ok(ok('table', 'plans', ['€15', '€120'])); assert.ok(!ok('table', 'plans', ['€15'])); assert.ok(!ok('table', 'plans', ['JOD1,200,000', '€1']));
  assert.ok(!ok('stack', 'features', ['a', 'b'])); assert.ok(!ok('stack', 'features', many(7, String))); assert.ok(!ok('stack', 'list', ['a', 'b', 'c'], { len: 300 }));
  assert.ok(!ok('q-columns', 'quote', ['x'], { quote: 'Short.' }));
  assert.deepEqual([num('2.850 km').n, num('0.125 s').n, num('1,5 l').n, num('€1,200').unit, num('1,234.5')], [2850, 0.125, 1.5, '€|', null]);
});

test('bars are as long as their figures, and a figure or price is never broken up', () => {
  const facts = (v) => ({ hero: { title: 'Now' }, facts: v.map((value) => ({ value, label: 'x' })) });
  for (const seed of seeds) {
    const pc = build('bars', 'facts', facts(['12%', '40%', '80%']), seed).html; assert.match(pc, /<ul class="it c-bars[^"]*" style="[^"]*--k:100;/); assert.match(pc, /<li style="--v:80">/);
    const km = build('bars', 'facts', facts(['5 km', '20 km', '10 km']), seed).html; assert.match(km, /--k:20;/); assert.match(km, /\.c-bars>li \.t\{white-space:nowrap/);
    const big = build('giant', 'facts', facts(['2.850 km', '10', '1829']), seed).html; assert.match(big, /\.c-giant>li \.t\{white-space:nowrap/); assert.match(big, /<li style="--l:(?:8|4|2);--w:1">/);
    for (const id of ['ledger', 'stack', 'masonry']) { const css = build(id, 'list', content('list', 5), seed).html; assert.match(css, new RegExp(`\\.c-${id}>li>\\.m\\{[^}]*overflow-wrap:break-word`)); }
    for (const id of ['v-week', 'v-ticket']) assert.match(build(id, 'visit', content('visit', 7), seed).html, new RegExp(`\\.c-${id} \\.hrs :is\\(th,td\\)\\{[^}]*overflow-wrap:break-word`));
  }
});
