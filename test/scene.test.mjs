import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { canvas, runtime } from '../lib/art.mjs';
import { scene as lay, stage, SCENES, THREE } from '../lib/scene.mjs';

const scene = (l, seed) => lay(l, seed, ''), plain = ['press', 'orchard'], looks = Object.keys(LOOKS).filter((id) => !plain.includes(id)), data = (html) => JSON.parse(html.match(/data-s="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));

test('six looks have a scene of their own, and its script parses', () => {
  assert.equal(new Set(looks.map((id) => data(scene(resolve({ look: id }), 1).html).id)).size, 6);
  for (const id of looks) { const { js } = scene(resolve({ look: id }), 3.4); new vm.Script(js); assert.ok(!/<\/script/i.test(js) && !/^\s*\/\/| \/\/ /m.test(js), id); }
});

test('press and orchard move their picture without three.js, and stand still for reduced motion', () => {
  for (const id of plain) {
    const l = resolve({ look: id }), art = canvas(l, 1), s = lay(l, 1, art); assert.equal(s.js, runtime([l.art])); assert.ok(s.html.includes(art)); assert.ok(!/three/.test(s.html + s.css));
    assert.ok(s.css.indexOf('no-preference') < s.css.indexOf('animation:')); assert.equal(s.css.split('{').length, s.css.split('}').length); assert.ok(!s.css.includes('.art'), 'motion.mjs animates .art');
    assert.equal(s.html.includes('gb-sun'), id === 'orchard');
  }
});

test('the scene is laid straight after its still picture', () => { const l = resolve({ look: 'alloy' }), art = canvas(l, 1); assert.ok(lay(l, 1, art).html.startsWith(art + '<canvas class="art gb3"')); });

// Three.js builds geometry without a screen, so every scene can be put together and moved here. Only the drawing needs a browser.
test('every scene builds at any seed and shape, with no broken numbers', async (t) => {
  const f = new URL('../tools/node_modules/three/build/three.module.min.js', import.meta.url); if (!fs.existsSync(f)) return t.skip('tools are not installed');
  const T = await import(f), pen = new Proxy({}, { get: (o, n) => (n === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient/.test(String(n)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  try {
    for (const id of looks) for (const seed of [1, 7.77]) {
      const l = resolve({ look: id }), d = data(scene(l, seed).html), col = (h) => new T.Color(h), freed = []; let s = seed * 1e4 | 0;
      const k = { r: { getDrawingBufferSize: (v) => v.set(1440, 700), setClearColor() {} }, N: '', own: (x) => (freed.push(x), x), patch: (m) => m, lights: () => null, col, c: d.c.map(col), seed: d.seed % 97, rnd: () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647) };
      const v = SCENES[d.id](T, k); for (const [w, h] of [[1440, 700], [390, 844], [1440, 240]]) { v.cam.aspect = w / h; v.size?.(w, h); v.cam.setViewOffset(w, h, 0, 0, w, h); v.cam.updateProjectionMatrix(); for (const time of [0, 3, 40]) v.tick(time, [0.5, -1], 0.4, 0.016); }
      let n = 0, tri = 0; v.s.updateMatrixWorld(true); v.s.traverse((o) => { assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${id} matrix`); const p = o.geometry?.attributes.position; if (!p) return; n++; tri += (o.geometry.index ? o.geometry.index.count : p.count) / 3 * (o.count || 1); assert.ok(p.array.every(Number.isFinite), `${id} geometry`); });
      assert.ok(n > 0 && tri < 900000, `${id} has ${n} meshes, ${tri} triangles`); assert.ok([...v.cam.matrixWorld.elements, ...v.cam.projectionMatrix.elements].every(Number.isFinite), `${id} camera`);
    }
  } finally { delete globalThis.document; }
});

test('nothing can leave the attribute, and a colour that is not one stops the scene', () => {
  const l = resolve({ look: 'lagoon' }), s = scene(l, '1"><script>'); assert.equal((s.html.match(/</g) || []).length, 2); assert.equal(data(s.html).seed, 1);
  assert.equal(scene({ ...l, artC: ['#ffffff', 'red;}"><script>', '#000000', '#111111'] }, 1).html, '');
});

test('the seed decides the scene', () => {
  const l = resolve({ look: 'lagoon' }); assert.equal(scene(l, 2.5).html, scene(l, '2.50').html); assert.notEqual(scene(l, 2.5).html, scene(l, 2.6).html); assert.equal(scene(l, 2.5).js, scene(l, 9).js);
});

test('the curtain is never shown smaller than its cloth', () => { const { js } = scene(resolve({ look: 'oxblood' }), 1); assert.match(js, /cam, wide: 0\.84/); assert.match(js, /cam\.zoom = Math\.max\(o\.v\.wide \|\| 0/); });
test('a black brand still shows folds', () => { const c = data(scene(resolve({ look: 'oxblood', color: '#000000' }), 1).html).c; assert.notEqual(c[1], '#000000'); });

test('three.js is pinned, and the hashes are those of the files', (t) => {
  assert.equal(JSON.parse(fs.readFileSync(new URL('../tools/package.json', import.meta.url))).dependencies.three, THREE.version); assert.ok(THREE.base.includes(`three@${THREE.version}/`));
  const dir = new URL('../tools/node_modules/three/build/', import.meta.url); if (!fs.existsSync(dir)) return t.skip('tools are not installed');
  for (const [f, h] of Object.entries(THREE.files)) assert.equal('sha384-' + createHash('sha384').update(fs.readFileSync(new URL(f, dir))).digest('base64'), h);
});

// A small stand-in for the browser, enough to run the shared part and watch what it asks for.
function world({ calm = false, saveData = false, cores = 8, three = 'ok', gl = true, scenes = 1, pics = scenes + 1, drew = true, compile = () => Promise.resolve() } = {}) {
  const log = [], win = {}, on = (t) => { const m = {}; t.addEventListener = (n, f) => (m[n] ||= []).push(f); t.fire = (n, e = {}) => (m[n] || []).forEach((f) => f({ preventDefault() {}, ...e })); return t; };
  let io; const frames = [];
  const canvas = (kind, extra) => on({ kind, dataset: kind === 's' ? { s: JSON.stringify({ id: 'x', c: [], seed: 1 }) } : { fx: 'silk', ...(drew ? { ready: '' } : {}) }, style: {}, isConnected: true, clientWidth: 100, clientHeight: 50, getBoundingClientRect: () => ({ top: 0, left: 0, width: 100, height: 50 }), matches: () => true, removeAttribute() {}, dispatchEvent: (e) => log.push(`${extra} ${e.detail ? 'on' : 'off'}`),
    getContext() { log.push('context'); return gl ? { getExtension: () => ({ loseContext: () => log.push('freed') }) } : null; }, cloneNode() { const n = canvas(kind, extra); n.previousElementSibling = this.previousElementSibling; return n; }, replaceWith(n) { list[list.indexOf(this)] = n; this.isConnected = false; } });
  const list = []; for (let i = 0; i < pics; i++) { const p = canvas('fx', 'pic' + i); list.push(p); if (i < scenes) { const c = canvas('s'); c.previousElementSibling = p; list.push(c); } }
  const T = { WebGLRenderer: class { constructor() { this.shadowMap = {}; this.debug = {}; } setPixelRatio() {} setSize() {} render() {} dispose() {} compileAsync() { return compile(); } }, Color: class {} };
  const doc = on({ readyState: 'complete', hidden: false, head: { append() {} }, createElement: () => ({}), querySelectorAll: (q) => list.filter((c) => c.isConnected && q.includes(`data-${c.kind}`)) });
  on(win); const ctx = { ...win, document: doc, matchMedia: () => on({ matches: calm }), navigator: { connection: { saveData }, hardwareConcurrency: cores }, getComputedStyle: () => ({ getPropertyValue: () => '', direction: 'ltr' }), devicePixelRatio: 1, innerHeight: 900, performance, console: { warn: () => log.push('warned') }, setTimeout: () => 0, CustomEvent: class { constructor(n, o) { Object.assign(this, o); } }, WebGL2RenderingContext: class {}, requestIdleCallback: (f) => f(), requestAnimationFrame: (f) => frames.push(f),
    IntersectionObserver: class { constructor(f) { io = f; } observe() {} unobserve() {} }, ResizeObserver: class { observe() {} unobserve() {} }, grab: () => { log.push('fetch'); return three === 'ok' ? Promise.resolve(T) : Promise.reject(new Error('blocked')); } };
  ctx.window = ctx; vm.runInNewContext(`(${String(stage).replace('import(LIB', 'grab(LIB')})({x(){return{s:{traverse(){}},cam:{setViewOffset(){},updateProjectionMatrix(){}},tick(){}}}},${JSON.stringify(THREE)},'')`, ctx);
  const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
  return { log, list, win: ctx, settle, frames, see: async (...n) => { io(list.map((target, i) => ({ target, isIntersecting: n.includes(i) }))); await settle(); }, tick: (t) => frames.splice(0).forEach((f) => f(t)), on: () => list.map((c, i) => (c.dataset.on === '' ? i : -1)).filter((i) => i >= 0) };
}

test('the still pictures hand over their context before the scene takes one', async () => {
  const w = world(); await w.see(0, 1); assert.deepEqual(w.log, ['fetch', 'pic0 off', 'pic1 off', 'context']); assert.deepEqual(w.on(), [1]);
});

test('nothing is fetched for reduced motion, Save-Data, few cores or a picture that could not draw', async () => {
  for (const o of [{ calm: true }, { saveData: true }, { cores: 2 }, { drew: false }]) { const w = world(o); await w.see(0, 1); assert.deepEqual(w.log, [], JSON.stringify(o)); }
});

test('a blocked library leaves the picture and its context alone', async () => {
  const w = world({ three: 'blocked' }); await w.see(0, 1); assert.deepEqual(w.log, ['fetch', 'warned']); assert.deepEqual(w.on(), []); assert.ok(w.list[0].style.display !== 'none'); await w.see(0, 1); assert.equal(w.log.filter((x) => x === 'fetch').length, 1);
});

test('no context for the scene: the shader pictures start again', async () => { const w = world({ gl: false }); await w.see(0, 1); assert.deepEqual(w.log.slice(-2), ['pic0 on', 'pic1 on']); assert.deepEqual(w.on(), []); });

test('a lost context brings the still picture back and asks for no other', async () => {
  const w = world(); await w.see(0, 1); w.list[0].style.display = 'none'; w.log.length = 0; w.list[1].fire('webglcontextlost'); await w.see(0, 1);
  assert.equal(w.list[0].style.display, ''); assert.ok(!w.log.includes('context') && !w.log.some((x) => x.endsWith(' on')), w.log.join()); assert.deepEqual(w.on(), []);
});

test('two scenes never run at once, and the second starts when the first has left', async () => {
  const w = world({ scenes: 2, pics: 2 }); await w.see(0, 1, 2, 3); assert.deepEqual(w.on(), [1]); assert.equal(w.log.filter((x) => x === 'context').length, 1);
  await w.see(2, 3); assert.deepEqual(w.on(), [3]); assert.ok(w.log.indexOf('freed') < w.log.lastIndexOf('context')); await w.see(0, 1); assert.deepEqual(w.on(), [1]);
});

test('the scene is freed on pagehide, starts again from the back button, and is freed when its canvas goes', async () => {
  const w = world(); await w.see(0, 1); w.log.length = 0; w.win.document.hidden = true; w.win.fire('pagehide'); assert.ok(w.log.includes('freed') && !w.log.some((x) => x.endsWith(' on'))); await w.see(0, 1); assert.deepEqual(w.on(), []);
  w.win.document.hidden = false; w.win.fire('pageshow', { persisted: true }); await w.settle(); assert.deepEqual(w.on(), [1]);
  w.log.length = 0; w.list[1].isConnected = false; w.tick(20); assert.ok(w.log.includes('freed'));
});

test('hopeless frame times end the scene', async () => { const w = world(); await w.see(0, 1); for (let t = 0, i = 0; i < 20; i++) w.tick((t += 150) + 1e6); assert.deepEqual(w.on(), []); assert.ok(w.log.includes('pic0 on')); });

test('the hand-over listener sits inside the engine, where add and drop live', () => { const s = scene(resolve({ look: 'oxblood' }), 1).js; assert.match(s, /forEach\(add\);addEventListener\('gb-art',.*drop\(c\)\}\)\}\n/); });
test('noise drawn around the bowl meets itself, so no cut shows in the rings', () => { const { js } = scene(resolve({ look: 'porcelain' }), 1); assert.match(js, /float nw\(/); assert.doesNotMatch(js, /ns\(vec2\([^)]*\b(?:an|atan)\b/); });
test('leaving while the shaders still compile frees nothing until they are done', async () => {
  let done; const w = world({ compile: () => new Promise((r) => { done = r; }) }); await w.see(0, 1); w.win.fire('pagehide'); await w.settle();
  assert.ok(!w.log.includes('freed')); done(); await w.settle(); assert.ok(w.log.includes('freed'));
});
