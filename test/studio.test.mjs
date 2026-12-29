import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-studio-')), src = (f) => fs.readFileSync(path.join(root, 'studio', f), 'utf8');
execFileSync(process.execPath, [path.join(root, 'studio/build.mjs'), dir]);
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const load = (f) => import(pathToFileURL(path.join(dir, f))), C = await load('core.js'), { LOOKS } = await load('lib/looks.js'), lib = await load('lib/samples.js'), { SAMPLES } = lib, { fromCsv } = await load('lib/dashboard.js'), { shape } = await load('lib/shape.js'), { clean } = await load('lib/text.js'), { check } = await load('lib/check.js');
const GOOD = { name: 'Lantern', what: 'late-night ramen counter', look: 'oxblood', headline: 'Ramen until the last train', text: 'Twelve stools.', cta: 'See the bowls', features: { title: 'The counter', items: [{ title: 'Broth', text: 'From noon.' }, { title: 'Stools', text: 'Twelve.' }] }, close: 'The light is on', readme: { tagline: 'A counter' }, app: { title: 'Prep', item: 'job', fields: [{ name: 'Job' }, { name: 'State', type: 'status', options: ['To do', 'Done'] }], rows: [['Bones', 'Done']] }, doc: { title: 'How to eat ramen', sections: [{ title: 'First', text: 'Taste.' }] }, words: ['Shoyu', 'Egg'], data: { label: 'bowls', unit: '', group: 'bowl', names: ['Shoyu', 'Miso'], level: 1 } };
const fail = (t) => assert.throws(() => C.read(t), (e) => e.code === 'invalid_json');

