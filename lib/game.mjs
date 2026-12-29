// Game renderer: stack the brand's own words into a tower. Physics by Matter.js (MIT), with a small
// built-in stand-in for when it cannot load. play() and the skins are sent to the page as source text,
// so they may only use their arguments, the page's globals and each other as passed in.
import { esc, json, shell } from './page.mjs';
import { mix, on, contrast, ensure, rgb } from './color.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { voice } from './words.mjs';
import { motion } from './motion.mjs';

const MATTER = ['https://cdn.jsdelivr.net/npm/matter-js@0.20.0/build/matter.min.js', 'sha384-ZRKYEXtLBVeqs9z1WxyeKutCqnkqolS/r1EUWuoUpG4ZKbnRAIXnHhHdnNuiB6CL'];

// Every word the page can show, in one place. {n} is a number, put in as the game runs, and {} the brand's name.
export const SAY = {
  how: 'Drop each block on the one below. Three misses and the tower is done.', keys: 'Click, tap or press space to drop.', start: 'Start stacking', again: 'Stack again', on: 'Carry on', paused: 'Paused', wait: 'The tower is waiting.',
  best: 'Best {n}', point: '1 point', points: '{n} points', record: 'Your best yet.', tower: 'Tower of {n} blocks.', tower1: 'Tower of 1 block.', perfects: '{n} landed dead centre.', tip: 'Drop when the bar lights up.',
  perfect: 'Perfect', row: 'Perfect, {n} in a row', back: 'Three in a row, one miss forgiven', miss: 'Missed', left: '{n} misses left', left1: '1 miss left', left0: 'No misses left',
  soundOn: 'Sound on', soundOff: 'Sound off', pause: 'Pause', board: 'Drop the block', script: 'This game needs JavaScript.', title: 'Stack {}',
};

