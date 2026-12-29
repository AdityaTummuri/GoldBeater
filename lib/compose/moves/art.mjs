// Artwork. The live pieces are the shaders in art.mjs, given this design's colours; the still ones are drawn here from the seed.
// A backdrop the content names takes the place of them all.
import { mix, on, contrast } from '../../color.mjs';
import { BACKDROPS } from '../../shape.mjs';

const free = (x) => !x.c.backdrop, lead = (d) => d.block || d.S.plain.field;
const four = (d) => { const c = lead(d); return [mix(c, '#000000', d.dark ? 0.78 : 0.45), mix(c, '#000000', 0.12), mix(d.S.plain.accent, '#ffffff', 0.8), mix(c, '#ffffff', 0.45)]; };
const C = { four, dots: (d) => { const c = lead(d), dots = on(c) === '#ffffff' ? ['#0a0a0a', mix(c, '#ffffff', 0.28)] : [mix(c, '#ffffff', 0.62), mix(c, '#000000', 0.24)]; return [c, dots.find((x) => contrast(x, c) >= 1.25) || dots[1], '#ffffff', mix(c, '#ffffff', 0.4)]; }, inks: (d) => [d.S.soft.bg, lead(d), d.S.plain.accent, mix(lead(d), d.S.plain.accent, 0.5)] };
const live = (id, say, fits, colours = 'four') => ({ axis: 'art', id, kind: 'live', say, fits, ok: free, set: (k) => ({ art: id, artC: C[colours](k.d) }) });
const svg = (body) => `<svg class="art" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`, n = (v) => Math.round(v);
const still = (id, say, fits, draw) => ({ axis: 'art', id, kind: 'still', say, fits, ok: free, set: (k) => ({ art: 'silk', artC: four(k.d) }), draw: (r, c) => svg(`<rect width="1600" height="1000" fill="${c[0]}"/>${draw(r, c)}`) });

export default [
  live('silk', 'folded silk', { lux: 0.5 }), live('reeded', 'ribbed glass', { bold: 0.3 }), live('contour', 'contour lines', { tech: -0.2, warm: -0.2 }), live('liquid', 'liquid metal', { tech: 0.5 }),
  live('halftone', 'halftone dots', { formal: 0.2, bold: 0.3 }, 'dots'), live('overprint', 'overprinted fruit', { formal: -0.7, warm: 0.4 }, 'inks'), live('nap', 'brushed velvet', { lux: 0.6, dark: 0.3 }),
  still('rings', 'drawn rings', { bold: -0.2 }, (r, c) => { const x = 300 + r() * 1000, y = 200 + r() * 600, gap = 34 + r() * 50; return Array.from({ length: 26 }, (_, i) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n((26 - i) * gap)}" fill="${c[1 + ((26 - i) % 3)]}"/>`).join(''); }),
  still('rays', 'a burst of rays', { bold: 0.5, formal: -0.2 }, (r, c) => { const x = r() < 0.5 ? 0 : 1600, k = 12 + Math.floor(r() * 10), a = Math.PI / 2 / k; return Array.from({ length: k }, (_, i) => `<path d="M${x} 1000L${n(x + (x ? -1 : 1) * 2600 * Math.cos(i * a))} ${n(1000 - 2600 * Math.sin(i * a))}L${n(x + (x ? -1 : 1) * 2600 * Math.cos((i + 1) * a))} ${n(1000 - 2600 * Math.sin((i + 1) * a))}Z" fill="${c[1 + (i % 3)]}"/>`).join(''); }),
  still('tiles', 'cut-paper tiles', { formal: -0.3, tech: 0.2 }, (r, c) => { let s = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const t = Math.floor(r() * 8), f = c[1 + Math.floor(r() * 3)], X = x * 200, Y = y * 200, q = [[X, Y], [X + 200, Y], [X + 200, Y + 200], [X, Y + 200]]; s += t === 0 ? `<circle cx="${X + 100}" cy="${Y + 100}" r="100" fill="${f}"/>` : t === 1 ? `<rect x="${X}" y="${Y}" width="200" height="200" fill="${f}"/>` : t < 6 ? `<path d="M${q[t - 2]}L${q[(t - 1) % 4]}A200 200 0 0 1 ${q[(t + 1) % 4]}Z" fill="${f}"/>` : ''; } return s; }),
  still('bars', 'bars of colour', { tech: 0.3, bold: 0.3 }, (r, c) => { let s = '', x = 0, i = 0; while (x < 1600) { const w = 20 + r() * 150; s += `<rect x="${n(x)}" width="${n(w) + 1}" height="1000" fill="${c[i++ % 4]}"/>`; x += w; } return s; }),
  ...BACKDROPS.map((id) => ({ axis: 'art', id, kind: 'sky', say: id, ok: (x) => x.c.backdrop === id, set: (k) => { const by = four(k.d), night = mix(by[0], '#03050a', 0.6); return { art: id, artC: [night, mix(night, by[1], 0.6), mix(by[2], '#ffffff', 0.7), by[3]] }; } })),
];
