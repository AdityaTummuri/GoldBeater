// More still artwork, drawn from the seed: flow lines, a survey map, isometric blocks, a weave and a sunprint. Each is plain SVG with
// whole-number coordinates and no ids, so two can share a page, and none of them moves. draw(r, c) gets random numbers and four colours.
import { mix } from '../../color.mjs';

const n = Math.round, many = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join(''), int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
// Half the prints are pale (dark lines on the page's soft ground), half are deep.
const inks = (d, r) => { const s = d.S.plain; if (r < 0.5) return [d.S.soft.bg, s.field, s.accent, mix(s.field, d.S.soft.bg, 0.5)]; const lead = d.block || s.field; return [mix(lead, '#000000', d.dark ? 0.78 : 0.45), mix(lead, '#000000', 0.12), mix(s.accent, '#ffffff', 0.8), mix(lead, '#ffffff', 0.45)]; };
const still = (id, say, fits, draw, deep) => ({
  axis: 'art', id, kind: 'still', say, fits, ok: (x) => !x.c.backdrop, set: (k) => ({ art: 'silk', artC: inks(k.d, deep ? 1 : k.r()) }),
  draw: (r, c) => `<svg class="art" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1600" height="1000" fill="${c[0]}"/>${draw(r, c)}</svg>`,
});