test('the built studio has every module it imports, and none that needs Node', async () => {
  const seen = new Set(), walk = (f) => {
    if (seen.has(f)) return; seen.add(f); assert.ok(fs.existsSync(path.join(dir, f)), `${f} is missing from the build`);
    const t = fs.readFileSync(path.join(dir, f), 'utf8'); for (const [, m] of t.matchAll(/^import\s[^;]*?from '([^']+)'/gm)) { assert.match(m, /^\.\.?\/.*\.js$/, `${f} imports ${m}, which a browser cannot load`); walk(path.posix.join(path.posix.dirname(f), m)); }
    // page.js reads its letters from disk in Node and fetches them everywhere else.
    for (const m of t.matchAll(/import\('([^']+)'\)/g)) assert.ok(m[1] === 'node:fs' && f === 'lib/page.js' && t.includes("protocol === 'file:'"), `${f} loads ${m[1]}`);
    assert.doesNotMatch(t.replace(/import\('node:fs'\)/, ''), /\bprocess\.|\brequire\(|\bBuffer\b/, `${f} uses something only Node has`);
  };
  walk('studio.js'); assert.ok(seen.has('core.js') && seen.has('lib/shape.js')); assert.ok(src('index.html').includes("import('./studio.js')"));
  for (const f of fs.readdirSync(path.join(dir, 'lib')).filter((x) => x.endsWith('.js'))) await load('lib/' + f);
});

test('every look has a sample brand and sample numbers in the studio', () => {
  const { DATA, csv } = lib;
  for (const k of Object.keys(LOOKS)) {
    assert.ok(SAMPLES[k], `${k} has no sample brand`); assert.ok(C.PROMPT('x').includes(`${k} (`)); assert.ok(C.FIGURES[k]?.names.length > 1, `${k} has no figures`);
    // An untouched sample adds up that brand's own spreadsheet; one changed word moves it to made-up numbers.
    const s = { brand: { ...SAMPLES[k].brand, look: k }, site: SAMPLES[k].site, data: C.FIGURES[k] }, sum = csv(k).trim().split('\n').slice(1).reduce((n, r) => n + +r.split(',')[csv(k).split('\n')[0].split(',').indexOf(DATA[k].use.value)], 0);
    const own = JSON.stringify(C.numbers(C.normal(s))), other = JSON.stringify(C.numbers(C.normal({ ...s, data: { ...C.FIGURES[k], names: ['One', 'Two'] } })));
    assert.equal(own, JSON.stringify({ ...fromCsv(clean(shape('dashboard', DATA[k].use).content), csv(k)), source: 'Sample numbers, made up for this preview', caveat: undefined }), k); assert.ok(sum > 0); assert.ok(other.includes('One') && other !== own, k);
  }
});

test('every look renders all six outputs', () => {
  for (const [look, s] of Object.entries(SAMPLES)) for (const color of [undefined, '#ffff00', '#000000']) {
    const S = C.normal({ brand: { ...s.brand, look, color }, site: s.site, readme: s.readme }), f = C.build(S);
    assert.deepEqual(Object.keys(f).sort(), ['README.md', 'app.html', 'assets/banner-dark.svg', 'assets/banner-light.svg', 'dashboard.html', 'document.html', 'game.html', 'index.html']);
    for (const [n, t] of Object.entries(f)) assert.ok(t.length > 200 && !/\bundefined\b|\[object Object\]|\bNaN\b/.test(t.replace(/<script[\s\S]*?<\/script>/g, '')), `${look} ${n}`);
    assert.ok(check(f['index.html'], 'html').score >= 80); assert.match(C.brandFiles(S)['DESIGN.md'], new RegExp(s.brand.name));
  }
});

test('words are put in shape before they are rendered, as make does', () => {
  const { S } = C.adopt(JSON.stringify({ ...GOOD, features: { 'Broth from noon': 'Bones go in early.' }, list: ['Shoyu', 'Miso'], app: { title: 'Prep', rows: [{ Job: 'Bones', State: 'Done' }] }, words: 'Shoyu, Egg', readme: { features: { Broth: 'Daily' } } })), f = C.build(S);
  assert.match(f['index.html'], /Broth from noon/); assert.match(f['index.html'], /Miso/); assert.match(f['app.html'], /Bones/); assert.match(f['README.md'], /\*\*Broth:\*\* Daily/);
});

test('reads an answer in a code fence, with talk around it, and with small mistakes', () => {
  const t = JSON.stringify(GOOD, null, 1);
  for (const x of [t, '```json\n' + t + '\n```', `Sure {here} it is:\n${t}\nHope {that} helps!`, t.replace(/\n\s*\]/g, ',]').replace(/\n\}$/, ',}'), t.replace('Twelve stools.', 'Twelve\n"good" stools.\\q')]) { const { S, lacks, cut } = C.adopt(x); assert.equal(S.brand.name, 'Lantern'); assert.equal(S.brand.look, 'oxblood'); assert.deepEqual(lacks, []); assert.equal(cut, false); assert.equal(S.game.words[1], 'Egg'); }
  assert.match(C.adopt(t.replace('Twelve stools.', 'Twelve\n"good" stools.')).S.site.hero.text, /^Twelve\n"good" stools\.$/);
  for (const x of ['', 'I cannot do that.', '{}', '{"a":1}', '[1,2]', '{"name": oops', '{'.repeat(5000), undefined]) fail(x);
});

test('an answer cut off anywhere is either usable or refused, never half read', () => {
  const t = JSON.stringify(GOOD); let used = 0;
  for (let i = 0; i < t.length; i += 3) { let a; try { a = C.adopt(t.slice(0, i)); } catch (e) { assert.equal(e.code, 'invalid_json'); continue; } used++; assert.equal(a.cut, true); if (i % 60 === 0) assert.match(C.build(a.S, null, ['site', 'app'])['index.html'], /Lantern/); }
  assert.ok(used > t.length / 4); const half = C.adopt(t.slice(0, t.indexOf('"doc"'))); assert.deepEqual(half.lacks, ['doc', 'game', 'dashboard']); assert.equal(half.S.app.title, 'Prep');
});

