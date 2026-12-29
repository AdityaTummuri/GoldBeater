// README renderer: clean Markdown plus a banner in the brand's own lettering and artwork.
import { esc, letter } from './page.mjs';
import { svgArt, seedOf } from './art.mjs';
import { on, mix, contrast, ensure } from './color.mjs';
import { blocks, cell, codeBlock, codeCell, inline, literal } from './text.mjs';

const arr = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []);
const wrap = (font, text, size, width, track) => { const out = []; let cur = ''; for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (cur && letter(font, t, size, 0, 0, '', track).width > width) { out.push(cur); cur = w; } else cur = t; } return cur ? [...out, cur] : out; };

export function banner(l, brand, line, night) {
  const W = 1280, H = 420, split = 700, seed = seedOf((brand.seedName || brand.name) + (brand.art || ''));
  const bg = night && !l.dark && l.id !== 'signal' ? (l.id === 'alloy' ? '#14161b' : mix(l.id === 'press' ? '#000000' : l.field, '#000000', l.id === 'press' ? 0 : 0.8)) : l.id === 'alloy' ? '#c9ced2' : l.bg;
  const ink = contrast(l.ink, bg) >= 7 ? l.ink : on(bg), tr = parseFloat(l.track);
  const name = brand.name; let size = 132 * Math.min(1.45, l.scale); const w = () => letter(l.glyph, name, size, 0, 0, '', tr).width; while (w() > split - 100 && size > 44) size -= 2;
  let ls = l.scale > 1 ? 40 : 30, rows = wrap(l.glyph, line, ls, split - 130, 0); while (rows.length > 3 && ls > 18) { ls -= 2; rows = wrap(l.glyph, line, ls, split - 130, 0); }
  rows = rows.slice(0, 3);
  const lh = ls * 1.22, block = size * 0.72 + (rows.length ? 30 + rows.length * lh : 0), y = (H - block) / 2 + size * 0.72;
  const C = l.id === 'alloy' && night ? ['#14161b', '#8a929c', '#ffffff', l.artC[3]] : l.artC;
  const clip = l.radius > 10 ? 28 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${(name + ': ' + line).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}"><defs><clipPath id="r"><rect width="${W}" height="${H}" rx="${clip}"/></clipPath><clipPath id="a"><rect x="${split}" width="${W - split}" height="${H}"/></clipPath></defs><g clip-path="url(#r)"><rect width="${W}" height="${H}" fill="${bg}"/><g clip-path="url(#a)">${svgArt(l.art, C, seed, split, 0, W - split, H)}</g>${letter(l.glyph, name, size, 60, y, ink, tr).svg}${rows.map((r, i) => letter(l.glyph, r, ls, 62, y + 30 + ls * 0.9 + i * lh, ensure(mix(ink, bg, 0.22), bg, 5)).svg).join('')}</g></svg>\n`;
}

const code = (v, lang = 'sh') => { const o = typeof v === 'string' ? { code: v } : v || {}; const t = String(o.code || '').replace(/^```\w*\n?|\n?```$/g, '').trim(); return t ? codeBlock(t, o.lang || lang) : ''; };

export function readme(l, brand, c) {
  if (c.name) brand = { ...brand, name: c.name, seedName: brand.name }; // a project can have its own name inside a brand
  const P = [], sec = (t, b) => b && P.push(`## ${t}\n\n${b}`), line = String(c.tagline || brand.what || '').replace(/^./, (x) => x.toUpperCase());
  P.push(`<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">\n  <img src="assets/banner-light.svg" alt="${esc(`${brand.name}${line ? ': ' + line : ''}`.replace(/\s+/g, ' '))}" width="100%">\n</picture>`);
  P.push(`# ${literal(brand.name)}`);
  if (c.intro || line) P.push(blocks(c.intro || line));
  sec('Install', [code(c.install), c.requires && `Needs ${inline(c.requires).replace(/^needs\s+/i, '').replace(/\.$/, '')}.`].filter(Boolean).join('\n\n'));
  sec('Use it', [c.usage && c.usage.text && blocks(c.usage.text), code(c.usage, (c.usage && c.usage.lang) || 'sh')].filter(Boolean).join('\n\n'));
  sec(inline(c.features && c.features.title) || 'What it does', arr(c.features).filter((f) => typeof f === 'string' || (f && (f.title || f.text))).map((f) => (typeof f === 'string' ? `- ${inline(f)}` : f.title && f.text ? `- **${inline(f.title).replace(/\*\*/g, '')}:** ${inline(f.text)}` : `- ${inline(f.title || f.text)}`)).join('\n'));
  const cm = arr(c.commands).map((x) => (Array.isArray(x) ? x : [x.name || x.command || x.cmd, x.text || x.what])).filter((x) => x[0]);
  sec('Commands', cm.length ? `| Command | What it does |\n|---|---|\n${cm.map((x) => `| ${codeCell(x[0])} | ${cell(x[1])} |`).join('\n')}` : '');
  const op = arr(c.options).map((x) => (Array.isArray(x) ? x : [x.name, x.default, x.text])).filter((x) => x[0]);
  sec('Settings', op.length ? `| Setting | Default | What it does |\n|---|---|---|\n${op.map((x) => `| ${codeCell(x[0])} | ${codeCell(x[1]) || codeCell('none')} | ${cell(x[2])} |`).join('\n')}` : '');
  for (const s of arr(c.sections)) if (s && (s.title || s.text)) P.push([s.title && `## ${inline(s.title)}`, s.text && blocks(s.text)].filter(Boolean).join('\n\n'));
  sec('Contributing', c.contributing && blocks(c.contributing));
  sec('Licence', c.license && (/[.\s]/.test(String(c.license).trim()) ? blocks(c.license) : `${inline(c.license)}. See [LICENSE](LICENSE).`));
  return { md: P.join('\n\n') + '\n', light: banner(l, brand, line, false), dark: banner(l, brand, line, true) };
}