// Lines that follow a field of slow waves.
const flow = (r, c) => {
  const f = [0, 1, 2].map(() => 0.0015 + r() * 0.004), p = [0, 1, 2].map(() => r() * 6.28), turn = 0.7 + r() * 1.2, paths = ['', '', ''];
  for (let i = 0; i < 80; i++) {
    let x = (i % 10) * 180 - 90 + r() * 140, y = Math.floor(i / 10) * 135 - 40 + r() * 100, d = `M${n(x)} ${n(y)}`;
    for (let s = 0; s < 18; s++) { const a = turn * (Math.sin(x * f[0] + p[0]) + Math.cos(y * f[1] + p[1]) + Math.sin((x + y) * f[2] + p[2])); x += 24 * Math.cos(a); y += 24 * Math.sin(a); d += ` ${n(x)} ${n(y)}`; }
    paths[int(r, 0, 2)] += d;
  }
  const w = 4 + r() * 6;
  return paths.map((d, i) => `<path d="${d}" fill="none" stroke="${c[i + 1]}" stroke-width="${n(w * (1 + i * 0.7))}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
};

// Contour lines of a land of a few hills and hollows (marching squares).
const survey = (r, c) => {
  const hills = Array.from({ length: int(r, 5, 8) }, () => [r() * 1600, r() * 1000, 140 + r() * 260, r() < 0.3 ? -0.7 : 0.5 + r()]), z = (x, y) => hills.reduce((t, [a, b, w, h]) => t + h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (w * w)), 0);
  const G = Array.from({ length: 26 }, (_, j) => Array.from({ length: 41 }, (_, i) => z(i * 40, j * 40))), lines = ['', ''];
  for (let k = 0; k < 9; k++) {
    const at = -0.4 + k * 0.23;
    for (let j = 0; j < 25; j++) for (let i = 0; i < 40; i++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = [];
      for (let e = 0; e < 4; e++) { const [a, b] = q[e], [u, v] = q[(e + 1) % 4], m = G[b][a] - at, o = G[v][u] - at; if (m > 0 !== o > 0) { const t = m / (m - o); cut.push(`${n((a + (u - a) * t) * 40)} ${n((b + (v - b) * t) * 40)}`); } }
      for (let s = 0; s + 1 < cut.length; s += 2) lines[k % 3 ? 0 : 1] += `M${cut[s]} ${cut[s + 1]}`;
    }
  }
  return `<path d="${lines[0]}" fill="none" stroke="${c[3]}" stroke-width="2.5" stroke-linecap="round"/><path d="${lines[1]}" fill="none" stroke="${c[1]}" stroke-width="6" stroke-linecap="round"/>${hills.filter((h) => h[3] > 0).map((h) => `<circle cx="${n(h[0])}" cy="${n(h[1])}" r="9" fill="${c[2]}"/>`).join('')}`;
};

// Isometric blocks, back row first, each with three faces in three shades and one of them lit.
const blocks = (r, c) => {
  const s = int(r, 100, 140), h = s / 2, a = n(s * 0.86), b = n(h * 0.86), // a little ground shows between blocks
    fx = 0.3 + r() * 0.6, fy = 0.3 + r() * 0.6, p = r() * 6.28, side = mix(c[1], '#000000', 0.35), lit = [int(r, 2, n(1600 / s) - 2), int(r, 4, n(1000 / h) - 2)];
  let out = '';
  for (let row = 0; row * h < 1000 + 3 * h; row++) for (let col = row % 2; col * s <= 1600 + s; col += 2) {
    const one = Math.abs(col - lit[0]) < 2 && row >= lit[1] && row < lit[1] + 2; if (!one && r() < 0.12) continue;
    const x = col * s, y = row * h, up = n((1 + Math.sin(col * fx + p) + Math.cos(row * fy)) * h * 0.7 + r() * h), t = y - up;
    out += `<path d="M${x - a} ${t}l${a} ${b}v${up}l${-a} ${-b}z" fill="${c[1]}"/><path d="M${x + a} ${t}l${-a} ${b}v${up}l${a} ${-b}z" fill="${side}"/><path d="M${x} ${t - b}l${a} ${b}l${-a} ${b}l${-a} ${-b}z" fill="${one ? c[2] : c[3]}"/>`;
  }
  return out;
};

// Cloth: warp and weft in seeded stripes, passing over and under as plain weave, twill or basket.
const weave = (r, c) => {
  const u = int(r, 90, 150), w = n(u * (0.72 + r() * 0.2)), g = n((u - w) / 2), kind = int(r, 0, 2), over = [(i, j) => (i + j) % 2, (i, j) => (i + j) % 4 < 2, (i, j) => (Math.floor(i / 2) + Math.floor(j / 2)) % 2][kind];
  const stripes = () => { const list = Array.from({ length: int(r, 3, 6) }, () => c[int(r, 1, 3)]); return (i) => list[i % list.length]; }, warp = stripes(), weft = stripes(), X = Math.ceil(1600 / u), Y = Math.ceil(1000 / u);
  return many(X, (i) => `<path d="M${i * u + g} 0h${w}V1000h-${w}Z" fill="${warp(i)}"/>`) + many(Y, (j) => `<path d="M0 ${j * u + g}H1600v${w}H0Z" fill="${weft(j)}"/>`) + many(X, (i) => many(Y, (j) => (over(i, j) ? `<path d="M${i * u + g} ${j * u}h${w}v${u}h-${w}Z" fill="${warp(i)}"/>` : '')));
};

// Fronds laid on sensitive paper.
const sunprint = (r, c) => `<circle cx="${int(r, 200, 1400)}" cy="${int(r, 150, 500)}" r="${int(r, 120, 260)}" fill="${c[3]}" fill-opacity=".35"/>` + many(int(r, 4, 6), (f) => {
  const x = 100 + f * 260 + r() * 200, y = 1040, tx = x + (r() - 0.5) * 700, ty = 80 + r() * 420, mx = x + (r() - 0.5) * 400, my = (y + ty) / 2, size = 46 + r() * 50, pairs = int(r, 7, 11), fill = c[r() < 0.7 ? 2 : 3], slim = 0.18 + r() * 0.22;
  return `<g fill="${fill}" fill-opacity=".85"><path d="M${n(x)} ${y}Q${n(mx)} ${n(my)} ${n(tx)} ${n(ty)}" fill="none" stroke="${fill}" stroke-width="6" stroke-linecap="round"/>${many(pairs, (i) => {
    const t = (i + 1) / (pairs + 1), q = 1 - t, px = q * q * x + 2 * q * t * mx + t * t * tx, py = q * q * y + 2 * q * t * my + t * t * ty, a = (Math.atan2(2 * q * (my - y) + 2 * t * (ty - my), 2 * q * (mx - x) + 2 * t * (tx - mx)) * 180) / Math.PI, len = size * (1.15 - t * 0.8);
    return [-55, 55].map((o) => `<ellipse cx="${n(px + len)}" cy="${n(py)}" rx="${n(len)}" ry="${n(len * slim)}" transform="rotate(${n(a + o)} ${n(px)} ${n(py)})"/>`).join('');
  })}</g>`;
});

export default [
  still('flow', 'flowing lines', { bold: -0.2, tech: 0.2 }, flow),
  still('survey', 'a survey map', { warm: -0.3, formal: 0.2 }, survey),
  still('blocks', 'stacked blocks', { tech: 0.5, lux: -0.2 }, blocks),
  still('weave', 'woven strips', { warm: 0.5, tech: -0.4 }, weave),
  still('sunprint', 'a sunprint of fronds', { warm: 0.3, formal: -0.2, tech: -0.5 }, sunprint, true),
];
