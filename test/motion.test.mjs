import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { motion, transitions, sound, synth, MOTION_LOOKS } from '../lib/motion.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { check } from '../lib/check.mjs';

const KINDS = ['site', 'app', 'dashboard', 'doc', 'game'], all = MOTION_LOOKS.flatMap((id) => KINDS.map((kind) => [id, kind, motion(resolve({ look: id }), 3.3, { kind })]));
// Every { } block at the top of a style sheet, with what opens it.
const blocks = (css) => { const out = []; let d = 0, from = 0, head = ''; for (let i = 0; i < css.length; i++) { if (css[i] === '{' && !d++) { head = css.slice(from, i).trim(); from = i + 1; } else if (css[i] === '}' && !--d) { out.push([head, css.slice(from, i)]); from = i + 1; } } assert.equal(d, 0, 'braces balance'); return out; };
const gesture = (css) => /@keyframes gm-set\{(.*?)\}\}/.exec(css)[1];

test('motion: every look has a character of its own', () => {
  assert.deepEqual([...MOTION_LOOKS].sort(), Object.keys(LOOKS).sort());
  const css = MOTION_LOOKS.map((id) => transitions(resolve({ look: id })).css), page = css.map((c) => c.split('\n').filter((x) => x.startsWith('::view-transition-')).join());
  for (const L of [css.map(gesture), page, MOTION_LOOKS.map((id) => synth({ id }))]) assert.equal(new Set(L).size, MOTION_LOOKS.length);
});