test('missing parts are filled from the rest and named', () => {
  const { S, lacks } = C.adopt('{"name":"Half","what":"small bakery","headline":"Bread at six","list":{"items":[{"name":"Rye"},{"name":"Bun"}]}}');
  assert.deepEqual(lacks, ['site', 'readme', 'app', 'doc', 'game', 'dashboard']); assert.equal(S.app.rows[0][0], 'Rye'); assert.deepEqual(S.game.words, ['Rye', 'Bun']); assert.equal(S.doc.title, 'Small bakery'); assert.doesNotMatch(JSON.stringify(S), /Harbour|invoice|\$1/i);
});

test('very long answers are shortened, quickly', () => {
  const t = JSON.stringify({ ...GOOD, name: 'Long '.repeat(500), headline: 'word '.repeat(9000), text: 'lorem '.repeat(90000), features: { title: 'F', items: Array(3000).fill({ title: 't'.repeat(900), text: 'y '.repeat(200) }) } }), at = performance.now(), a = C.adopt(t);
  assert.ok(a.long && a.S.brand.name.length <= 40 && a.S.site.hero.title.length <= 161 && a.S.site.features.items.length === 40); assert.ok(C.build(a.S)['index.html'].length < 2e5); assert.ok(performance.now() - at < 4000);
});

test('saved work can hold anything without breaking the page', () => {
  for (const s of [{}, { brand: null, site: 4 }, { brand: { name: { a: 1 }, look: 'constructor', color: 'red;}', art: 'x' }, site: [], app: { fields: 9 }, data: { names: {}, level: 1e99 } }, JSON.parse('{"brand":{"name":"x","look":"__proto__"},"site":{"hero":{"title":{"b":1}},"__proto__":{"polluted":1}}}')]) { const S = C.normal(s); assert.ok(Object.hasOwn(LOOKS, S.brand.look)); assert.equal(S.brand.color, undefined); assert.equal(Object.keys(C.build(S)).length, 8); }
  assert.equal({}.polluted, undefined); assert.equal(C.isLook('constructor'), false);
});

