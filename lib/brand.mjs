// Reads and writes the brand file.
import path from 'node:path';
import { LOOKS, matchLook, pickLook, resolve } from './looks.mjs';
import { hex } from './color.mjs';
import { designMd, tokens } from './design.mjs';
import { design, fresh } from './compose/index.mjs';
import { commit, load, note, picture, plainly } from './files.mjs';
import { strip, text } from './shape.mjs';
import { foreign, isEnglish, langOf, spot } from './words.mjs';

const line = (s) => strip(text(s)).replace(/\s+/g, ' ').trim();
const isLook = (k) => typeof k === 'string' && Object.hasOwn(LOOKS, k);
const allowed = (v) => (Array.isArray(v) ? v.map((x) => text(x)) : text(v).split(/[\s,]+/)).map((x) => x.replace(/[^\w-]/g, '')).filter(Boolean);
const number = (v) => { const n = Math.round(+v); return n > 1 ? Math.min(n, 1e6) : undefined; };

// One value from a line of front matter, quoted or not, with any comment after it.
function scalar(v) {
  let m = /^"(?:[^"\\]|\\.)*"/.exec(v); if (m) { try { return JSON.parse(m[0].replace(/[\t\x00-\x1f]/g, ' ')); } catch { return m[0].slice(1, -1).replace(/\\(["\\])/g, '$1'); } }
  m = /^'((?:[^']|'')*)'/.exec(v); return m ? m[1].replace(/''/g, "'") : v.replace(/(?:^|\s)#.*$/, '').trim();
}
// The top-level values of the front matter, and colors.primary. Everything else is left alone.
function front(t) {
  const m = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(t); if (!m) return null;
  const o = Object.create(null); let top = '', block = null;
  for (const row of m[1].split(/\r?\n/)) {
    if (block && (/^\s/.test(row) || !row.trim())) { o[block] = `${o[block]} ${row.trim()}`.trim(); continue; } block = null;
    const i = row.indexOf(':'); if (i < 0 || /^\s*#/.test(row)) continue;
    const k = scalar(row.slice(0, i).trim()), v = scalar(row.slice(i + 1).trim());
    if (/^\s/.test(row)) { if (top === 'colors' && k === 'primary') o.primary = v; } else { top = k; if (/^[|>][+-]?\d?$/.test(v)) { block = k; o[k] = ''; } else if (v || !(k in o)) o[k] = v; }
  }
  return o;
}
// Ours has a look we know, or the "allow" line only we write (so a mistyped look does not disown the file).
const isOurs = (o) => !!o && (isLook(o.look) || ('look' in o && 'allow' in o));

export function readBrand(dir, forgive) {
  const raw = load(path.join(dir, 'DESIGN.md'), 'DESIGN.md'), o = raw && front(raw.toString('utf8')), foreign = !!raw && !isOurs(o); let b = null;
  if (o) b = { name: line(o.name), what: line(o.description || o.what), look: foreign ? undefined : o.look, color: hex(foreign ? o.primary : o.color) || '', lang: foreign ? '' : o.lang, logo: foreign ? '' : o.logo, art: o.art, allow: foreign ? [] : o.allow, design: foreign ? '' : o.design, moves: foreign ? '' : o.moves };
  if (!b || foreign) {
    const own = note(dir, 'brand.json'); if (own.bad && !forgive) throw new Error('.goldbeater/brand.json is damaged. Call brand with the name and look to write it again. Nothing was written.');
    if (own.value) { const v = own.value; b = { ...(b || {}), ...Object.fromEntries(['name', 'what', 'look', 'color', 'lang', 'logo', 'art', 'allow', 'design', 'moves'].filter((k) => k in v).map((k) => [k, v[k]])) }; }
  }
  if (!b || (!line(b.name) && !b.look)) return foreign ? { foreign, blank: true } : null;
  const what = line(b.what);
  return { name: line(b.name) || path.basename(dir) || 'Untitled', what, look: isLook(b.look) ? b.look : pickLook(what), color: hex(b.color) || '', lang: langOf(line(b.lang)), logo: text(b.logo).trim(), allow: allowed(b.allow), art: number(b.art), ...(isLook(b.look) && number(b.design) && { design: number(b.design), moves: text(b.moves).replace(/[^\w=\/ :.-]/g, '') }), foreign };
}

// Works out the brand and the files that go with it, and writes nothing, so a refusal later leaves no trace.
// design.tokens.json is a common name, so one that is not ours is left alone unless the person says to replace it.
function otherTokens(dir) {
  const raw = load(path.join(dir, 'design.tokens.json'), 'design.tokens.json'); if (!raw) return false;
  try { return !('on-surface-quiet' in JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, '')).color); } catch { return true; }
}

