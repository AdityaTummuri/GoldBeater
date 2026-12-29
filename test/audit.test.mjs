import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { call } from '../lib/tools.mjs';
import { langOf } from '../lib/words.mjs';

const made = [], tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-audit-')); made.push(d); return d; }, read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
test.after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAYAAAD4OznHAAAAAAAAAAAAAAAA', 'base64'), SITE = { hero: { title: 'Bread baked before seven' } };

// macOS names screenshots with a narrow no-break space, and people type two spaces
test('a logo whose file name has unusual spaces is shown, and stays on the next remake', () => {
  for (const name of ['Shot at 10.00.00\u202fAM.png', 'my  logo.png']) {
    const dir = tmp(); fs.writeFileSync(path.join(dir, name), PNG);
    const said = call('make', { dir, brand: { name: 'A', logo: name }, site: SITE });
    assert.doesNotMatch(said, /logo was left out/); assert.ok(read(dir, 'index.html').includes(`<img src="${encodeURIComponent(name)}"`), name);
    call('brand', { dir, look: 'press' }); assert.ok(read(dir, 'index.html').includes(encodeURIComponent(name)), `${name} after a restyle`);
  }
});

test('a design.tokens.json that Goldbeater did not make is kept, and replaced only with overwrite and a copy', () => {
  const dir = tmp(), mine = '{"mine":{"$value":"keep"}}\n'; fs.writeFileSync(path.join(dir, 'design.tokens.json'), mine);
  assert.match(call('make', { dir, brand: { name: 'A' }, site: SITE }), /Kept your existing design\.tokens\.json/); assert.equal(read(dir, 'design.tokens.json'), mine);
  call('brand', { dir, look: 'press' }); assert.equal(read(dir, 'design.tokens.json'), mine);
  call('make', { dir, brand: { name: 'A' }, site: SITE, overwrite: true }); assert.match(read(dir, 'design.tokens.json'), /on-surface-quiet/);
  const back = path.join(dir, '.goldbeater/backup'); assert.ok(fs.readdirSync(back).some((f) => f.endsWith('design.tokens.json') && read(back, f) === mine));
  const own = tmp(); call('brand', { dir: own, name: 'B', look: 'press' }); const first = read(own, 'design.tokens.json'); call('brand', { dir: own, look: 'velvet' }); assert.notEqual(read(own, 'design.tokens.json'), first, 'our own file still follows the look');
});

test('make says what it did not read, rather than dropping it', () => {
  const said = call('make', { dir: tmp(), brand: { name: 'A' }, site: SITE, documents: { title: 'x' }, report: { title: 'First report' }, document: { title: 'Second one' } });
  assert.match(said, /documents/); assert.match(said, /report and document/);
  assert.doesNotMatch(call('make', { dir: tmp(), brand: { name: 'A' }, site: SITE, doc: null, note: '' }), /Not read/);
});

test('a CSV that is a link to a file outside the project is said to be outside it', () => {
  const dir = tmp(), other = tmp(); fs.writeFileSync(path.join(other, 'secret.csv'), 'date,amount\n2026-01-01,5\n2026-02-01,7\n'); fs.symlinkSync(path.join(other, 'secret.csv'), path.join(dir, 'sales.csv'));
  assert.match(call('make', { dir, brand: { name: 'A' }, dashboard: { csv: 'sales.csv' } }), /outside this project/);
  fs.writeFileSync(path.join(dir, '..in.csv'), read(other, 'secret.csv'));
  assert.doesNotMatch(call('make', { dir, brand: { name: 'A' }, dashboard: { csv: '..in.csv' } }), /outside this project/);
});

test('Chinese (Traditional) is not read as Simplified, and Brazil keeps its Portuguese', () => {
  assert.equal(langOf('Chinese (Traditional)'), 'zh-Hant'); assert.equal(langOf('Chinese (Simplified)'), 'zh-Hans'); assert.equal(langOf('Portuguese (Brazil)'), 'pt-BR'); assert.equal(langOf('Chinese'), 'zh-Hans');
});

test('the command line help names every kind make takes', () => {
  const help = execFileSync(process.execPath, [fileURLToPath(new URL('../cli.mjs', import.meta.url)), 'help'], { encoding: 'utf8' });
  for (const line of ['slots', 'make']) for (const kind of ['site', 'app', 'dashboard', 'doc', 'readme', 'game', 'art']) assert.match(help, new RegExp(`goldbeater ${line} [a-z|]*\\b${kind}\\b`), `${line} ${kind}`);
});
test('check with fix keeps a byte-for-byte copy of the file it rewrites', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-fix-')), f = path.join(dir, 'a.css'), was = 'a{height:100vh}\n'; fs.writeFileSync(f, was);
  const said = call('check', { path: f, fix: true }), b = path.join(dir, '.goldbeater/backup');
  assert.match(said, /old file is in \.goldbeater\/backup/); assert.notEqual(fs.readFileSync(f, 'utf8'), was); assert.equal(fs.readFileSync(path.join(b, fs.readdirSync(b)[0]), 'utf8'), was);
});
