// Colour, built from any starting colour. ground is what the page stands on; scheme is how the second colour relates to the first.
// set(k) gets k.a, the starting colour as [lightness, strength, hue], k.given, the brand's own colour or '', and k.r, its own random numbers.
import { lch, toLch } from '../oklch.mjs';
import { lum } from '../../color.mjs';

// Yellow laid wide glares and darkened yellow is mud, so no ground is coloured with it: it is paled to a tint, or left to buttons.
const yellow = (H) => { const d = ((H % 360) + 360) % 360; return d > 75 && d < 128; }, calm = (C, H) => (yellow(H) ? Math.min(C, 0.03) : C);
export const sour = (hex) => { const [, C, H] = toLch(hex); return C > 0.05 && yellow(H); };
const c = (k, v) => (k.a.grey ? 0 : v), h = (k) => k.a[2], G = (id, say, fits, set, more) => ({ axis: 'ground', id, say, fits, set, ...more });
// The lead colour at a lightness that shows on this ground, and its neighbours round the wheel.
const tone = (k, turn = 0) => lch(k.d.dark ? 0.78 : 0.5, k.a.grey ? (turn ? 0.15 : 0) : Math.min(0.2, Math.max(0.11, k.a[1])), h(k) + turn), lead = (k) => k.given || tone(k), side = (k) => (k.r() < 0.5 ? 1 : -1);
const S = (id, fits, set) => ({ axis: 'scheme', id, fits, set });

export default [
  G('paper', 'tinted paper', { bold: -0.3 }, (k) => ({ bg: lch(0.965 + k.r() * 0.015, c(k, 0.008 + k.r() * 0.008), h(k)), ink: lch(0.2, c(k, 0.03), h(k)), dark: false, groundTag: 'light' }), { w: 1.4 }),
  G('chalk', 'clean white', { tech: 0.4, formal: 0.2 }, (k) => ({ bg: lch(0.985, 0, 0), ink: lch(0.17, c(k, 0.015), h(k)), dark: false, groundTag: 'light' })),
  G('tint', 'coloured paper', { warm: 0.2, formal: -0.3 }, (k) => { const C = c(k, 0.03 + k.r() * 0.02), H = h(k) + (k.r() < 0.5 ? 0 : 40 * side(k)); return { bg: lch(0.93, calm(C, H), H), ink: lch(0.22, c(k, 0.06), h(k)), dark: false, groundTag: 'light' }; }),
  G('sand', 'warm sand', { warm: 0.8, tech: -0.4 }, (k) => ({ bg: lch(0.94, 0.022, 70 + k.r() * 25), ink: lch(0.23, 0.03, 50), dark: false, groundTag: 'light' })),
  G('pastel', 'one pale colour, edge to edge', { formal: -0.5, bold: 0.3 }, (k) => { const H = h(k) + (k.given ? 0 : 60 * side(k)); return { bg: lch(0.88, calm(c(k, 0.065), H), H), ink: lch(0.22, c(k, 0.08), h(k)), dark: false, groundTag: 'colour' }; }),
  G('night', 'near black', { dark: 0.9, lux: 0.3, tech: 0.2 }, (k) => ({ bg: lch(0.16, c(k, 0.02), h(k)), ink: lch(0.94, c(k, 0.015), h(k)), dark: true, groundTag: 'dark' })),
  G('deep', 'one deep colour', { dark: 0.6, lux: 0.5, warm: 0.2 }, (k) => ({ bg: lch(0.27, calm(c(k, 0.075), h(k)), h(k)), ink: lch(0.95, c(k, 0.03), h(k)), dark: true, groundTag: 'dark' })),
  G('drench', 'the brand colour, wall to wall', { bold: 0.6 }, (k) => { const bg = k.given || lch(0.74 + k.r() * 0.1, 0.15, h(k)), dark = lum(bg) < 0.18; return { bg, ink: dark ? '#ffffff' : '#000000', dark, groundTag: 'colour' }; }, { loud: 1, ok: (x) => !(x.a[1] > 0.05 && yellow(x.a[2])) }),

  S('mono', { bold: -0.3, lux: 0.3 }, (k) => ({ field: lead(k), accent: lch(k.d.dark ? 0.86 : 0.36, c(k, 0.07), h(k)) })),
  S('analog', { warm: 0.2 }, (k) => ({ field: lead(k), accent: tone(k, 35 * side(k)) })),
  S('complement', { bold: 0.4 }, (k) => ({ field: lead(k), accent: tone(k, 180) })),
  S('split', { formal: -0.2 }, (k) => ({ field: lead(k), accent: tone(k, 150 * side(k)) })),
  S('triad', { formal: -0.4, bold: 0.2 }, (k) => ({ field: lead(k), accent: tone(k, 120 * side(k)) })),
  S('inked', { formal: 0.3, lux: 0.3 }, (k) => ({ field: k.d.ink, accent: lead(k), block: lead(k) })), // the text colour presses; the colour is kept for one large area
];
