// One call makes everything: what the shorter session relies on.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { call, TOOLS } from '../lib/tools.mjs';
import { KINDS } from '../lib/make.mjs';
import { LOOKS } from '../lib/looks.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-session-')), read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8'), has = (d, f) => fs.existsSync(path.join(d, f)), saved = (d, k) => JSON.parse(read(d, `.goldbeater/${k}.json`));
const site = { hero: { title: 'Wine in the old pharmacy', text: 'Eighteen seats at the bar.', cta: 'Book a table' }, list: { title: 'Menu', items: [{ name: 'Smoked almonds', price: '$6' }] } }, doc = { title: 'Hiring the back room', sections: [{ title: 'The room', text: 'It seats 22.' }] }, brand = { name: 'Harrow & Quince', what: 'a wine bar', look: 'oxblood' };

test('one call takes the brand and every kind, and the reply is short', () => {
  const dir = tmp(), t = call('make', { dir, brand, site, doc, game: { words: ['Almonds', 'Anchovy', 'Leeks', 'Terrine', 'Mussels', 'Lamb', 'Cheeses', 'Tart'] } });
  for (const f of ['index.html', 'document.html', 'game.html']) assert.match(read(dir, f), /Harrow &amp; Quince/, f); assert.match(read(dir, 'DESIGN.md'), /look: oxblood/);
  assert.match(t, /^Made index\.html, document\.html, game\.html for Harrow & Quince, oxblood look\./); assert.ok(t.length < 520, `${t.length} characters`);
});
test('content may come as text, or under a common name', () => {
  let dir = tmp(); call('make', { dir, brand: JSON.stringify(brand), website: JSON.stringify(site), report: '```json\n' + JSON.stringify(doc) + '\n```' }); assert.ok(has(dir, 'index.html') && has(dir, 'document.html'));
  dir = tmp(); call('make', { dir, art: true }); assert.ok(has(dir, 'artwork.js'));
});
test('the older calls still work', () => {
  const dir = tmp(); call('brand', { dir, ...brand }); assert.match(call('slots', { kind: 'site' }), /hero/);
  assert.match(call('make', { dir, kind: 'site', content: site }), /Made index\.html for Harrow & Quince \(oxblood\)\. Check \d+\/100/); assert.match(call('make', { dir, kind: 'site', set: { 'hero.title': 'New words' } }), /Made index\.html/); assert.match(read(dir, 'index.html'), /New words/); assert.match(call('make', { dir, kind: 'all' }), /index\.html/);
});
test('one bad part does not cost the others, and says what to send again', () => {
  const dir = tmp(), t = call('make', { dir, brand, site, doc: { subtitle: 'x' } }); assert.ok(has(dir, 'index.html') && !has(dir, 'document.html')); assert.match(t, /doc was not made: doc needs a title\. Send only that part again\./);
  const none = tmp(); assert.throws(() => call('make', { dir: none, brand, site: {}, doc: {} }), /site was not made[\s\S]*doc was not made[\s\S]*Nothing was written/); assert.deepEqual(fs.readdirSync(none), []);
});
test('a file someone else wrote is never replaced by the one-call form', () => {
  const dir = tmp(); fs.writeFileSync(path.join(dir, 'index.html'), 'mine'); const t = call('make', { dir, brand, site, doc }); assert.match(t, /site was not made: index\.html already exists.*Ask the user/); assert.equal(read(dir, 'index.html'), 'mine'); assert.ok(has(dir, 'document.html'));
  call('make', { dir, site, overwrite: true }); assert.ok(fs.readdirSync(path.join(dir, '.goldbeater/backup')).some((f) => fs.readFileSync(path.join(dir, '.goldbeater/backup', f), 'utf8') === 'mine'));
});
test('set reaches several files, and an unclear path says how to write it', () => {
  const dir = tmp(); call('make', { dir, brand, site, doc: { ...doc, footer: 'Old foot' } }); call('make', { dir, set: { 'site.hero.title': 'A new line', 'doc.footer': null } }); assert.match(read(dir, 'index.html'), /A new line/); assert.doesNotMatch(read(dir, 'document.html'), /Old foot/);
  assert.throws(() => call('make', { dir, set: { 'hero.title': 'x' } }), /such as "site\.hero\.title"\. Made here: site, doc/);
  const one = tmp(); call('make', { dir: one, brand, site }); call('make', { dir: one, set: { 'hero.title': 'Only one file' } }); assert.match(read(one, 'index.html'), /Only one file/);
});
test('a slip in the brand is put right instead of refused, and a new look reaches files made before', () => {
  const dir = tmp(), t = call('make', { dir, brand: { name: 'H', what: 'a wine bar', look: 'elegant', color: 'burgundy' }, site }); assert.match(t, /no look called "elegant", so oxblood was used/); assert.match(t, /colour "burgundy" was left out/);
  call('make', { dir, brand: { look: 'press' }, doc }); assert.match(read(dir, 'index.html'), /Libre Franklin/); call('make', { dir, brand: { look: 'lagoon' } }); assert.match(read(dir, 'document.html'), /Red Hat/);
  assert.match(call('make', { dir: tmp(), site }), /No brand name was sent/);
});
test('buttons find the phone and the pages made beside them, and a url that was sent is kept', () => {
  const dir = tmp(); call('make', { dir, brand, doc, site: { ...site, hero: { title: 'T', cta: 'Call the bar', cta2: 'Read the hiring guide' }, visit: { phone: '555 0148' }, close: { title: 'Come', cta: { label: 'Get the guide', url: '/guide' } } } });
  const c = saved(dir, 'site'); assert.equal(c.hero.cta.url, 'tel:5550148'); assert.equal(c.hero.cta2.url, 'document.html'); assert.equal(c.close.cta.url, '/guide');
  call('make', { dir, site: { ...site, hero: { title: 'T', cta: 'Read the hiring guide' } } }); assert.equal(saved(dir, 'site').hero.cta, 'Read the hiring guide');
});
test('a menu sent as a software screen loses no rows, and middle dots cost no second call', () => {
  const dir = tmp(), rows = Array.from({ length: 8 }, (_, i) => ({ name: `Dish ${i + 1}`, value: `$${i + 6}` })), t = call('make', { dir, brand, site: { hero: site.hero, product: { title: 'Menu', rows }, footer: 'Harrow · 41 Tallow Street · 555 0148' } });
  for (const r of rows) assert.ok(read(dir, 'index.html').includes(r.name), r.name); assert.doesNotMatch(t, /only the first|middle dots/); assert.match(read(dir, 'index.html'), /Harrow, 41 Tallow Street, 555 0148/);
});
test('nothing to make says what can be made, and writes nothing', () => { const dir = tmp(); assert.throws(() => call('make', { dir }), /Nothing to make: kind must be one or more of site/); assert.deepEqual(fs.readdirSync(dir), []); });
test('the tool text shows every kind, every look and no more than its budget', () => {
  const m = TOOLS.find((t) => t.name === 'make').inputSchema; for (const k of KINDS) assert.ok(m.properties[k], k); for (const l of Object.keys(LOOKS)) assert.match(m.properties.brand.description, new RegExp(`\\b${l} \\(`)); assert.deepEqual(m.required, ['dir']); assert.ok(TOOLS.length <= 4); assert.ok(JSON.stringify(TOOLS).length / 4 < 900);
});
test('every part named in the tool text has a slot', () => {
  const dir = tmp(), L = [{ title: 'T', text: 'x' }], t = call('make', { dir, brand,
    site: { hero: { title: 'T', text: 'x', cta: 'Go', cta2: { label: 'More', url: '/more' } }, product: { title: 'P', rows: [{ name: 'a', text: 'b', status: 'c', value: 'd' }] }, facts: [{ value: '1', label: 'a' }], features: { title: 'F', items: L }, steps: { title: 'S', items: L }, list: { title: 'L', items: [{ name: 'a', text: 'b', price: '$1' }] }, plans: { title: 'P', items: [{ name: 'a', price: '$1', per: 'month', text: 'b', points: ['c'], cta: 'Buy', best: true }] }, quote: { text: 'q', by: 'b' }, faq: [{ q: 'q', a: 'a' }], visit: { address: 'a', hours: [['Mon', '9-5']], phone: '555 0148', email: 'a@b.co' }, close: { title: 'c', text: 't', cta: 'Go' }, footer: 'f' },
    doc: { title: 'T', subtitle: 's', author: 'a', date: 'd', summary: 's', points: [{ value: '1', label: 'a' }], sections: [{ title: 'S', text: '- x', table: { columns: ['a'], rows: [['1']] }, chart: { title: 'c', unit: '$', items: [{ name: 'a', value: 1 }] }, note: 'n' }], next: [{ what: 'w', who: 'o', when: 'n' }], footer: 'f' },
    app: { title: 'T', item: 'job', unit: '$', fields: [{ name: 'Name', type: 'text' }, { name: 'State', type: 'status', options: ['Open'] }], rows: [['a', 'Open']] },
    dashboard: { title: 'T', note: 'n', kpis: [{ label: 'a', value: '1', change: '+1%', good: 'up' }], series: { title: 's', unit: '$', labels: ['Jan', 'Feb'], lines: [{ name: 'a', values: [1, 2] }] }, breakdown: { title: 'b', unit: '$', items: [{ name: 'a', value: 1 }] }, table: { columns: ['a'], rows: [['1']] }, source: 's' },
    readme: { tagline: 't', intro: 'i', install: 'npm i x', requires: 'Node 22', usage: { text: 't', lang: 'js', code: 'x()' }, features: L, commands: [['a', 'b']], options: [['a', 'b', 'c']], sections: L, license: 'MIT' },
    game: { title: 'T', words: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] }, art: {} });
  assert.doesNotMatch(t, /Not shown|not made/); for (const f of ['index.html', 'document.html', 'app.html', 'dashboard.html', 'README.md', 'game.html', 'artwork.js']) assert.ok(t.includes(f) && has(dir, f), f);
});
