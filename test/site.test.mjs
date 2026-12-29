// Website renderer and living artwork.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { site } from '../lib/site.mjs';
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
  assert.deepEqual(end({ hero, close, plans }), []); assert.deepEqual(end({ hero: { title: 'Hi', cta: { label: 'x', url: 'https://e.co' } }, plans }), ['https://e.co']);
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
