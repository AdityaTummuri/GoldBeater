// The composed designs: whatever the seed, the page is readable, whole and unlike the last one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SAMPLES } from '../lib/samples.mjs';
import { make } from '../lib/make.mjs';
import { call, TOOLS } from '../lib/tools.mjs';
import { readBrand } from '../lib/brand.mjs';
import { contrast } from '../lib/color.mjs';
import { MOVES, SKIN, PAGE, alike, count, design, differ, faults, fresh } from '../lib/compose/index.mjs';
import { composed, fit, outline } from '../lib/compose/site.mjs';
import { lch, toLch } from '../lib/compose/oklch.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-compose-')), read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const BRIEFS = Object.values(SAMPLES), seeds = (n, from = 2) => Array.from({ length: n }, (_, i) => from + i * 37);
const page = (b, c, seed, lang, pics) => composed({ ...b, design: seed }, c, pics, lang), words = (html) => html.replace(/<script>[\s\S]*?<\/script>/g, '');
const structure = (f) => [f.nav, f.hero, f.head, f.seam, f.close, f.foot, f.secs].join('|');

test('every axis has a move that is always allowed, so a deal can never come up empty', () => {
  for (const axis of [...SKIN, ...PAGE, 'surface'].filter((k) => k !== 'art')) assert.ok(MOVES[axis].some((m) => !m.ok && !m.loud), axis);
  for (const backdrop of ['', 'storm', 'stars', 'embers', 'waves']) assert.ok(MOVES.art.some((m) => m.ok({ c: { backdrop } })), `art with ${backdrop || 'no'} backdrop`);
  for (const key of ['facts', 'features', 'steps', 'list', 'plans', 'faq', 'quote', 'visit']) for (const n of [1, 2, 3, 7]) assert.ok(MOVES.comp.filter((m) => m.ok({ s: { key, n, texts: false, len: 0, tlen: 99 }, t: {}, c: {} })).length >= (n > 1 || key === 'quote' || key === 'visit' ? 2 : 1), `${key} of ${n}`);
  const c = count(); assert.ok(Object.keys(c.axes).length >= 16); assert.ok(c.pages > 50000 && c.skins > 1e6);
});

