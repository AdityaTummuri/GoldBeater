import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { shell } from '../lib/page.mjs';

const page = (look, o = {}) => shell(resolve({ look }), { title: 'T', css: '', body: '', ...o });
const FONTS = JSON.parse(fs.readFileSync(new URL('../lib/fonts.json', import.meta.url)));

test('a page waits for no style sheet: it carries its own font rules', () => {
  for (const [look, l] of Object.entries(LOOKS)) {
    const h = page(look); assert.doesNotMatch(h, /<link[^>]+stylesheet/, look);
    for (const f of [l.display, l.body]) {
      const at = f.css.replace(/index\.css$/, ''), rules = h.split('@font-face').slice(1).filter((r) => r.includes(at)); assert.ok(rules.length > 1, `${look} ${f.stack}`);
      for (const r of rules) { assert.match(r, /font-display:swap/); assert.match(r, /unicode-range:U\+/); assert.ok(f.stack.includes(/font-family:'([^']+)'/.exec(r)[1])); }
      assert.ok(rules.some((r) => /-latin-(?:wght|400)-normal\.woff2/.test(r)), 'plain letters');
    }
  }
});

test('every font a look names is in fonts.json, at the version it asks for, and matches the package', (t) => {
  const own = new URL('../tools/node_modules/', import.meta.url);
  for (const l of Object.values(LOOKS)) for (const f of [l.display, l.body]) {
    const key = f.css.split('/npm/')[1].replace('/index.css', ''), e = FONTS[key]; assert.ok(e, key);
    const file = new URL(`${key.replace(/@[^@]+$/, '')}/index.css`, own); if (!fs.existsSync(file)) continue;
    const css = fs.readFileSync(file, 'utf8'); for (const [s, range] of Object.entries(e[4])) { assert.ok(css.includes(e[2].replace('*', s)), s); assert.ok(css.replace(/\s+/g, '').includes(range), s); }
    assert.equal(Object.keys(e[4]).length, css.split('@font-face').length - 1, key);
  }
});

test('a font that is not in the list still loads', () => {
  const l = resolve({ look: 'press' }), css = 'https://cdn.jsdelivr.net/npm/@fontsource/none@1.0.0/index.css'; assert.ok(shell({ ...l, body: { ...l.body, css } }, { title: 'T', css: '', body: '' }).includes(`href="${css}"`));
});

test('data files in lib stay small enough to publish', () => { for (const f of fs.readdirSync(new URL('../lib/', import.meta.url))) assert.ok(fs.statSync(new URL(`../lib/${f}`, import.meta.url)).size < 256 * 1024, f); });