test('motion: under 6 kB compressed on any page, and nothing from the network', () => {
  for (const [id, kind, m] of all) { const s = m.html + m.css + m.js, n = gzipSync(s).length; assert.ok(n < 6000, `${id} ${kind} ${n}`); assert.doesNotMatch(s, /https?:|url\(|fetch\(|import\s*\(|@import/); }
});

test('motion: words are never made transparent or cut off, and nothing plays on paper or against the reader’s wish', () => {
  for (const [id, kind, m] of all) {
    assert.doesNotMatch(gesture(m.css), /opacity|clip|visibility|mask|display/, id);
    for (const [head, body] of blocks(m.css)) if (/animation:|transition:|@keyframes/.test(body)) assert.equal(head, '@media screen and (prefers-reduced-motion:no-preference)', `${id} ${kind}`);
    assert.doesNotMatch(m.css, /infinite/); assert.match(m.css, /^\s*@view-transition\{navigation:auto\}/);
  }
});

test('motion: only one rule carries the name that joins two pages', () => {
  for (const [, , m] of all) assert.equal(m.css.split('view-transition-name:').length, 2);
});

test('motion: passes the slop checker inside a page', () => {
  for (const [id, , m] of all) assert.deepEqual(check(`<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>x</title><style>${m.css}</style></head><body><h1>x</h1>${m.html}<script>${m.js}</script></body></html>`, 'html').found.filter((x) => /motion|hidden|ease|bounce|transition|pulse|marquee/.test(x.id)).map((x) => x.id), [], id);
});

test('motion: odd looks, seeds and labels cannot break out', () => {
  const bad = '</style><script>alert(1)</script>"};x{';
  for (const seed of [NaN, Infinity, -5, bad, {}, null, undefined]) { const m = motion({ id: bad, artC: [bad, bad] }, seed, { kind: bad, label: bad }); assert.doesNotMatch(m.css + m.js, /<\/?s|alert|NaN|Infinity|undefined/); assert.doesNotMatch(m.html, /<script|<\/style/); blocks(m.css); new vm.Script(m.js); }
  for (const id of ['__proto__', 'constructor', 'toString']) assert.equal(transitions({ id }).css, transitions({ id: 'alloy' }).css);
  assert.doesNotMatch(transitions({ id: 'oxblood', artC: ['red;}', '#fff'] }).css, /red;/);
});

// A page with one switch and one link, and a make-believe audio context that keeps a record.
function page(js, kept = {}, broken = false) {
  const log = { made: 0, started: 0, state: '' }, on = {}, timers = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), attack: param(), release: param(), connect: (x) => x, start() { log.started++; }, stop() {} });
  class AudioContext { constructor() { log.made++; if (broken) throw new Error('no device'); this.state = 'suspended'; this.sampleRate = 100; this.currentTime = 0; } resume() { this.state = log.state = 'running'; } suspend() { this.state = log.state = 'suspended'; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } }
  for (const k of ['Oscillator', 'Gain', 'BufferSource', 'BiquadFilter', 'DynamicsCompressor', 'WaveShaper']) AudioContext.prototype['create' + k] = node;
  const btn = { hidden: true, checked: '', setAttribute: (k, v) => { btn.checked = String(v); }, closest: (s) => (s.includes('data-gm-sound') ? btn : null) }, link = { tagName: 'A', closest: (s) => (s.startsWith('a,') ? link : null) };
  const document = { hidden: false, querySelectorAll: (s) => (s.includes('data-gm-sound') ? [btn] : []), addEventListener: (k, f) => { on[k] = f; } }, no = () => { throw new Error('blocked'); };
  const localStorage = kept === null ? { getItem: no, setItem: no } : { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  vm.runInNewContext(js, { window: { AudioContext }, document, localStorage, addEventListener: (k, f) => { on[k] = f; }, setTimeout: (f) => timers.push(f), setInterval: () => 1, clearInterval() {} });
  return { log, btn, link, kept, document, on, press: (t, type = 'click') => on[type]({ type, isTrusted: true, target: t }), run: () => timers.splice(0).forEach((f) => f()) };
}

test('sound: silent until the switch is pressed, and the choice is kept', () => {
  const p = page(sound({ id: 'porcelain' }).js); assert.equal(p.btn.hidden, false); assert.equal(p.btn.checked, 'false');
  p.press(p.link); p.press(p.link, 'keydown'); p.run(); assert.equal(p.log.made, 0, 'no audio context before the switch');
  p.btn.onclick(); p.run(); assert.equal(p.log.made, 1); assert.equal(p.log.state, 'running'); assert.equal(p.kept['gb-sound'], 'on'); assert.equal(p.btn.checked, 'true');
  const n = p.log.started; p.press(p.link); assert.ok(p.log.started > n, 'a press makes a sound');
  p.btn.onclick(); p.run(); assert.equal(p.log.state, 'suspended'); assert.equal(p.kept['gb-sound'], 'off');
  const m = p.log.started; p.press(p.link); assert.equal(p.log.started, m);
});

test('sound: a kept choice still waits for a press, scrolling does nothing, and a hidden tab falls silent', () => {
  const p = page(sound({ id: 'velvet' }).js, { 'gb-sound': 'on' });
  assert.equal(p.btn.checked, 'true'); assert.equal(p.log.made, 0); assert.ok(!p.on.scroll && !p.on.wheel && !p.on.pointermove);
  p.press(p.link, 'keydown'); assert.equal(p.log.made, 1);
  p.document.hidden = true; p.on.visibilitychange(); p.run(); assert.equal(p.log.state, 'suspended');
  p.document.hidden = false; p.on.visibilitychange(); assert.equal(p.log.state, 'running');
});

test('sound: blocked storage and a missing audio device do no harm', () => {
  const p = page(sound({ id: 'press' }).js, null); p.btn.onclick(); p.run(); assert.equal(p.log.state, 'running');
  const q = page(sound({ id: 'press' }).js, {}, true); q.btn.onclick(); q.run(); assert.equal(q.btn.checked, 'false');
});

test('sound: a real button with a name and a state, hidden until script can work it; none in a game', () => {
  assert.match(sound({ id: 'alloy' }).html, /^<button [^>]*type="button" role="switch" aria-checked="false"[^>]* hidden>Sound<\/button>$/); assert.match(sound({ id: 'alloy' }, 1, { label: '<b>' }).html, /&lt;b&gt;/);
  const g = motion({ id: 'alloy' }, 1, { kind: 'game' }); assert.equal(g.html + g.js, ''); assert.equal(motion({ id: 'alloy' }, 1, { sound: false }).html, '');
  assert.match(sound({ id: 'alloy' }, 1, { bed: false }).js, /"bed":\[\]/);
});
test('sections that slide or turn into place never make a phone scroll sideways', () => { for (const id of Object.keys(LOOKS)) assert.match(motion(resolve({ look: id }), 1, { kind: 'site' }).css, /main\{overflow-x:clip\}/, id); });