test('many seeds, every brief: nothing unreadable, nothing missing, nothing that is not a number', () => {
  for (const s of BRIEFS) for (const seed of seeds(40)) {
    const { html, design: D } = page(s.brand, s.site, seed); assert.deepEqual(faults(D), [], `${s.brand.name} ${seed}`);
    for (const [n, g] of Object.entries(D.look.S)) { assert.ok(contrast(g.ink, g.bg) >= 4.5 && contrast(g.mut, g.bg) >= 4.5 && contrast(g.on, g.field) >= 4.5 && contrast(g.link, g.bg) >= 4.5, `${n} ${seed}`); assert.ok(contrast(g.field, g.bg) >= 3, `${n} field ${seed}`); }
    assert.ok(contrast(D.look.S.plain.ink, D.look.S.plain.bg) >= 7, `body text ${seed}`);
    assert.doesNotMatch(words(html), /NaN|undefined|Infinity|\[object|\bnull\b/, `${s.brand.name} ${seed}`); assert.match(html, /<h1 style="--s:clamp\(\d+px,[\d.]+vw,\d+px\);--p:clamp/);
    assert.ok(html.includes(`>${s.site.hero.title.replace(/'/g, '&#39;')}</span></h1>`)); assert.equal((html.match(/<h1/g) || []).length, 1);
  }
});

test('any brand colour, however hard to read on, still gives a readable page', () => {
  for (const color of ['#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b', '#ff0000', '#7f7f7f']) for (const seed of seeds(40, 5)) {
    const D = design({ name: 'Odd', what: 'a shop', color, design: seed }, outline({ name: 'Odd' }, SAMPLES.orchard.site)); assert.deepEqual(faults(D), [], `${color} ${seed}`);
  }
  for (const h of ['#ff0000', '#00a86b', '#123456', '#fefefe']) { const [L, C, H] = toLch(h); assert.equal(lch(L, C, H), h); } assert.match(lch(0.7, 0.9, 140), /^#[0-9a-f]{6}$/); // out of range loses strength, not validity
});

test('designs for one brief differ in structure, not only in colour and type', () => {
  const s = SAMPLES.orchard, view = outline(s.brand, s.site), all = seeds(60).map((seed) => design({ ...s.brand, design: seed }, view).fp);
  assert.ok(new Set(all.map(structure)).size >= 55, 'nearly every seed is its own structure');
  for (const [k, n] of [['hero', 6], ['nav', 5], ['head', 4], ['seam', 4], ['close', 4], ['foot', 4], ['type', 8], ['ground', 3], ['secs', 40]]) assert.ok(new Set(all.map((f) => f[k])).size >= n, `${k}: ${new Set(all.map((f) => f[k])).size}`);
  let apart = 0, pairs = 0; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { pairs++; if (differ(all[i], all[j]) >= 3) apart++; } assert.ok(apart / pairs > 0.9, `${apart} of ${pairs} pairs differ in three parts or more`);
});

test('a design that is too like an earlier one is passed over', () => {
  const s = SAMPLES.alloy, view = outline(s.brand, s.site), seen = [];
  for (let i = 0; i < 16; i++) { const seed = fresh(s.brand, seen, 500 + i, view), f = design({ ...s.brand, design: seed }, view).fp; assert.ok(!seen.some((x) => alike(x, f)), `design ${i}`); seen.push(f); }
  const a = seen[0]; assert.ok(alike(a, { ...a, type: 'x', ground: 'y', shape: 'z', texture: 'q', art: 'r' }), 'a new skin on the same structure is the same design');
});

test('content is data in every composition', () => {
  const bad = '<img src=x onerror=1>"\'><script>alert(1)</script>', soil = (v) => (typeof v === 'string' ? v + bad : Array.isArray(v) ? v.map(soil) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'best' ? x : soil(x)])) : v);
  for (const s of [SAMPLES.orchard, SAMPLES.alloy]) for (const seed of seeds(30, 3)) {
    const html = words(page({ ...s.brand, name: s.brand.name + bad }, soil(s.site), seed).html);
    assert.ok(!html.includes('<img src=x') && !html.includes('<script>alert') && !/"'>/.test(html.replace(/<style>[\s\S]*?<\/style>/, '')), `${s.brand.name} ${seed}`);
  }
});

test('layout cannot break: tracks shrink, the longest word fits, nothing is hidden before it moves', () => {
  assert.match(fit('Rindfleischetikettierungsüberwachung leicht', 0.5, [50, 100, 4]), /^--s:clamp\(34px,2\.\d+vw,100px\)/); // 50vw over 36 letters of half an em
  for (const s of BRIEFS) for (const seed of seeds(12, 9)) {
    const html = page(s.brand, s.site, seed).html, css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
    for (const [, v] of css.matchAll(/grid-template-columns:([^;}]+)/g)) assert.doesNotMatch(v.replace(/minmax\(0,[^()]*(?:\([^()]*\))?[^()]*\)/g, ''), /\dfr|var\(--[ab]\)/, v);
    assert.doesNotMatch(css, /100vw|opacity:0[;}]|visibility:hidden|transition:all/); assert.match(css, /overflow-x:clip/); assert.match(css, /@media print/);
    const [still, moving = ''] = css.split('@media screen and (prefers-reduced-motion:no-preference){'); assert.doesNotMatch(still, /cm-/); assert.match(css, /prefers-reduced-motion:reduce/);
    if (moving) assert.doesNotMatch(moving.split('\n')[0], /opacity|visibility/);
    assert.doesNotMatch(html, /<(?:link|script)[^>]+(?:href|src)="http(?!s:\/\/cdn\.jsdelivr\.net)/);
  }
});

test('the content decides what a design may do', () => {
  const s = SAMPLES.alloy, pics = new Map([['a.jpg', { url: 'a.jpg', size: [1200, 800] }]]);
  for (const seed of seeds(40)) {
    const soft = page(s.brand, s.site, seed); assert.ok(['split', 'ledge', 'corridor', 'billboard'].includes(soft.design.picks.hero.id), `a product panel has a place: ${soft.design.picks.hero.id}`); assert.match(soft.html, /class="vis pn"><figure class="panel"/);
    const shot = page({ name: 'Kiln', what: 'pottery' }, { hero: { title: 'Pots fired on Thursdays', image: { src: 'a.jpg', alt: 'A kiln' } }, features: ['One', 'Two', 'Three'] }, seed, '', pics); assert.match(shot.html, /<img src="a\.jpg" alt="A kiln" width="1200"/);
    const bare = page({ name: 'Kiln', what: 'pottery' }, { hero: { title: 'Pots fired on Thursdays' } }, seed); assert.doesNotMatch(bare.html, /class="end|<nav|figure class="fg"|class="ix"><\/ul>/); assert.notEqual(bare.design.picks.hero.id, 'index');
    const told = page(SAMPLES.orchard.brand, SAMPLES.orchard.site, seed); if (told.design.picks.hero.id === 'figure') assert.equal((told.html.match(/>46</g) || []).length, 1, 'the figure in the hero is not said twice');
    assert.equal((told.html.match(/class="sec [^"]*s-field/g) || []).length <= 1, true); for (let i = 1; i < told.design.sections.length; i++) assert.notEqual(told.design.sections[i].comp.id, told.design.sections[i - 1].comp.id);
  }
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 11]) for (const most of [3, 4]) { const k = MOVES.comp.find((m) => m.id === 'grid').cols({ n }, most); assert.ok(k <= most && k >= 1 && (n % k !== 1 || n === 7 || n === 11 || k === 1), `${n} in ${k}`); }
});

