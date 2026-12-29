// The four tools, shared by the MCP server and the command line.
import fs from 'node:fs';
import path from 'node:path';
import { brand, make, SLOTS, KINDS, LOOKS } from './make.mjs';
import { check } from './check.mjs';
import { readBrand } from './brand.mjs';
import { matchLook } from './looks.mjs';

const str = (description) => ({ type: 'string', description });
const dir = str('Project folder, absolute path');
export const TOOLS = [
  { name: 'brand', description: 'Set the brand once. Writes DESIGN.md and restyles everything already made here. Omit look to have one chosen from "what".', inputSchema: { type: 'object', properties: { dir, name: str('Brand name'), what: str('What it is, one line'), look: { type: 'string', enum: Object.keys(LOOKS) }, color: str('Lead colour as hex, optional'), art: { type: 'integer', description: 'Change the number for new artwork' } }, required: ['dir', 'name'] } },
  { name: 'slots', description: 'Show the content to send for a kind. Call before the first make of that kind.', inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: KINDS } }, required: ['kind'] } },
  { name: 'make', description: 'Render finished files from content: site, app (records), dashboard, doc (printable), readme, game, or art (animated background for any existing page). You write words and facts only, never HTML or CSS. To edit later send only set, such as {"hero.title":"New"}.', inputSchema: { type: 'object', properties: { dir, kind: { type: 'string', enum: [...KINDS, 'all'] }, content: { type: 'object', description: 'As shown by slots' }, set: { type: 'object', description: 'Path to new value; null removes' }, overwrite: { type: 'boolean', description: 'Replace a file someone else wrote. Ask the user first' } }, required: ['dir', 'kind'] } },
  { name: 'check', description: 'Score any HTML, CSS, JSX, Vue, Svelte or Markdown file for generated-looking design and copy, 0-100. fix:true repairs the safe ones.', inputSchema: { type: 'object', properties: { path: str('File, absolute path'), fix: { type: 'boolean' } }, required: ['path'] } },
];

const ago = (f) => { let d = path.dirname(path.resolve(f)); for (let i = 0; i < 5; i++) { const b = readBrand(d); if (b) return b.allow; d = path.dirname(d); } return []; };

export function call(name, a = {}) {
  if (name === 'slots') { const k = KINDS.find((x) => String(a.kind || '').toLowerCase().includes(x)) || (/web|land|page/i.test(a.kind) ? 'site' : /report|propos|pdf/i.test(a.kind) ? 'doc' : /effect|back/i.test(a.kind) ? 'art' : null); if (!k) throw new Error(`kind must be ${KINDS.join(', ')}.`); return SLOTS[k]; }
  if (name === 'brand') {
    const r = brand(a), b = r.brand;
    return [`${b.name}: ${b.look} look (${LOOKS[b.look].say})${b.color ? `, lead colour ${b.color}` : ''}.`, b.foreign ? 'Kept your existing DESIGN.md and used its colour.' : '', r.remade.length ? `Restyled ${r.remade.join(', ')}.` : '', ...r.kept, !a.look && !matchLook(b.what).score ? `Nothing in "${b.what}" pointed to a look, so this is only a default. Choose the one that suits the subject and call brand again with it:\n${Object.entries(LOOKS).map(([k, l]) => `- ${k}: ${l.say}`).join('\n')}` : `Other looks: ${Object.keys(LOOKS).filter((x) => x !== b.look).join(', ')}.`].filter(Boolean).join('\n');
  }
  if (name === 'make') {
    const r = make(a);
    return [`Made ${r.files.join(', ')} for ${r.brand.name} (${r.brand.look}). Check ${r.score}/100.`, r.notes.length ? `Improve with set:\n${r.notes.map((n) => '- ' + n).join('\n')}` : '', r.confirm?.length ? `Confirm with the user before publishing:\n${r.confirm.map((n) => '- ' + n).join('\n')}` : ''].filter(Boolean).join('\n');
  }
  if (name === 'check') {
    const f = path.resolve(String(a.path || '')); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) throw new Error(`No file at ${a.path}.`);
    const ext = path.extname(f).slice(1).toLowerCase().replace(/^(scss|less)$/, 'css').replace(/^mdx$/, 'md').replace(/^htm$/, 'html');
    if (!['html', 'css', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'js', 'ts', 'md'].includes(ext)) throw new Error(`Cannot check .${ext} files.`);
    let src; try { src = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(f)); } catch { throw new Error(`${a.path} is not UTF-8 text. Nothing was changed.`); }
    const r = check(src, ext, { allow: ago(f), fix: !!a.fix }); if (r.fixed.length) fs.writeFileSync(f, r.text);
    const top = r.found.slice(0, 12);
    return [`${path.basename(f)}: ${r.score}/100${r.fixed.length ? ` (was ${r.before}). Fixed ${r.fixed.join(', ')}` : ''}.${a.fix && !r.fixed.length && r.found.some((x) => x.sev) ? ' Nothing here can be repaired automatically; edit the file yourself.' : ''}`, ...top.map((x) => `- ${['confirm with the user', 'broken', 'generated look', 'polish'][x.sev]}, ${x.id}${x.n > 1 ? ` x${x.n}` : ''}, line ${x.lines.join(', ')}: ${x.say}${x.fixable && !a.fix ? ' (fixable)' : ''}`), r.found.length > top.length ? `and ${r.found.length - top.length} more.` : '', r.found.length ? '' : 'Nothing to fix.'].filter(Boolean).join('\n');
  }
  throw new Error(`Unknown tool ${name}.`);
}
