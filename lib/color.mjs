// Small colour kit: parse, mix, WCAG contrast, and "make this readable".
export const hex = (c) => {
  if (typeof c !== 'string') return null;
  let s = c.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = [...s].map((x) => x + x).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toLowerCase() : null;
};
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const to = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return to(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Move fg away from bg until it reads at the wanted ratio.
export const ensure = (fg, bg, min = 4.5) => {
  const pole = contrast('#ffffff', bg) > contrast('#000000', bg) ? '#ffffff' : '#000000';
  for (let t = 0; t <= 1; t += 0.05) { const c = mix(fg, pole, t); if (contrast(c, bg) >= min) return c; }
  return pole;
};
// How much of bg must lie over a picture, from 0 to 1, for fg to read on it whatever the picture shows. White and black are the two ends.
export const veil = (bg, fg, min = 4.6) => { let t = 0.7; while (t < 1 && Math.min(contrast(mix('#ffffff', bg, t), fg), contrast(mix('#000000', bg, t), fg)) < min) t += 0.02; return Math.min(1, +t.toFixed(2)); };
// Text colour for a filled area. Falls back to pure black or white when a softer pair would not read.
export const on = (bg, dark = '#0c0c0c', light = '#ffffff') => { const c = contrast(dark, bg) >= contrast(light, bg) ? dark : light; return contrast(c, bg) >= 4.5 ? c : contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff'; };