// Block shape, ground and sound for each look. x is a 2D context, w and h the size, c the colours {f,t,e,a,b}, i the block number.
const SKIN = {
  porcelain: { // stacked bowls with painted rims; a block, or else the title, that names a plate is wide and shallow
    block: (x, w, h, c, i, word, title) => {
      const flat = !/\b(bowl|cup|mug)s?\b/i.test(word) && /\b(plate|dish|dishe|saucer|platter|tray)s?\b/i.test(`${word} ${title}`), r = flat ? w * 0.16 : Math.min(h * 0.62, w * 0.3), foot = w * (flat ? 0.6 : 0.4), lip = flat ? h * 0.3 : h - 5 - r;
      x.beginPath(); x.moveTo(0, 1.5); x.quadraticCurveTo(0, 0, 1.5, 0); x.lineTo(w - 1.5, 0); x.quadraticCurveTo(w, 0, w, 1.5); x.lineTo(w, lip); x.quadraticCurveTo(w - (flat ? r * 0.35 : 0), h - 5, w - r, h - 5); x.lineTo(w / 2 + foot / 2, h - 5); x.lineTo(w / 2 + foot / 2 - 3, h); x.lineTo(w / 2 - foot / 2 + 3, h); x.lineTo(w / 2 - foot / 2, h - 5); x.lineTo(r, h - 5); x.quadraticCurveTo(flat ? r * 0.35 : 0, h - 5, 0, lip); x.closePath();
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, c.b); g.addColorStop(0.16, c.a); g.addColorStop(0.34, c.f); g.addColorStop(0.8, c.f); g.addColorStop(1, c.b); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; x.save(); x.clip();
      x.fillStyle = x.strokeStyle = c.t; x.fillRect(0, 0, w, 2.6);
      if (i % 3 === 0) { x.fillRect(0, 5, w, 0.9); x.fillRect(0, h - 7, w, 0.9); } else if (i % 3 === 1) { for (let k = 7; k < w; k += 9) { x.beginPath(); x.arc(k, 6.4, 1.3, 0, 7); x.fill(); } } else { x.lineWidth = 0.9; x.beginPath(); for (let k = 0; k <= w; k += 2) x.lineTo(k, 6.6 + Math.sin(k / 3.2) * 1.7); x.stroke(); }
      x.restore();
    },
    base: (x, w, c) => { x.fillStyle = c.paper; x.beginPath(); x.roundRect(-w / 2, 0, w, 30, 3); x.fill(); x.fillStyle = c.ink; x.fillRect(-w / 2, 0, w, 2); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.paper; x.fillRect(a, y, w, h); x.fillStyle = c.lead; x.fillRect(a, y, w, 3); x.fillRect(a, y + 8, w, 1); },
    bit: 'ring', sound: ['sine', 1480, 0.34, 2.76],
  },
  oxblood: { // wine labels with notched corners
    block: (x, w, h, c) => {
      const P = (d, r) => { x.beginPath(); x.moveTo(d + r, d); x.lineTo(w - d - r, d); x.arc(w - d, d, r, Math.PI, Math.PI / 2, true); x.lineTo(w - d, h - d - r); x.arc(w - d, h - d, r, -Math.PI / 2, Math.PI, true); x.lineTo(d + r, h - d); x.arc(d, h - d, r, 0, -Math.PI / 2, true); x.lineTo(d, d + r); x.arc(d, d, r, Math.PI / 2, 0, true); x.closePath(); };
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c.f); g.addColorStop(0.42, c.a); g.addColorStop(0.62, c.f); g.addColorStop(1, c.b); P(0, 8); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = c.t; x.lineWidth = 1; P(4, 7); x.stroke();
    },
    base: (x, w, c) => { x.fillStyle = c.deep; x.beginPath(); x.roundRect(-w / 2, 0, w, 30, 0); x.fill(); x.fillStyle = c.lead; x.fillRect(-w / 2, 0, w, 2.5); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.deep; x.fillRect(a, y, w, h); x.fillStyle = c.lead; x.fillRect(a, y, w, 1.5); for (let k = a + 22; k < a + w; k += 44) { x.beginPath(); x.arc(k, y + 13, 4, Math.PI, 0); x.fill(); } },
    bit: 'dot', sound: ['triangle', 146, 0.3, 2],
  },
  signal: { // taped freight, hard edges
    block: (x, w, h, c, i) => {
      x.fillStyle = c.f; x.fillRect(0, 0, w, h); x.shadowColor = 'transparent'; const e = 15;
      if (i % 2 === 0) for (const s of [0, w - e]) { x.save(); x.beginPath(); x.rect(s, 0, e, h); x.clip(); x.fillStyle = c.t; for (let k = -h; k < h + e; k += 13) { x.beginPath(); x.moveTo(s, k + 6.5); x.lineTo(s + e, k + 6.5 - e); x.lineTo(s + e, k + 13 - e); x.lineTo(s, k + 13); x.fill(); } x.restore(); }
      else { x.fillStyle = c.t; x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h); }
    },
    base: (x, w, c) => { x.fillStyle = c.deep; x.fillRect(-w / 2, 0, w, 30); x.fillStyle = c.pale; x.fillRect(-w / 2, 0, w, 4); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.deep; x.fillRect(a, y, w, h); x.fillStyle = c.pale; for (let k = a + 14; k < a + w; k += 70) x.fillRect(k, y + h * 0.52, 40, 5); },
    bit: 'square', sound: ['square', 92, 0.12, 1.5],
  },
  lagoon: { // beach stones in a cairn, or hulls when the title names boats
    block: (x, w, h, c, i, word, title) => {
      if (/\b(kayak|canoe|boat)s?\b/i.test(title)) {
        x.beginPath(); x.moveTo(0, h * 0.34); x.lineTo(w * 0.13, 0); x.lineTo(w * 0.87, 0); x.lineTo(w, h * 0.34); x.quadraticCurveTo(w * 0.9, h, w * 0.72, h); x.lineTo(w * 0.28, h); x.quadraticCurveTo(w * 0.1, h, 0, h * 0.34); x.closePath();
        const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c.a); g.addColorStop(0.5, c.f); g.addColorStop(1, c.b); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; if (c.edge) { x.strokeStyle = c.t; x.lineWidth = 2; x.stroke(); }
        x.fillStyle = c.t; x.globalAlpha = 0.3; x.fillRect(w * 0.12, 5, w * 0.76, 1.5); x.globalAlpha = 1; return;
      }
      const q = [[0.5, 0.34, 0.44, 0.5], [0.36, 0.5, 0.5, 0.4], [0.46, 0.44, 0.34, 0.5]][i % 3].map((k) => k * h); x.beginPath(); x.roundRect(0, 0, w, h, q); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c.a); g.addColorStop(0.5, c.f); g.addColorStop(1, c.b); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; if (c.edge) { x.strokeStyle = c.t; x.lineWidth = 2; x.stroke(); }
      x.save(); x.clip(); x.strokeStyle = c.t; x.globalAlpha = 0.2; x.lineWidth = 1.1; const s = i % 2 ? w * 0.94 : w * 0.06; for (let k = 1; k < 7; k++) { x.beginPath(); x.ellipse(s, i % 3 ? h : 0, k * 8 + 3, k * 6 + 2, 0.4, 0, 7); x.stroke(); } x.restore();
    },
    base: (x, w, c) => { x.fillStyle = c.deep; x.beginPath(); x.moveTo(-w / 2 - 26, 60); x.quadraticCurveTo(-w / 2 - 6, 0, -w / 2 + 14, 0); x.lineTo(w / 2 - 14, 0); x.quadraticCurveTo(w / 2 + 10, 0, w / 2 + 34, 60); x.fill(); x.strokeStyle = c.pale; x.globalAlpha = 0.5; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-w / 2 + 14, 0.8); x.lineTo(w / 2 - 14, 0.8); x.stroke(); x.globalAlpha = 1; },
    ground: (x, a, w, y, h, c, t) => { for (let j = 0; j < 3; j++) { x.fillStyle = [c.mid, c.art, c.deep][j]; x.beginPath(); x.moveTo(a, y + h); for (let k = 0; k <= w + 12; k += 12) x.lineTo(a + k, y + 2 + j * h * 0.27 + Math.sin(k / (46 - j * 7) + t * (0.9 + j * 0.3) + j * 2) * (5 - j)); x.lineTo(a + w + 12, y + h); x.fill(); } },
    bit: 'drop', sound: ['sine', 420, 0.2, 0.5],
  },
  alloy: { // machined billets, brushed and screwed, or paper slips when the title names bills
    block: (x, w, h, c, i, word, title) => {
      if (/\b(invoice|bill|receipt)s?\b/i.test(title)) {
        const f = 13; x.beginPath(); x.moveTo(0, 0); x.lineTo(w - f, 0); x.lineTo(w, f); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fillStyle = c.f; x.fill(); x.shadowColor = 'transparent';
        x.beginPath(); x.moveTo(w - f, 0); x.lineTo(w - f, f); x.lineTo(w, f); x.closePath(); x.fillStyle = c.b; x.fill();
        x.fillStyle = c.t; x.globalAlpha = 0.4; for (let k = 1; k < 4; k++) { x.fillRect(6, h * (0.14 + k * 0.18), 9, 1.4); x.fillRect(w - 15, h * (0.14 + k * 0.18), 9, 1.4); } x.globalAlpha = 1; return;
      }
      x.beginPath(); x.roundRect(0, 0, w, h, 5); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c.a); g.addColorStop(0.45, c.f); g.addColorStop(1, c.b); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; x.save(); x.clip();
      for (let k = 0; k < h * 1.6; k++) { const n = Math.abs(Math.sin((k + 1) * 78.233 + i) * 43758.5) % 1; x.fillStyle = k % 2 ? '#fff' : '#000'; x.globalAlpha = 0.035 + n * 0.035; x.fillRect(n * w * 0.5, k / 1.6, w * (0.3 + n * 0.6), 0.55); }
      x.globalAlpha = 0.55; x.fillStyle = '#fff'; x.fillRect(0, 0, w, 1.3); x.globalAlpha = 0.35; x.fillStyle = '#000'; x.fillRect(0, h - 1.4, w, 1.4); x.restore();
      for (const s of [10, w - 10]) { x.globalAlpha = 0.75; x.strokeStyle = c.t; x.lineWidth = 1.1; x.beginPath(); x.arc(s, h / 2, 3.6, 0, 7); x.stroke(); const a = i * 1.3 + s; x.beginPath(); x.moveTo(s - Math.cos(a) * 3.4, h / 2 - Math.sin(a) * 3.4); x.lineTo(s + Math.cos(a) * 3.4, h / 2 + Math.sin(a) * 3.4); x.stroke(); x.globalAlpha = 1; }
    },
    base: (x, w, c) => { x.fillStyle = c.ink; x.beginPath(); x.roundRect(-w / 2, 0, w, 30, [4, 4, 0, 0]); x.fill(); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.ink; x.fillRect(a, y, w, h); x.fillStyle = c.paper; for (let k = 0, n = 0; k < w; k += 9, n++) x.fillRect(a + k, y, 1, n % 10 ? (n % 5 ? 6 : 10) : 16); },
    bit: 'line', sound: ['triangle', 880, 0.42, 1.51],
  },
  press: { // letterpress sorts with a halftone fade
    block: (x, w, h, c, i) => {
      x.fillStyle = c.f; x.fillRect(0, 0, w, h); x.shadowColor = 'transparent'; x.fillStyle = c.t; x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip();
      for (let k = 0; k < 5; k++) for (let j = -1; j < h / 5 + 1; j++) { const s = i % 2 ? k * 4.6 + 1 : w - k * 4.6 - 1; x.beginPath(); x.arc(s, j * 5 + (k % 2 ? 2.5 : 0), 2.9 - k * 0.55, 0, 7); x.fill(); } x.restore(); x.strokeStyle = c.t; x.lineWidth = 1.5; x.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    },
    base: (x, w, c) => { x.fillStyle = c.paper; x.fillRect(-w / 2, 0, w, 30); x.fillStyle = c.ink; x.fillRect(-w / 2, 0, w, 5); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.paper; x.fillRect(a, y, w, h); x.fillStyle = c.ink; x.fillRect(a, y, w, 6); x.fillRect(a, y + 10, w, 1.5); },
    bit: 'dot', sound: ['square', 210, 0.05, 1.33],
  },
  orchard: { // slatted fruit crates
    block: (x, w, h, c, i) => {
      x.beginPath(); x.roundRect(0, 0, w, h, 5); x.fillStyle = c.b; x.fill(); x.shadowColor = 'transparent'; x.save(); x.clip(); const n = 3, s = (h - 6) / n;
      for (let k = 0; k < n; k++) { x.fillStyle = k === (i % 3) ? c.a : c.f; x.beginPath(); x.roundRect(0, k * (s + 3), w, s, 2); x.fill(); }
      x.restore(); for (const p of [0, w - 13]) { x.fillStyle = c.a; x.beginPath(); x.roundRect(p, 0, 13, h, 4); x.fill(); x.fillStyle = c.t; x.globalAlpha = 0.28; x.fillRect(p ? p - 1 : 13, 0, 1, h); x.globalAlpha = 0.85; for (let k = 0; k < n; k++) { x.beginPath(); x.arc(p + 6.5, k * (s + 3) + s / 2, 1.5, 0, 7); x.fill(); } x.globalAlpha = 1; }
    },
    base: (x, w, c) => { x.fillStyle = c.deep; x.beginPath(); x.roundRect(-w / 2, 0, w, 30, 7); x.fill(); x.fillRect(-w / 2 + 16, 20, 11, 70); x.fillRect(w / 2 - 27, 20, 11, 70); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.deep; x.fillRect(a, y, w, h); x.fillStyle = c.lead; for (let k = a - 20; k < a + w + 20; k += 21) { const s = Math.abs(Math.sin(k * 12.9898)), t = 3 + s * 6; x.beginPath(); x.moveTo(k - 7, y + 1); x.quadraticCurveTo(k - 3, y - t * 0.5, k - 8 + s * 14, y - t); x.quadraticCurveTo(k + 4, y - t * 0.4, k + 6, y + 1); x.fill(); } x.fillRect(a, y, w, 5); },
    bit: 'drop', sound: ['triangle', 262, 0.11, 2.42],
  },
  velvet: { // framed pictures, mitred at the corners
    block: (x, w, h, c, i) => {
      const e = 7, side = (p, f) => { x.beginPath(); p.forEach(([u, v]) => x.lineTo(u, v)); x.fillStyle = f; x.fill(); };
      x.fillStyle = c.f; x.fillRect(0, 0, w, h); x.shadowColor = 'transparent'; side([[0, 0], [w, 0], [w - e, e], [e, e]], c.a); side([[0, 0], [e, e], [e, h - e], [0, h]], c.a); side([[0, h], [e, h - e], [w - e, h - e], [w, h]], c.b); side([[w, 0], [w, h], [w - e, h - e], [w - e, e]], c.b);
      x.strokeStyle = c.t; x.lineWidth = 0.8; x.globalAlpha = 0.5; x.beginPath(); for (const [u, v, s, t] of [[0, 0, e, e], [w, 0, w - e, e], [0, h, e, h - e], [w, h, w - e, h - e]]) { x.moveTo(u, v); x.lineTo(s, t); } x.stroke(); x.globalAlpha = 0.9; x.strokeRect(e + 0.4, e + 0.4, w - 2 * e - 0.8, h - 2 * e - 0.8); if (i % 2) { x.globalAlpha = 0.45; x.strokeRect(e + 3.4, e + 3.4, w - 2 * e - 6.8, h - 2 * e - 6.8); } x.globalAlpha = 1;
    },
    base: (x, w, c) => { x.fillStyle = c.deep; x.fillRect(-w / 2, 0, w, 30); x.fillRect(-w / 2 + 14, 30, w - 28, 90); x.fillStyle = c.lead; x.fillRect(-w / 2, 0, w, 1.5); x.fillRect(-w / 2, 28.5, w, 1.5); },
    ground: (x, a, w, y, h, c) => { x.fillStyle = c.deep; x.fillRect(a, y, w, h); x.fillStyle = c.lead; x.fillRect(a, y, w, 1.5); x.strokeStyle = c.mid; x.globalAlpha = 0.55; x.lineWidth = 1; x.beginPath(); for (let k = -h; k < w + h; k += 58) { const m = a + w / 2, f = (a + k - m) * 1.9; x.moveTo(a + k, y + 6); x.lineTo(m + f, y + h); } for (const s of [0.34, 0.68]) { x.moveTo(a, y + h * s); x.lineTo(a + w, y + h * s); } x.stroke(); x.globalAlpha = 1; },
    bit: 'line', sound: ['sine', 523, 0.46, 1.5],
  },
};

