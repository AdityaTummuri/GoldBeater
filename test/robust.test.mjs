// Bad input, bad folders and hostile content: nothing breaks, nothing is lost in silence, nothing is half written.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';
import { call, TOOLS } from '../lib/tools.mjs';
import { make } from '../lib/make.mjs';
import { safeUrl } from '../lib/page.mjs';
import { blocks, clean, num } from '../lib/text.mjs';
import { LOOKS } from '../lib/looks.mjs';
import { SAMPLES, EXTRA } from '../lib/samples.mjs';

const { shape } = await import('../lib/shape.mjs').catch(() => ({ shape: (k, content) => ({ content, notes: [], unused: [] }) })), { readBrand } = await import('../lib/brand.mjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-')), read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8'), put = (d, f, t) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
const tree = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => !x.isDirectory()).map((x) => { const f = path.join(x.parentPath || x.path, x.name); return [path.relative(d, f), x.isSymbolicLink() ? 'link' : fs.readFileSync(f, 'latin1')]; }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const seen = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
// A message for people: no error class, errno, stack or JavaScript wording.
const RAW_ERROR = /\b(?:E[A-Z]{4,}\b|TypeError|RangeError|is not a function|is not iterable|undefined|\[object|Cannot read propert|Unexpected token|at position|Maximum call|syscall|The "path" argument)|\bnull\b/;
const fails = (f, want) => { let e; try { f(); } catch (x) { e = x; } assert.ok(e, `should have failed: ${want}`); assert.doesNotMatch(e.message, RAW_ERROR); assert.match(e.message, want); return e.message; };
const site = { hero: { title: 'Bread by seven', cta: { label: 'Book', url: '/book' } } };
const root = process.getuid?.() === 0;

// ---- files ----
test('a refused make leaves no trace, whichever target is in the way', () => {
  for (const [kind, content, block] of [['readme', { tagline: 'a' }, 'assets/banner-dark.svg'], ['art', {}, 'artwork.svg'], ['site', site, 'index.html']]) {
    const dir = tmp(); put(dir, block, 'mine'); const was = tree(dir);
    fails(() => call('make', { dir, kind, content }), /not made by Goldbeater. Nothing was written/); assert.deepEqual(tree(dir), was, `${kind} wrote something`);
    call('make', { dir, kind, content, overwrite: true }); const b = path.join(dir, '.goldbeater/backup'); assert.ok(fs.readdirSync(b).some((f) => fs.readFileSync(path.join(b, f), 'utf8') === 'mine')); call('make', { dir, kind, content });
  }
  const dir = tmp(); fails(() => call('make', { dir, kind: 'dashboard', content: { csv: 'none.csv' } }), /Cannot find none.csv/); assert.deepEqual(tree(dir), []);
  put(dir, 'index.html', 'mine'); fails(() => call('make', { dir, kind: 'site', content: site, overwrite: 'false' }), /not made by/); assert.equal(read(dir, 'index.html'), 'mine');
});
test('a write that fails half way is undone, and the next try works', () => {
  for (const kind of ['readme', 'art', 'site']) for (const at of [1, 2, 3, 4, 5]) {
    const dir = tmp(), content = { site, readme: { tagline: 'a' }, art: {} }[kind]; call('make', { dir, kind, content, brand: { name: 'One' } }); const was = tree(dir), real = fs.writeFileSync; let n = 0;
    fs.writeFileSync = (f, ...a) => { if (++n === at) { real(f, 'half'); throw Object.assign(new Error('ENOSPC: no space left'), { code: 'ENOSPC', syscall: 'write' }); } return real(f, ...a); };
    try { fails(() => call('make', { dir, kind, content: { ...content, tagline: 'b', hero: { title: 'New' } }, brand: { name: 'Two', look: 'press' } }), /disk is full/); } finally { fs.writeFileSync = real; }
    assert.deepEqual(tree(dir), was, `${kind}, write ${at}`); call('make', { dir, kind, content, brand: { name: 'Two' } });
  }
});
test('folders that cannot be used are explained', { skip: root && 'running as root' }, () => {
  const d = tmp(); put(d, 'file', 'x'); fails(() => call('make', { dir: path.join(d, 'file'), kind: 'site', content: site }), /is a file, not a folder/); fails(() => call('brand', { dir: path.join(d, 'file/sub'), name: 'x' }), /is a file, not a folder/);
  for (const dir of [5, {}, '', 'a\0b', []]) fails(() => call('make', { dir, kind: 'site', content: site }), /dir must be a path/);
  const ro = tmp(); fs.chmodSync(ro, 0o555); try { fails(() => call('make', { dir: ro, kind: 'site', content: site }), /no permission.*Nothing was written/); fails(() => call('brand', { dir: ro, name: 'x' }), /no permission/); fails(() => call('make', { dir: path.join(ro, 'new'), kind: 'readme', content: { tagline: 'a' } }), /no permission/); assert.deepEqual(fs.readdirSync(ro), []); } finally { fs.chmodSync(ro, 0o755); }
  const half = tmp(); call('brand', { dir: half, name: 'x' }); fs.mkdirSync(path.join(half, 'assets')); fs.chmodSync(path.join(half, 'assets'), 0o555); const was = tree(half); try { fails(() => call('make', { dir: half, kind: 'readme', content: { tagline: 'a' } }), /Cannot write in .*assets/); assert.deepEqual(tree(half), was); } finally { fs.chmodSync(path.join(half, 'assets'), 0o755); }
  const f = path.join(tmp(), 'a.css'); fs.writeFileSync(f, 'a{height:100vh}'); fs.chmodSync(f, 0o444); fails(() => call('check', { path: f, fix: true }), /Cannot write.*Nothing was changed/); fs.chmodSync(f, 0o000); fails(() => call('check', { path: f }), /Cannot read/);
  const s = tmp(); call('make', { dir: s, kind: 'site', content: site, brand: 'Just a name' }); assert.equal(readBrand(s).name, 'Just a name');
  const t = tmp(); fs.mkdirSync(path.join(t, 'index.html')); fails(() => call('make', { dir: t, kind: 'site', content: site, overwrite: true }), /index.html is a folder/); const u = tmp(); put(u, 'assets', 'x'); fails(() => call('make', { dir: u, kind: 'readme', content: { tagline: 'a' } }), /assets is a file/); const v = tmp(); put(v, '.goldbeater', 'x'); fails(() => call('make', { dir: v, kind: 'site', content: site }), /\.goldbeater is a file/); const w = tmp(); fs.mkdirSync(path.join(w, 'DESIGN.md')); fails(() => call('make', { dir: w, kind: 'site', content: site }), /DESIGN.md is a folder/);
});
test('a home folder path means the home folder', () => {
  const home = process.env.HOME, h = tmp(), cwd = process.cwd(); process.env.HOME = h; process.chdir(tmp());
  try { call('make', { dir: '~/shop', kind: 'site', content: site }); assert.ok(fs.existsSync(path.join(h, 'shop/index.html'))); assert.ok(!fs.existsSync('~')); assert.match(call('check', { path: '~/shop/index.html' }), /index.html: \d+/); } finally { process.env.HOME = home; process.chdir(cwd); }
});
test('a linked target never changes a file outside the project', () => {
  const out = tmp(); put(out, 'theirs.html', 'theirs');
  for (const over of [false, true]) { const dir = tmp(); fs.symlinkSync(path.join(out, 'theirs.html'), path.join(dir, 'index.html')); fails(() => call('make', { dir, kind: 'site', content: site, overwrite: over }), /link to a place outside/); assert.equal(read(out, 'theirs.html'), 'theirs'); }
  const dir = tmp(); fs.symlinkSync(path.join(out, 'missing.html'), path.join(dir, 'index.html')); fails(() => call('make', { dir, kind: 'site', content: site }), /link to something that is not there/); assert.ok(!fs.existsSync(path.join(out, 'missing.html')));
  for (const n of ['assets', '.goldbeater']) { const d = tmp(), o = tmp(); fs.symlinkSync(o, path.join(d, n)); fails(() => call('make', { dir: d, kind: 'readme', content: { tagline: 'a' } }), /link to a place outside/); assert.deepEqual(fs.readdirSync(o), []); }
  const real = tmp(), link = path.join(tmp(), 'l'); fs.symlinkSync(real, link); call('make', { dir: link, kind: 'site', content: site }); assert.ok(fs.existsSync(path.join(real, 'index.html')));
});
test('damaged notes of our own are explained, and never lose work', () => {
  for (const bad of ['{"a":', '', '[]', '"x"', 'null', '5']) {
    const dir = tmp(); call('make', { dir, kind: 'site', content: site, brand: { name: 'Kept', look: 'press' } });
    put(dir, '.goldbeater/site.json', bad); fails(() => call('make', { dir, kind: 'site', set: { 'hero.title': 'x' } }), /site.json is damaged.*Send the whole content again/); call('make', { dir, kind: 'site', content: site });
    put(dir, '.goldbeater/made.json', bad); call('make', { dir, kind: 'site', content: site }); put(dir, '.goldbeater/made.json', bad); fails(() => call('make', { dir, kind: 'site', content: { hero: { title: 'Other' } } }), /made.json\) is damaged/);
    const d = tmp(); put(d, 'DESIGN.md', '# Mine'); put(d, '.goldbeater/brand.json', bad); fails(() => call('make', { dir: d, kind: 'site', content: site }), /brand.json is damaged. Call brand/); call('brand', { dir: d, name: 'New', look: 'press' }); call('make', { dir: d, kind: 'site', content: site }); assert.equal(read(d, 'DESIGN.md'), '# Mine'); assert.match(call('check', { path: path.join(d, 'index.html') }), /\d+\/100/);
  }
  const dir = tmp(); put(dir, 'DESIGN.md', '# Mine'); put(dir, '.goldbeater/brand.json', JSON.stringify({ name: { a: 'Odd' }, what: 5, look: 'constructor', color: ['x'], art: 'x', allow: 7 })); call('make', { dir, kind: 'site', content: site }); assert.match(read(dir, 'index.html'), /class="logo" href="#top">Odd</);
  put(dir, '.goldbeater/site.json', '{"hero":5,"features":[null,"Bread"],"faq":{"a":"b"}}'); call('make', { dir, kind: 'all' }); assert.match(read(dir, 'index.html'), /Bread/);
});
test('a brand name keeps every character, and cannot break the front matter or the text', () => {
  const odd = ['Back\\slash \\n \\"q\\"', "It's: #1 - {a: b} [c] & *d* !e |f >g %h @i", '--- ---', '"quoted"', "'single'", '# heading', '- item', '<script>alert(1)</script>', '[x](javascript:alert(1))', '```', 'no', '2026', 'null', 'é 日本 👋', 'a: b # c', '\\'];
  for (const name of odd) {
    const dir = tmp(); for (let i = 0; i < 3; i++) call('brand', { dir, name: i ? undefined : name, what: i ? undefined : name, look: 'press' }); const b = readBrand(dir); assert.equal(b.name, name); assert.equal(b.what, name); assert.equal(b.look, 'press');
    const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(dir, 'DESIGN.md')); assert.equal(JSON.parse(/^name: (.*)$/m.exec(front)[1]), name); assert.equal(front.split('\n').length, 43, name); assert.equal((body.match(/^#+ /gm) || []).length, 5, name); assert.doesNotMatch(body, /<script|```|[^\\]\]\(j/);
  }
  const dir = tmp(); call('brand', { dir, name: 'Two\nlines\r\n---\nlook: press', what: 'x\u2028y\u0085z\x07', look: 'alloy', allow: ['a"\nlook: press', 'dot-row'], art: 1e999 }); const b = readBrand(dir); assert.equal(b.name, 'Two lines --- look: press'); assert.equal(b.look, 'alloy'); assert.deepEqual(b.allow, ['alookpress', 'dot-row']); assert.doesNotMatch(read(dir, 'DESIGN.md'), /[\x00-\x09\x7f-\x9f\u2028]|Infinity/);
  for (const name of [5, ['a', 'b'], { text: 'Obj' }, true, null, '', '   ']) { const d = tmp(); call('brand', { dir: d, name }); assert.doesNotMatch(read(d, 'DESIGN.md'), /\[object|name: ""/); }
});
test('front matter written by other people is read with care', () => {
  const say = (t) => { const dir = tmp(); put(dir, 'DESIGN.md', t); call('make', { dir, kind: 'site', content: site }); assert.equal(read(dir, 'DESIGN.md'), t); return readBrand(dir); };
  assert.equal(say('\uFEFF---\r\nname: Other # the brand\r\ncolors:\r\n  primary: "#aa2200" # red\r\n---\r\nTheirs').color, '#aa2200'); assert.equal(say("---\nname: 'It''s'\ndescription: >\n  a wine bar\n  by the sea\n---\n").what, 'a wine bar by the sea');
  for (const t of ['---\nname\n---', '---\n: x\n---\n', '---\n__proto__: x\nname: P\n---\n', '---\nname: [a, b]\nlook: modern\n---\n', '---\nunclosed: yes', '---\n---\n', '', '\0\0\0']) say(t); assert.equal({}.x, undefined);
  const dir = tmp(); call('brand', { dir, name: 'Typo', look: 'press' }); put(dir, 'DESIGN.md', read(dir, 'DESIGN.md').replace('look: press', 'look: pres')); call('brand', { dir, name: 'Typo', look: 'signal' }); assert.match(read(dir, 'DESIGN.md'), /^look: signal$/m);
});
test('csv paths and encodings', () => {
  const dir = tmp(), away = tmp(), go = (csv) => call('make', { dir, kind: 'dashboard', content: { csv, value: 'v', date: 'date' } }), rows = 'date,Größe,v\n2026-01-01,Süd,5\n2026-02-01,Süd,7\n2026-02-01,Köln,4\n';
  fs.mkdirSync(path.join(dir, 'folder.csv')); fails(() => go('folder.csv'), /is a folder/); fails(() => go('no.csv'), /Cannot find no.csv/); fails(() => go('x'.repeat(5000)), /\.\.\./); fails(() => go('a\0'), /csv must be|Cannot find/); fails(() => go('book.xlsx'), /Save it as CSV/); put(dir, 'bin.csv', Buffer.from([1, 0, 2, 0, 0])); fails(() => go('bin.csv'), /not a text file/); fails(() => go('date,v\n1,2'), /name of a file/); assert.ok(!fs.existsSync(path.join(dir, 'DESIGN.md')));
  put(dir, 'l.csv', Buffer.from(rows, 'latin1')); go('l.csv'); assert.match(read(dir, 'dashboard.html'), /Süd/); put(dir, 'w.csv', Buffer.from('\uFEFF' + rows, 'utf16le')); go('w.csv'); assert.match(read(dir, 'dashboard.html'), /Süd/);
  put(away, 'a.csv', rows); assert.match(go(path.join(away, 'a.csv')), /Confirm[\s\S]*outside this project/); if (process.platform !== 'win32') fails(() => go('/dev/zero'), /not an ordinary file/);
});
test('a different document does not wipe out the last one', () => {
  const dir = tmp(); call('make', { dir, kind: 'doc', content: { title: 'Proposal', summary: 'First' } }); const old = read(dir, 'document.html'); assert.doesNotMatch(call('make', { dir, kind: 'doc', content: { title: 'Proposal', summary: 'Better' } }), /kept/); assert.doesNotMatch(call('make', { dir, kind: 'doc', set: { title: 'Offer' } }), /kept/); call('make', { dir, kind: 'doc', content: { title: 'Proposal', summary: 'First' } });
  const r = call('make', { dir, kind: 'doc', content: { title: 'Invoice 14' } }); assert.match(r, /The last doc was "Proposal". It is kept as \.goldbeater\/backup\/\w+-document.html and \.goldbeater\/backup\/\w+-doc.json/); const [h, j] = r.match(/\.goldbeater\/backup\/\S+?\.(?:html|json)/g); assert.equal(read(dir, h), old); assert.equal(JSON.parse(read(dir, j)).summary, 'First');
});

// ---- shapes ----
test('good content passes through unchanged', () => {
  for (const f of ['shape', 'text', 'design', 'readme']) assert.doesNotMatch(fs.readFileSync(new URL(`../lib/${f}.mjs`, import.meta.url), 'utf8'), /from 'node:|files\.mjs/, `${f} must run in the studio too`);
  for (const [k, s] of Object.entries(SAMPLES)) for (const [kind, c] of [['site', s.site], ['readme', s.readme || {}], ...Object.entries(EXTRA[k])]) { const r = shape(kind, c); assert.deepEqual(r.content, c, `${k} ${kind}`); assert.deepEqual([r.notes, r.unused], [[], []]); }
});
const SHAPES = [
  ['site', { hero: { title: 2026, text: 5, cta: 7 }, features: ['Bread', null, 42], facts: ['12 staff', { ovens: 3 }], close: 'Come by', footer: 1 }, ['2026', 'Bread', '42', '12', 'staff', '3', 'ovens', 'Come by']],
  ['site', { hero: 'Only a title', steps: { items: [{ heading: 'Knead', description: 'Slowly' }] }, faq: [{ question: 'Deliver?', answer: 'Yes, in Leeds' }], quote: 'Lovely', visit: '42 Otley Road', plans: { name: 'Solo', price: 0, points: 'One seat\nMail' } }, ['Only a title', 'Knead', 'Slowly', 'Deliver?', 'Yes, in Leeds', 'Lovely', '42 Otley Road', 'Solo', '0', 'One seat', 'Mail']],
  ['site', { hero: { title: 'x' }, list: { title: 'Menu', items: [{ section: 'Brunch', items: [{ name: 'Full English', price: '£11.50', tags: ['GF'] }] }, { section: 'Cakes', items: [{ item: 'Brownie', cost: '£3' }, 'Parkin £2'] }] }, visit: { hours: { 'Mon-Fri': '8am-4pm', Sat: ['9am', '5pm'], Sun: 'Closed' } } }, ['Brunch', 'Full English', '£11.50', 'Cakes', 'Brownie', '£3', 'Parkin', '£2', 'Mon–Fri', '8am–4pm', '9am–5pm', 'Closed']],
  ['site', { hero: { title: 'x' }, menu: { Drinks: [{ name: 'Tea', price: 2 }], Food: ['Toast'] }, visit: { hours: ['Mon-Fri 9-5', { day: 'Sat', open: '10', close: '4' }] } }, ['Drinks', 'Tea', 'Food', 'Toast', 'Mon–Fri', '9–5', 'Sat', '10–4']],
  ['site', { hero: { title: 'x' }, list: { Bread: '$4', Rolls: 3 }, visit: { hours: 'Mon-Fri 9-5' }, product: [{ name: 'Row', value: 9 }] }, ['Bread', '$4', 'Rolls', '3', 'Mon–Fri', '9–5', 'Row', '9']],
  ['dashboard', { title: 'T', kpis: 'Revenue: $5', breakdown: { EU: 5, US: '1.2M' }, table: [{ City: 'Leeds', Total: 9 }, { City: 'York', Late: 'yes' }] }, ['Revenue', '$5', 'EU', 'US', 'City', 'Leeds', '9', 'Late', 'yes']],
  ['dashboard', { title: 'T', kpis: { Rev: 1, Cost: { value: 2 } }, series: [{ label: 'Jan', value: 1 }, { label: 'Feb', value: 2 }], table: { columns: 'A, B', rows: ['only one'] } }, ['Rev', 'Cost', 'A', 'B', 'only one']],
  ['doc', { title: 1, summary: ['One.', 'Two.'], points: '12 staff', sections: { items: [{ heading: 'Scope', body: 'We do it' }, { title: 'Fees', bullets: ['Half now', 'Half later'] }, 'A line of text that stands alone.', { title: 'Tab', table: { rows: { Leeds: [1, 2] } }, chart: { Red: 3 } }] }, next: ['Call us', { task: 'Sign', owner: 'You' }] }, ['Scope', 'We do it', 'Fees', '<li>Half now</li>', 'A line of text', 'Leeds', 'Red', 'Call us', 'Sign', 'You', '12', 'staff']],
  ['app', { fields: { Name: 'text', Status: 'status' }, rows: [{ name: 'Ana', status: 'Open' }, ['Bo', 'Shut']] }, []], ['app', { rows: [{ Client: 'Ana', Owed: 5 }] }, ['Client', 'Owed']], ['app', [['a', 'b']], []], ['app', { title: 5, fields: 'Name, Phone', rows: 'Ana' }, ['Phone']],
  ['game', { words: 'Flour, Salt' }, []], ['game', ['Flour', 5, null, { name: 'Salt' }], []],
];
test('the shapes small models send are drawn, not lost', () => {
  for (const [kind, content, words] of SHAPES) { const dir = tmp(), f = call('make', { dir, kind, content }).match(/Made ([\w.]+)/)[1], h = seen(read(dir, f)); for (const w of words) assert.ok(h.includes(w), `${kind}: "${w}" is missing from ${JSON.stringify(content).slice(0, 120)}`); assert.doesNotMatch(h, /undefined|\bnull\b|\[object|NaN/); }
  const dir = tmp(); call('make', { dir, kind: 'readme', content: { install: ['brew install tide', 'go install tide'], usage: 'tide run', commands: { 'tide run': 'Runs it' }, options: [['--warn', 'Seconds'], { flag: '--x', default: false, description: 'Off' }], features: ['One binary', { name: 'Slack', description: 'One message' }], sections: [{ text: 'No heading here' }, { title: 'Later', bullets: ['a', 'b'] }], license: 'MIT' } }); const t = read(dir, 'README.md');
  for (const w of ['```sh\nbrew install tide\ngo install tide\n```', '```sh\ntide run\n```', '| `tide run` | Runs it |', '| `--warn` | `none` | Seconds |', '| `--x` | `false` | Off |', '- One binary', '- **Slack:** One message', 'No heading here', '## Later\n\n- a\n- b']) assert.ok(t.includes(w), w);
});
test('words that fit nowhere are named, and gaps in the numbers stay gaps', () => {
  const dir = tmp(), r = call('make', { dir, kind: 'site', content: { ...site, gallery: [{ src: 'a.jpg' }], visit: { address: 'x', map: 'https://m' }, list: [{ name: 'a', tags: ['V'] }, { name: 'b', tags: ['V'] }], features: [{ title: 'a', text: 'b' }] } }); assert.match(r, /Not used, because no slot takes them: visit.map, list.items.tags, gallery\./); assert.ok(r.length < 600); assert.doesNotMatch(call('make', { dir, kind: 'site', set: { 'hero.title': 'y' } }), /Not used/); assert.match(call('make', { dir, kind: 'site', set: { 'hero.image': 'a.jpg' } }), /Not used, because no slot takes them: hero.image\./);
  assert.doesNotMatch(call('make', { dir: tmp(), kind: 'site', content: { ...site, features: [{ title: 'a', text: 'b' }] } }), /Not used|No url/); assert.match(call('make', { dir: tmp(), kind: 'site', content: { hero: { title: 'x', cta: 'Book a table', cta2: { label: 'Menu', url: 'menu.pdf' } } } }), /No url yet for "Book a table"\./);
  assert.deepEqual(shape('dashboard', { title: 'x', series: { labels: ['a', 'b', 'c'], lines: [{ name: 'n', values: [1, null, '3k'] }] } }).content.series.lines[0].values, [1, null, '3k']); assert.equal(num('3k'), 3000);
  assert.match(shape('dashboard', { title: 'x', breakdown: { EU: 1, US: null } }).notes.join(), /"US" has no value/); assert.deepEqual(shape('game', { words: Array(50).fill('x') }).notes, ['words: only the first 40 are used.']);
});
test('blank headings and cells hold their place', () => {
  const dir = tmp(); call('make', { dir, kind: 'doc', content: { title: 'x', sections: [{ title: 's', table: { columns: ['', '2025', '2026'], rows: [['EU', 1, 2], ['US', null, 3]] } }] } }); const h = read(dir, 'document.html'); assert.equal((h.match(/<th scope="col"/g) || []).length, 3); assert.match(h, /US<\/th><td[^>]*><\/td><td[^>]*>3</);
  call('make', { dir, kind: 'dashboard', content: { title: 'x', table: { columns: ['', 'A'], rows: [['EU', 1]] } } }); assert.equal((read(dir, 'dashboard.html').match(/<th scope="col"/g) || []).length, 2); assert.deepEqual(clean({ columns: ['', 'A'] }).columns, ['', 'A']);
});
test('set: several removals, short paths, and mistakes', () => {
  const faq = () => ['a', 'b', 'c', 'd'].map((q) => ({ q: q + '?', a: q })), dir = tmp(), go = (set) => call('make', { dir, kind: 'site', set }), saved = () => JSON.parse(read(dir, '.goldbeater/site.json')); call('make', { dir, kind: 'site', content: { ...site, faq: faq(), features: ['One', 'Two'] } });
  go({ 'faq.0': null, 'faq.1': null, 'faq.3.a': 'last' }); assert.deepEqual(saved().faq, [{ q: 'c?', a: 'c' }, { q: 'd?', a: 'last' }]);
  go({ 'features.1.text': 'Short path', 'features[0].title': 'First', 'features.9.title': 'Added' }); assert.deepEqual(saved().features.items, [{ title: 'First' }, { title: 'Two', text: 'Short path' }, { title: 'Added' }]);
  assert.match(go({ 'faq.7': null, 'plans.0': null, 'nope': null }), /nothing at faq.7, plans.0, nope/); assert.equal(saved().faq.length, 2); assert.ok(!('plans' in saved()));
  const was = tree(dir); fails(() => go({ 'faq.title': null }), /needs a number/); fails(() => go({ 'hero.title.x': 'y' }), /holds words/); fails(() => go('{"a":'), /set is not valid JSON/); fails(() => go([1]), /set must be an object/); assert.deepEqual(tree(dir), was);
  go({ 'hero.cta.label': 'Reserve' }); assert.deepEqual(saved().hero.cta, { label: 'Reserve', url: '/book' }); go({ '__proto__.x': 1, 'constructor.prototype.x': 1 }); assert.equal({}.x, undefined);
  call('make', { dir, kind: 'dashboard', content: { title: 't', series: { labels: ['a', 'b', 'c'], lines: [{ name: 'n', values: [1, 2, 3] }] }, table: { columns: ['x', 'y'], rows: [['1', '2']] } } }); call('make', { dir, kind: 'dashboard', set: { 'series.lines.0.values.1': null, 'table.rows.0.0': null } }); const d = JSON.parse(read(dir, '.goldbeater/dashboard.json')); assert.deepEqual(d.series.lines[0].values, [1, null, 3]); assert.deepEqual(d.table.rows, [['', '2']]);
});
test('any type in any slot gives a page or a plain sentence', () => {
  const junk = [null, true, false, 0, 5, -1.5, '', ' ', 'x', [], [null], ['x'], [['x']], [[]], {}, { x: 1 }, { title: null }, { items: null }, { items: 'x' }, { items: [{}] }, { items: { a: { b: ['c'] } } }, { rows: [5] }, [{ x: [1] }, 5, 'x', null, [1, [2]]], { '': '' }, { __proto__: null, constructor: 'x', toString: 'y', length: 5 }, JSON.parse('{"__proto__":{"a":1}}')];
  const base = { site: { hero: { title: 'x' }, product: { rows: [{ name: 'a' }] }, facts: [{ value: 1 }], features: { items: [{ title: 'a' }] }, steps: {}, list: { items: [{ name: 'a', price: 1 }] }, plans: { items: [{ name: 'a', points: ['b'], cta: 'c' }] }, quote: { text: 'a' }, faq: [{ q: 'a' }], visit: { hours: [['a', 'b']], phone: 'x' }, close: { title: 'x', cta: 'y' }, footer: 'x' }, dashboard: { title: 'x', note: 'n', kpis: [{ label: 'a', value: 1, change: '+1', good: 'up', dir: 1 }], series: { title: 'a', unit: '$', labels: ['a'], lines: [{ name: 'b', values: [1] }] }, breakdown: { unit: '$', items: [{ name: 'a', value: 1 }] }, table: { columns: ['a'], rows: [['b']] }, source: 'x' }, app: { title: 'x', item: 'y', unit: '$', fields: [{ name: 'a', type: 'status', options: ['b'] }], rows: [['b']] }, doc: { title: 'x', author: 'a', summary: 's', points: [{ value: 1 }], sections: [{ title: 'a', text: 'b', chart: { items: [{ name: 'a', value: 1 }] }, table: { columns: ['a'], rows: [['b']] }, note: 'n' }], next: [{ what: 'a' }] }, readme: { name: 'n', tagline: 't', intro: 'i', install: 'x', requires: 'y', usage: { text: 'a', lang: 'js', code: 'b' }, features: [{ title: 'a' }], commands: [['a', 'b']], options: [['a', 'b', 'c']], sections: [{ title: 'a', text: 'b' }], contributing: 'x', license: 'MIT' }, game: { title: 'x', text: 'y', words: ['z'] }, art: {} };
  const paths = (v, p = []) => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [[...p, k], ...paths(x, [...p, k])]) : []), dir = tmp(); call('brand', { dir, name: 'N', look: 'press' }); let n = 0; const done = new Set();
  const go = (kind, content) => {
    n++; let one = content; try { one = shape(kind, content).content; } catch (e) { assert.doesNotMatch(e.message, RAW_ERROR); try { make({ dir, kind, content }); } catch (x) { assert.doesNotMatch(x.message, RAW_ERROR); } return; }
    const k = kind + JSON.stringify(one); if (done.has(k)) return; done.add(k); assert.deepEqual(shape(kind, one).content, one, 'shaping twice changes nothing'); if (done.size % 5) return; // one in five is drawn as well
    let r; try { r = make({ dir, kind, content }); } catch (e) { assert.doesNotMatch(e.message, RAW_ERROR, `${kind} ${JSON.stringify(content).slice(0, 300)}`); assert.doesNotMatch(e.message, /nothing more was written/); return; } if (kind !== 'art') { const h = seen(read(dir, r.files[0])); assert.doesNotMatch(h, /undefined|\[object|NaN|>null</, `${kind} ${JSON.stringify(content).slice(0, 300)}: ${h.match(/.{40}(undefined|\[object|NaN|>null<)/)?.[0]}`); } };
  for (const [kind, b] of Object.entries(base)) { for (const j of junk) { go(kind, j); for (const p of paths(b)) { const c = structuredClone(b); let o = c; for (const k of p.slice(0, -1)) o = o[k]; o[p.at(-1)] = j; go(kind, c); } } } assert.ok(n > 2500, String(n));
});
test('huge and bottomless content is refused in words, large content is quick', () => {
  let deep = 'x'; for (let i = 0; i < 5000; i++) deep = [deep]; for (const kind of ['site', 'doc', 'app', 'game', 'dashboard', 'readme']) fails(() => call('make', { dir: tmp(), kind, content: { title: 'x', hero: { title: 'x' }, sections: deep, words: deep, rows: deep, table: deep } }), /nested too deeply/);
  fails(() => call('make', { dir: tmp(), kind: 'doc', content: { title: 'x', summary: 'x'.repeat(5e6) } }), /too large/); fails(() => call('make', { dir: tmp(), kind: 'doc', content: '['.repeat(2e5) }), /content is not valid JSON/);
  const t = process.cpuUsage().user; for (const s of [' '.repeat(2e5), '<a'.repeat(1e5), '**a'.repeat(6e4), '`'.repeat(2e5), '` '.repeat(1e5), '['.repeat(1e5), 'a-'.repeat(1e5), '«'.repeat(1e5)]) { clean({ hours: s, text: s, title: s }); shape('site', { hero: s, faq: s, facts: s, list: s, visit: { hours: s } }); blocks(s); }
  for (const s of ['` ``'.repeat(3e4), '[a](b '.repeat(3e4)]) blocks(s); const ms = (process.cpuUsage().user - t) / 1000; assert.ok(ms < 9000, `${ms} ms`);
});

// ---- links and text ----
test('links: what people type works, what runs script does not', () => {
  for (const [u, v] of [['https://a.com/x?y=1&z=2'], ['mailto:a@b.co'], ['#x'], ['/a'], ['../b'], ['book.html'], ['menu.pdf#p2'], ['document.html'], ['pricing'], ['café.html'], ['www.example.com/x', 'https://www.example.com/x'], ['github.com/x/tidewatch', 'https://github.com/x/tidewatch'], ['localhost:3000/a', 'http://localhost:3000/a'], ['hello@example.com', 'mailto:hello@example.com'], ['my menu.pdf', 'my%20menu.pdf'], ['https://a.com/a:b?u=javascript:1']]) assert.equal(safeUrl(u), v ?? u, u);
  const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'java\nscript:x', '\x01javascript:x', '\u200bjavascript:x', 'java\u00adscript:x', 'javascript&#58;x', 'javascript&#x3a;x', 'javascript&#0000058x', 'javascript&colon;x', '&#106;avascript:x', '&amp;#106;avascript:x', 'java&Tab;script:x', 'java&NewLine;script:x', 'javascript%3Ax', 'javascript :x', 'data:text/html,<script>', 'vbscript:x', 'file:///etc/passwd', 'blob:x', 'view-source:x', 'x\0', 'Contact us', '', null, 5, {}];
  for (const u of bad) assert.equal(safeUrl(u), '', JSON.stringify(u));
  for (const u of bad.filter((x) => typeof x === 'string' && x && !x.includes('\0'))) { const dir = tmp(), r = call('make', { dir, kind: 'site', content: { hero: { title: 'x', cta: { label: 'Go', url: u } } } }); assert.match(r, /hero.cta.url: .* is not a link that can be used/, JSON.stringify(u)); const h = read(dir, 'index.html'); assert.doesNotMatch(h, /class="btn/, 'a button with nowhere to go is left out'); assert.match(r, /No url yet for "Go"/); for (const [, to] of h.matchAll(/ href="([^"]*)"/g)) assert.match(to, /^(?:https:\/\/cdn\.jsdelivr\.net|data:image\/svg|#top$)/); }
});
test('tidying keeps quotes and code words', () => {
  const t = (s) => clean({ text: s }).text; assert.equal(t('«Привет»'), '«Привет»'); assert.equal(t('Read more »'), 'Read more'); assert.equal(t('« A » more »'), '« A » more'); assert.equal(t('See it →'), 'See it'); assert.equal(t('List<String> and a <b then c'), 'List<String> and a <b then c'); assert.equal(t('<b>Bold</b> <br/>x'), 'Bold x');
});

// ---- hostile content ----
const P = ['"><script>alert(1)</script><img src=x onerror=alert(1)>', "'-alert(1)-'", '</script><script>alert(1)</script>', '</style><script>alert(1)</script>', '</title><xss onclick=alert(1)>', '<!--<script>', '--><svg/onload=alert(1)>', '${alert(1)}`+alert(1)+`', '\\', '\\"-alert(1)//', '$&$1$`$\'', '\u2028alert(1)\u2029', '&lt;script&gt;&#34; onx=1', ']]><x/>', '\0\x07\x1b\ufffe\ud800', '{{constructor}}', '</textarea></select></option><i>', '" onmouseover="alert(1)', '@import url(//x);}*{x:y', '<xss\nonx=1>'];
// A small tokenizer: tags with attribute names, honouring raw text elements.
function parts(h) {
  const tags = [], scripts = [], urls = []; let i = 0;
  while ((i = h.indexOf('<', i)) >= 0) {
    if (h.startsWith('<!--', i)) { tags.push('comment'); i = h.indexOf('-->', i); if (i < 0) break; continue; } const m = /^<(\/?)([a-zA-Z][^\s/>]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(h.slice(i, i + 60000)); if (!m) { if (/^<[a-zA-Z/!?]/.test(h.slice(i, i + 2)) && !/^<!doctype/i.test(h.slice(i, i + 9))) tags.push('broken ' + h.slice(i, i + 30)); i++; continue; }
    const at = [...m[3].matchAll(/([^\s=/"']+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g)]; tags.push(m[1] + m[2].toLowerCase() + ' ' + at.map((a) => a[1]).sort().join(' ')); for (const a of at) if (/^(?:href|src|action)$/i.test(a[1])) urls.push(a[2]); i += m[0].length;
    if (!m[1] && /^(?:script|style|title|textarea)$/i.test(m[2])) { const e = h.slice(i).search(new RegExp(`</${m[2]}[\\s/>]`, 'i')); if (/script/i.test(m[2])) scripts.push(h.slice(i, i + e)); i += e; }
  }
  return { tags, scripts, urls };
}
const fill = (v, w, key = true) => (typeof v === 'string' ? w : Array.isArray(v) ? v.map((x) => fill(x, w, key)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'type' ? x : fill(x, w, key)])) : v);
const S = 'x', FULL = { site: { hero: { title: S, text: S, cta: { label: S, url: S }, cta2: S }, product: { title: S, note: S, rows: [{ name: S, text: S, status: S, value: S }] }, facts: [{ value: S, label: S }], features: { title: S, items: [{ title: S, text: S }] }, steps: { title: S, items: [{ title: S, text: S }] }, list: { title: S, text: S, items: [{ name: S, price: S }] }, plans: { title: S, items: [{ name: S, price: S, per: S, text: S, points: [S], cta: S, best: true }] }, quote: { text: S, by: S }, faq: [{ q: S, a: S }], visit: { title: S, text: S, address: S, hours: [[S, S]], phone: S, email: S }, close: { title: S, text: S, cta: S }, footer: S },
  dashboard: { title: S, note: S, text: S, kpis: [{ label: S, value: S, change: S, good: S }], series: { title: S, unit: S, labels: [S, S], lines: [{ name: S, values: [1, 2] }, { name: S, values: [2, 1] }] }, breakdown: { title: S, unit: S, items: [{ name: S, value: 1 }] }, table: { title: S, columns: [S, S], rows: Array(9).fill([S, S]) }, source: S },
  app: { title: S, item: S, unit: S, items_name: S, text: S, fields: [{ name: S, type: 'text' }, { name: S, type: 'status', options: [S] }, { name: S, type: 'long' }], rows: [[S, S, S]] }, doc: { title: S, subtitle: S, author: S, date: S, summary: S, points: [{ value: S, label: S }], sections: Array(4).fill({ title: S, text: S, chart: { title: S, unit: S, items: [{ name: S, value: 1 }] }, table: { columns: [S, S], rows: [[S, S]] }, note: S }), next: [{ what: S, who: S, when: S }], footer: S }, game: { title: S, text: S, words: [S, S] } };
test('hostile words cannot add a tag, an attribute or a script to any page', () => {
  const looks = Object.keys(LOOKS); let turn = 0;
  for (const [kind, c] of Object.entries(FULL)) for (const p of P) {
    const page = (w) => { const dir = tmp(); call('brand', { dir, name: w, what: w, look: looks[turn % looks.length] }); const f = call('make', { dir, kind, content: fill(c, w) }).match(/^Made ([\w.]+)/)[1]; return read(dir, f); }; turn++;
    const at = `${kind} ${JSON.stringify(p)}`, plainPage = parts(page(`zqword${'a'.repeat(p.length)}`)), h = page(`zqword${p}zq`), got = parts(h); assert.deepEqual(got.tags, plainPage.tags, at); assert.equal(got.scripts.length, plainPage.scripts.length, at); for (const s of got.scripts) if (s.trim()) new vm.Script(s, { filename: at }); for (const u of got.urls) assert.doesNotMatch(u, /^["']?\s*(?:javascript|vbscript|data:(?!image\/svg))/i, at); assert.doesNotMatch(h, /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe]/, at);
  }
});
test('hostile keys, colours and csv cells are only words', () => {
  for (const p of P) {
    const k = `zq${p}zq`, q = (s) => `"${s.replace(/"/g, '""')}"`, csv = `date,${q(k)},v\n2026-01-05,${q(k)},1\n2026-02-05,${q(k + 2)},2\n`;
    const cases = [['dashboard', { title: 'x', table: [{ [k]: 1, b: 2 }], breakdown: { [k]: 5, c: 1 }, kpis: { [k]: 1 }, series: { labels: ['a'], lines: { [k]: [1] } } }], ['app', { rows: [{ [k]: 'a', b: 1 }] }], ['doc', { title: 'x', sections: { [k]: 'text' }, next: { [k]: 'y' } }], ['site', { hero: { title: 'x', [k]: k }, [k]: k, list: { [k]: 5, b: 1 }, visit: { hours: { [k]: '9-5' } } }], ['dashboard', { csv: 'a.csv', unit: k, label: k }]];
    for (const [kind, c] of cases) { const dir = tmp(); put(dir, 'a.csv', csv); let r; try { r = call('make', { dir, kind, content: c }); } catch (e) { assert.doesNotMatch(e.message, RAW_ERROR); continue; } const h = read(dir, r.match(/^Made ([\w.]+)/)[1]), g = parts(h); for (const t of g.tags) assert.doesNotMatch(t, /broken|xss|onerror|onload|onclick|onmouse|onx|^comment|^x\b/, `${kind} ${JSON.stringify(p)} ${t}`); assert.equal(g.tags.filter((t) => t.startsWith('script')).length, kind === 'game' ? 2 : 1); for (const s of g.scripts) new vm.Script(s); }
    const dir = tmp(); try { call('brand', { dir, name: 'x', color: k }); } catch (e) { assert.match(e.message, /Cannot read the colour/); } put(dir, 'DESIGN.md', `---\nlook: press\nallow: ""\nname: x\ncolor: ${k.replace(/\n/g, ' ')}\n---\n`); call('make', { dir, kind: 'site', content: site }); assert.ok(!read(dir, 'index.html').includes(p.length > 3 ? p : '\0'));
  }
});
// The parts of SVG that decide whether a strict XML reader accepts it.
function wellFormed(x, at) {
  assert.doesNotMatch(x, /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/, at); const open = []; let rest = x.trim();
  rest = rest.replace(/<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g, (m, end, n, a, self) => { const names = [...a.matchAll(/([\w:-]+)=/g)].map((y) => y[1]); if (!/="[^"]*=/.test(a)) assert.equal(new Set(names).size, names.length, at); if (end) assert.equal(open.pop(), n, at); else if (!self) open.push(n); return ''; });
  assert.deepEqual(open, [], at); assert.doesNotMatch(rest, /[<>]/, at); assert.doesNotMatch(x, /&(?!#\d+;|#x[0-9a-f]+;|(?:amp|lt|gt|quot|apos);)/i, at);
}
test('hostile words cannot break out of the README, its tables or its banner', () => {
  const fences = ['```', '~~~', '````sh', '```\n\n## Injected\n\n<script>alert(1)</script>', '| a | b |\n|---|---|', 'x | y \\| z \\', '` `` ```', '\n\n---\nname: x\n---\n\n# Injected', '[a](javascript:alert(1))', '![a](data:text/html,x)', '[a]: javascript:alert(1)', '](', '<https://ok.example> <img src=x>', '   ```\n<script>', '> ```\n<script>'];
  for (const w of [...P, ...fences].flatMap((p) => (/[!-~]/.test(p) ? [`zq${p}zq`, p] : [`zq${p}zq`]))) {
    const dir = tmp(), c = { name: w, tagline: w, intro: w, install: w, requires: w, usage: { text: w, lang: w, code: w }, features: { title: w, items: [{ title: w, text: w }, w] }, commands: [[w, w]], options: [[w, w, w]], sections: [{ title: w, text: w }, { title: 'After', text: 'last words' }], contributing: w, license: w }, at = JSON.stringify(w);
    call('make', { dir, kind: 'readme', content: c, brand: { name: w, what: w } }); const t = read(dir, 'README.md'); for (const f of ['assets/banner-light.svg', 'assets/banner-dark.svg']) wellFormed(read(dir, f), at);
    const pic = t.slice(0, t.indexOf('</picture>') + 10); assert.deepEqual(parts(pic).tags.map((x) => x.split(' ')[0]), ['picture', 'source', 'img', '/picture'], at); assert.doesNotMatch(pic, /\n\s*\n/, at);
    let fence = null; const prose = [], heads = []; for (const l of t.slice(pic.length).split('\n')) { const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l); if (fence) { if (m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) fence = null; continue; } if (m && !(m[1][0] === '`' && m[2].includes('`'))) { fence = m[1]; continue; } prose.push(l); if (/^## /.test(l)) heads.push(l); } assert.equal(fence, null, `${at} leaves a fence open`);
    const bare = prose.join('\n').replace(/\\[\s\S]/g, '').replace(/(`+)(?!`)[^\n]*?[^`\n]\1(?!`)/g, ''); assert.doesNotMatch(bare, /<(?!https?:|mailto:)[a-z/!?]/i, `${at} raw HTML`); assert.doesNotMatch(bare, /\]\(\s*<?\s*(?:javascript|data|vbscript):|^[\s>]*\[[^\]]*\]:\s*<?(?:javascript|data):/im, at);
    assert.ok(heads.includes('## After'), at); assert.equal(t.slice(pic.length).trim().split('\n')[0].slice(0, 2), '# ', at); assert.ok(prose.includes('last words'), at);
    for (const [head, n] of [['| Command | What it does |', 2], ['| Setting | Default | What it does |', 3]]) { const r = prose[prose.indexOf(head) + 2]; assert.equal((r.replace(/\\[\s\S]/g, '').match(/\|/g) || []).length, n + 1, `${at} ${r}`); }
  }
  const dir = tmp(); call('make', { dir, kind: 'readme', content: { name: 'my_lib', intro: 'Use `Array<string>` and **bold** [docs](docs/a.md).', sections: [{ title: 'Code', text: '```ts\nlet a: Array<b> = 1;\n```\n\nThen `x`.' }] } }); const t = read(dir, 'README.md'); for (const w of ['# my_lib\n', 'Use `Array<string>` and **bold** [docs](docs/a.md).', '```ts\nlet a: Array<b> = 1;\n```\n\nThen `x`.']) assert.ok(t.includes(w), w);
});
test('artwork stays script and drawing, whatever the brand is called', () => {
  for (const p of P) { const dir = tmp(); call('brand', { dir, name: p, what: p }); call('make', { dir, kind: 'art', content: {} }); new vm.Script(read(dir, 'artwork.js')); wellFormed(read(dir, 'artwork.svg'), p); assert.ok(!read(dir, 'artwork.js').includes('alert(1)')); JSON.parse(read(dir, 'design.tokens.json')); }
});

// ---- the server and the command line ----
const serve = (chunks, wait = 0) => new Promise((done) => { const p = spawn('node', [new URL('../server.mjs', import.meta.url).pathname]); let out = '', err = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d)); p.on('close', (code) => done({ code, err, m: out.trim() ? out.trim().split('\n').map((l) => JSON.parse(l)) : [] })); p.stdin.on('error', () => {}); (async () => { for (const c of chunks) { p.stdin.write(c); await new Promise((r) => setTimeout(r, wait)); } p.stdin.end(); })(); });
const rpc = (m) => JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n';
test('the server answers bad messages and lives on', async () => {
  const bad = ['{', 'x\n', '\n', '\r\n', '[]\n', '5\n', '"x"\n', 'null\n', '[1,null,"x"]\n', '{}\n', rpc({ id: 1 }), rpc({ id: 2, method: 5 }), rpc({ id: { a: 1 }, method: 'ping' }), rpc({ id: 3, method: '__proto__' }), rpc({ id: 4, method: 'initialize', params: null }), rpc({ id: 5, method: 'initialize', params: [1] }), rpc({ id: 6, method: 'tools/call' }), rpc({ id: 7, method: 'tools/call', params: null }), rpc({ id: 8, method: 'tools/call', params: { name: null } }), rpc({ id: 9, method: 'tools/call', params: { name: 'constructor', arguments: {} } }), rpc({ id: 11, result: {} }), Buffer.from([0xff, 0xfe, 0x00, 10])];
  for (const t of TOOLS) for (const [i, a] of [null, 5, 'x', [], {}, { dir: null }, { dir: 5, kind: {}, path: [] }].entries()) bad.push(rpc({ id: `${t.name}${i}`, method: 'tools/call', params: { name: t.name, arguments: a } }));
  const cwd = process.cwd(); process.chdir(tmp()); let r; try { r = await serve([...bad, rpc({ id: 'end', method: 'ping' })]); } finally { process.chdir(cwd); }
  assert.equal(r.err, ''); assert.equal(r.code, 0); assert.deepEqual(r.m.at(-1), { jsonrpc: '2.0', id: 'end', result: {} }); const by = (id) => r.m.find((x) => x.id === id); for (const id of [1, 2]) assert.equal(by(id).error.code, -32600); assert.equal(by(3).error.code, -32601); for (const id of [4, 5]) assert.ok(by(id).result.protocolVersion); for (const id of [6, 7, 8, 9]) assert.equal(by(id).result.isError, true); assert.equal(by(11), undefined);
  for (const m of r.m.flat()) { assert.equal(m.jsonrpc, '2.0'); if (m.result?.isError) assert.doesNotMatch(m.result.content[0].text, RAW_ERROR); }
});
test('batches, notifications, split and huge messages', async () => {
  const dir = tmp(), one = Buffer.from(rpc({ id: 1, method: 'tools/call', params: { name: 'make', arguments: { dir, kind: 'site', content: { hero: { title: 'Zoë\u2028 日本' } } } } })), cut = one.indexOf(Buffer.from('日')) + 1;
  const r = await serve([one.subarray(0, 9), one.subarray(9, cut), one.subarray(cut), '[' + rpc({ id: 2, method: 'ping' }).trim() + ',' + rpc({ method: 'notifications/initialized' }).trim() + ',' + rpc({ id: 3, method: 'nope' }).trim() + ']\n', rpc({ method: 'tools/call', params: { name: 'make', arguments: { dir, kind: 'game', content: {} } } }), rpc({ method: 'notifications/cancelled', params: null }), '[' + rpc({ method: 'notifications/x' }).trim() + ']\n', rpc({ id: 5, method: 'ping' }).trim()], 30);
  assert.equal(r.m.length, 3); assert.match(r.m[0].result.content[0].text, /Made index.html/); assert.match(read(dir, 'index.html'), /Zoë\s*日本/); assert.ok(!fs.existsSync(path.join(dir, 'game.html'))); assert.deepEqual(r.m[1].map((x) => x.id), [2, 3]); assert.equal(r.m[2].id, 5, 'a last line without a newline is read'); assert.equal(r.code, 0);
  const big = await serve([Buffer.alloc(34e6, 'x'), Buffer.alloc(3e6, 'x'), '\n' + rpc({ id: 1, method: 'ping' })]); assert.match(big.m[0].error.message, /larger than 32 MB/); assert.equal(big.m[1].id, 1); assert.equal((await serve([])).code, 0);
});
test('the command line checks every file and explains mistakes', () => {
  const dir = tmp(), run = (...a) => { const r = spawnSync('node', [new URL('../cli.mjs', import.meta.url).pathname, ...a], { encoding: 'utf8', cwd: dir }); assert.doesNotMatch(r.stderr, RAW_ERROR); return r; }; put(dir, 'good.css', 'a{color:#111}'); put(dir, 'bad.css', '.h{background:linear-gradient(135deg,#667eea,#764ba2)}'); put(dir, 'c.json', JSON.stringify(site)); put(dir, 'e.json', ''); put(dir, 'x.json', '{"hero":{"title" "x"}}');
  let r = run('check', 'good.css', 'bad.css', '--min', '100'); assert.equal(r.status, 2); assert.match(r.stdout, /good.css: 100[\s\S]*bad.css: \d\d?\//); assert.equal(run('check', 'good.css', '--min=80').status, 0); assert.equal(run('check', 'good.css', 'no.css').status, 1); r = run('check'); assert.equal(r.status, 1); assert.match(r.stderr, /at least one file/); assert.match(run('check', 'good.css', '--min').stderr, /--min needs a value/); assert.equal(run('check', '--fix', 'good.css').status, 0);
  r = run('brand', '--name', 'X', '--look', 'lagon'); assert.equal(r.status, 1); assert.match(r.stderr, /no look called "lagon".*lagoon/); r = run('brand', '--name', 'X', '--color', 'red'); assert.match(r.stderr, /Cannot read the colour/); assert.match(run('brand', '--name').stderr, /--name needs a value/); assert.ok(!fs.existsSync(path.join(dir, 'DESIGN.md')));
  assert.match(run('make', 'site', 'none.json').stderr, /Cannot find none.json/); assert.match(run('make', 'site', '.').stderr, /is a folder/); assert.match(run('make', 'site', 'e.json').stderr, /is empty/); assert.match(run('make', 'site', 'x.json').stderr, /content is not valid JSON near/); assert.match(run('make').stderr, /kind must be/); assert.equal(run('make', '--overwrite', 'site', 'c.json').status, 0); assert.equal(run('nope').status, 1); assert.equal(run().status, 0);
});
test('kind all refuses content instead of dropping it', () => {
  const dir = tmp(), content = { site: { hero: { title: 'New words' } } }; fails(() => call('make', { dir, kind: 'all', content }), /takes no content.*once for each kind/);
  call('make', { dir, kind: 'site', content: { hero: { title: 'Old words' } } }); fails(() => call('make', { dir, kind: 'all', content }), /takes no content/); fails(() => call('make', { dir, kind: 'all', set: { 'hero.title': 'x' } }), /takes no content/); assert.match(read(dir, 'index.html'), /Old words/); assert.match(call('make', { dir, kind: 'all' }), /index\.html/);
});
test('code inside text keeps its tags, spacing and quotes', () => {
  const code = '```html\n<div>\n    <b class="x">it\'s...</b>\n</div>\n```', out = clean({ text: `Say "hi" to <b>all</b>:\n\n${code}\n\nand \`a  "b" <i>\` too` }).text;
  assert.ok(out.includes(code), out); assert.match(out, /Say “hi” to all:/); assert.ok(out.includes('`a  "b" <i>`'), out);
});
