// More still artwork, drawn from the seed: flow lines, a survey map, isometric blocks, a weave and a sunprint. Each is plain SVG with
// whole-number coordinates and no ids, so two can share a page, and none of them moves. draw(r, c) gets random numbers and four colours.
import { mix } from '../../color.mjs';
import { esc } from '../../page.mjs';

const n = Math.round, many = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join(''), int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
// Half the prints are pale (dark lines on the page's soft ground), half are deep.
const inks = (d, r) => { const s = d.S.plain; if (r < 0.5) return [d.S.soft.bg, s.field, s.accent, mix(s.field, d.S.soft.bg, 0.5)]; const lead = d.block || s.field; return [mix(lead, '#000000', d.dark ? 0.78 : 0.45), mix(lead, '#000000', 0.12), mix(s.accent, '#ffffff', 0.8), mix(lead, '#ffffff', 0.45)]; };
const still = (id, say, fits, draw, deep) => ({
  axis: 'art', id, kind: 'still', say, fits, ok: (x) => !x.c.backdrop, set: (k) => ({ art: 'silk', artC: inks(k.d, deep ? 1 : k.r()) }),
  draw: (r, c, words = {}) => `<svg class="art" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1600" height="1000" fill="${c[0]}"/>${draw(r, c, words)}</svg>`,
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

// Large crops of letters from the brand's own name, turned and overlapped like a printer's proof.
const letters = (r, c, { name }) => {
  const all = [...new Intl.Segmenter().segment(String(name || ''))].map((s) => s.segment).filter((s) => /^[\p{L}\p{N}]/u.test(s)), pool = all.length ? all : ['A', 'a'];
  return `<circle cx="${int(r, 200, 1400)}" cy="${int(r, 200, 800)}" r="${int(r, 180, 420)}" fill="${c[3]}"/>` + many(3, (i) => {
    const x = 260 + i * 540 + int(r, -140, 140), y = int(r, 380, 640), size = int(r, 760, 1300), turn = [0, 0, -90, 90, 180][int(r, 0, 4)];
    return `<text transform="translate(${x} ${y}) rotate(${turn})" y="${n(size * 0.35)}" text-anchor="middle" font-size="${size}" style="font-family:var(--display);font-weight:var(--dw)" fill="${c[1 + (i % 3)]}" fill-opacity=".9">${esc(pool[int(r, 0, pool.length - 1)])}</text>`;
  });
};

// Things of the trade, each drawn about 200 wide round its middle. f is the print colour, g the paper showing through.
const line = (f, d, w = 12) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ring = (f, x, y, q, w = 12) => `<circle cx="${x}" cy="${y}" r="${q}" fill="none" stroke="${f}" stroke-width="${w}"/>`;
const THINGS = [
  [/\b(bread|bakery|baker|boulangerie)\b/i, (f, g) => `<path d="M-95 35C-95-25-50-55 0-55S95-25 95 35Q95 55 72 55H-72Q-95 55-95 35Z"/>${line(g, 'M-50-25l18 38M-5-35l18 40M40-28l18 38')}`],
  [/\b(wine|winery|vineyard)\b/i, () => '<path d="M-48-95H48C48-30 28 2 6 6V72L44 84V92H-44V84L-6 72V6C-28 2-48-30-48-95Z"/>'],
  [/\b(bikes?|bicycles?|cycling)\b/i, (f) => ring(f, -62, 25, 42) + ring(f, 62, 25, 42) + line(f, 'M-62 25L-25-30H38L62 25M-25-30L5 25L38-30M5 25H-62M-38-42H-14M38-30L30-52H50')],
  [/\b(boats?|sailing|kayaks?|ferry|yachts?|marina)\b/i, () => '<path d="M-95 40H95L60 85H-60ZM-8-95V26H-78ZM8-70L68 26H8Z"/>'],
  [/\b(teeth|tooth|dental|dentists?)\b/i, () => '<path d="M-60-60C-40-85-18-66 0-66S40-85 60-60C80-38 66 0 55 18C45 36 48 90 28 90C12 90 18 36 0 36S-12 90-28 90C-48 90-45 36-55 18C-66 0-80-38-60-60Z"/>'],
  [/\b(bookshop|bookstore|bookseller|book shop|library)\b/i, (f, g) => `<path d="M-90-70h50v160h-50ZM-32-92h44v182h-44ZM20-58l44-12l40 154l-44 12Z"/>${line(g, 'M-90-40h50M-32-60h44M-90 60h50M-32 62h44', 8)}`],
  [/\b(clocks?|watches|watchmaker|horology)\b/i, (f) => ring(f, 0, 0, 82, 14) + line(f, 'M0 0V-52M0 0L34 20') + line(f, 'M0-70v8M70 0h-8M0 70v-8M-70 0h8', 8)],
  [/\b(flowers?|florists?|floral)\b/i, (f, g) => `${many(6, (i) => `<ellipse cx="0" cy="-52" rx="30" ry="48" transform="rotate(${i * 60})"/>`)}<circle r="24" fill="${g}"/>`],
];
const things = (r, c, draw) => many(8, (i) => {
  const x = 200 + (i % 4) * 400 + int(r, -80, 80), y = 260 + Math.floor(i / 4) * 480 + int(r, -90, 90), f = c[r() < 0.7 ? 2 : 3];
  return `<g transform="translate(${x} ${y}) rotate(${int(r, -30, 30)}) scale(${(1.2 + r() * 0.6).toFixed(2)})" fill="${f}" fill-opacity=".9">${draw(f, c[0])}</g>`;
});

// Fronds laid on sensitive paper, or the things of the trade where the brand's description plainly names them.
const sunprint = (r, c, { what }) => { const hit = THINGS.find(([re]) => re.test(String(what || ''))); return hit ? things(r, c, hit[1]) : fronds(r, c); };
const fronds = (r, c) => `<circle cx="${int(r, 200, 1400)}" cy="${int(r, 150, 500)}" r="${int(r, 120, 260)}" fill="${c[3]}" fill-opacity=".35"/>` + many(int(r, 4, 6), (f) => {
  const x = 100 + f * 260 + r() * 200, y = 1040, tx = x + (r() - 0.5) * 700, ty = 80 + r() * 420, mx = x + (r() - 0.5) * 400, my = (y + ty) / 2, size = 46 + r() * 50, pairs = int(r, 7, 11), fill = c[r() < 0.7 ? 2 : 3], slim = 0.18 + r() * 0.22;
  return `<g fill="${fill}" fill-opacity=".85"><path d="M${n(x)} ${y}Q${n(mx)} ${n(my)} ${n(tx)} ${n(ty)}" fill="none" stroke="${fill}" stroke-width="6" stroke-linecap="round"/>${many(pairs, (i) => {
    const t = (i + 1) / (pairs + 1), q = 1 - t, px = q * q * x + 2 * q * t * mx + t * t * tx, py = q * q * y + 2 * q * t * my + t * t * ty, a = (Math.atan2(2 * q * (my - y) + 2 * t * (ty - my), 2 * q * (mx - x) + 2 * t * (tx - mx)) * 180) / Math.PI, len = size * (1.15 - t * 0.8);
    return [-55, 55].map((o) => `<ellipse cx="${n(px + len)}" cy="${n(py)}" rx="${n(len)}" ry="${n(len * slim)}" transform="rotate(${n(a + o)} ${n(px)} ${n(py)})"/>`).join('');
  })}</g>`;
});

export default [
  still('letters', 'crops of its own letters', { bold: 0.4, formal: -0.2 }, letters),
  still('flow', 'flowing lines', { bold: -0.2, tech: 0.2 }, flow),
  still('survey', 'a survey map', { warm: -0.3, formal: 0.2 }, survey),
  still('blocks', 'stacked blocks', { tech: 0.5, lux: -0.2 }, blocks),
  still('weave', 'woven strips', { warm: 0.5, tech: -0.4 }, weave),
  still('sunprint', 'a sunprint', { warm: 0.3, formal: -0.2, tech: -0.5 }, sunprint, true),
];