const near = (a, b) => rgb(a).reduce((s, v, i) => s + Math.abs(v - rgb(b)[i]), 0) < 60;
// A block colour with its lighter and darker shades, and a text colour that reads on all three.
const tint = (f, want) => {
  for (let k = 0; ; k += 0.06) {
    const c = k ? mix(f, on(f) === '#ffffff' ? '#000000' : '#ffffff', Math.min(1, k)) : f, a = mix(c, '#ffffff', 0.14), b = mix(c, '#000000', 0.1), t = [want, want && ensure(want, contrast(want, a) < contrast(want, b) ? a : b), '#0c0c0c', '#ffffff', '#000000'].find((v) => v && [c, a, b].every((z) => contrast(v, z) >= 4.5));
    if (t) return { f: c, a, b, t };
  }
};
function colours(l) {
  const [A, B, C, D] = l.artC, ink = l.heroInk, bg = l.heroBg;
  const list = { porcelain: [['#ffffff', l.link], [l.soft, l.link], ['#ffffff', l.link], [ink, '#ffffff']], oxblood: [[l.field, bg], [ink, bg], [l.accent === l.field ? mix(l.field, ink, 0.5) : l.accent, bg], [bg, l.field]], signal: [[bg, ink], [ink, bg], ['#ffffff', ink]], lagoon: [[l.field, bg], [ink, bg], [l.accent === l.field ? C : l.accent, bg], [B, ink]], alloy: [[mix(A, '#ffffff', 0.55), ink], [l.field, '#ffffff'], [mix(B, '#000000', 0.45), '#ffffff'], [A, ink]], press: [['#ffffff', ink], [ink, '#ffffff'], ['#ffffff', l.link]], orchard: [[D, ink], [l.field, '#ffffff'], [l.soft, ink], [mix(B, '#000000', 0.2), '#ffffff']], velvet: [[l.field, bg], [B, ink], [ink, bg], [mix(D, B, 0.35), bg]] }[l.id] || [[l.field, ink], [ink, bg]];
  const out = list.map(([f, t]) => tint(f, t)).map((c) => ({ ...c, edge: contrast(c.f, bg) < 3 })), pal = out.filter((c, i) => !i || !near(c.f, out[i - 1].f) || c.t !== out[i - 1].t);
  if (pal.length < 2) pal.push(tint(mix(pal[0].f, pal[0].t, 0.75)));
  return { pal, c: { ink, paper: bg, lead: ensure(l.field, bg, 3), deep: l.dark ? mix(bg, '#000000', 0.35) : ink, pale: l.dark ? ink : bg, mid: B, art: mix(A, B, 0.4) } };
}