test('other languages and right to left', () => {
  for (const lang of ['ar', 'he', 'ja', 'zh', 'ko', 'hi', 'th', 'de', 'fr', 'es', 'ru']) for (const seed of seeds(6, 4)) {
    const { html, design: D } = page(SAMPLES.oxblood.brand, SAMPLES.oxblood.site, seed, lang); assert.deepEqual(faults(D), []); assert.match(html, new RegExp(`<html lang="${lang}"${['ar', 'he'].includes(lang) ? ' dir="rtl"' : ''}>`)); assert.doesNotMatch(words(html), /NaN|undefined/);
    assert.doesNotMatch(/<style>([\s\S]*?)<\/style>/.exec(html)[1], /(?:margin|padding|border)-(?:left|right)|[^-]left:|[^-]right:|text-align:(?:left|right)/, 'sides are named by reading direction');
  }
});

test('a design is stored, comes back the same, can be dealt again, and gives way to a named look', () => {
  const dir = tmp(), s = SAMPLES.lagoon; assert.match(call('make', { dir, brand: s.brand, site: s.site }), /its own design \(no\. \d+\)/);
  const md = read(dir, 'DESIGN.md'), b = readBrand(dir), first = read(dir, 'index.html'); assert.match(md, /^design: \d+$/m); assert.match(md, /^moves: "loud=\S+ ground=\S+ .*hero=\S+ .*features=\S+\/\S+/m); assert.ok(b.design > 1); assert.match(first, /class="hero x-/);
  make({ dir, kind: 'site' }); assert.equal(read(dir, 'index.html'), first, 'remaking changes nothing'); assert.equal(read(dir, 'DESIGN.md'), md);
  make({ dir, kind: 'site', set: { 'hero.title': 'A new line for the coast' } }); assert.equal(readBrand(dir).moves, b.moves, 'new words keep the design');
  const view = outline(b, s.site), was = design(b, view).fp; assert.match(call('brand', { dir, look: 'new' }), /its own design/); const now = readBrand(dir);
  assert.notEqual(now.design, b.design); assert.notEqual(read(dir, 'index.html'), first); assert.ok(structure(design(now, view).fp) !== structure(was));
  assert.match(call('brand', { dir, look: 'oxblood' }), /oxblood look/); assert.doesNotMatch(read(dir, 'DESIGN.md'), /^design:/m); assert.doesNotMatch(read(dir, 'index.html'), /class="hero x-/);
  const two = [tmp(), tmp()].map((d) => { make({ dir: d, kind: 'site', content: s.site, brand: s.brand }); return readBrand(d).design; }); assert.notEqual(two[0], two[1], 'the same brief twice is two designs');
  const same = [tmp(), tmp()].map((d) => { make({ dir: d, kind: 'site', content: s.site, brand: { ...s.brand, design: 77 } }); return read(d, 'index.html'); }); assert.equal(same[0], same[1], 'the same seed is the same page');
});

test('the other kinds and the eight looks go on as before', () => {
  const dir = tmp(), s = SAMPLES.alloy; make({ dir, kind: 'site', content: s.site, brand: { ...s.brand, look: 'alloy' } }); assert.doesNotMatch(read(dir, 'DESIGN.md'), /^design:/m); assert.doesNotMatch(read(dir, 'index.html'), /class="hero x-/);
  const own = tmp(); make({ dir: own, kind: 'site', content: s.site, brand: { ...s.brand, design: 31 } }); const r = make({ dir: own, kind: 'doc', content: { title: 'Report', summary: 'Short.' } }); assert.ok(r.score >= 90); assert.match(read(own, 'document.html'), /<h1/);
  assert.ok(TOOLS.length <= 4 && JSON.stringify(TOOLS).length / 4 < 900);
});