// A page the designs are compared on before any content is known.
const PROBE = { hero: true, nav: 4, name: 8, sections: [] };
// The look as final values: the brand's own design when it has one, else the look it names.
export const lookOf = (b) => (b.design ? design(b).look : resolve(b));

export function planBrand(dir, { name, what, look, color, lang, logo, allow, art, design: seed, overwrite }) {
  const prev = readBrand(dir, true) || {}; let asked = line(look).toLowerCase(); const b = { name: (line(name) || prev.name || path.basename(dir) || 'Untitled').slice(0, 200), what: line(what || prev.what).slice(0, 1000), allow: allow === undefined || allow === null ? prev.allow || [] : allowed(allow) };
  const again = asked === 'new'; if (again) asked = '';
  if (asked && !isLook(asked)) throw new Error(`There is no look called "${asked.slice(0, 40)}". Choose ${Object.keys(LOOKS).join(', ')}. Nothing was written.`);
  if (line(color) && !hex(line(color))) throw new Error(`Cannot read the colour "${line(color).slice(0, 40)}". Send a hex value such as #1a6b52. Nothing was written.`);
  if (line(lang) && !langOf(line(lang))) throw new Error(`"${line(lang).slice(0, 40)}" is not a language I know. Send a code such as fr, pt-BR or zh-Hant. Nothing was written.`);
  const words = `${b.name} ${b.what}`, seen = spot(words); b.lang = lang === undefined || lang === null ? prev.lang || (seen.startsWith('und') ? '' : seen) : langOf(line(lang)); if (!b.lang) delete b.lang;
  b.look = isLook(asked) ? asked : prev.look || pickLook(b.what);
  b.color = color === undefined || color === null ? prev.color || '' : hex(line(color)) || '';
  // A brand with no look named gets a design of its own. "new" deals another, far from the one it had; a named look puts the design away.
  if (!isLook(asked) && !prev.foreign) { if (again) b.design = fresh(b, prev.design ? [design(prev, PROBE).fp] : [], undefined, PROBE); else if (number(seed)) b.design = number(seed); else if (prev.design) Object.assign(b, { design: prev.design, moves: prev.moves }); else if (!prev.look) b.design = fresh(b); }
  if (b.design && !b.moves) b.moves = design(b).moves;
  const n = number(art ?? prev.art); if (n) b.art = n;
  // A logo that cannot be shown is left out and mentioned, and the one before it stays: a refusal would mean sending everything again.
  const said = [], mark = text(logo?.src ?? logo).trim(); b.logo = logo === undefined || logo === null ? prev.logo : ''; if (mark) try { b.logo = picture(dir, mark).path; } catch (e) { said.push(`The logo was left out: ${plainly(e)}.`); b.logo = prev.logo; } if (!b.logo) delete b.logo;
  // The words that choose a look are English ones, so for any other language the choice is only a stand-in and the caller is told to pick.
  const told = { said, guessed: !b.design && !isLook(asked) && !prev.look && (!matchLook(b.what).score || !isEnglish(b.lang) || foreign(b.what)), spotted: lang || prev.lang ? '' : b.lang || (seen && 'und') };
  if (prev.foreign) return { ...told, brand: { ...b, foreign: true }, files: [['.goldbeater/brand.json', JSON.stringify(b, null, 1), true]] }; // someone else's DESIGN.md is never rewritten
  const files = [['DESIGN.md', designMd(b, lookOf(b)), true]];
  if (overwrite !== true && overwrite !== 'true' && otherTokens(dir)) said.push('Kept your existing design.tokens.json. Send overwrite:true to replace it (the old one is kept in .goldbeater/backup).');
  else files.push(['design.tokens.json', JSON.stringify(tokens(lookOf(b)), null, 2) + '\n', true]);
  return { ...told, brand: b, files };
}
export function saveBrand(dir, args) { const p = planBrand(dir, args); commit(dir, p.files); return p; }
