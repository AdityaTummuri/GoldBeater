// Website renderer and living artwork.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { site } from '../lib/site.mjs';
import { game } from '../lib/game.mjs';
import { LOOKS, resolve, turn } from '../lib/looks.mjs';
import { artwork, runtime } from '../lib/art.mjs';
import { SAMPLES } from '../lib/samples.mjs';
import { contrast } from '../lib/color.mjs';
import { check } from '../lib/check.mjs';

const looks = Object.keys(LOOKS), COLORS = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b'];
const build = (look, c, b = {}) => site(resolve({ look, ...b }), { name: 'Test', look, ...b }, c);
const part = (html, open, close = '</section>') => { const i = html.indexOf(open); assert.ok(i >= 0, `no ${open}`); return html.slice(i, html.indexOf(close, i)); };
const hrefs = (s) => [...s.matchAll(/class="btn[^"]*" href="([^"]*)"/g)].map((m) => m[1]);

test('a button never leads to the section that holds it, or to nothing', () => {
  const plans = [{ name: 'One', price: '$1', cta: 'Take one' }], close = { title: 'Go', cta: 'Book' }, hero = { title: 'Hi', cta: 'Book' };
  const cases = [{ hero }, { hero, plans }, { hero, plans, close }, { hero, visit: { address: '1 Road' }, close }, { hero, plans, visit: { phone: '555 01' }, close }, { hero, plans, visit: { email: 'a@b.co' }, close }, { hero: { ...hero, cta: { label: 'Book', url: 'https://example.com' } }, plans, close }, ...Object.values(SAMPLES).map((s) => s.site)];
  for (const look of looks) for (const c of cases) {
    const html = build(look, c), at = `${look} ${JSON.stringify(c).slice(0, 90)}`;
    for (const m of html.matchAll(/<section[^>]*id="([^"]+)"[\s\S]*?<\/section>/g)) for (const h of hrefs(m[0])) assert.notEqual(h, '#' + m[1], at);
    for (const h of hrefs(html)) if (h[0] === '#') { assert.ok(html.includes(`id="${h.slice(1)}"`), `${h} is missing, ${at}`); if (h === '#contact') assert.ok(hrefs(part(html, 'id="contact"')).length, `#contact is a dead end, ${at}`); }
  }
  const end = (c) => hrefs(part(build('alloy', c), 'id="contact"'));
  assert.deepEqual(end({ hero, close, visit: { address: 'x', email: 'a@b.co' } }), ['mailto:a@b.co']); assert.deepEqual(end({ hero, close, visit: { phone: '+1 (555) 01' } }), ['tel:+155501']);
  assert.deepEqual(end({ hero, close, plans }), ['#prices'], 'the last button goes where the first one goes'); assert.deepEqual(end({ hero, close }), []); assert.deepEqual(end({ hero: { title: 'Hi', cta: { label: 'x', url: 'https://e.co' } }, plans }), ['https://e.co']);
  assert.deepEqual(hrefs(part(build('alloy', { hero, plans, visit: { address: 'x' } }), 'id="prices"')), ['#visit']);
});
test('two hero buttons go to two places, matched to their words', () => {
  const at = (look) => hrefs(part(build(look, SAMPLES[look].site), 'class="acts"', '</div>'));
  assert.deepEqual(at('oxblood'), ['#visit', '#tonight']); assert.deepEqual(at('porcelain'), ['#the-collection', '#visit']); assert.equal(at('lagoon')[0], '#trips'); assert.equal(at('signal')[0], '#places');
  for (const look of looks) { const h = at(look); assert.equal(new Set(h).size, h.length, `${look} ${h}`); }
});

// A tiny stand-in for the browser: enough to see whether the artwork starts, stops and frees its context.
function fakeBrowser() {
  const log = { draws: 0, contexts: 0, lost: 0, frames: new Map(), n: 0 }, defined = {}, handlers = {};
  const gl = () => new Proxy({ getExtension: () => ({ loseContext: () => log.lost++ }), getProgramParameter: () => true, drawArrays: () => log.draws++, getUniformLocation: () => 1 }, { get: (t, k) => t[k] ?? (/^[A-Z_]+$/.test(String(k)) ? 1 : () => ({})) });
  class HTMLElement { constructor() { this.style = {}; this.kids = []; this.isConnected = false; } get firstChild() { return this.kids[0]; } append(k) { this.kids.push(k); k.parentNode = this; } getAttribute() { return null; } }
  const canvas = () => ({ dataset: {}, style: {}, width: 300, height: 150, setAttribute() {}, getContext: (k) => (k === '2d' ? { drawImage() {} } : (log.contexts++, gl())), getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }) });
  class Obs { observe() {} unobserve() {} disconnect() {} }
  const w = { HTMLElement, customElements: { define: (n, c) => { defined[n] = c; }, get: (n) => defined[n] }, document: { createElement: canvas, querySelectorAll: () => [], readyState: 'complete', hidden: false }, matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ display: 'block', getPropertyValue: () => '' }), devicePixelRatio: 1, IntersectionObserver: Obs, ResizeObserver: Obs, Event: class {}, queueMicrotask, addEventListener: (n, f) => { (handlers[n] ??= []).push(f); }, dispatchEvent: () => {}, requestAnimationFrame: (f) => { log.frames.set(++log.n, f); return log.n; }, cancelAnimationFrame: (i) => log.frames.delete(i) };
  const tick = () => { const f = [...log.frames.values()]; log.frames.clear(); f.forEach((x) => x(16)); };
  return { w, log, tick, make: () => new defined['brand-art'](), on: (e) => { e.isConnected = true; e.connectedCallback(); }, off: (e) => { e.isConnected = false; e.disconnectedCallback?.(); } };
}
test('brand-art starts when it is added late, and stops and frees its context when removed', async () => {
  const b = fakeBrowser(); vm.runInNewContext(artwork(resolve({ look: 'alloy' }), 3), b.w); vm.runInNewContext(artwork(resolve({ look: 'alloy' }), 3), b.w); // loading it twice is harmless
  assert.equal(b.log.contexts, 0, 'no context until there is something to draw');
  const a = b.make(), c = b.make(); b.on(a); assert.ok(b.log.draws >= 1, 'drawn at once'); const n = b.log.draws; b.tick(); assert.ok(b.log.draws > n, 'and it moves');
  b.on(c); assert.equal(b.log.contexts, 1, 'one shared context'); b.off(a); await null; await null; assert.equal(b.log.lost, 0);
  b.off(c); b.on(c); await null; await null; assert.equal(b.log.lost, 0, 'a move is not a removal'); assert.equal(c.kids.length, 1);
  b.off(c); await null; await null; assert.equal(b.log.lost, 1); assert.equal(b.log.frames.size, 0, 'no frames left running');
  const d = b.log.draws; b.on(a); assert.ok(b.log.draws > d, 'it can come back'); assert.equal(b.log.contexts, 2);
});
test('every look names structure that exists, and no two looks share a page', () => {
  const src = fs.readFileSync(new URL('../lib/site.mjs', import.meta.url), 'utf8'), block = (n) => src.slice(src.indexOf(`const ${n} = {`), src.indexOf('\n};', src.indexOf(`const ${n} = {`)));
  for (const [set, key] of [['HEROES', 'hero'], ['FEATURES', 'features'], ['LISTS', 'list'], ['FAQS', 'faq'], ['ENDS', 'end'], ['NAVS', 'nav']]) for (const look of looks) assert.match(block(set), new RegExp(`\\n  (?:get )?${LOOKS[look][key]}(?::|\\()`), `${look} ${key}`);
  for (const key of ['hero', 'features', 'list', 'end']) assert.equal(new Set(looks.map((k) => LOOKS[k][key])).size, looks.length, key);
});
test('the inverted section is readable in every look and colour, and its best plan stands out', () => {
  for (const look of looks) for (const color of COLORS) {
    const l = resolve({ look, color }), t = turn(l), at = `${look} ${color}`;
    for (const [a, b] of [['ink', 'bg'], ['mut', 'bg'], ['link', 'bg'], ['on', 'field'], ['on-block', 'block']]) assert.ok(contrast(t[a], t[b]) >= 4.4, `${at} ${a} on ${b} ${contrast(t[a], t[b]).toFixed(2)}`);
    assert.ok(contrast(t.block, t.bg) >= 2, `${at} best plan on its ground`); assert.ok(contrast(l.onBlock, l.block) >= 4.4, `${at} block`);
  }
  const plans = [{ name: 'A', price: '$1' }, { name: 'B', price: '$2', best: true }], html = (c) => build('oxblood', { hero: { title: 'x' }, ...c });
  assert.match(html({ plans }), /class="plans band flip"/); assert.doesNotMatch(html({ plans, list: [{ name: 'a' }] }), /class="plans band flip"/);
});
test('a pale brand colour keeps the large areas and leaves buttons readable', () => {
  const html = build('press', { hero: { title: 'x', cta: { label: 'Go', url: '#a' } }, quote: { text: 'q' } }, { color: '#ffff00' });
  assert.match(html, /--block:#ffff00/); assert.match(html, /--field:#0a0a0a/);
  for (const color of ['#000000', '#ffffff', '#ffff00', '#7a1fa2']) { const [a, b] = resolve({ look: 'press', color }).artC; assert.ok(contrast(a, b) >= 1.2, `halftone shows in ${color}`); }
});
test('thin pages, odd shapes and long pages all build', () => {
  for (const look of looks) {
    const bare = build(look, { hero: { title: 'Only a hero' } }); assert.doesNotMatch(bare, /id="contact"|class="menu"|<p><\/p>/, look);
    const odd = build(look, { hero: { title: 'Odd' }, features: ['One', 2, null, { title: 'Three' }], steps: [null], list: [{ title: 'Empty', items: [] }, { title: 'A', items: ['x', { name: 'y', price: 3 }] }, { title: 'A', items: ['z'] }], plans: [null], faq: ['?'], visit: { hours: ['Mon'] }, close: { title: 'End' } });
    assert.doesNotMatch(odd.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''), /undefined|\bnull\b|\[object|NaN/, look); assert.doesNotMatch(odd, /NaN|undefined(?:px|vw|em)/); assert.match(odd, /id="a"[\s\S]*id="a-2"/);
    const ids = [...odd.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, `${look} ids`);
    for (const t of ['守る庭を作る', 'حديقة الحي', 'Donaudampfschifffahrtsgesellschaft', '']) assert.match(build(look, { hero: { title: t } }), /--s:min\(\d+(?:\.\d+)?vw,\d+(?:\.\d+)?svh,\d+px\)/, `${look} ${t}`);
  }
});
test('a headline is set larger when it is shorter, and always inside its column', () => {
  const vw = (t) => +build('signal', { hero: { title: t } }).match(/--s:min\(([\d.]+)vw/)[1];
  assert.ok(vw('Lights on') > vw('Forty kilometres after midnight')); assert.ok(vw('Forty kilometres after midnight') > vw('Everything the neighbourhood association needs to run its community garden'));
});
test('the phone menu works without script, and motion never hides words', () => {
  for (const look of looks) {
    const html = build(look, SAMPLES[look].site); assert.match(html, /<details class="menu"><summary>Menu<\/summary><nav aria-label="Menu">(<a href="#[\w-]+">)/);
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1], frames = [...css.matchAll(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g)].map((m) => m[0]);
    for (const f of frames) assert.doesNotMatch(f, /opacity:(?!1\})|visibility|display/, look); if (frames.length) assert.ok(css.indexOf('@keyframes') > css.indexOf('prefers-reduced-motion:no-preference'));
    const mine = css.slice(css.indexOf('body{--g'), css.indexOf('@media (prefers-reduced-motion:reduce)')); assert.doesNotMatch(mine.replace('right:auto;bottom:auto', ''), /(?:margin|padding|border)-(?:left|right)|[;{](?:left|right):|text-align:(?:left|right)/, `${look} uses logical sides`);
    assert.equal(check(html, 'html').found.filter((x) => x.sev).length, 0, look);
  }
});
test('one labelled sound switch in the footer, off until it is pressed, and none in a game', () => {
  for (const look of looks) {
    const html = build(look, SAMPLES[look].site), foot = html.slice(html.indexOf('<footer')); assert.equal(html.split(' data-gm-sound ').length, 2, look); assert.match(foot, /<button class="gm-s" type="button" role="switch" aria-checked="false" data-gm-sound hidden>Sound<\/button>(?:<\/div>)?<\/footer>/, look);
    assert.match(html, /@keyframes gm-set/); assert.doesNotMatch(html, /"bed":\[\]/, 'the same switch plays the quiet bed'); assert.doesNotMatch(html, /@keyframes (?:lift|rise|unroll|unveil)/, look); const g = game(resolve({ look }), { name: 'T' }, {}); assert.match(g, /@view-transition/); assert.doesNotMatch(g, /data-gm-sound/);
  }
});
test('the hero, and only the hero, carries the scene of its look', () => {
  for (const look of looks) { const html = build(look, SAMPLES[look].site), flat = /press|orchard/.test(look); assert.equal(html.split(' data-s="').length, flat ? 1 : 2, look); assert.equal(html.includes('three@'), !flat, look); if (flat) assert.match(html, /class="gb-frame"/); assert.match(part(html, 'class="hero', '<main>'), flat ? /gb-depth/ : / data-s="/); }
});
test('no brand colour turns a page into something our own checker faults', () => {
  for (const look of looks) for (const color of COLORS) assert.deepEqual(check(build(look, SAMPLES[look].site, { color }), 'html').found.filter((x) => x.sev).map((x) => x.id), [], `${look} ${color}`);
});
test('the header folds into its menu before its words run into each other', () => {
  const fold = (look, name, label) => { const html = build(look, { ...SAMPLES[look].site, hero: { title: 'x', cta: { label, url: 'https://example.com' } } }, { name }); return +html.match(/@media\(max-width:(\d+)px\)\{\.nav\{/)?.[1]; };
  for (const look of looks) {
    assert.equal(fold(look, 'Tally', 'Join'), 860, look);
    assert.ok(fold(look, 'Upper Harbour Growers Association', 'Reserve a plot for the coming season') > (look === 'press' ? 859 : 1023), look);
  }
});
