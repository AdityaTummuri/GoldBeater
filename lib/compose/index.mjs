// The designer. A design is one move on every axis, dealt from the brief's words and a seed; docs/ENGINE.md has the rules.
// Moves live in moves/*.mjs, one default export each: a list of { axis, id, ... }. A new file is picked up by itself.
import fs from 'node:fs';
import { LOOKS } from '../looks.mjs';
import { contrast, ensure, hex, mix, on } from '../color.mjs';
import { seedOf } from '../art.mjs';
import { lch, toLch } from './oklch.mjs';
import { sour } from './moves/ground.mjs';

// The skin needs no content; the page is dealt once the content is known. Each section then takes a composition and a surface.
export const SKIN = ['ground', 'scheme', 'type', 'shape', 'texture', 'art', 'motion'], PAGE = ['flow', 'nav', 'hero', 'head', 'seam', 'close', 'foot'], EACH = ['comp', 'surface'];
export const MOVES = {};
for (const f of fs.readdirSync(new URL('./moves/', import.meta.url)).filter((x) => x.endsWith('.mjs')).sort()) for (const m of (await import(`./moves/${f}`)).default) {
  if (![...SKIN, ...PAGE, ...EACH].includes(m.axis) || !/^[a-z][a-z0-9-]*$/.test(m.id) || (MOVES[m.axis] || []).some((x) => x.id === m.id)) throw new Error(`moves/${f}: bad or repeated move ${m.axis}/${m.id}`);
  (MOVES[m.axis] ||= []).push(m);
}

export const rng = (seed, key) => { let s = seedOf(`${seed}:${key}`); return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cut = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v));

// What the words ask for, each from -1 to 1. A trade is read through the lists the eight looks already keep; plain adjectives add to it.
const TRADE = { porcelain: { lux: 0.7, bold: -0.4, formal: 0.5 }, oxblood: { warm: 0.8, lux: 0.4, dark: 0.7 }, signal: { bold: 1, formal: -0.4 }, lagoon: { warm: -0.4, bold: -0.2, tech: -0.3 }, alloy: { tech: 1, formal: 0.3, warm: -0.3 }, press: { tech: 0.3, formal: 0.5, bold: 0.4 }, orchard: { warm: 0.7, formal: -0.8, tech: -0.8 }, velvet: { lux: 1, dark: 0.9, bold: -0.3, formal: 0.5 } };
const SAID = [['bold', 1, 'bold loud poster punk festival sport race fast big brutal street neon rave'], ['bold', -1, 'calm quiet minimal gentle slow soft still simple plain'], ['warm', 1, 'warm cosy cozy fire wood bread coffee sun family home autumn'], ['warm', -1, 'cool ice sea ocean snow steel glass clean winter'], ['lux', 1, 'luxury premium fine couture private bespoke exclusive'], ['formal', 1, 'law legal bank finance institute university firm council'], ['formal', -1, 'fun play kids toy party friendly'], ['tech', 1, 'software app data api cloud developer platform code'], ['tech', -1, 'handmade craft farm pottery workshop'], ['dark', 1, 'night evening midnight dark noir late']];
const FITS = Object.fromEntries(Object.entries(LOOKS).map(([k, l]) => [k, new Set(l.fits.split(' '))]));
export function traits(text) {
  const words = String(text).toLowerCase().match(/[a-z-]{2,}/g) || [], t = { bold: 0, warm: 0, lux: 0, formal: 0, tech: 0, dark: 0 }, has = (set, w) => set.has(w) || (w.endsWith('s') && set.has(w.slice(0, -1)));
  const hits = Object.entries(FITS).map(([k, set]) => [k, words.filter((w) => has(set, w)).length]), all = hits.reduce((n, x) => n + x[1], 0);
  for (const [k, n] of hits) if (n) for (const [a, v] of Object.entries(TRADE[k])) t[a] += (v * n) / all;
  for (const [a, v, list] of SAID) { const set = new Set(list.split(' ')); t[a] += 0.6 * v * words.filter((w) => set.has(w)).length; }
  for (const a in t) t[a] = +cut(t[a]).toFixed(2);
  return { ...t, base: hits.sort((a, b) => b[1] - a[1])[0][1] ? hits[0][0] : 'alloy' };
}

// One move from an axis. A move is out when it is loud and the page's one loud place is elsewhere, or when its own rule says no.
// What the words ask for tilts the odds and never fixes the result.
function deal(axis, x, r, kept, more = () => true) {
  const all = MOVES[axis] || [], can = all.filter((m) => (!m.loud || x.loud === axis) && (!m.ok || m.ok(x))), fair = can.filter(more), pool = fair.length ? fair : can.length ? can : all.filter((m) => !m.ok && !m.loud);
  const old = kept && pool.find((m) => m.id === kept); if (old) return old;
  const w = pool.map((m) => (m.w ?? 1) * (m.loud ? 6 : 1) * Math.exp(1.3 * Object.entries(m.fits || {}).reduce((n, [k, v]) => n + v * (x.t[k] || 0), 0)));
  let at = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) if ((at -= w[i]) <= 0) return pool[i];
  return pool.at(-1);
}

