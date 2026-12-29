// Shared page shell, escaping and outlined lettering.
// Runs in Node and in the browser.
const data = async (name) => { const f = new URL(name, import.meta.url); return f.protocol === 'file:' ? JSON.parse((await import('node:fs')).readFileSync(f)) : (await fetch(f)).json(); };
const GLYPHS = await data('./glyphs.json'), FONTS = await data('./fonts.json').catch(() => ({}));

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// A link is safe when it has a scheme from the short list, or none at all. The test reads the address the way
// a browser or a Markdown reader would: entities decoded, control characters and invisible marks gone.
const unhide = (s) => { for (let i = 0; i < 4; i++) { const t = s.replace(/&#x([0-9a-f]+);?/gi, (m, h) => (parseInt(h, 16) < 0x110000 ? String.fromCodePoint(parseInt(h, 16)) : '')).replace(/&#(\d+);?/g, (m, d) => (+d < 0x110000 ? String.fromCodePoint(+d) : '')).replace(/&(colon|tab|newline|sol|bsol|lpar|amp);?/gi, (m, n) => ({ colon: ':', tab: '', newline: '', sol: '/', bsol: '\\', lpar: '(', amp: '&' }[n.toLowerCase()])).replace(/%([0-7][0-9a-f])/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/[\x00-\x20\x7f-\xa0\xad\u180e\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, ''); if (t === s) break; s = t; } return s; };
const FILES = /\.(?:html?|php|aspx?|pdf|md|txt|csv|json|xml|zip|png|jpe?g|gif|svg|webp|avif|ico|js|mjs|css|docx?|xlsx?|pptx?|mp[34]|ics|epub)$/i;
export const safeUrl = (u) => {
  if (typeof u !== 'string' || u.length > 4000) return '';
  let s = u.trim(); const t = unhide(s); if (!t || /[\x00-\x1f\x7f]/.test(s)) return '';
  const first = s.split(/[/?#]/)[0], host = /^(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}(?::\d+)?$/u;
  if (host.test(first) && !FILES.test(first)) s = 'https://' + s; else if (/^localhost(?::\d+)?$/i.test(first)) s = 'http://' + s;
  else if (/^[^\s@/:?#&%]+@(?:[\w-]+\.)+[a-z]{2,}$/i.test(s)) s = 'mailto:' + s;
  else if (/^[^/?#]*:/.test(t) && !/^(?:https?|mailto|tel|sms):/i.test(s)) return ''; // any other scheme, or one that only shows up once decoded
  else if (!/^(?:https?:\/\/|mailto:|tel:|sms:|[#/?]|\.\.?\/)/i.test(s) && !/^[\p{L}\p{N}_~-][^\s\\:]*(?:$|[/?#.])/u.test(s) && !FILES.test(first)) return '';
  return s.replace(/[\s"'<>`\\]/g, (c) => (c === '\\' ? '/' : c === "'" ? '%27' : encodeURIComponent(c)));
};
export const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');

// One letter as [advance, [path, x, y], ...]. Accented letters are stored as a base letter plus a mark.
const glyph = (g, ch) => {
  if (g[ch]) return g[ch][1] ? [g[ch][0], [g[ch][1], 0, 0]] : [g[ch][0]];
  const m = g.made && Object.hasOwn(g.made, ch) && g.made[ch]; if (!m) return null;
  const [w, ...p] = glyph(g, m[0]), k = m[5] || 0;
  return [m[4] ?? w, ...p.map(([d, x, y]) => [d, x + k, y]), ...(m.length > 1 ? [[g.mark[m[1]], m[2], m[3]]] : [])];
};
// Falls back to the nearest letter the font has: ậ to â, ế to ê, then to the bare letter.
const glyphs = (g, ch) => {
  const own = glyph(g, ch); if (own) return [own];
  const n = [...ch.normalize('NFKD')], near = n.slice(1).map((m) => glyph(g, (n[0] + m).normalize('NFC'))).find(Boolean);
  return near ? [near] : n.map((c) => glyph(g, c)).filter(Boolean);
};

// Text as vector outlines, so an SVG shows the real typeface anywhere.
export function letter(font, text, size, x, y, fill, track = 0) {
  const g = GLYPHS[font] || GLYPHS.schibsted, k = size / 1000; let w = 0, d = '';
  for (const ch of String(text).normalize('NFC')) for (const [a, ...p] of glyphs(g, ch)) { for (const [q, dx, dy] of p) d += `<path transform="translate(${Math.round(w + dx)} ${dy})" d="${q}"/>`; w += a + track * 1000; }
  return { width: w * k, svg: `<g transform="translate(${x} ${y}) scale(${+k.toFixed(4)})" fill="${fill}">${d}</g>` };
}

export function icon(l, name) {
  const ch = (String(name).normalize('NFC').match(/[\p{L}\p{N}]/gu) || []).map((c) => c.toUpperCase()).find((c) => glyphs(GLYPHS[l.glyph], c).length) || 'G', a = letter(l.glyph, ch, 46, 0, 0, l.onField), x = (64 - a.width) / 2;
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${Math.min(16, l.radius + 2)}" fill="${l.field}"/>${letter(l.glyph, ch, 46, x, 48, l.onField).svg}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(s);
}

// Swap raw colour codes for named variables, so a person can restyle a file from its first lines.
export const names = (l, own = {}) => [...Object.entries(own), ...Object.entries({ bg: l.bg, ink: l.ink, mut: l.mut, soft: l.soft, line: l.line, field: l.field, on: l.onField, accent: l.accent, link: l.link, hero: l.heroBg, 'hero-ink': l.heroInk })].filter(([, v], i, a) => v && a.findIndex((x) => x[1] === v) === i);

// The font rules travel inside the page. A linked style sheet would keep the page blank until the font host answers.
function faces(l) {
  const urls = [...new Set([l.display.css, l.body.css])], own = [], links = [];
  for (const u of urls) {
    const e = FONTS[/\/npm\/(.+)\/index\.css$/.exec(u)?.[1]]; if (!e) { links.push(`<link rel="stylesheet" href="${esc(u)}">\n`); continue; }
    const [family, weight, files, format, subsets] = e;
    for (const [s, range] of Object.entries(subsets)) own.push(`@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(${u.replace('index.css', files.replace('*', s))}) format('${format}');unicode-range:${range}}`);
  }
  return { links: links.join(''), own: own.join('\n') };
}

export function shell(l, { title, description = '', css, body, script = '', colors = {} }) {
  for (const [n, v] of names(l, colors)) css = css.split(v).join(`var(--${n})`);
  const extra = Object.entries(colors).map(([n, v]) => `--${n}:${v};`).join('');
  const fonts = faces(l);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="${l.heroBg}">
<link rel="icon" href="${icon(l, title)}">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
${fonts.links}<style>
:root{color-scheme:${l.dark ? 'dark' : 'light'};${extra}--bg:${l.bg};--ink:${l.ink};--mut:${l.mut};--soft:${l.soft};--line:${l.line};--field:${l.field};--on:${l.onField};--accent:${l.accent};--link:${l.link};--hero:${l.heroBg};--hero-ink:${l.heroInk};--r:${l.radius}px;--display:${l.display.stack};--body:${l.body.stack};--dw:${l.weight};--dt:${l.track};--dl:${l.lh}}
*,*::before,*::after{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.55 var(--body);overflow-x:clip;-webkit-font-smoothing:antialiased}
h1,h2,h3,p,ul,ol,dl,dd,figure{margin:0;padding:0}ul,ol{list-style:none}
h1,h2,h3{font-family:var(--display);font-weight:var(--dw);letter-spacing:var(--dt);line-height:var(--dl);text-wrap:balance;overflow-wrap:break-word}
p{text-wrap:pretty}a{color:inherit}button,input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--link);outline-offset:3px}
.art{display:block;width:100%;height:100%;object-fit:cover}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
${css}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation:none!important;transition:none!important}}
${fonts.own}
</style>
</head>
<body>
${body}
${script ? `<script>\n${script}\n</script>` : ''}
</body>
</html>
`;
}
