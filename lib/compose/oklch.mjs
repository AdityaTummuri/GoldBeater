// OKLCH to sRGB and back, so colours can be built by lightness, strength and hue and still land inside the screen's range.
// The matrices are Björn Ottosson's OKLab (public domain, also MIT); see NOTICE.
import { rgb } from '../color.mjs';

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), cut = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function toLch(hex) {
  const [r, g, b] = rgb(hex).map((v) => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
const raw = (L, C, H) => {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
// A colour outside the screen's range loses strength, never its lightness or hue.
export function lch(L, C, H) {
  L = cut(+L || 0); H = +H || 0; let c = Math.max(0, +C || 0), v = raw(L, c, H);
  while (c > 0 && !v.every((x) => x >= -0.0005 && x <= 1.0005)) { c = Math.max(0, c - 0.004); v = raw(L, c, H); }
  return '#' + v.map((x) => Math.round(cut(gam(cut(x))) * 255).toString(16).padStart(2, '0')).join('');
}