// A colour that can carry text: light or dark enough for one of the two poles to read on it.
const carry = (c, min) => { let [L, C, H] = toLch(c), v = c, up = L >= 0.55; for (let i = 0; i < 40 && Math.max(contrast('#000000', v), contrast('#ffffff', v)) < min; i++) v = lch((L += up ? 0.02 : -0.02), C, H); return v; };
// A yellow darkened until it can be read on a pale ground is olive; the text colour does its work instead.
export const murky = (c) => sour(c) && toLch(c)[0] < 0.8;
// Every colour a section needs, worked out for its own ground, so text reads wherever it lands.
const surface = (bg, want, d, min = 7) => { const ink = ensure(want, bg, min), clean = (c) => (murky(c) ? ink : c), field = clean(contrast(d.field, bg) >= 3 ? d.field : ink); return { bg, ink, mut: ensure(mix(ink, bg, 0.3), bg, 4.6), soft: mix(bg, ink, 0.07), line: mix(ink, bg, 0.8), field, on: on(field), link: clean(ensure(field, bg, 4.5)), accent: clean(ensure(d.accent, bg, 4.5)) }; };
function paint(d) {
  d.bg = carry(d.bg, 7.5); const lead = d.block || d.field; d.field = contrast(d.field, d.bg) >= 3 ? d.field : ensure(d.field, d.bg, 3); if (murky(d.field)) d.block = lead; // the artwork and large areas keep the clear yellow
  const plain = surface(d.bg, d.ink, d), tinge = sour(d.field) ? plain.ink : d.field, flip = surface(d.dark ? mix(plain.ink, tinge, 0.14) : mix(plain.ink, tinge, 0.1), d.bg, d), block = carry(d.block || d.field, 4.6);
  d.S = { plain, soft: surface(mix(d.bg, d.dark ? plain.ink : tinge, d.dark ? 0.07 : 0.09), plain.ink, d), flip, field: contrast(block, d.bg) >= 1.6 && !murky(block) ? surface(block, on(block), d, 4.6) : flip };
  d.ink = plain.ink;
}
// Nothing is trusted: every pair that carries text or a control is measured on the finished design.
export function faults(D) {
  const out = [], bad = (v) => typeof v !== 'string' || !/^#[0-9a-f]{6}$/.test(v);
  for (const [n, s] of Object.entries(D.look.S)) {
    for (const [k, v] of Object.entries(s)) if (bad(v)) out.push(`${n}.${k} is not a colour`);
    if (out.length) continue; const need = [['ink', 'bg', n === 'field' ? 4.5 : 7], ['mut', 'bg', 4.5], ['link', 'bg', 4.5], ['accent', 'bg', 4.5], ['on', 'field', 4.5], ['field', 'bg', 3]];
    for (const [a, b, min] of need) if (contrast(s[a], s[b]) < min) out.push(`${n}: ${a} on ${b} is ${contrast(s[a], s[b]).toFixed(2)}, under ${min}`);
  }
  for (const k of ['radius', 'weight', 'lh', 'scale', 'wf', 'pace', 'h2']) if (!Number.isFinite(D.look[k])) out.push(`${k} is not a number`);
  if (D.look.artC.some(bad)) out.push('artwork colours');
  return out;
}

const parse = (s) => Object.fromEntries(String(s || '').split(/\s+/).map((x) => x.split('=')).filter((x) => x.length === 2 && x[1]));
const STRUCT = ['nav', 'hero', 'head', 'seam', 'close', 'foot', 'secs'], LOOKED = ['type', 'ground', 'shape', 'texture', 'art'];
// Two designs are too alike when fewer than three parts of the structure differ. Colour and type alone never make a design new.
export const differ = (a, b) => STRUCT.filter((k) => a[k] !== b[k]).length;
export const alike = (a, b) => differ(a, b) < 3 || differ(a, b) + LOOKED.filter((k) => a[k] !== b[k]).length < 5;

