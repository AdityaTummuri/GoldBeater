// README renderer: clean Markdown plus a banner in the brand's own lettering and artwork.
import { draws, esc, lettering, rtlText } from './page.mjs';
import { WIDE, fill, voice } from './words.mjs';
import { svgArt, seedOf } from './art.mjs';
import { on, mix, contrast, ensure } from './color.mjs';
import { blocks, cell, codeBlock, codeCell, inline, literal } from './text.mjs';

const arr = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []);
// Every word the README itself says.
export const WORDS = { install: 'Install', use: 'Use it', features: 'What it does', commands: 'Commands', settings: 'Settings', command: 'Command', setting: 'Setting', def: 'Default', what: 'What it does', none: 'none', needs: 'Needs {}.', contributing: 'Contributing', licence: 'Licence', see: 'See {}.' };

// Lines no wider than width. Scripts without spaces break between words, and a mark that closes something never starts a line.
const pieces = (text, lang) => String(text).split(/\s+/).filter(Boolean).flatMap((w, i) => { const sp = i ? ' ' : ''; if (!WIDE.test(w)) return [sp + w]; const out = []; for (const { segment: x } of new Intl.Segmenter(lang || 'en', { granularity: 'word' }).segment(w)) if (out.length && (/^[\p{Pe}\p{Pf}\p{Po}ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u.test(x) || /[\p{Ps}\p{Pi}]$/u.test(out.at(-1)))) out[out.length - 1] += x; else out.push(x); out[0] = sp + out[0]; return out; });
const wrap = (l, text, size, width, track) => { const out = []; let cur = ''; for (const w of pieces(text, l.lang)) { const t = cur + w; if (cur && lettering(l, t.trim(), size, 0, 0, '', track).width > width) { out.push(cur.trim()); cur = w; } else cur = t; } return cur.trim() ? [...out, cur.trim()] : out; };

export function banner(l, brand, line, night) {
  const W = 1280, H = 420, room = 700, seed = seedOf((brand.seedName || brand.name) + (brand.art || '')), right = !!l.rtl || (!l.lang && rtlText(brand.name)), artX = right ? 0 : room, artW = W - room, x = right ? W - 60 : 60;
  const bg = night && !l.dark && l.id !== 'signal' ? (l.id === 'alloy' ? '#14161b' : mix(l.id === 'press' ? '#000000' : l.field, '#000000', l.id === 'press' ? 0 : 0.8)) : l.id === 'alloy' ? '#c9ced2' : l.bg;
  const ink = contrast(l.ink, bg) >= 7 ? l.ink : on(bg), tr = parseFloat(l.track), fits = room - 100;
  // The name stays on one line while it can be large; a long one takes two or three lines rather than running into the artwork.
  const widest = (R, s) => Math.max(...R.map((r) => lettering(l, r, s, 0, 0, '', tr).width)); let size = 132 * Math.min(1.45, l.scale), names = [brand.name];
  while (widest(names, size) > fits && size > 44) size -= 2;
  if (widest(names, size) > fits || (size < 56 && pieces(brand.name, l.lang).length > 1)) for (size = 84; size > 20; size -= 2) { names = wrap(l, brand.name, size, fits, tr); if (names.length <= (size > 48 ? 2 : 3) && widest(names, size) <= fits) break; }
  let ls = l.scale > 1 ? 40 : 30, rows = wrap(l, line, ls, room - 130, 0); const most = names.length > 1 ? 2 : 3; while ((rows.length > most || (rows.length && widest(rows, ls) > fits)) && ls > 14) { ls -= 2; rows = wrap(l, line, ls, room - 130, 0); }
  if (rows.length > 3) rows = [...rows.slice(0, 2), rows[2] + '…'];
  const open = (r) => (draws(l.glyph, r) ? 1 : 1.18), nh = size * 1.08 * open(brand.name), lh = ls * 1.22 * open(line), tail = open(brand.name) > 1 ? size * 0.16 : /[gjpqyQ,;()[\]çşţģķļņ]/.test(names.at(-1)) ? size * 0.22 : 0, block = size * 0.72 + (names.length - 1) * nh + (rows.length ? tail + 30 + rows.length * lh : 0), y = (H - block) / 2 + size * 0.72, y2 = y + (names.length - 1) * nh + tail;
  const C = l.id === 'alloy' && night ? ['#14161b', '#8a929c', '#ffffff', l.artC[3]] : l.artC;
  const clip = l.radius > 10 ? 28 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${(brand.name + ': ' + line).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}"><defs><clipPath id="r"><rect width="${W}" height="${H}" rx="${clip}"/></clipPath><clipPath id="a"><rect x="${artX}" width="${artW}" height="${H}"/></clipPath></defs><g clip-path="url(#r)"><rect width="${W}" height="${H}" fill="${bg}"/><g clip-path="url(#a)">${svgArt(l.art, C, seed, artX, 0, artW, H)}</g>${names.map((r, i) => lettering(l, r, size, x, +(y + i * nh).toFixed(1), ink, tr, right).svg).join('')}${rows.map((r, i) => lettering(l, r, ls, right ? x - 2 : x + 2, y2 + 30 + ls * 0.9 + i * lh, ensure(mix(ink, bg, 0.22), bg, 5), 0, right).svg).join('')}</g></svg>\n`;
}

const source = (v, lang = 'sh') => { const o = typeof v === 'string' ? { code: v } : v || {}; const t = String(o.code || '').replace(/^```\w*\n?|\n?```$/g, '').trim(); return t ? codeBlock(t, o.lang || lang) : ''; };

export function readme(l, brand, c) {
  if (c.name) brand = { ...brand, name: c.name, seedName: brand.name }; // a project can have its own name inside a brand
  const { W, miss } = voice('readme', WORDS, l, c.words), mk = (f) => (k, ...a) => (miss.includes(k) ? `<span lang="en">${fill(W[k], ...a)}</span>` : fill(f(W[k]), ...a)), say = mk(inline), th = mk(cell);
  // In a right-to-left README the words sit in one block and code keeps its own direction.
  const code = (v, lang) => { const t = source(v, lang); return t && l.rtl ? `</div>\n\n${t}\n\n<div dir="rtl">` : t; };
  const P = [], sec = (t, b) => b && P.push(`## ${t}\n\n${b}`), line = String(c.tagline || brand.what || '').replace(/^./u, (x) => x.toUpperCase());
  P.push(`<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">\n  <img src="assets/banner-light.svg" alt="${esc(`${brand.name}${line ? ': ' + line : ''}`.replace(/\s+/g, ' '))}" width="100%">\n</picture>`);
  if (l.rtl) P.push('<div dir="rtl">');
  P.push(`# ${literal(brand.name)}`);
  if (c.intro || line) P.push(blocks(c.intro || line));
  sec(say('install'), [code(c.install), c.requires && say('needs', inline(c.requires).replace(/^needs\s+/i, '').replace(/\.$/, ''))].filter(Boolean).join('\n\n'));
  sec(say('use'), [c.usage && c.usage.text && blocks(c.usage.text), code(c.usage, (c.usage && c.usage.lang) || 'sh')].filter(Boolean).join('\n\n'));
  sec(inline(c.features && c.features.title) || say('features'), arr(c.features).filter((f) => typeof f === 'string' || (f && (f.title || f.text))).map((f) => (typeof f === 'string' ? `- ${inline(f)}` : f.title && f.text ? `- **${inline(f.title).replace(/\*\*/g, '')}:** ${inline(f.text)}` : `- ${inline(f.title || f.text)}`)).join('\n'));
  const cm = arr(c.commands).map((x) => (Array.isArray(x) ? x : [x.name || x.command || x.cmd, x.text || x.what])).filter((x) => x[0]);
  sec(say('commands'), cm.length ? `| ${th('command')} | ${th('what')} |\n|---|---|\n${cm.map((x) => `| ${codeCell(x[0])} | ${cell(x[1])} |`).join('\n')}` : '');
  const op = arr(c.options).map((x) => (Array.isArray(x) ? x : [x.name, x.default, x.text])).filter((x) => x[0]);
  sec(say('settings'), op.length ? `| ${th('setting')} | ${th('def')} | ${th('what')} |\n|---|---|---|\n${op.map((x) => `| ${codeCell(x[0])} | ${codeCell(x[1]) || codeCell(W.none)} | ${cell(x[2])} |`).join('\n')}` : '');
  for (const s of arr(c.sections)) if (s && (s.title || s.text)) P.push([s.title && `## ${inline(s.title)}`, s.text && blocks(s.text)].filter(Boolean).join('\n\n'));
  sec(say('contributing'), c.contributing && blocks(c.contributing));
  sec(say('licence'), c.license && (/[.\s]/.test(String(c.license).trim()) ? blocks(c.license) : `${inline(c.license)}. ${say('see', '[LICENSE](LICENSE)')}`));
  if (l.rtl) P.push('</div>');
  return { md: P.join('\n\n') + '\n', light: banner(l, brand, line, false), dark: banner(l, brand, line, true) };
}