/* c8 ignore start */
function play(D, S) {
  const $ = (i) => document.getElementById(i), g = $('g'), x = g.getContext('2d'), art = $('art'), body = document.body, L = D.say, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const put = (s, n) => s.replace('{n}', n.toLocaleString(D.at)), save = (v) => { try { if (v) localStorage.setItem(D.key, v); else return localStorage.getItem(D.key); } catch { /* private mode: the best score lasts until the page closes */ } return ''; };
  CanvasRenderingContext2D.prototype.roundRect ??= function (a, b, w, h) { this.rect(a, b, w, h); };
  const BW = 214, DT = 1 / 60, W = D.words, P = D.pal, C = D.c; let [best, high] = (save() || '').split(',').map((n) => Math.max(0, Math.min(1e6, Math.round(+n || 0)))); best ||= 0; high ||= 0;
  let vw, vh, d, box, ax, wide, zPlay, view, goal, phase = 'start', t = 0, acc = 0, last = 0, raf = 0, slow = 0, cap = 2, shake = 0;
  let world = null, T = [], act = null, hang = null, junk = [], ghosts = [], sink = 0, bits = [], rings = [], k = 0, points = 0, lives = 3, combo = 0, perfects = 0, turn = 0, lost = 0, ended = 0, wait = 0, crossed = 0;

  // ---- words on blocks
  const font = (n) => D.font.replace('1px', n + 'px'), wideText = (s, n) => { x.font = font(n); if ('letterSpacing' in x) x.letterSpacing = '0px'; return x.measureText(s).width; };
  const cjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/, rtl = /[\u0590-\u08ff\ufb1d-\ufefc]/; let shapes = {}, sprites = new Map();
  const shape = (i) => shapes[i] ||= (() => {
    const w = D.upper ? W[i].toLocaleUpperCase(D.at) : W[i], z = D.size, max = 206 - D.pad * 2; let lines = [w], n = z;
    if (wideText(w, z) > max) { const parts = cjk.test(w) ? [...w] : w.split(' '), j = cjk.test(w) ? '' : ' '; if (parts.length > 1) { let b = 1e9; for (let q = 1; q < parts.length; q++) { const two = [parts.slice(0, q).join(j), parts.slice(q).join(j)], m = Math.max(...two.map((s) => wideText(s, z))); if (m < b) { b = m; lines = two; } } n = z * 0.86; } else if (!rtl.test(w) && wideText(w, z) > max * 1.45) { const a = [...w], q = Math.ceil(a.length / 2); lines = [a.slice(0, q).join('') + '-', a.slice(q).join('')]; n = z * 0.86; } }
    let m = Math.max(...lines.map((s) => wideText(s, n))); if (m > max) { n = Math.max(12.5, n * max / m); lines = lines.map((s) => { let a = [...s]; if (wideText(s, n) <= max) return s; while (a.length > 1 && wideText(a.join('') + '…', n) > max) a = a.slice(0, -1); return a.join('') + '…'; }); m = Math.max(...lines.map((s) => wideText(s, n))); }
    return { lines, n, w: Math.max(108, Math.min(206, m + D.pad * 2)), h: (lines.length > 1 ? Math.max(62, n * D.lead * 2 + 18) : 46) + D.air, rtl: rtl.test(w) };
  })();
  const make = (i) => { const s = shape(i % W.length), f = 1 - Math.min(5, i / 7 | 0) * 0.045; return { i, s, w: Math.round(Math.max(s.w * f, 98)), h: s.h, c: i % P.length, a: 0, x: 0, y: 0, v: 0, q: 0 }; };
  const sprite = (b) => {
    const key = [b.i % W.length, b.i % P.length, b.i % 6, b.w].join(); let p = sprites.get(key); if (p) return p;
    if (sprites.size > 60) sprites.delete(sprites.keys().next().value);
    const r = Math.min(4, d * Math.max(zPlay, phase === 'start' ? goal.z : 0)), o = 14, c = P[b.c], s = b.s; p = document.createElement('canvas'); p.width = Math.ceil((b.w + o * 2) * r); p.height = Math.ceil((b.h + o * 2) * r); const y = p.getContext('2d'); y.scale(r, r); y.translate(o, o);
    y.save(); y.shadowColor = D.shade; y.shadowBlur = 8 * r; y.shadowOffsetY = 3 * r; S.block(y, b.w, b.h, c, b.i % 6, W[b.i % W.length], D.title); y.restore();
    y.fillStyle = c.t; y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.direction = s.rtl ? 'rtl' : 'ltr'; const n = s.n * Math.min(1, (b.w - D.pad * 2) / (s.w - D.pad * 2)); y.font = font(n); const m = y.measureText(D.upper ? 'H' : 'Hx'), up = m.actualBoundingBoxAscent || n * 0.7, gap = n * D.lead;
    s.lines.forEach((q, j) => y.fillText(q, b.w / 2, b.h / 2 + D.nudge + up / 2 + (j - (s.lines.length - 1) / 2) * gap)); sprites.set(key, p); return p;
  };

  // ---- layout
  const top = () => T.reduce((m, b) => Math.min(m, b.y - b.h / 2), 0), surf = () => (T.length ? T[T.length - 1].y - T[T.length - 1].h / 2 : 0), over = () => (T.length ? T[T.length - 1] : { x: 0, w: BW, a: 0 });
  const aim = () => {
    const low = vh - Math.max(vh * 0.045, 22), floor = (z) => low - 30 * z;
    if (phase === 'start') { const all = ghosts.reduce((s, b) => s + b.h, 0) + 56, z = Math.max(0.5, Math.min((low - box.top - (wide ? vh * 0.07 : 20)) / (all + 30), box.width * (wide ? 0.62 : 0.74) / 206, 2.7)); return { z, y: floor(z) }; }
    if (phase === 'end') { // the message rests on a short tower and covers the lower part of a tall one
      const h = -top(), e = $('end').offsetHeight, sky = box.top + 18; let z = zPlay, y = floor(z), up = vh - y + h * z + 16;
      if (vh - up - e < sky) { z = Math.max(zPlay * 0.45, Math.min(zPlay, (low - sky) / (h + 30))); y = Math.max(floor(z), sky + h * z); up = Math.max(16, vh - floor(z) + 3); const seen = vh - up - e - (y - h * z); if (seen < 70) y -= Math.min(70 - seen, y - h * z - sky); }
      return { z, y, up };
    }
    return { z: zPlay, y: Math.max(floor(zPlay), box.top + (vh - box.top) * 0.6 - top() * zPlay) };
  };
  const poster = () => { for (let n = 7; n > 2; n--) { let y = 0; ghosts = Array.from({ length: n }, (_, i) => { const b = make(i); b.w = b.s.w; b.y = y - b.h / 2; y -= b.h; b.x = [-10, 13, -6, 15, -12, 5, 0][i]; return b; }); const f = ghosts[n - 1]; f.y -= 34; f.up = 1; f.x = calm.matches ? 16 : 0; if (aim().z >= 0.62) break; } };
  const size = () => {
    d = Math.min(devicePixelRatio || 1, cap); vw = g.clientWidth || innerWidth; vh = g.clientHeight || innerHeight; g.width = Math.round(vw * d); g.height = Math.round(vh * d);
    wide = matchMedia('(min-aspect-ratio:21/20)').matches; const css = document.documentElement.style, q = () => $(phase === 'start' ? 'start' : 'hud').getBoundingClientRect();
    if (phase === 'start') for (let f = 1; f > 0.3; f -= 0.07) { css.setProperty('--fit', f.toFixed(2)); if (wide ? q().top >= $('nm').getBoundingClientRect().bottom + 6 : q().bottom <= vh - 190) break; } // a long title gets smaller until the tower has room
    css.setProperty('--cut', Math.round(Math.min(vh - 150, q().bottom + 18)) + 'px');
    box = art.getBoundingClientRect(); ax = box.left + box.width / 2; zPlay = Math.max(0.5, Math.min(2.6, box.width / 384, (vh - (wide ? 0 : box.top)) / 580)); sprites.clear(); if (phase === 'start') { goal = { z: 1 }; poster(); } goal = aim(); view = { ...goal }; rest(); draw();
  };
  const rest = () => { if (goal.up) $('end').style.setProperty('--up', Math.round(goal.up) + 'px'); };

  // ---- physics: Matter.js, or the stand-in
  const real = () => {
    const M = window.Matter, e = M.Engine.create({ positionIterations: 10, velocityIterations: 8 }), R = M.Body, all = new Set(); e.gravity.y = 1.25; let eye = null;
    M.Composite.add(e.world, M.Bodies.rectangle(0, 40, BW, 80, { isStatic: true, friction: 1 })); M.Events.on(e, 'collisionStart', (v) => { for (const p of v.pairs) if (eye && (p.bodyA === eye.body || p.bodyB === eye.body)) eye.hit = 1; });
    return {
      drop: (b) => { b.body = M.Bodies.rectangle(b.x, b.y, b.w, b.h, { friction: 0.95, frictionStatic: 1.8, frictionAir: 0.004, restitution: 0, density: 0.002, slop: 0.03 }); R.setVelocity(b.body, { x: 0, y: 5 }); M.Composite.add(e.world, b.body); all.add(b); eye = b; },
      step: () => { M.Engine.update(e, 1000 / 60); for (const b of all) { if (b.body.isStatic) continue; b.x = b.body.position.x; b.y = b.body.position.y; b.a = b.body.angle; b.v = b.body.speed + Math.abs(b.body.angularSpeed) * 20; } },
      land: (b, X) => { if (X === undefined) { R.setVelocity(b.body, { x: 0, y: 0 }); R.setAngularVelocity(b.body, b.body.angularVelocity * 0.4); return; } R.setPosition(b.body, { x: X, y: surf() - b.h / 2 }); R.setAngle(b.body, 0); R.setVelocity(b.body, { x: 0, y: 0 }); R.setAngularVelocity(b.body, 0); b.x = X; b.y = surf() - b.h / 2; b.a = 0; },
      fix: (b) => { b.body.isStatic || R.setStatic(b.body, true); }, loose: (b) => { b.body.collisionFilter = { group: 0, category: 2, mask: 0 }; }, cut: (b) => { if (b.body) { M.Composite.remove(e.world, b.body); b.body = null; all.delete(b); } }, stop: () => { M.Events.off(e); M.Composite.clear(e.world, false); M.Engine.clear(e); all.clear(); },
    };
  };
  const lite = () => {
    const all = new Set(), tip = (b, s) => { b.free = 1; b.vx = s * 1.6; b.va = s * 0.045; }, held = new Set();
    return {
      drop: (b) => { b.vy = 5; b.vx = b.va = 0; all.add(b); },
      step: () => {
        for (const b of all) {
          if (b.free || b === act && !b.hit) { b.vy = Math.min(16, b.vy + 0.35); b.y += b.vy; b.x += b.vx; b.a += b.va; b.v = 9; }
          if (b === act && !b.hit && !b.free) { const s = surf(), o = over(), gap = Math.abs(b.x - o.x); if (b.y + b.h / 2 >= s && b.y < s + 8 && gap < (b.w + o.w) / 2) { b.y = s - b.h / 2; b.hit = 1; b.v = 0; if (gap > o.w / 2 + 2) tip(b, Math.sign(b.x - o.x)); } }
        }
        for (let i = T.length - 1; i > 0 && !held.has(T[i]); i--) { let m = 0, s = 0; for (const b of T.slice(i)) { m += b.w * b.h; s += b.x * b.w * b.h; } const c = s / m, u = T[i - 1]; if (Math.abs(c - u.x) > u.w / 2 + 2 || c > T[i].x + T[i].w / 2 || c < T[i].x - T[i].w / 2) { T.slice(i).forEach((b) => tip(b, Math.sign(c - u.x) || 1)); break; } }
      },
      land: (b, X) => { if (X !== undefined) b.x = X; }, fix: (b) => { held.add(b); }, loose: (b) => { if (!b.free) tip(b, 0); }, cut: (b) => { all.delete(b); held.delete(b); }, stop: () => { all.clear(); held.clear(); },
    };
  };

  // ---- sound and touch
  let ac = null, loud = false, hiss; const [wave, pitch, decay, over1] = S.sound;
  const tone = (f, len, vol, type = 'sine', to = f, at = 0) => { if (!loud || !ac) return; const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + len); v.gain.setValueAtTime(vol, s); v.gain.exponentialRampToValueAtTime(0.0008, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len); };
  const knock = (vol) => { if (!loud || !ac) return; if (!hiss) { hiss = ac.createBuffer(1, 2400, ac.sampleRate); const q = hiss.getChannelData(0); for (let i = 0; i < 2400; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / 2400) ** 3; } const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = hiss; v.gain.value = vol; s.connect(v).connect(ac.destination); s.start(); };
  const buzz = (p) => { if (!calm.matches) try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };
  const thud = () => { knock(0.22); tone(pitch, decay, 0.13, wave, pitch * 0.72); tone(pitch * over1, decay * 0.7, 0.05); buzz(12); };
  const chime = (n) => { [0, 4, 7].forEach((s, i) => tone(392 * 2 ** (([0, 2, 4, 7, 9, 12][Math.min(5, n - 1)] + s) / 12), 0.42, 0.09, 'sine', undefined, i * 0.06)); buzz([10, 40, 18]); };

  // ---- telling people what happened
  const show = (id, on) => { $(id).hidden = !on; }, tell = (s) => { $('live').textContent = s; };
  const note = (s) => { const e = $('say'); e.textContent = s; e.classList.remove('hit'); void e.offsetWidth; if (s) e.classList.add('hit'); };
  const hud = () => { const n = $('n'); n.textContent = points.toLocaleString(D.at); n.dataset.long = String(points).length; $('best').textContent = put(L.best, Math.max(best, points)); [...$('life').children].forEach((e, i) => e.classList.toggle('off', i >= lives)); };
  const leftText = () => (lives > 1 ? put(L.left, lives) : lives ? L.left1 : L.left0);

  // ---- the round
  const mode = (p) => { phase = p; body.dataset.phase = p; show('start', p === 'start'); show('end', p === 'end' || p === 'pause'); show('hud', p !== 'start'); show('pause', p === 'play'); g.tabIndex = p === 'play' ? 0 : -1; if (p === 'pause') $('end').style.setProperty('--up', '14vh'); if (art.firstElementChild?.o) art.firstElementChild.o.on = p === 'start'; };
  const start = () => {
    if (performance.now() < ended) return; world?.stop(); ghosts = [...ghosts, ...T, ...junk]; sink = calm.matches ? 1 : 0.001; if (sink === 1) ghosts = [];
    world = window.Matter ? real() : lite(); T = []; junk = []; bits = []; rings = []; act = null; k = points = combo = perfects = turn = lost = 0; lives = 3; t = 0; acc = 0; shake = 0; mode('play'); note(''); hud(); const v = view; size(); view = v; if (calm.matches) view = aim(); next(); tell(L.keys); g.focus({ preventScroll: true }); wake();
  };
  const next = () => { hang = make(k++); hang.at = t; hang.x = 0; hang.side = k % 2 ? 1 : -1; hang.y = top() - 205 - hang.h / 2 + 23; crossed = 0; };
  const swing = (b, at = t) => { const n = T.length, reach = Math.min(96 + n * 4, 152, (box.width / 2) / zPlay - b.w / 2 - 8); return -Math.cos((at - b.at) * (1.3 + Math.min(n, 45) * 0.03)) * reach * b.side; };
  const drop = () => { if (phase === 'play' && hang && !hang.hold && t - hang.at > 0.16) { hang.hold = calm.matches ? 1 : 4; hang.x = swing(hang); } };
  const free = () => { const b = hang; hang = null; b.s0 = surf(); b.age = b.still = 0; act = b; turn++; world.drop(b); };
  const puff = (b, X, y, n) => { if (calm.matches) return; for (let i = 0; i < n && bits.length < 90; i++) { const s = i % 2 ? 1 : -1; bits.push({ x: X + s * b.w * (0.3 + Math.random() * 0.2), y, vx: s * (0.6 + Math.random() * 2.6), vy: -Math.random() * 2.6 - 0.3, r: 1.6 + Math.random() * 2.6, life: 1, c: Math.random() < 0.5 ? P[b.c].f : D.bit }); } };
  const landed = (b) => {
    const o = over(), off = b.x - o.x, s = surf(); b.done = 1; if (b.free || b.y > s - b.h * 0.25) return;
    const good = Math.abs(off) < 9 && Math.abs(b.a) < 0.12 && Math.abs(o.a) < 0.06; world.land(b, good ? o.x : undefined); [b, ...T.slice(-3).reverse()].forEach((z, i) => { z.q = 1; z.lag = i * 2; z.hard = good ? 0.13 : 0.1; if (i) z.hard *= 0.4 / i; }); if (calm.matches) [b, ...T].forEach((z) => { z.q = 0; });
    if (!good) { combo = 0; puff(b, b.x, s, 8); thud(); if (!calm.matches) shake = 3; note(''); return; }
    combo++; perfects++; if (!calm.matches) rings.push({ b, p: 0 }); puff(b, b.x, s, 16); thud(); chime(combo); T.forEach((b2) => b2.gone || world.fix(b2)); let say = combo > 1 ? put(L.row, combo) : L.perfect; if (combo % 3 === 0 && lives < 3) { lives++; say = L.back; } b.bonus = Math.min(3, combo); b.say = say; note(say); place(b);
  };
  const place = (b) => { T.push(b); act = null; b.y0 = b.y; points += 1 + (b.bonus || 0); T.slice(0, -4).forEach((b) => b.gone || world.fix(b)); T.slice(0, -14).forEach((b) => { if (!b.gone) { b.gone = 1; world.cut(b); } }); hud(); tell(`${b.say ? b.say + '. ' : ''}${points === 1 ? L.point : put(L.points, points)}`); next(); };
  const loose = (b) => { world.loose(b); junk.push(b); if (lost === turn) return; lost = turn; lives--; combo = 0; hud(); note(L.miss); tell(`${L.miss}. ${leftText()}`); tone(190, 0.34, 0.12, 'triangle', 70); buzz(40); if (lives < 1) wait = 34; };
  const finish = () => {
    hang = act = null; T.forEach((b) => b.gone || world.fix(b)); const fresh = points > best, h = Math.round(-top()); if (fresh) best = points; if (fresh || h > high) { high = Math.max(high, h); save(best + ',' + high); } ended = performance.now() + 650;
    const n = T.length, head = n === 1 ? L.tower1 : put(L.tower, n), more = [fresh ? L.record : '', perfects ? put(L.perfects, perfects) : L.tip].filter(Boolean).join(' '); // the score itself stands beside the card, so the card does not repeat it
    $('sum').textContent = head; $('more').textContent = more; $('go').textContent = L.again; mode('end'); note(''); goal = aim(); rest(); if (calm.matches) view = { ...goal }; tell(`${points === 1 ? L.point : put(L.points, points)}. ${head} ${more}`); setTimeout(() => { if (phase === 'end') $('go').focus({ preventScroll: true }); }, 660);
  };
  const pause = () => { if (phase !== 'play') return; $('sum').textContent = L.paused; $('more').textContent = L.wait; $('go').textContent = L.on; mode('pause'); tell(L.paused); ac?.suspend?.(); draw(); if (!document.hidden) $('go').focus({ preventScroll: true }); };
  const resume = () => { mode('play'); last = 0; acc = 0; if (loud) ac?.resume?.(); g.focus({ preventScroll: true }); wake(); };

  const step = () => {
    t += DT; world.step();
    if (act) {
      const b = act; b.age++; if (b.hit && !b.done) landed(b);
      if (act === b) { if (b.y > b.s0 + 26 || b.free || b.age > 420) { act = null; loose(b); if (!wait) wait = 20; } else if (b.done) { b.still = b.v < 0.3 ? b.still + 1 : 0; if (b.still > 7 || b.age > 200) { if (b.y > b.s0 - b.h * 0.25) { act = null; loose(b); if (!wait) wait = 20; } else place(b); } } }
    }
    for (const b of T.slice(-6)) if (b.free || b.y > b.y0 + 30) { T.splice(T.indexOf(b), 1); loose(b); }
    if (wait && !--wait) { if (lives < 1) return finish(); if (!hang && !act) next(); }
    if (hang) { const y = top() - 205 - hang.h / 2 + 23; hang.y += (y - hang.y) * 0.2; if (hang.hold) { if (!--hang.hold) free(); } else { const s = swing(hang); if (Math.sign(s - over().x) !== crossed) { if (crossed) tone(1250, 0.03, 0.025); crossed = Math.sign(s - over().x); } } }
  };
  // Everything that moves without the physics, so it also runs on the start and end screens.
  const ease = () => {
    goal = aim(); const f = calm.matches ? 0.25 : 0.1; view.y += (goal.y - view.y) * f; view.z += (goal.z - view.z) * f; shake *= 0.82;
    if (sink) { sink = Math.min(1, sink + 0.03); if (sink === 1) { sink = 0; ghosts = []; } }
    for (const b of junk) if (b.y * view.z + view.y > vh + 120) { world?.cut(b); b.gone = 1; } if (junk.length) junk = junk.filter((b) => !b.gone);
    for (const p of bits) { p.x += p.vx; p.y += p.vy; p.vy += 0.13; p.life -= 0.032; } if (bits.length) bits = bits.filter((p) => p.life > 0); for (const r of rings) r.p += 0.045; if (rings.length) rings = rings.filter((r) => r.p < 1);
    for (const b of act ? [...T.slice(-5), act] : T.slice(-5)) if (b.q) { if (b.lag > 0) b.lag--; else b.q = b.q > 0.02 ? b.q + 1 : 0; if (b.q > 34) b.q = 0; }
  };

  // ---- drawing
  const block = (b, X = b.x, Y = b.y, sx = 1, sy = 1) => { const p = sprite(b), o = 14; x.save(); x.translate(X, Y + b.h / 2); if (b.a) { x.translate(0, -b.h / 2); x.rotate(b.a); x.translate(0, b.h / 2); } if (b.q > 1 && !b.lag) { const e = b.q - 1, q = Math.exp(-e / 7) * Math.cos(e / 3.1) * b.hard; sy *= 1 - q; sx *= 1 + q * 0.55; } x.scale(sx, sy); x.drawImage(p, -b.w / 2 - o, -b.h - o, b.w + o * 2, b.h + o * 2); x.restore(); };
  const line = (pts, w = 2, dash = []) => { x.lineCap = 'butt'; x.setLineDash(dash); for (const [c, m, a] of [[D.dark, 2.4, 0.4], [D.light, 0, 1]]) { x.strokeStyle = c; x.globalAlpha = a; x.lineWidth = w + m; x.beginPath(); pts.forEach(([X, Y], i) => (X === null ? x.moveTo(...pts[i + 1]) : x.lineTo(X, Y))); x.stroke(); } x.globalAlpha = 1; x.setLineDash([]); };
  const crane = (b, X, Y) => { const y = Y - b.h / 2, sky = (box.top - view.y) / view.z - 20, m = Math.min(34, b.w * 0.3), s = D.look === 'signal' ? 0 : 5; line([[X * 0.35, sky], [X, y - 26]], 2); line([[X - m, y + s], [X, y - 26], [X + m, y + s]], 2); x.fillStyle = D.light; x.beginPath(); x.arc(X, y - 26, 4.2, 0, 7); x.fill(); x.strokeStyle = D.dark; x.lineWidth = 1.4; x.stroke(); };
  const draw = (part = 0) => {
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, vw, vh); x.save(); if (!wide || D.split) { x.beginPath(); x.rect(box.left, box.top, box.width, vh); x.clip(); }
    const jolt = shake > 0.2 ? Math.sin(t * 90) * shake : 0, at = () => { x.translate(ax, view.y + jolt); x.scale(view.z, view.z); }, now = calm.matches ? 0 : performance.now() / 1000;
    x.save(); at();
    if (high > 400 && phase !== 'start' && !(phase === 'end')) { const w = box.width / view.z / 2 - 10; line([[-w, -high], [w, -high]], 1.4, [3, 7]); x.font = font(15); x.textAlign = 'center'; x.fillStyle = D.light; x.shadowColor = D.dark; x.shadowBlur = 5 * d; x.fillText(put(L.best, ''), w * 0.8, -high - 7); x.shadowBlur = 0; }
    for (const b of junk) block(b);
    if (ghosts.length) { const s = sink ** 2 * (900 / view.z + 600); for (const b of ghosts) if (b.up) { const X = calm.matches ? b.x : Math.sin(now * 1.15) * 30, Y = b.y - s * 1.4; crane(b, X, Y); block(b, X, Y); } else block(b, b.x, b.y + s); }
    x.save(); S.base(x, BW, C); x.fillStyle = D.baseInk; x.textAlign = 'center'; x.textBaseline = 'middle'; let n = 14; x.font = font(n); const nw = x.measureText(D.name).width; if (nw > BW - 40) x.font = font(n = Math.max(7, n * (BW - 40) / nw)); if (nw < 460) x.fillText(D.name, 0, 17.5); x.restore(); x.restore();
    const low = view.y + 30 * view.z, gx = D.split || !wide ? box.left : 0; if (low < vh) S.ground(x, gx, D.split || !wide ? box.width : vw, low + jolt, vh - low + 8, C, now);
    x.save(); at(); const cut = (vh - view.y) / view.z + 80; for (const b of T) if (b.y < cut) block(b);
    if (act) { const y = act.py === undefined ? act.y : act.py + (act.y - act.py) * part, e = act.done ? 0 : Math.min(0.09, act.age * 0.006); block(act, act.x, y, calm.matches ? 1 : 1 - e, calm.matches ? 1 : 1 + e); }
    if (hang && phase !== 'end') {
      const X = hang.hold ? hang.x : swing(hang, t + (phase === 'play' ? part * DT : 0)), u = Math.min(1, (t - hang.at) / 0.22), Y = hang.y - (calm.matches ? 0 : (1 - u) ** 3 * 120) - (hang.hold ? 5 : 0), o = over(), s = surf(), hot = Math.abs(X - o.x) < 9, l = X - hang.w / 2, r = X + hang.w / 2;
      line([[l + 1, Y + hang.h / 2 + 8], [l + 1, s - 6], [null], [r - 1, Y + hang.h / 2 + 8], [r - 1, s - 6]], 1.1, [2, 8]); x.fillStyle = D.dark; x.fillRect(l - 1, s - 6, hang.w + 2, 6); x.fillStyle = hot ? D.hot : D.light; x.fillRect(l, s - 5, hang.w, 4); crane(hang, X, Y); block(hang, X, Y, hang.hold ? 0.97 : 1, hang.hold ? 1.05 : 1);
    }
    for (const r of rings) { const e = 1 - (1 - r.p) ** 3, m = e * 26, b = r.b; x.globalAlpha = 1 - r.p; if (r.p < 0.35) { x.fillStyle = '#fff'; x.globalAlpha = (0.35 - r.p) * 1.6; x.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h); x.globalAlpha = 1 - r.p; } x.strokeStyle = D.hot; x.lineWidth = 5 * (1 - e) + 1; x.beginPath(); x.roundRect(b.x - b.w / 2 - m, b.y - b.h / 2 - m, b.w + m * 2, b.h + m * 2, D.r + m * 0.5); x.stroke(); x.globalAlpha = 1; }
    for (const p of bits) { x.globalAlpha = Math.min(1, p.life * 1.6); x.fillStyle = x.strokeStyle = p.c; x.beginPath(); if (S.bit === 'square') x.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); else if (S.bit === 'line') { x.lineWidth = 1.6; x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); x.stroke(); } else if (S.bit === 'ring') { x.lineWidth = 1.2; x.arc(p.x, p.y, p.r, 0, 7); x.stroke(); } else if (S.bit === 'drop') { x.ellipse(p.x, p.y, p.r * 0.8, p.r * 1.3, Math.atan2(p.vy, p.vx) + 1.57, 0, 7); x.fill(); } else { x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } } x.globalAlpha = 1; x.restore(); x.restore();
  };
  const loop = (n) => {
    raf = 0; const gone = last ? Math.min(100, n - last) : 16.7; last = n; if (Math.min(devicePixelRatio || 1, cap) !== d) size();
    slow = slow * 0.96 + (gone > 24 ? 0.04 : 0); if (slow > 0.7 && cap > 1) { cap = Math.max(1, cap - 0.5); slow = 0; } // a slow machine gets fewer pixels, not fewer frames
    acc += gone / 1000; let i = 0; while (acc >= DT && i++ < 6) { if (act) act.py = act.y; if (phase === 'play') step(); else if (phase === 'end' && junk.length) world.step(); ease(); acc -= DT; } if (i >= 6) acc = 0; draw(acc / DT);
    const busy = phase === 'play' || (phase !== 'pause' && (!calm.matches || Math.abs(goal.y - view.y) > 0.5 || junk.length)); if (busy && !document.hidden) wake();
  };
  const wake = () => { raf ||= requestAnimationFrame(loop); };

  // ---- input
  g.addEventListener('pointerdown', (v) => { if (v.isPrimary && !v.button) { if (phase === 'play') v.preventDefault(); g.focus({ preventScroll: true }); drop(); } });
  g.addEventListener('click', (v) => { if (!v.detail) drop(); }); g.addEventListener('contextmenu', (v) => v.preventDefault());
  addEventListener('keydown', (v) => {
    if (v.ctrlKey || v.metaKey || v.altKey) return; const btn = v.target.closest?.('button'), key = v.key;
    if ((key === ' ' || key === 'Enter' || key === 'ArrowDown') && !btn && phase === 'play') { v.preventDefault(); if (!v.repeat) drop(); } else if (key === 'Escape' || key === 'p' || key === 'P') { if (phase === 'play') pause(); else if (phase === 'pause') resume(); } else if ((key === 'm' || key === 'M') && !v.repeat) sound();
  });
  const back = (v) => { if (v.detail && phase === 'play') g.focus({ preventScroll: true }); }; // so the next press of space drops a block instead of pressing the button again
  const sound = () => { loud = !loud; if (loud) { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { loud = false; } } else ac?.suspend?.(); $('snd').textContent = loud ? L.soundOn : L.soundOff; if (loud) tone(660, 0.12, 0.08); };
  $('play').onclick = start; $('go').onclick = () => (phase === 'pause' ? resume() : phase === 'end' ? start() : 0); $('pause').onclick = pause; $('snd').onclick = (v) => { sound(); back(v); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else { last = 0; if (phase !== 'pause') wake(); } });
  if (best) { $('was').textContent = put(L.best, best); show('was', true); }
  mode('start'); size(); (window.ResizeObserver ? new ResizeObserver(() => { const v = view; size(); if (phase === 'play' && v) view = { ...goal }; }).observe(g) : addEventListener('resize', size)); calm.addEventListener?.('change', () => { size(); wake(); });
  document.fonts?.load(font(20), W.join('')).catch(() => {}).then(() => { shapes = {}; if (phase === 'start') size(); else sprites.clear(); }); wake();
}
/* c8 ignore stop */

