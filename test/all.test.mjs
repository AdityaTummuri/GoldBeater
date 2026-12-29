import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { call, TOOLS } from '../lib/tools.mjs';
import { check, RULES } from '../lib/check.mjs';
import { LOOKS, resolve, workLook, pickLook } from '../lib/looks.mjs';
import { contrast } from '../lib/color.mjs';
import { fromCsv, parseCsv } from '../lib/dashboard.mjs';
import { num } from '../lib/text.mjs';
import { SAMPLES, EXTRA, csv } from '../lib/samples.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-'));
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');

test('every look is readable, with any brand colour', () => {
  for (const look of Object.keys(LOOKS)) for (const color of ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#ff0044', '#00a86b', '#8899aa']) for (const l of [resolve({ look, color }), workLook(resolve({ look, color }))]) {
    const at = `${look} ${color}`;
    assert.ok(contrast(l.ink, l.bg) >= 4.5, `ink ${at} ${contrast(l.ink, l.bg)}`); assert.ok(contrast(l.mut, l.bg) >= 4.5, `quiet ${at}`); assert.ok(contrast(l.link, l.bg) >= 4.5, `link ${at}`);
    assert.ok(contrast(l.onField, l.field) >= 4.5, `button ${at} ${l.onField} on ${l.field}`); assert.ok(contrast(l.field, l.bg) >= 2.9, `lead ${at}`); assert.ok(contrast(l.heroInk, l.heroBg) >= 4.5, `hero ${at}`);
  }
});
test('every sample passes its own slop check', () => {
  for (const [look, s] of Object.entries(SAMPLES)) { const dir = tmp(); call('brand', { dir, ...s.brand, look }); for (const [kind, content] of [['site', s.site], ...Object.entries(EXTRA[look])]) { const r = call('make', { dir, kind, content }); assert.ok(+r.match(/Check (\d+)/)[1] >= 95, r); } }
});
test('every kind stays readable in any brand colour', () => {
  for (const look of Object.keys(LOOKS)) for (const color of ['#ffff00', '#0a0a0a', '#ffffff', '#7a1fa2', '#ff0044', '#00a86b', '#8899aa']) { const dir = tmp(); call('brand', { dir, name: 'Test', look, color }); for (const [kind, content] of [['site', SAMPLES[look].site], ['dashboard', { title: 'T', kpis: [{ label: 'a', value: '1', change: '+1%' }], series: { labels: ['a', 'b'], lines: [{ name: 'x', values: [1, 2] }, { name: 'y', values: [2, 1] }] } }], ...Object.entries(EXTRA[look])]) { call('make', { dir, kind, content }); const f = { site: 'index', doc: 'document' }[kind] || kind; const bad = check(read(dir, f + '.html'), 'html').found.filter((x) => x.sev === 1); assert.deepEqual(bad.map((x) => `${x.id} ${x.lines}`), [], `${look} ${color} ${kind}`); } }
});
test('forgives the mistakes small models make', () => {
  const dir = tmp();
  call('make', { dir, kind: 'website', content: '```json\n{"hero":{"title":"Bread by seven","text":"We bake at four.","cta":"See the loaves →"},"features":["not an object"],}\n```' });
  assert.match(read(dir, 'index.html'), /Bread by seven/); assert.doesNotMatch(read(dir, 'index.html').replace(/<script>[\s\S]*?<\/script>/g, ''), /→|undefined|\[object/);
  call('make', { dir, kind: 'landing-page', hero: { title: 'Fields beside kind' } }); assert.match(read(dir, 'index.html'), /Fields beside kind/);
  call('make', { dir, kind: 'site', content: { site: { hero: { title: 'Nested twice' } } } }); assert.match(read(dir, 'index.html'), /Nested twice/);
  call('make', { dir, kind: 'site', content: { title: 'Flat title', text: 'x' } }); assert.match(read(dir, 'index.html'), /Flat title/);
  assert.throws(() => call('make', { dir, kind: 'poster', content: {} }), /kind must be/); assert.throws(() => call('make', { dir, kind: 'dashboard', content: { csv: 'none.csv' } }), /Cannot find none.csv/);
});
test('nothing renders as undefined, null or object', () => {
  const dir = tmp(), junk = { hero: { title: 'T' }, product: { rows: [{}] }, facts: [{}], features: [{}], steps: [{}], list: { items: [{}] }, plans: [{}], quote: {}, faq: [{}], visit: {}, close: {} };
  for (const look of Object.keys(LOOKS)) { call('brand', { dir, name: 'N', look }); for (const [k, c] of [['site', junk], ['dashboard', { title: 'T', kpis: [{}], breakdown: { items: [{}] }, table: { rows: [[]] } }], ['doc', { title: 'T', sections: [{}], points: [{}], next: [{}] }], ['app', { rows: [[]] }], ['readme', { features: [{}] }], ['game', {}]]) { const f = call('make', { dir, kind: k, content: c }).match(/Made ([\w.]+)/)[1]; const body = read(dir, f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''); assert.doesNotMatch(body, /undefined|\bnull\b|\[object|NaN/, `${look} ${k}: ${body.match(/.{30}(undefined|null|\[object|NaN).{20}/)?.[0]}`); } }
});
test('content cannot inject markup', () => {
  const dir = tmp(), x = '"><script>alert(1)</script><img src=x onerror=alert(1)>', c = { hero: { title: x, text: x, cta: { label: x, url: 'javascript:alert(1)' } }, visit: { email: x, phone: x, address: x }, list: { items: [{ name: x, price: x }] } };
  call('make', { dir, kind: 'site', content: c, brand: { name: x } }); call('make', { dir, kind: 'app', content: { fields: [{ name: x }, { name: 'S', type: 'status', options: [x] }], rows: [[x, x]] } }); call('make', { dir, kind: 'dashboard', content: { title: x, series: { labels: [x, 'b'], lines: [{ name: x, values: [1, 2] }] } } }); call('make', { dir, kind: 'game', content: { words: [x] } });
  for (const f of ['index.html', 'app.html', 'dashboard.html', 'game.html']) { const t = read(dir, f); assert.doesNotMatch(t, /<script>alert|<img src=x|javascript:alert/, f); assert.equal((t.match(/<script/g) || []).length, (t.match(/<\/script>/g) || []).length, f); }
});
test('never overwrites work it did not make', () => {
  const dir = tmp(); fs.writeFileSync(path.join(dir, 'README.md'), 'mine'); const c = { tagline: 'a', intro: 'b' };
  assert.throws(() => call('make', { dir, kind: 'readme', content: c }), /not made by Goldbeater/); assert.equal(read(dir, 'README.md'), 'mine');
  call('make', { dir, kind: 'readme', content: c, overwrite: true }); assert.ok(fs.readdirSync(path.join(dir, '.goldbeater/backup')).length === 1);
  fs.appendFileSync(path.join(dir, 'README.md'), 'edit'); assert.throws(() => call('make', { dir, kind: 'readme', content: c }), /edited by hand/);
  const d2 = tmp(), foreign = '---\nname: Other\ncolors:\n  primary: "#aa2200"\n---\nTheirs'; fs.writeFileSync(path.join(d2, 'DESIGN.md'), foreign); call('make', { dir: d2, kind: 'site', content: { hero: { title: 'x' } } }); assert.equal(read(d2, 'DESIGN.md'), foreign); assert.match(read(d2, 'index.html'), /#aa2200/);
});
test('design files that are not ours survive, and ours are backed up', () => {
  for (const mine of ['# Our architecture\nmonths of notes', '---\ntitle: Spec\n---\nnotes']) {
    const dir = tmp(); fs.writeFileSync(path.join(dir, 'DESIGN.md'), mine); fs.writeFileSync(path.join(dir, 'design.tokens.json'), '{"mine":1}');
    call('make', { dir, kind: 'site', content: { hero: { title: 'Hi there' } } }); call('brand', { dir, name: 'X', look: 'press' });
    assert.equal(read(dir, 'DESIGN.md'), mine); assert.equal(read(dir, 'design.tokens.json'), '{"mine":1}'); assert.match(read(dir, 'index.html'), /Libre Franklin/);
  }
  const dir = tmp(); call('brand', { dir, name: 'X' }); fs.appendFileSync(path.join(dir, 'DESIGN.md'), 'my own note'); call('brand', { dir, name: 'X', look: 'press' });
  assert.ok(fs.readdirSync(path.join(dir, '.goldbeater/backup')).some((f) => read(dir, '.goldbeater/backup/' + f).includes('my own note')));
});
test('a refusal writes nothing, and backups keep every byte', () => {
  const dir = tmp(); fs.mkdirSync(path.join(dir, 'assets')); fs.writeFileSync(path.join(dir, 'assets/banner-light.svg'), 'mine');
  assert.throws(() => call('make', { dir, kind: 'readme', content: { tagline: 'a' } }), /Nothing was written/); assert.ok(!fs.existsSync(path.join(dir, 'README.md')));
  const d2 = tmp(), raw = Buffer.from([0x43, 0x61, 0x66, 0xe9]); fs.writeFileSync(path.join(d2, 'README.md'), raw); call('make', { dir: d2, kind: 'readme', content: { tagline: 'a' }, overwrite: true });
  const b = path.join(d2, '.goldbeater/backup'); assert.ok(fs.readFileSync(path.join(b, fs.readdirSync(b).find((f) => f.endsWith('README.md')))).equals(raw));
  const css = path.join(tmp(), 'a.css'); fs.writeFileSync(css, Buffer.concat([Buffer.from('a{height:100vh}/*'), raw, Buffer.from('*/')])); const was = fs.readFileSync(css);
  assert.throws(() => call('check', { path: css, fix: true }), /not UTF-8/); assert.ok(fs.readFileSync(css).equals(was));
});
test('reads numbers the way people write them', () => {
  for (const [s, n] of [['1.234,56', 1234.56], ['2.500,00', 2500], ['12,50', 12.5], ['1 234,56', 1234.56], ['EUR 100', 100], ['−50', -50], ['(50)', -50], ['$1,200.50', 1200.5], ['1,200', 1200], ['1.2M', 1.2e6], ['900k', 9e5], ['1e3', 1000], ['', 0], ['34%', 34]]) assert.equal(num(s), n, s);
  assert.equal(parseCsv('n,v\n6" pipe,100\na,200\nb,300\n4" pipe,400\n').length, 4);
});
test('one brand change restyles everything, and set edits one line', () => {
  const dir = tmp(); call('brand', { dir, name: 'A', what: 'wine bar' }); call('make', { dir, kind: 'site', content: { hero: { title: 'One' }, faq: [{ q: 'a', a: 'b' }, { q: 'c', a: 'd' }] } }); call('make', { dir, kind: 'game', content: {} });
  const r = call('brand', { dir, name: 'A', look: 'signal', color: '#00aa66' }); assert.match(r, /Restyled index.html, game.html/); assert.match(read(dir, 'index.html'), /#00aa66/);
  call('make', { dir, kind: 'site', set: { 'hero.title': 'Two', 'faq.0': null } }); const t = read(dir, 'index.html'); assert.match(t, /Two/); assert.doesNotMatch(t, /<summary>a</); assert.match(t, /<summary>c</);
  call('make', { dir, kind: 'site', set: { '__proto__.x': 1 } }); assert.equal({}.x, undefined);
  fs.writeFileSync(path.join(dir, 'DESIGN.md'), read(dir, 'DESIGN.md').replace('look: signal', 'look: press')); call('make', { dir, kind: 'all' }); assert.match(read(dir, 'index.html'), /Libre Franklin/);
});
test('spreadsheet sums are right', () => {
  const t = csv(), d = fromCsv({ csv: 'a.csv', unit: '$' }, t), rows = parseCsv(t), all = rows.reduce((s, r) => s + +r.revenue, 0), month = (m) => rows.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + +r.revenue, 0);
  assert.equal(d.series.lines[0].values.reduce((a, b) => a + b, 0), all); assert.equal(d.breakdown.items.reduce((a, b) => a + b.value, 0), all); assert.equal(d.series.lines[0].values.at(-1), month('2026-12')); assert.match(d.title, new RegExp(((month('2026-12') / month('2026-11') - 1) * 100).toFixed(1).replace('.', '\\.')));
  const part = fromCsv({ csv: 'p.csv' }, 'date,v\n2026-01-31,100\n2026-02-28,110\n2026-03-31,120\n2026-04-05,9\n'); assert.match(part.title, /rose 9.1% in Mar/); assert.match(part.note, /Apr 2026 is not finished/);
  assert.deepEqual(parseCsv('a;b\n"x;1";"he said ""hi"""\n'), [{ a: 'x;1', b: 'he said "hi"' }]);
  assert.throws(() => fromCsv({ csv: 'x', value: 'nope' }, 'date,v\n2026-01-01,1\n'), /No column "nope"/);
});
test('the checker finds slop, fixes what is safe and leaves good pages alone', () => {
  const bad = '<!DOCTYPE html><html><head><style>body{font-family:Inter}.h{background:linear-gradient(135deg,#667eea,#764ba2);height:100vh}h1{-webkit-background-clip:text}a{outline:none;transition:all .3s}.e{text-transform:uppercase;letter-spacing:.2em}.q{color:#999;background:#fff}@keyframes x{}</style></head><body><p class="e">Our story</p><h1>Unlock your <span class="g">potential</span></h1><p>🚀 Seamless. Not just fast, but smart. "Great" says Sarah Chen.</p><button>Get started →</button><img src=""></body></html>';
  const a = check(bad, 'html'), ids = a.found.map((f) => f.id); assert.ok(a.score < 20, String(a.score));
  for (const id of ['purple-gradient', 'gradient-text', 'default-font', 'caps-label', 'emoji-icon', 'accent-word', 'buzzword', 'not-just', 'fake-person', 'low-contrast', 'no-focus', 'no-alt', 'no-viewport', 'motion-guard', 'transition-all', 'full-height', 'arrow-button']) assert.ok(ids.includes(id), 'missed ' + id);
  const f = check(bad, 'html', { fix: true }); assert.ok(f.score > a.score); assert.doesNotMatch(f.text, /🚀|100vh|→/); assert.equal(check(f.text, 'html', { fix: true }).text, f.text, 'fixing twice changes nothing');
  assert.ok(!check(bad, 'html', { allow: ['purple-gradient'] }).found.some((x) => x.id === 'purple-gradient'), 'the brief wins');
  assert.equal(check('# Tool\n\nReads a file and prints its size.\n\n## Install\n\n```sh\nnpm i 🚀\n```\n', 'md').score, 100, 'code blocks are left alone');
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
});
test('invented claims and quotes are always raised, never scored', () => {
  const h = '<html lang="en"><head><meta name="viewport" content="x"></head><body><h1>Plan the week</h1><p>Trusted by 40,000+ teams. 10x faster. 99.9% uptime.</p><blockquote>Lovely.</blockquote></body></html>', r = check(h, 'html');
  assert.deepEqual(r.found.map((f) => f.id).sort(), ['claim', 'testimonial']); assert.equal(r.score, 100);
  const dir = tmp(), t = call('make', { dir, kind: 'site', content: { hero: { title: 'Plan the week', text: 'Used by 40,000+ teams.', cta: 'Plan a week' }, features: [{ title: 'a', text: 'b' }] } }); assert.match(t, /Confirm with the user/); assert.doesNotMatch(t, /Improve/);
  assert.equal(check('<div class="card">a</div><figure class="card">b</figure><figure class="card">c</figure>', 'html').found.some((f) => f.id === 'nested-cards'), false);
});
test('a brand with no look named gets a design of its own, and is told how to get another', () => { for (const what of ['a violin maker', 'a wine bar']) { const r = call('brand', { dir: tmp(), name: 'X', what }); assert.match(r, /its own design \(no\. \d+\)/); assert.match(r, /look "new"/); assert.doesNotMatch(r, /only a default/); } });
test('picks a fitting look', () => { for (const [w, l] of [['a wine bar', 'oxblood'], ['invoice software', 'alloy'], ['kayak travel', 'lagoon'], ['cycling event', 'signal'], ['skincare clinic', 'porcelain'], ['open source library', 'press']]) assert.equal(pickLook(w), l, w); });
test('MCP server speaks the protocol', async () => {
  const p = spawn('node', [new URL('../server.mjs', import.meta.url).pathname]); let out = ''; p.stdout.on('data', (d) => (out += d)); const dir = tmp();
  for (const m of [{ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'notifications/initialized' }, { id: 2, method: 'tools/list' }, { id: 3, method: 'tools/call', params: { name: 'make', arguments: { dir, kind: 'site', content: { hero: { title: 'Hi' } } } } }, { id: 4, method: 'tools/call', params: { name: 'make', arguments: { dir, kind: 'x' } } }, { id: 5, method: 'nope' }, { id: 6, method: 'ping', params: null }]) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
  p.stdin.write('not json\n'); const end = Date.now() + 30000; while (out.split('\n').length < 8 && Date.now() < end) await new Promise((r) => setTimeout(r, 20)); await new Promise((r) => setTimeout(r, 50)); p.kill(); const m = out.trim().split('\n').map((l) => JSON.parse(l)), by = (i) => m.find((x) => x.id === i);
  assert.equal(by(1).result.protocolVersion, '2025-06-18'); assert.equal(by(2).result.tools.length, 4); assert.match(by(3).result.content[0].text, /Made index.html/); assert.equal(by(4).result.isError, true); assert.equal(by(5).error.code, -32601); assert.equal(m.length, 7); assert.deepEqual(by(6).result, {});
  assert.ok(JSON.stringify(TOOLS).length / 4 < 900, 'tool list stays small');
});
