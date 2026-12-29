// The game: what goes into the page, and the game itself, played here on a pretend page without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { game } from '../lib/game.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { contrast } from '../lib/color.mjs';

const ODD = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b', '#ff0044', '#0a0a0a'];
const page = (c, { look = 'alloy', color = '', name = 'Tally', what = 'invoice software for freelancers' } = {}) => game(resolve({ look, color }), { name, what }, c);
const script = (html) => html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1];
const data = (html) => { let D; const js = script(html); vm.runInNewContext(js.replace(/^\(function play[\s\S]*?\n\}\)\(/, 'got(').replace(/\ntry\{[\s\S]*$/, ''), { got: (d) => { D = d; } }); return JSON.parse(JSON.stringify(D)); };
const MATTER = new URL('../tools/node_modules/matter-js/build/matter.min.js', import.meta.url), hasMatter = fs.existsSync(MATTER);

// A page with just enough of a browser to run the game: elements by id, a clock, and a pen that draws nothing.
function open(html, { matter = false, calm = false, w = 1440, h = 900, store = {}, noStore = false } = {}) {
  const els = {}, on = {}, frames = [], timers = [], log = { errors: [], buzz: 0, said: [] }; let now = 1000;
  const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: [...s].length * 12, actualBoundingBoxAscent: 15 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const el = (id = '') => ({ id, hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, children: id === 'life' ? [0, 1, 2].map(() => el()) : [], firstElementChild: null, offsetWidth: 100, offsetHeight: 240, clientWidth: w, clientHeight: h, listen: {}, classList: { add() {}, remove() {}, toggle() {} }, getContext: () => pen, focus() { doc.activeElement = this; }, addEventListener(n, f) { (this.listen[n] ||= []).push(f); }, closest() { return /^(play|go|pause|snd)$/.test(id) ? this : null; }, getBoundingClientRect: () => (id === 'art' ? { left: w / 2, top: 0, width: w / 2, height: h, right: w, bottom: h } : { left: 0, top: 0, width: w / 2, height: 200, right: w / 2, bottom: 200 }) });
  const doc = { hidden: false, getElementById: (i) => (html.includes(`id="${i}"`) ? els[i] ||= el(i) : null), createElement: () => el(), querySelectorAll: () => [], body: el('body'), documentElement: el('html'), addEventListener: (n, f) => { (on[n] ||= []).push(f); }, fonts: { load: () => Promise.resolve() } };
  const box = { document: doc, console, devicePixelRatio: 2, innerWidth: w, innerHeight: h, performance: { now: () => now }, requestAnimationFrame: (f) => frames.push(f), setTimeout: (f, ms) => timers.push([now + ms, f]), addEventListener: (n, f) => { (on[n] ||= []).push(f); }, matchMedia: (q) => ({ matches: /reduced/.test(q) ? calm : w / h >= 1.05, addEventListener() {} }), CanvasRenderingContext2D: class { roundRect() {} }, navigator: { vibrate: () => { log.buzz++; } } };
  Object.defineProperty(box, 'localStorage', { get() { if (noStore) throw new Error('SecurityError'); return { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }; } });
  box.window = box; const cx = vm.createContext(box); if (matter) vm.runInContext(`var module=undefined,exports=undefined;${fs.readFileSync(MATTER, 'utf8')}`, cx);
  const mark = "mode('start'); size();", src = script(html); assert.ok(src.includes(mark), 'the test hook has a place to go');
  vm.runInContext(src.replace(mark, `window.G={get phase(){return phase},get off(){return hang&&!hang.hold&&t-hang.at>.17?swing(hang)-over().x:null},get n(){return T.length},get points(){return points},get lives(){return lives},get combo(){return combo},get load(){return[sprites.size,bits.length,junk.length,rings.length,ghosts.length]},get tilt(){return Math.max(0,...T.map(b=>Math.abs(b.a)))},drop,shape};${mark}`), cx);
  const fire = (n, e = {}) => { const v = { type: n, preventDefault() { v.stopped = true; }, target: doc.body, ...e }; for (const f of on[n] || []) f(v); return v; };
  const run = (ms, each) => { for (const end = now + ms; now < end;) { now += 1000 / 60; for (const q of timers.splice(0)) (q[0] <= now ? q[1]() : timers.push(q)); for (const f of frames.splice(0)) f(now); if (each?.() === false) return; } };
  const G = box.G, id = (i) => doc.getElementById(i);
  return { G, id, fire, run, store, log, doc, key: (key, target = doc.body, more = {}) => fire('keydown', { key, target, ...more }), start: () => { id('play').onclick(); run(300); },
    // Let go when the block is within "far" of the middle; "far" past 80 is a sure miss.
    play: (blocks, far = 5) => run(blocks * 8000, () => { if (G.phase !== 'play' || G.n >= blocks) return false; if (G.off !== null && Math.abs(G.off) <= far) G.drop(); }),
    lose: () => run(120000, () => { if (G.phase !== 'play') return false; if (G.off !== null && Math.abs(G.off) > 80 + (G.n ? 0 : 40)) G.drop(); }) };
}

test('words arrive in any shape a small model sends', () => {
  assert.deepEqual(data(page({ words: 'Survey, Deposit; Paid' })).words, ['Survey', 'Deposit', 'Paid']);
  assert.deepEqual(data(page({ words: [null, undefined, 42, '', '  ', { name: 'Tiles' }, { title: 'Hours' }, {}, [], { name: { title: 'Deep' } }] })).words, ['42', 'Tiles', 'Hours', 'Deep']);
  for (const words of [null, {}, 7, [], [null], '']) { const w = data(page({ words })).words; assert.deepEqual(w, ['Tally', 'invoice', 'software', 'freelancers'], JSON.stringify(words)); }
  assert.ok(data(page({}, { name: '', what: '' })).words.length); assert.equal(data(page({ words: Array(500).fill('a') })).words.length, 40); assert.equal([...data(page({ words: ['字'.repeat(900)] })).words[0]].length, 60);
  assert.doesNotMatch(page(null).replace(/<script[\s\S]*?<\/script>/g, ''), /undefined|\bnull\b|\[object|NaN/);
});

test('words, title, text and name stay data, inside the script too', () => {
  const nasty = ['</script><script>alert(1)</script>', '<!--<script>', ']]>', '\u2028\u2029', '${alert(1)}', "');alert(1);('", '\\', '\\u003c/script>', '"}],"key":"x', '__proto__', '$&$1$`', '*/alert(1)/*', '<img src=x onerror=alert(1)>', '&lt;b&gt;', '{n}'];
  for (const look of Object.keys(LOOKS)) for (const x of nasty) {
    const html = page({ title: x, text: x, words: [x, x] }, { look, name: x, what: x });
    assert.equal(html.match(/<script/g).length, 2, x); assert.equal(html.match(/<\/script>/g).length, 2, x); assert.equal((html.match(/<!--/g) || []).length, 0, x); assert.doesNotMatch(html, /<img|<b>/, x);
    const D = data(html), flat = x.replace(/\s+/g, ' ').trim(); if (flat) { assert.equal(D.words[0], flat); assert.equal(D.name, flat); } assert.equal(D.alert, undefined);
    const p = open(html); assert.equal(p.G.phase, 'start'); p.start(); assert.equal(p.G.phase, 'play', x);
  }
});

test('lettering on every block reads at 4.5 to 1 in any brand colour, over its shading too', () => {
  for (const look of Object.keys(LOOKS)) for (const color of ODD) {
    const { pal } = data(page({}, { look, color })); assert.ok(pal.length >= 2, `${look} ${color}`);
    for (const c of pal) for (const z of [c.f, c.a, c.b]) assert.ok(contrast(c.t, z) >= 4.5, `${look} ${color} ${c.t} on ${z}: ${contrast(c.t, z)}`);
  }
});

test('plays without Matter.js: stacks, rewards the middle, ends after three misses and keeps the best', () => {
  const p = open(page({ words: ['Survey', 'Deposit', 'Paid', 'Tiles'] })); p.start(); p.play(6);
  assert.equal(p.G.n, 6); assert.equal(p.G.lives, 3); assert.ok(p.G.combo >= 4, `combo ${p.G.combo}`); assert.ok(p.G.points > 12, `points ${p.G.points}`); assert.equal(p.id('n').textContent, String(p.G.points));
  p.lose(); assert.equal(p.G.phase, 'end'); assert.equal(p.G.lives, 0); assert.match(p.id('sum').textContent, /^Tower of \d+ blocks\.$/); assert.match(p.id('more').textContent, /^Your best yet\./); assert.doesNotMatch(p.id('more').textContent, /points/, 'the score stands beside the card'); assert.match(p.id('live').textContent, /points/);
  const [best, high] = Object.values(p.store)[0].split(',').map(Number); assert.equal(best, p.G.points); assert.ok(high > 200);
  p.run(900); assert.equal(p.doc.activeElement, p.id('go')); p.id('go').onclick(); assert.equal(p.G.phase, 'play'); assert.equal(p.G.n, 0); assert.equal(p.G.lives, 3); assert.match(p.id('best').textContent, new RegExp(`${best}$`));
});

test('three in the middle give back a miss, and one drop never costs two', () => {
  const p = open(page({})); p.start(); p.play(1); const n = p.G.lives; p.run(20000, () => { if (p.G.lives < n) return false; if (p.G.off !== null && Math.abs(p.G.off) > 80) p.G.drop(); });
  assert.equal(p.G.lives, 2); p.run(600); assert.equal(p.G.lives, 2); p.play(p.G.n + 3); assert.equal(p.G.lives, 3);
});

test('with Matter.js a careful tower stands and a careless one falls', { skip: !hasMatter && 'run npm install --prefix tools first' }, () => {
  const p = open(page({}), { matter: true }); p.start(); p.play(30, 14); assert.equal(p.G.phase, 'play'); assert.equal(p.G.n, 30); assert.ok(p.G.tilt < 0.08, `lean ${p.G.tilt}`); p.lose(); assert.equal(p.G.phase, 'end');
  let falls = 0; const q = open(page({}), { matter: true }); q.start(); q.run(240000, () => { if (q.G.phase !== 'play') { falls = 1; return false; } if (q.G.off !== null && Math.abs(q.G.off) > 38 && Math.abs(q.G.off) < 60) q.G.drop(); }); assert.equal(falls, 1);
});

test('a key pressed twice at the end does not throw the result away', () => {
  const p = open(page({})); p.start(); p.play(2); p.lose(); assert.equal(p.G.phase, 'end'); p.id('go').onclick(); assert.equal(p.G.phase, 'end'); p.run(700); p.id('go').onclick(); assert.equal(p.G.phase, 'play');
});

test('keys: space drops, a focused button keeps its own space, escape pauses, browser shortcuts pass', () => {
  const p = open(page({})); assert.equal(p.id('g').tabIndex, -1); p.start(); assert.equal(p.id('g').tabIndex, 0); const s = p.key(' ', p.id('g')); assert.ok(s.stopped); assert.equal(p.G.off, null);
  const q = open(page({})); q.start(); assert.ok(!q.key(' ', q.id('snd')).stopped); assert.notEqual(q.G.off, null); assert.ok(!q.key(' ', q.id('g'), { ctrlKey: true }).stopped); q.key(' ', q.id('g'), { repeat: true }); assert.notEqual(q.G.off, null);
  q.key('Escape'); assert.equal(q.G.phase, 'pause'); assert.equal(q.id('go').textContent, 'Carry on'); q.key('Escape'); assert.equal(q.G.phase, 'play');
});

test('waits while the tab is hidden and carries on where it was', () => {
  const p = open(page({})); p.start(); p.play(3); p.doc.hidden = true; p.fire('visibilitychange'); assert.equal(p.G.phase, 'pause'); p.run(60000); assert.equal(p.G.n, 3); p.doc.hidden = false; p.fire('visibilitychange'); assert.equal(p.G.phase, 'pause'); p.id('go').onclick(); assert.equal(p.G.phase, 'play'); assert.equal(p.G.n, 3); p.play(4); assert.equal(p.G.n, 4);
});

test('blocked storage, damaged scores and reduced motion do not break it', () => {
  const p = open(page({}), { noStore: true }); p.start(); p.play(2); p.lose(); assert.equal(p.G.phase, 'end');
  for (const v of ['junk', '-5,NaN', 'Infinity,1', '', '{"a":1}']) { const q = open(page({}), { store: { 'gb-stack-Tally': v } }); q.start(); assert.match(q.id('best').textContent, /^Best [\d,]+$/, v); }
  const c = open(page({}), { calm: true }); c.start(); c.play(4); assert.equal(c.G.n, 4); assert.equal(c.log.buzz, 0); assert.equal(c.G.load[1], 0); c.lose(); assert.equal(c.G.phase, 'end');
});

test('long, short and unbroken words all fit their block', () => {
  const p = open(page({ words: ['A', 'Donaudampfschifffahrtsgesellschaftskapitaen', 'Reception rewiring and testing', '東京都立中央図書館の新しい本棚と閲覧室', 'مرحبا بالعالم الجديد', 'Ελληνικά'] }));
  for (let i = 0; i < 6; i++) { const s = p.G.shape(i); assert.ok(s.w >= 98 && s.w <= 206, `${i} ${s.w}`); assert.ok(s.n >= 12.5); assert.ok(s.lines.length <= 2 && s.lines.every(Boolean)); assert.equal(s.rtl, i === 4); }
  assert.equal(p.G.shape(2).lines.length, 2); assert.equal(p.G.shape(3).lines.length, 2);
});

test('many rounds leave nothing behind', () => {
  const p = open(page({}), { matter: hasMatter }); p.start();
  for (let r = 0; r < 12; r++) { p.play(4, 12); p.lose(); assert.equal(p.G.phase, 'end'); p.run(4000); p.id('go').onclick(); p.run(1500); const [sprites, bits, junk, rings, ghosts] = p.G.load; assert.ok(sprites <= 61 && bits <= 90 && junk <= 3 && rings <= 4 && !ghosts, JSON.stringify(p.G.load)); }
});

test('the library is pinned and checked, and the page does not wait for it', () => {
  const html = page({}); assert.match(html, /<script async src="https:\/\/cdn\.jsdelivr\.net\/npm\/matter-js@0\.20\.0\/build\/matter\.min\.js" integrity="sha384-[\w+/]{64}" crossorigin="anonymous">/);
});

// The look's own block drawing, taken out of the page, with a pen that writes down what it was told.
const draw = (html, word, i = 0, pal = 0) => {
  let D, S; vm.runInNewContext(script(html).replace(/^\(function play[\s\S]*?\n\}\)\(/, 'got(').replace(/\ntry\{[\s\S]*$/, ''), { got: (d, s) => { D = d; S = s; } });
  const done = [], pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : (...a) => done.push([k, ...a.map((v) => (typeof v === 'number' ? Math.round(v) : v)), ...(k === 'stroke' ? [t.lineWidth, t.strokeStyle] : [])])), set: (t, k, v) => { t[k] = v; return true; } });
  S.block(pen, 160, 46, D.pal[pal], i, word, D.title); return { D, done, text: JSON.stringify(done) };
};
test('a title that names plates draws plates, and a piece that says bowl stays a bowl', () => {
  const of = (title, word) => draw(page({ title, words: [word] }, { look: 'porcelain' }), word).text;
  assert.equal(of('Stack the plates', 'Cobalt'), of('Stack the pieces', 'Dinner plate')); assert.equal(of('Stack the plates', 'Deep bowl'), of('Stack the pieces', 'Deep bowl')); assert.notEqual(of('Stack the plates', 'Cobalt'), of('Stack the pieces', 'Cobalt'));
});
test('the sentences call the pieces what the title calls them, in English only', () => {
  const h = page({ title: 'Stack the plates' }), D = data(h); assert.match(h, /<p>Drop each plate on the one below\./); assert.match(h, /aria-label="Drop the plate"/); assert.equal(D.say.tower, 'Tower of {n} plates.'); assert.equal(D.say.tower1, 'Tower of 1 plate.');
  for (const [title, one] of [['Stack your boxes', 'box'], ['Stack the glasses!', 'glass'], ['Stack the leaves', 'block'], ['Stack the odds and ends', 'block'], ['Build it', 'block']]) assert.equal(data(page({ title })).say.board, `Drop the ${one}`, title);
  assert.equal(data(page({ title: 'Stack the plates', ui: { board: 'Let go' } })).say.board, 'Let go');
  assert.doesNotMatch(game({ ...resolve({ look: 'alloy' }), lang: 'fr', loc: 'fr' }, { name: 'T' }, { title: 'Stack the plates' }), /plate on the one/);
});
test('a stone as dark as the ground gets an edge', () => {
  const h = page({ words: ['Dry bag'] }, { look: 'lagoon' }), D = data(h), dark = D.pal.findIndex((c) => contrast(c.f, resolve({ look: 'lagoon' }).heroBg) < 3); assert.ok(dark >= 0);
  assert.ok(draw(h, 'Dry bag', 0, dark).done.some((d) => d[0] === 'stroke' && d[1] === 2 && d[2] === D.pal[dark].t));
  const light = D.pal.findIndex((c) => !c.edge); assert.ok(!draw(h, 'Dry bag', 0, light).done.some((d) => d[0] === 'stroke' && d[1] === 2));
});
test('a framed picture leaves room around its lettering', () => {
  for (const [look, h] of [['velvet', 54], ['alloy', 46]]) { const p = open(page({ words: ['The gods'] }, { look })); assert.equal(p.G.shape(0).h, h, look); }
});
test('a title that names boats or bills draws them, in the looks that would not', () => {
  for (const [look, title] of [['lagoon', 'Stack the kayaks'], ['alloy', 'Stack the invoices']]) {
    const of = (t) => draw(page({ title: t, words: ['Paid'] }, { look }), 'Paid').text;
    assert.notEqual(of(title), of('Stack the pieces'), look); assert.equal(of('Stack the plates'), of('Stack the pieces'), look);
  }
});