const DULL = new Set('a an and are as at by for from in is it of on or our that the this to we with you your'.split(' '));
const text = (v) => (v && typeof v === 'object' ? text(v.name ?? v.title ?? v.text ?? v.label) : String(v ?? '')).replace(/\s+/g, ' ').trim();
const wordsOf = (c, brand) => {
  let w = c.words ?? c.blocks ?? []; w = typeof w === 'string' ? w.split(/[,;\n]+/) : Array.isArray(w) ? w : [];
  w = w.map((v) => [...text(v)].slice(0, 60).join('')).filter(Boolean).slice(0, 40); if (w.length) return w;
  const b = [text(brand.name), ...text(brand.what).split(' ').map((s) => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter((s) => s && !DULL.has(s.toLowerCase()))].filter(Boolean).slice(0, 12); return b.length ? b.map((s) => [...s].slice(0, 60).join('')) : ['1', '2', '3'];
};

export function game(l, brand, c = {}) {
  c = c || {}; const id = SKIN[l.id] ? l.id : 'alloy', s = SKIN[id], name = text(brand.name), V = voice('game', SAY, l, c.ui), own = text(c.title), title = own || V.p('title', name), en = V.miss.length === Object.keys(SAY).length ? ' lang="en"' : '', words = wordsOf(c, brand), { pal, c: C } = colours({ ...l, id });
  // "Stack the plates" names the pieces, so the English sentences say plate. Every other title and language keeps its own words.
  const many = /^stack (?:the|your) (\p{L}{3,}s)[.!]?$/iu.exec(title)?.[1].toLowerCase(), one = many && !/(?:us|is|ies|oes|ves|series|species|[^s]ss)$/.test(many) && many.replace(/(?<=ch|sh|x|ss)es$|s$/, '');
  const say = one ? Object.fromEntries(Object.entries(V.W).map(([k, v]) => [k, /^(?:how|tower1?|board)$/.test(k) && v === SAY[k] ? v.replace('blocks', many).replace('block', one) : v])) : V.W, how = text(c.text) || say.how;
  const bg = l.heroBg, ink = l.heroInk, split = l.hero === 'poster' || id === 'press', act = contrast(l.field, bg) >= 2 ? l.field : ink, act2 = contrast(l.field, ink) >= 2 ? l.field : bg, hot = [l.accent, l.field, '#ffe14a'].find((h) => contrast(h, '#000000') > 5) || '#ffe14a';
  // Title size: the longest word must fit the column, and long titles step down.
  const cw = { signal: 0.4, press: 0.64, porcelain: 0.5, oxblood: 0.5 }[id] || 0.56, long = Math.max(4, ...title.split(/[\s-]+/).map((w) => (/[\u3040-\u9fff\uac00-\ud7af]/.test(w) ? 6 : [...w].length))), len = [...title].length, step = len > 90 ? 0.42 : len > 55 ? 0.56 : len > 32 ? 0.74 : 1, k = l.scale ** 0.75;
  const fit = (col, most, tall) => `min(${Math.min(col / (long * cw), most * k * step).toFixed(2)}vw,${(tall * k * step).toFixed(1)}vh)`;
  const size = Math.round(24 * l.scale ** 0.6), D = { look: id, say, at: l.loc || 'en', key: 'gb-stack-' + name, name, words, pal, c: C, split, font: `${l.weight} 1px ${l.display.stack}`, size, lead: id === 'signal' ? 0.95 : 1.02, upper: id === 'signal', pad: { signal: 25, press: 30, alloy: 24, porcelain: 17, oxblood: 19 }[id] || 20, nudge: id === 'porcelain' ? -1.5 : 0.5, air: id === 'velvet' ? 8 : 0, title, r: Math.min(l.radius, 14), hot, bit: on(l.artC[0]) === '#ffffff' ? '#ffffff' : ink, light: '#ffffff', dark: '#0b0b0d', shade: 'rgba(0,0,0,.42)', baseInk: on({ porcelain: C.paper, press: C.paper, alloy: C.ink }[id] || C.deep, { alloy: C.paper }[id] || C.ink, C.pale) };
  const seed = +((seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1).toFixed(2), rad = l.radius > 10 ? 99 : l.radius;
  const html = `<div id="art" aria-hidden="true">${canvas(l, seed)}</div>
<canvas id="g" tabindex="-1" role="button" aria-label="${esc(say.board)}"></canvas>
<header><strong id="nm">${esc(name)}</strong><p><button id="pause" type="button" hidden>${V.t('pause')}</button><button id="snd" type="button"${en}>${esc(V.W.soundOff)}</button></p></header>
<main><section id="start"><h1>${own ? esc(own) : V.t('title', name)}</h1><p>${how === V.W.how ? V.t('how') : esc(how)}</p><p class="go"><button id="play" type="button">${V.t('start')}</button><small>${V.t('keys')} <b id="was"${en} hidden></b></small></p><noscript><p>${V.t('script')}</p></noscript></section>
<section id="hud" hidden><b id="n">0</b><p><span id="life" aria-hidden="true"><i></i><i></i><i></i></span><span id="best"${en}></span></p><p id="say"${en} aria-hidden="true"></p></section>
<section id="end" aria-labelledby="sum" hidden><h2 id="sum"${en}></h2><p id="more"${en}></p><button id="go" type="button"${en}>${esc(V.W.again)}</button></section></main>
<p class="sr" id="live"${en} aria-live="polite"></p>
<script async src="${MATTER[0]}" integrity="${MATTER[1]}" crossorigin="anonymous"></script>`;
  // The grain behind the blocks hides the steps an 8-bit fade leaves on a flat colour.
  const css = `html,body{height:100%;overflow:hidden;overscroll-behavior:none}body{background:${bg};color:${ink};-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}[hidden]{display:none!important}
#art{position:fixed;inset-block:0;inset-inline:50% 0;overflow:hidden}#art::after{content:"";position:absolute;inset:0;background:${l.artC[0]};opacity:${id === 'alloy' ? 0.3 : 0};transition:opacity .5s}body:not([data-phase=start]) #art::after{opacity:.34}
#g{position:fixed;inset:0;width:100%;height:100%;display:block;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 .22 0 0 0 -.05'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");cursor:pointer;touch-action:none;outline-offset:-5px}[data-phase=start] #g,[data-phase=end] #g{cursor:default}
header{position:fixed;inset-block:0 auto;inset-inline:0 50%;padding:22px max(20px,4.4vw);pointer-events:none}header strong{display:block;font:var(--dw) ${Math.round(26 * l.scale ** 0.5)}px/1.2 var(--display);letter-spacing:var(--dt);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}header p{display:flex;gap:10px;position:fixed;inset-block-end:max(26px,8vh);inset-inline-start:max(20px,4.4vw)}
button{min-height:52px;padding:0 26px;border:0;border-radius:${rad}px;font-weight:600;font-size:18px;cursor:pointer;touch-action:manipulation;transition:transform .12s}button:active{transform:scale(.97)}header button{pointer-events:auto;min-height:44px;padding:0 16px;font-size:16px;background:${bg};color:${ink};box-shadow:inset 0 0 0 1.5px ${mix(ink, bg, 0.45)}}header button:hover{box-shadow:inset 0 0 0 2px ${ink}}:focus-visible{outline-color:${ensure(l.link, bg, 3)}}
#start,#hud{position:fixed;inset-inline:max(20px,4.4vw) 52%;pointer-events:none}#start{inset-block-end:calc(max(26px,8vh) + 44px + clamp(16px,6vh,64px))}#start h1{font-size:calc(var(--fit,1)*max(30px,${fit(43, 7.6, 19)}));overflow-wrap:anywhere}#start p{text-wrap:balance;margin-top:clamp(12px,2.6vh,24px);max-width:29em;font-size:clamp(17px,1.35vw,28px)}#start .go{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;max-width:none}#play{pointer-events:auto;background:${act};color:${on(act)}}#play:hover,#go:hover{filter:brightness(1.1)}small{font-size:16px}
#hud{top:50%;transform:translateY(-54%)}#hud>*{margin:0}#n{display:block;--n:${(l.scale ** 0.5).toFixed(2)};font:var(--dw) min(28vw*var(--n),56vh*var(--n))/.95 var(--display);letter-spacing:var(--dt);font-variant-numeric:lining-nums}#n[data-long="3"]{font-size:min(19vw*var(--n),56vh)}#n[data-long="4"],#n[data-long="5"]{font-size:min(12vw,40vh)}#hud p{display:flex;gap:18px;align-items:center;font-size:19px;font-weight:600;font-variant-numeric:tabular-nums}#life{display:flex;gap:6px}#life i{width:26px;height:14px;background:currentColor;border-radius:${Math.min(l.radius, 7)}px}#life i.off{background:none;box-shadow:inset 0 0 0 1.5px currentColor;opacity:.55}#hud #say{min-height:1.5em;margin-top:10px;font:var(--dw) clamp(20px,2.1vw,32px)/1.2 var(--display);color:${ensure(l.accent, bg, 4.5)}}#say.hit{animation:pop .4s cubic-bezier(.2,1.6,.4,1)}@keyframes pop{0%{transform:translateY(12px)}}
#end{position:fixed;inset-inline:${split ? '50%' : '36%'} 0;inset-block-end:var(--up,14vh);margin-inline:auto;width:min(420px,42vw);padding:28px 28px 30px;background:${ink};color:${bg};box-shadow:0 0 0 2px ${bg};border-radius:${Math.min(l.radius, 20)}px}#end h2{font-size:clamp(34px,${(3.6 * k).toFixed(1)}vw,${Math.round(56 * k)}px)}#end p{margin:12px 0 20px;font-size:18px}#go{background:${act2};color:${on(act2)}}#end :focus-visible{outline-color:${bg}}
${split ? '' : `@media(min-aspect-ratio:21/20){#art{inset-inline-start:36%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 42%);mask-image:linear-gradient(90deg,transparent,#000 42%)}[dir=rtl] #art{-webkit-mask-image:linear-gradient(-90deg,transparent,#000 42%);mask-image:linear-gradient(-90deg,transparent,#000 42%)}}`}
@media(max-aspect-ratio:21/20){#art{inset-inline:0;inset-block:var(--cut,46%) 0}header{inset-inline:0;padding:14px max(20px,5vw);display:flex;gap:14px;align-items:center;justify-content:space-between;min-height:72px}header p{position:static;flex:none}#start,#hud{inset-inline:max(20px,5vw)}#start{inset-block:max(78px,9vh) auto}#start h1{font-size:calc(var(--fit,1)*max(34px,${fit(88, 13.5, 9.5)}))}#start p{font-size:clamp(17px,2.4vw,24px)}#hud{top:70px;transform:none;display:flex;align-items:center;gap:4px 18px;flex-wrap:wrap}#hud #n,#hud #n[data-long]{font-size:clamp(${Math.round(76 * l.scale ** 0.4)}px,${(13 * l.scale ** 0.4).toFixed(1)}vw,150px);line-height:1}#hud #say{order:-1;position:fixed;inset-block-start:calc(var(--cut,190px) + 12px);inset-inline:0;margin:0 auto;width:fit-content;max-width:90%;min-height:0;padding:6px 14px;background:${ink};color:${bg};border-radius:${Math.min(l.radius, 12)}px}#say:empty{display:none!important}#end{inset-inline:0;width:min(440px,100% - 36px)}#end h2{font-size:clamp(34px,8vw,60px)}}
@media(max-width:480px){header button{padding:0 12px}}@media(max-width:375px){header{gap:8px;padding-inline:14px}#start,#hud{inset-inline:14px}header p{gap:6px}header strong{font-size:21px}header button{padding:0 10px}}@media(max-height:480px){header{padding-block:14px}header strong{font-size:20px}#start{inset-block-end:68px}#start h1{font-size:calc(var(--fit,1)*min(${fit(43, 7.6, 19)},15vh))}#start p{margin-top:8px;font-size:16px}#start small{display:none}header p{inset-block-end:14px}#end{padding:16px 20px}#end p{margin:6px 0 12px;font-size:16px}#go{min-height:44px}#hud{transform:translateY(-52%)}#hud #n,#hud #n[data-long]{font-size:32vh;line-height:.9}#hud #say{margin-top:4px;font-size:19px}}`;
  const js = `(${play})(${json(D)},{${Object.entries(s).map(([n, v]) => `${n}:${typeof v === 'function' ? v : json(v)}`).join(',')}});
try${runtime([l.art])}catch{}`;
  return shell(l, { title, description: how, css: css + motion(l, seed, { kind: 'game' }).css, body: html, script: js });
}
