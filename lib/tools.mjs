// The four tools, shared by the MCP server and the command line.
import fs from 'node:fs';
import path from 'node:path';
import { brand, make, SLOTS, KINDS, LOOKS } from './make.mjs';
import { check } from './check.mjs';
import { load, place, plainly, why } from './files.mjs';
import { text } from './shape.mjs';
import { readBrand } from './brand.mjs';

const str = (description) => ({ type: 'string', description });
const dir = str('Project folder, absolute path');
export const TOOLS = [
  { name: 'brand', description: 'Set the brand once. Writes DESIGN.md and restyles everything already made here. Omit look to have one chosen from "what".', inputSchema: { type: 'object', properties: { dir, name: str('Brand name'), what: str('What it is, one line'), look: { type: 'string', enum: Object.keys(LOOKS) }, color: str('Lead colour as hex, optional'), lang: str('Language code if not English'), art: { type: 'integer', description: 'Change the number for new artwork' } }, required: ['dir', 'name'] } },
  { name: 'slots', description: 'Show the content to send for a kind. Call before the first make of that kind.', inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: KINDS } }, required: ['kind'] } },
  { name: 'make', description: 'Render finished files from content: site, app (records), dashboard, doc (printable), readme, game, or art (animated background for any existing page). You write words and facts only, never HTML or CSS. To edit later send only set, such as {"hero.title":"New"}.', inputSchema: { type: 'object', properties: { dir, kind: { type: 'string', enum: [...KINDS, 'all'] }, content: { type: 'object', description: 'As shown by slots' }, set: { type: 'object', description: 'Path to new value; null removes' }, overwrite: { type: 'boolean', description: 'Replace a file someone else wrote. Ask the user first' } }, required: ['dir', 'kind'] } },
  { name: 'check', description: 'Score any HTML, CSS, JSX, Vue, Svelte or Markdown file for generated-looking design and copy, 0-100. fix:true repairs the safe ones.', inputSchema: { type: 'object', properties: { path: str('File, absolute path'), fix: { type: 'boolean' } }, required: ['path'] } },
];

const ago = (f) => { let d = path.dirname(f); for (let i = 0; i < 5; i++) { try { const b = readBrand(d, true); if (b?.allow) return b.allow; } catch {} d = path.dirname(d); } return []; };
const save = (f, t) => { try { fs.writeFileSync(f, t); } catch (e) { throw new Error(`Cannot write ${f}: ${why(e)}. Nothing was changed.`); } };
const few = (L, n) => L.slice(0, n).join(', ') + (L.length > n ? ` and ${L.length - n} more` : '');

const PICK = () => `Choose the one that suits the subject and call brand again with it:\n${Object.entries(LOOKS).map(([k, l]) => `- ${k}: ${l.say}`).join('\n')}`;
// Every failure leaves here as a plain sentence.
export function call(name, a) { try { return run(name, a ?? {}); } catch (e) { throw new Error(plainly(e)); } }

function run(name, a) {
  if (!TOOLS.some((t) => t.name === name)) throw new Error(`There is no tool called "${text(name).slice(0, 40)}". Use ${TOOLS.map((t) => t.name).join(', ')}.`);
  if (typeof a !== 'object' || Array.isArray(a)) throw new Error(`${name} needs named values, such as {"${TOOLS.find((t) => t.name === name).inputSchema.required[0]}":"..."}.`);
  if (name === 'slots') { const want = text(a.kind).toLowerCase(), k = KINDS.find((x) => want.includes(x)) || (/web|land|page/.test(want) ? 'site' : /report|propos|pdf/.test(want) ? 'doc' : /effect|back/.test(want) ? 'art' : null); if (!k) throw new Error(`kind must be ${KINDS.join(', ')}.`); return SLOTS[k]; }
  if (name === 'brand') {
    const r = brand(a), b = r.brand;
    return [`${b.name}: ${b.look} look (${LOOKS[b.look].say})${b.color ? `, lead colour ${b.color}` : ''}.`, b.foreign ? 'Kept your existing DESIGN.md and used its colour.' : '', r.remade.length ? `Restyled ${r.remade.join(', ')}.` : '', ...r.kept, r.spotted === 'und' ? 'Several languages use these letters. Call brand again with lang, such as uk or ru.' : r.spotted ? `Language set to ${r.spotted} from the letters used. Send lang if that is wrong.` : '', r.guessed ? `Nothing in "${b.what}" pointed to a look, so this is only a default. ${PICK()}` : `Other looks: ${Object.keys(LOOKS).filter((x) => x !== b.look).join(', ')}.`].filter(Boolean).join('\n');
  }
  if (name === 'make') {
    const r = make(a);
    return [`Made ${r.files.join(', ')} for ${r.brand.name} (${r.brand.look}). Check ${r.score}/100.`, r.guessed ? `${r.brand.look} is only a default look. Call brand with the one that suits: ${Object.entries(LOOKS).map(([k, l]) => `${k} (${l.say.split(',')[0]})`).join(', ')}.` : '', r.unused.length ? `Not used, because no slot takes them: ${few(r.unused, 8)}.` : '', ...r.kept, r.notes.length ? `Improve with set:\n${r.notes.map((n) => '- ' + n).join('\n')}` : '', r.confirm?.length ? `Confirm with the user before publishing:\n${r.confirm.map((n) => '- ' + n).join('\n')}` : '', r.links.length ? `No url yet for ${few(r.links.map((x) => `"${x}"`), 4)}. Each leads to the section that fits, or is left out if there is none. Ask the user where to send people, then set the button to {"label":"","url":""}.` : ''].filter(Boolean).join('\n');
  }
  if (name === 'check') {
    const f = place(a.path, 'path'), raw = load(f, a.path, 2e7); if (!raw) throw new Error(`No file at ${a.path}.`);
    const ext = path.extname(f).slice(1).toLowerCase().replace(/^(scss|less)$/, 'css').replace(/^mdx$/, 'md').replace(/^htm$/, 'html');
    if (!['html', 'css', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'js', 'ts', 'md'].includes(ext)) throw new Error(`Cannot check .${ext} files.`);
    const fix = a.fix === true || a.fix === 'true'; let src; try { src = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw); } catch { throw new Error(`${a.path} is not UTF-8 text. Nothing was changed.`); }
    const r = check(src, ext, { allow: ago(f), fix }); if (r.fixed.length) save(f, r.text);
    const top = r.found.slice(0, 12);
    return [`${path.basename(f)}: ${r.score}/100${r.fixed.length ? ` (was ${r.before}). Fixed ${r.fixed.join(', ')}` : ''}.${fix && !r.fixed.length && r.found.some((x) => x.sev) ? ' Nothing here can be repaired automatically; edit the file yourself.' : ''}`, ...top.map((x) => `- ${['confirm with the user', 'broken', 'generated look', 'polish'][x.sev]}, ${x.id}${x.n > 1 ? ` x${x.n}` : ''}, line ${x.lines.join(', ')}: ${x.say}${x.fixable && !fix ? ' (fixable)' : ''}`), r.found.length > top.length ? `and ${r.found.length - top.length} more.` : '', r.found.length ? '' : 'Nothing to fix.'].filter(Boolean).join('\n');
  }
}
