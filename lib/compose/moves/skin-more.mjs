// More of the skin: quiet grounds, softer second colours, corners and textures. Same terms as ground.mjs and shape.mjs.
import { lch } from '../oklch.mjs';

const c = (k, v) => (k.a.grey ? 0 : v), h = (k) => k.a[2];
const G = (id, say, fits, set) => ({ axis: 'ground', id, say, fits, set });
const bg = (k, L, C, H, dark) => ({ bg: lch(L, C, H), ink: lch(dark ? 0.94 : 0.2, c(k, 0.025), h(k)), dark, groundTag: dark ? 'dark' : 'light' });
const lead = (k) => k.given || lch(k.d.dark ? 0.76 : 0.48, k.a.grey ? 0 : Math.min(0.16, Math.max(0.09, k.a[1])), h(k));
const S = (id, fits, L, C, turn) => ({ axis: 'scheme', id, fits, set: (k) => ({ field: lead(k), accent: lch(k.d.dark ? L[1] : L[0], c(k, C), turn(k)) }) });
const P = 'padding:clamp(20px,2.2vw,32px)', H = (id, fits, radius, rb, br, card) => ({ axis: 'shape', id, fits, set: () => ({ radius, rb, br, cardCss: card }) });
const X = (id, fits, css) => ({ axis: 'texture', id, fits, set: (k) => ({ textureCss: css(k) }) }), faint = (p) => `color-mix(in srgb,var(--ink) ${p}%,transparent)`;

export default [
  G('stone', 'pale stone', { formal: 0.4, warm: -0.2 }, (k) => bg(k, 0.925, c(k, 0.006), h(k), false)),
  G('mist', 'a pale mist of the opposite hue', { warm: -0.4, bold: -0.2 }, (k) => bg(k, 0.955, c(k, 0.015), h(k) + 180, false)),
  G('graphite', 'soft graphite', { dark: 0.6, tech: 0.4 }, (k) => bg(k, 0.23, 0.006, h(k), true)),
  G('dusk', 'a muted evening colour', { dark: 0.5, warm: 0.3, lux: 0.2 }, (k) => bg(k, 0.33, c(k, 0.045), h(k) + 30, true)),

  S('tonal', { lux: 0.4, bold: -0.4 }, [0.42, 0.8], 0.045, (k) => h(k) + 15),
  S('earth', { warm: 0.6, tech: -0.3 }, [0.46, 0.8], 0.085, (k) => 45 + k.r() * 35),
  S('slate', { tech: 0.3, warm: -0.4 }, [0.44, 0.8], 0.04, (k) => 230 + k.r() * 30),

  H('leaf', { formal: -0.3, warm: 0.4 }, 6, 6, 6, `.cd{background:var(--soft);border-start-start-radius:36px;border-end-end-radius:36px;${P}}`),
  H('ticket', { formal: -0.2, tech: -0.2 }, 8, 8, 10, `.cd{border:1.5px dashed var(--ink);border-radius:var(--r);${P}}`),
  H('double', { formal: 0.5, lux: 0.3 }, 0, 0, 0, `.cd{border:4px double var(--ink);${P}}`),

  X('pinstripe', { formal: 0.3, lux: 0.2 }, (k) => `body{background-image:repeating-linear-gradient(${k.r() < 0.5 ? 45 : 135}deg,${faint(5)} 0 1px,transparent 1px ${8 + Math.floor(k.r() * 3) * 3}px)}`),
  X('linen', { warm: 0.4, tech: -0.3 }, () => `body{background-image:repeating-linear-gradient(0deg,${faint(4)} 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,${faint(3)} 0 1px,transparent 1px 5px)}`),
  X('arcs', { lux: 0.3, warm: 0.2 }, (k) => `body{background-image:repeating-radial-gradient(circle at ${k.r() < 0.5 ? 0 : 100}% 0,${faint(6)} 0 1px,transparent 1px ${30 + Math.floor(k.r() * 4) * 8}px)}`),
];
