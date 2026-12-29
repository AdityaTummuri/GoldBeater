// Backdrops and tallies: the choices a model can make so that a site belongs to its subject.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { call, TOOLS } from '../lib/tools.mjs';
import { BACKDROPS, shape } from '../lib/shape.mjs';
import { runtime } from '../lib/art.mjs';
import { LOOKS } from '../lib/looks.mjs';
import { contrast } from '../lib/color.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-creative-'));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
let n = 0; const make = (site, look = 'velvet') => { const dir = path.join(root, `p${n++}`); fs.mkdirSync(dir); const reply = call('make', { dir, brand: { name: 'Halvard', look }, site }); return { dir, reply, html: fs.readFileSync(path.join(dir, 'index.html'), 'utf8') }; };
const SITE = { hero: { title: 'A storm, kept in glass', cta: 'Write to us' }, facts: [{ value: '900', label: 'numbered bottles', tally: true }, { value: '$180', label: 'price', tally: true }], features: [{ title: 'Sea salt', text: 'From the North Sea.' }], close: { title: 'On sale 12 March', cta: 'Write to us' } };

test('the model is told of the backdrops, the tally and what a site already does', () => {
  const said = TOOLS.find((t) => t.name === 'make').inputSchema.properties.site.description;
  assert.ok(said.includes(BACKDROPS.join('|'))); assert.match(said, /tally/); assert.match(said, /motion, sound/);
  assert.match(make(SITE).reply, /live artwork[^.]*sound button/);
});

test('a backdrop fills the first screen and the close, and reads on every look', () => {
  for (const [i, look] of Object.keys(LOOKS).entries()) {
    const back = BACKDROPS[i % BACKDROPS.length], { html } = make({ ...SITE, backdrop: back }, look);
    assert.equal(html.split(`data-fx="${back}"`).length, 3, look); assert.match(html, /class="hero curtain/); assert.match(html, /class="end e-veil/); assert.doesNotMatch(html, / data-s="/);
    assert.ok(html.includes(`"${back}":`), 'its shader is in the page');
    const v = (k) => new RegExp(`--${k}:(#[0-9a-f]{6})`).exec(html)[1];
    assert.ok(contrast(v('hero-ink'), v('hero')) >= 7, look);
  }
});

test('every backdrop name has a shader', () => { for (const b of BACKDROPS) assert.doesNotMatch(runtime([b]), /undefined/, b); });

test('a backdrop can be added later with set, and an unknown one is named, not written', () => {
  const { dir } = make(SITE);
  call('make', { dir, set: { 'site.backdrop': 'Storm' } }); assert.match(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /data-fx="storm"/);
  const got = shape('site', { hero: { title: 'T' }, backdrop: '"><script>' }); assert.equal(got.content.backdrop, undefined); assert.match(got.notes.join(), /not one of storm/);
});

test('a tally draws a whole number as marks, and nothing else', () => {
  const { html } = make(SITE);
  assert.equal(html.split('<i></i>').length - 1, 900); assert.match(html, /class="tally many" aria-hidden="true"/);
  for (const value of ['1001', '12,000', '$180', '1']) assert.doesNotMatch(make({ hero: { title: 'T' }, facts: [{ value, label: 'x', tally: true }] }).html, /tally/, value);
  assert.doesNotMatch(make({ hero: { title: 'T' }, facts: [{ value: '61', label: 'clocks' }] }).html, /tally/);
});