test('hostile words stay words in every output', () => {
  const X = '<img src=x onerror=alert(1)>', Y = '</script><script>alert(1)</script>', J = 'javascript:alert(1)';
  const { S } = C.adopt(JSON.stringify({ name: X, what: Y, look: 'press', headline: X, text: Y, cta: { label: 'Go', url: J }, features: [{ title: X, text: Y }], readme: { intro: `[x](${J}) ${Y} \`${X}\``, install: Y, features: [{ title: X, text: X }], commands: [[X, Y]] }, app: { title: X, fields: [{ name: X }, { name: Y }], rows: [[X, Y]] }, doc: { title: X, summary: Y, sections: [{ title: X, text: Y, code: Y }] }, words: [X, Y], data: { label: X, group: Y, names: [X, '",\n"'] } })), f = C.build(S), all = { ...f, readme: C.readmePage(f) }; delete all['README.md'];
  for (const [n, t] of Object.entries(all)) { assert.doesNotMatch(t, /<img src=x|<script>alert|href="\s*javascript/i, n); }
});

test('the README preview shows what the file says', () => {
  const s = SAMPLES.alloy, f = C.build(C.normal({ brand: s.brand, site: s.site, readme: { ...s.readme, intro: 'Reads `a|b` and **bold**. See [docs](https://example.com/a?b=1&c=2).\n\n- one\n- two' } })), h = C.readmePage(f);
  for (const x of ['<h1>Tally</h1>', '<h2>Install</h2>', 'npm install -g tally-cli</code></pre>', '<code>a|b</code>', '<strong>bold</strong>', 'href="https://example.com/a?b=1&amp;c=2"', '<li>one</li><li>two</li>', '<th>Command</th>', '<td><code>tally new</code></td>', 'data:image/svg+xml']) assert.ok(h.includes(x), x);
  assert.doesNotMatch(h, /```|\*\*|\uE000|\|---/);
});

test('a newer question ends the older one, and a late answer is ignored', () => {
  const t = C.turnstile(), a = t.open(); assert.ok(t.busy && a.live()); const b = t.open();
  assert.ok(a.signal.aborted && !a.live() && b.live()); a.end(); assert.ok(b.live() && t.busy, 'the older one cannot end the newer'); t.stop(); assert.ok(b.signal.aborted && !b.live() && !t.busy);
  const c = t.open(); c.end(); assert.ok(!t.busy && !c.live() && !c.signal.aborted);
});

test('every way Claude can fail has its own plain sentence', () => {
  for (const c of ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed']) { const w = C.why({ code: c }); assert.ok(w.off && /samples/.test(w.say), c); }
  for (const c of ['rate_limited', 'refused', 'invalid_json', 'upstream_error', 'session_expired', 'empty_completion', 'cancelled', 'prompt_too_large']) assert.equal(C.why({ code: c }).off, false, c);
  for (const e of [undefined, new TypeError('x'), { code: 'toString' }]) assert.equal(C.why(e).say, C.why({ code: 'upstream_error' }).say);
});

test('progress follows a half-written answer', () => {
  const t = JSON.stringify(GOOD); assert.deepEqual(C.progress('').begun, []); const p = C.progress(t.slice(0, t.indexOf('"doc"'))); assert.equal(p.name, 'Lantern'); assert.equal(p.look, 'oxblood'); assert.deepEqual(p.begun, ['site', 'readme', 'app']); assert.deepEqual(C.progress(t).begun, C.ORDER);
});

test('every word can be found, changed, added and removed by hand', () => {
  const site = C.normal({ brand: SAMPLES.signal.brand, site: SAMPLES.signal.site }).site, T = C.editable(site, 'site'), all = (n) => [...n.fields, ...n.parts.flatMap(all)], strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
  assert.deepEqual(all(T).map((f) => String(f.value)).sort(), strings(site).sort(), 'nothing is left out');
  for (const f of all(T)) assert.equal(f.path.reduce((o, k) => o[k], C.put(site, f.path, 'Changed')), 'Changed');
  const at = T.parts.find((p) => p.path[0] === 'features'); assert.deepEqual(at.at, ['features', 'items']); const more = C.grow(site, at.at); assert.deepEqual(more.features.items.at(-1), { title: '', text: '' }); assert.equal(C.drop(more, ['features', 'items', 0]).features.items.length, 3); assert.equal(site.features.items.length, 3);
  assert.deepEqual(C.put({ words: ['a'] }, ['words'], ' b \n\nc').words, ['b', 'c']); assert.equal(C.put({ v: 4 }, ['v'], '12').v, 12); assert.equal(C.put({ v: 4 }, ['v'], 'x').v, 'x');
  C.put({}, ['__proto__', 'polluted'], 1); C.put({ a: {} }, ['a', 'constructor', 'x'], 1); assert.equal({}.polluted, undefined); assert.equal(Object.x, undefined);
});

test('a spreadsheet is read, or refused with a reason', () => {
  const b = (s, enc) => (enc ? Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(s, 'utf16le')]) : Buffer.from(s)), S = C.normal({ brand: SAMPLES.alloy.brand, site: SAMPLES.alloy.site }), csv = 'date,area,sales\n2026-01-03,Nörd,100\n2026-02-03,Süd,250\n';
  for (const x of [b(csv), b(csv, true)]) { const o = C.sheet('my.csv', x); assert.deepEqual(o.cols, ['date', 'area', 'sales']); assert.match(C.build(S, o, ['dashboard'])['dashboard.html'], /Süd[\s\S]*my\.csv/); }
  assert.throws(() => C.sheet('a.xlsx', b('PK')), /CSV/); assert.throws(() => C.sheet('a.csv', b('')), /No table/); assert.throws(() => C.sheet('a.csv', b('hello')), /No table/); assert.throws(() => C.sheet('a.csv', { byteLength: 3e7 }), /20 MB/);
  const two = C.sheet('two.csv', b('day,north,south\n2026-01-03,5,6\n2026-02-03,7,9\n')); assert.throws(() => C.numbers(S, two), /Several columns/); two.value = 'south'; assert.match(JSON.stringify(C.numbers(S, two)), /15/);
  for (const d of [{ label: 'date', group: 'date' }, { label: 'x', group: 'x' }, { names: ['Total', 'All', 'Sum', 'Total'] }]) assert.ok(C.numbers({ ...S, data: d }).kpis.length, JSON.stringify(d));
});

test('the zip holds every file, whole', async () => {
  const o = { 'a.txt': 'hello', 'dir/ü.md': 'Grüße' }, z = Buffer.from(await C.zip(o).arrayBuffer()), end = z.length - 22; assert.equal(z.readUInt32LE(end), 0x06054b50); assert.equal(z.readUInt16LE(end + 10), 2); let p = z.readUInt32LE(end + 16); const got = {};
  for (let i = 0; i < 2; i++) { assert.equal(z.readUInt32LE(p), 0x02014b50); const n = z.readUInt16LE(p + 28), size = z.readUInt32LE(p + 24), at = z.readUInt32LE(p + 42), name = z.subarray(p + 46, p + 46 + n).toString(); got[name] = z.subarray(at + 30 + n, at + 30 + n + size).toString(); if (name === 'a.txt') assert.equal(z.readUInt32LE(p + 16), 0x3610a686); p += 46 + n; }
  assert.deepEqual(got, o);
});

test('previews are shut in: no shared origin, no network, and only the files the pages load', () => {
  const page = src('studio.js'), frame = src('frame.html'); assert.match(page, /setAttribute\('sandbox'/); assert.doesNotMatch(page, /allow-same-origin|allow-top-navigation|allow-popups/); assert.match(frame, /self\.origin === 'null'/); assert.equal((page.match(/'iframe'/g) || []).length >= 1, true);
  assert.deepEqual([...page.matchAll(/innerHTML = (\S+)/g)].map((m) => m[1].slice(0, 6)), ['L.map('], 'only the look picker, made of our own data, is set as HTML');
  const csp = Object.fromEntries(/Content-Security-Policy" content="([^"]+)"/.exec(frame)[1].split(';').map((d) => { const [k, ...v] = d.trim().split(/\s+/); return [k, v]; })); assert.deepEqual(csp['default-src'], ["'none'"]); assert.equal(csp['connect-src'], undefined);
  const S = C.normal({ brand: SAMPLES.signal.brand, site: SAMPLES.signal.site }); for (const look of Object.keys(LOOKS)) for (const [n, t] of Object.entries(C.build({ ...S, brand: { ...S.brand, look } }))) {
    for (const [, u] of t.matchAll(/<script[^>]* src="([^"]+)"/g)) assert.ok(csp['script-src'].some((x) => u.startsWith(x)), `${n} loads ${u}, which frame.html does not allow`);
    for (const [u] of t.matchAll(/https:\/\/[^"'\s]+\/three@[^"'\s]+/g)) assert.ok(csp['script-src'].some((x) => u.startsWith(x)), `${n} loads ${u}`);
    for (const [, u] of t.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) assert.ok(csp['style-src'].some((x) => u.startsWith(x)) && csp['font-src'].some((x) => u.startsWith(x)), `${n} loads ${u}`);
  }
});

test('without Claude the page says so and offers what still works', () => {
  const h = src('index.html'), j = src('studio.js'); assert.match(h, /Writing a new brand needs Claude/); assert.match(j, /not open inside Claude/); assert.match(h, /file on disk/);
  for (const id of [...j.matchAll(/\$\('([a-z]\w*)'\)/g)].map((m) => m[1])) assert.ok(h.includes(`id="${id}"`), `studio.js uses #${id}, which the page does not have`);
});