function build(brand, seed, c, kept) {
  const t = traits(`${brand.name || ''} ${brand.what || ''}`), given = hex(brand.color) || '', r0 = rng(seed, 'anchor'), a = given ? toLch(given) : [0.55, 0.13 + r0() * 0.07, 0];
  if (!given || a[1] < 0.03) { // no hue to start from, so one is drawn: warm trades lean warm, cool ones cool, and violet is not the easy answer
    let h = r0() * 360; if (r0() < 0.7 * Math.abs(t.warm)) h = t.warm > 0 ? 15 + r0() * 80 : 180 + r0() * 100; if (h > 275 && h < 325 && r0() < 0.6) h = (h + 70) % 360; a[2] = h; a.grey = !!given;
  }
  // One place on a page may be loud. Which axis has it is drawn first, an axis with more loud moves more often; quiet words often leave it unused.
  const rl = rng(seed, 'loud'), loudest = [...SKIN, ...PAGE].flatMap((k) => (MOVES[k] || []).filter((m) => m.loud).map(() => k)), loud = kept.loud ?? (rl() < 0.55 + 0.35 * t.bold ? loudest[Math.floor(rl() * loudest.length)] : 'none');
  const x = { seed, t, c, a, given, loud, p: {}, d: { scale: 1, base: t.base } }, picks = {}, rp = rng(seed, 'pace');
  x.d.pace = +(0.85 + rp() * 0.5 - 0.1 * t.tech).toFixed(2); x.d.h2 = Math.round(46 + rp() * 30 + 8 * t.bold);
  for (const axis of [...SKIN, ...(c.hero ? PAGE : [])]) {
    const m = (picks[axis] = deal(axis, x, rng(seed, axis), kept[axis])); x.p[axis] = m.id;
    if (m.set) Object.assign(x.d, m.set({ ...x, r: rng(seed, axis + '!') }));
    if (axis === 'scheme') paint(x.d);
  }
  // Sections in the order the flow gives them. Neighbours never share a composition, and a coloured ground is never next to another.
  const order = picks.flow?.order || [], secs = [...(c.sections || [])].map((s, i) => ({ ...s, i })).sort((p, q) => (order.indexOf(p.key) - order.indexOf(q.key)) || p.i - q.i), used = {};
  let last = {};
  for (const s of secs) {
    const [kc, ks] = (kept[s.id] || '').split('/'), sx = { ...x, s };
    s.comp = deal('comp', sx, rng(seed, 'comp:' + s.id), kc, (m) => m.id !== last.comp);
    s.surface = deal('surface', sx, rng(seed, 'surface:' + s.id), ks, (m) => m.id === 'plain' || (m.id !== last.surface && !(m.once && used[m.id])));
    used[s.surface.id] = 1; last = { comp: s.comp.id, surface: s.surface.id };
  }
  const d = x.d, S = d.S, look = { ...d, id: 'composed', heroBg: d.bg, heroInk: d.ink, soft: S.plain.soft, mut: S.plain.mut, line: S.plain.line, link: S.plain.link, onField: S.plain.on, accent: S.plain.accent, field: S.plain.field, block: S.field.bg, onBlock: S.field.ink, faint: false, artC: d.artC };
  look.say = [picks.ground, picks.type, picks.art].map((m) => m.say || m.id).join(', ');
  const id = (k) => picks[k]?.id + (d[k + 'Tag'] ? '-' + d[k + 'Tag'] : ''), fp = { nav: id('nav'), hero: id('hero'), head: id('head'), seam: id('seam'), close: id('close'), foot: id('foot'), secs: secs.map((s) => `${s.key.slice(0, 2)}:${s.comp.id}`).join(','), type: picks.type.cls || picks.type.id, ground: d.groundTag || picks.ground.id, shape: picks.shape.id, texture: picks.texture.id, art: picks.art.kind || picks.art.id };
  const moves = [`loud=${loud}`, ...Object.entries(picks).map(([k, m]) => `${k}=${m.id}`), ...secs.map((s) => `${s.id}=${s.comp.id}/${s.surface.id}`)].join(' ');
  return { seed, traits: t, loud, picks, sections: secs, look, fp, moves };
}

// The design of a brand. The seed and the moves written in DESIGN.md bring the same design back; a move that no longer suits the content is dealt again.
export function design(brand, content = {}) {
  const seed = Math.abs(Math.round(+brand.design)) || 1, kept = parse(brand.moves);
  for (let i = 0; i < 12; i++) { const D = build(brand, seed + i * 7919, content, i ? {} : kept); if (!faults(D).length) return D; }
  throw new Error('No readable design came out of this seed. Call brand with look "new".');
}
// A seed whose design is far from the ones given.
export function fresh(brand, avoid = [], start = Math.floor(Math.random() * 9e5) + 1, content) {
  for (let i = 0; ; i++) { const seed = start + i * 104729, D = design({ ...brand, design: seed, moves: '' }, content); if (i > 60 || !avoid.some((f) => alike(f, D.fp))) return seed; }
}
// How many pages the moves can make: skins, and page structures before the sections are counted.
export const count = () => ({ axes: Object.fromEntries(Object.entries(MOVES).map(([k, v]) => [k, v.length])), skins: SKIN.reduce((n, k) => n * MOVES[k].length, 1), pages: PAGE.reduce((n, k) => n * MOVES[k].length, 1) });
