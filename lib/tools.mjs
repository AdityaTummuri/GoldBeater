// The four tools, shared by the MCP server and the command line.
import fs from 'node:fs';
import path from 'node:path';
import { ALIAS, brand, madeHere, make, SLOTS, KINDS, LOOKS } from './make.mjs';
import { check } from './check.mjs';
import { folder, load, place, plainly, why } from './files.mjs';
import { hex } from './color.mjs';
import { text } from './shape.mjs';
import { readBrand } from './brand.mjs';
import { matchLook } from './looks.mjs';

const str = (description) => ({ type: 'string', description });
const dir = str('Project folder, full path');
// What each look suits, in the few words the brand slot has room for. A look not listed here shows its own first two.
const SUITS = { porcelain: 'beauty, clinics', oxblood: 'food, culture', signal: 'events, trades', lagoon: 'travel, nature', alloy: 'software, money', press: 'news, learning', orchard: 'produce, family', velvet: 'galleries, luxury' };
const page = (description) => ({ type: 'object', description });
// make carries the shape of every kind, so one call is enough; slots is for the rare field.
export const TOOLS = [
  { name: 'make', description: 'Make finished, matching files: website, records app, dashboard, printable document, README, game, animated background. Send brand and every kind wanted in ONE call, straight away; set changes words later. Words and facts, no HTML or CSS. Say only what you were told and leave out the rest: no guessed rules, quotes, customers or numbers. Do not open or check the files: they are finished.', inputSchema: { type: 'object', properties: { dir,
    brand: page(`{name,what:"one line",look,color:"hex if given"}, the first time. look: ${Object.entries(LOOKS).map(([k, l]) => `${k} (${SUITS[k] || l.fits.split(' ').slice(0, 2).join(', ')})`).join(', ')}`),
    site: page('Only hero is required. hero{title:3-9 words,text,cta,cta2} product{title,rows[{name,text,status,value}]}: a screen of the software. facts[{value,label}] features, steps{title,items[{title,text}]} list{title,items[{name,text?,price}]}: menu, services, races. plans{title,items[{name,price,per,text,points[],cta,best}]} quote{text,by} faq[{q,a}] visit{address,hours[[days,times]],phone,email} close{title,text,cta} footer. cta: label or {label,url}'),
    doc: page('title subtitle author date summary points[{value,label}] sections[{title,text,table{columns[],rows[[]]},chart{title,unit,items[{name,value}]},note}] next[{what,who,when}] footer. Lines starting with - make a list'),
    app: page('title, item:"one record", unit, fields[{name,type:text|long|status|date|money|number|email|phone|check,options[]}], rows[[values in field order, dates as 2026-05-31]]'),
    dashboard: page('From a CSV send only {csv:file,date:column,value:column,group:column,unit,label}, never sums. Else title note kpis[{label,value,change,good:up|down}] series{title,unit,labels[],lines[{name,values[]}]} breakdown{title,unit,items[{name,value}]} table{columns[],rows[[]]} source'),
    readme: page('tagline intro install requires usage{text,lang,code} features[{title,text}] commands[[cmd,what]] options[[name,default,what]] sections[{title,text}] license'),
    game: page('title words[8-20 short names from the brand]'), art: page('{}'),
    set: page('Later edits only: {"site.hero.title":"New","doc.footer":null}'),
    overwrite: { type: 'boolean', description: 'Replace a file someone else wrote. Ask first' } }, required: ['dir'] } },
  { name: 'brand', description: 'Restyle all files made here.', inputSchema: { type: 'object', properties: { dir, name: { type: 'string' }, look: { type: 'string' }, color: str('Hex'), art: { type: 'integer', description: 'New number, new artwork' } }, required: ['dir'] } },
  { name: 'slots', description: 'More on content. Not needed before make.', inputSchema: { type: 'object', properties: { kind: { type: 'string' } }, required: ['kind'] } },
  { name: 'check', description: 'Score an HTML, CSS, JSX, Vue, Svelte or Markdown file made another way for generated-looking design and copy. fix repairs what is safe.', inputSchema: { type: 'object', properties: { path: str('Full path'), fix: { type: 'boolean' } }, required: ['path'] } },
];

const ago = (f) => { let d = path.dirname(f); for (let i = 0; i < 5; i++) { try { const b = readBrand(d, true); if (b?.allow) return b.allow; } catch {} d = path.dirname(d); } return []; };
const save = (f, t) => { try { fs.writeFileSync(f, t); } catch (e) { throw new Error(`Cannot write ${f}: ${why(e)}. Nothing was changed.`); } };
const few = (L, n) => L.slice(0, n).join(', ') + (L.length > n ? ` and ${L.length - n} more` : '');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), kindOf = (k) => { const n = text(k).toLowerCase().trim(); return KINDS.includes(n) ? n : Object.hasOwn(ALIAS, n) ? ALIAS[n] : null; };
// A kind can be told from what was sent when nobody named it.
const SIGNS = { hero: 'site', csv: 'dashboard', kpis: 'dashboard', fields: 'app', sections: 'doc', tagline: 'readme', words: 'game' };
const parsed = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { return v; } };

// The kinds sent by name, or null for the older form: one kind with content or set.
function kinds(a) {
  const named = text(a.kind).trim(), out = new Map(), put = (o, strict) => { for (const [k, v] of Object.entries(o)) { const n = strict ? (KINDS.includes(k) && k) : kindOf(k); if (n && n !== kindOf(named) && v !== null && v !== undefined && v !== false && typeof parsed(v) !== 'number') out.set(n, v === true ? {} : v); } };
  const { dir: _, brand: b, kind, content, set, overwrite, ...rest } = a; put(rest, !!named);
  if (named) { if (!out.size) return null; if (kindOf(named) && content) out.set(kindOf(named), content); return out; }
  const c = parsed(content ?? (out.size ? undefined : rest.pages ?? rest)); if (isObj(c)) { put(c); if (!out.size) { const k = Object.keys(SIGNS).find((x) => x in c); if (k) out.set(SIGNS[k], c); } }
  return out;
}

// Every path in set starts with its kind. Without one, it can only mean the single file made here.
function edits(a, todo) {
  const e = parsed(a.set), by = new Map(); if (e === undefined || e === null || e === '') return by;
  if (!isObj(e)) throw new Error('set must be an object of path and value, such as {"site.hero.title":"New"}.');
  const here = madeHere(folder(a.dir)), only = todo.size === 1 ? [...todo.keys()][0] : here.length === 1 ? here[0] : null, add = (k, p, v) => { by.set(k, { ...by.get(k), [p]: v }); };
  for (const [p, v] of Object.entries(e)) { const m = /^([\w-]+)\.(.+)$/.exec(p), k = m && KINDS.includes(m[1]) ? m[1] : null, whole = !m && KINDS.includes(p) && isObj(v); if (whole) for (const [q, x] of Object.entries(v)) add(p, q, x); else if (k) add(k, m[2], v); else if (only) add(only, p, v); else throw new Error(`set: start "${p}" with its file, such as "${here[0] || 'site'}.${p}". Made here: ${here.join(', ') || 'nothing yet'}. Nothing was written.`); }
  return by;
}

// A slip in the brand is put right and mentioned, because asking again would cost more than the choice is worth.
function brandOf(v, said) {
  v = parsed(v); if (typeof v === 'string') v = v.trim() ? { name: v } : undefined; if (!isObj(v)) return undefined;
  const o = { ...v }, look = text(o.look).toLowerCase().trim();
  if (look && !Object.hasOwn(LOOKS, look)) { const m = matchLook(`${look} ${text(o.what)}`); delete o.look; o.look = Object.keys(LOOKS).find((k) => look.includes(k)) || m.look; said.push(`There is no look called "${look.slice(0, 40)}", so ${o.look} was used. The looks are ${Object.keys(LOOKS).join(', ')}.`); }
  if (text(o.color).trim() && !hex(text(o.color).trim())) { said.push(`The colour "${text(o.color).slice(0, 40)}" was left out. Send a hex value.`); delete o.color; }
  return o;
}

// Slips that each used to cost another request: facts strung on middle dots, a menu sent as a software screen,
// and buttons with no link whose words name the phone or another page made in the same call.
const undot = (v) => (typeof v === 'string' ? (v.split(' · ').length > 2 ? v.replaceAll(' · ', ', ') : v) : Array.isArray(v) ? v.map(undot) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, undot(x)])) : v);
function eased(kind, v, todo) {
  const c = undot(parsed(v)); if (kind !== 'site' || !isObj(c)) return c;
  if (isObj(c.product) && !c.list && Array.isArray(c.product.rows) && c.product.rows.length > 6 && c.product.rows.every(isObj)) { const { rows, ...o } = c.product; c.list = { ...o, items: rows.map(({ value, status, ...x }) => ({ ...x, ...(status && { text: [x.text, status].filter(Boolean).join('. ') }), ...(value !== undefined && { price: value }) })) }; delete c.product; }
  const n = text(c.visit?.phone).replace(/[^+\d]/g, ''), to = (l) => (n.length > 5 && l.replace(/[^+\d]/g, '') === n ? `tel:${n}` : todo.has('doc') && /\b(?:guide|sheet|brochure|document|pdf|report|proposal)\b/i.test(l) ? 'document.html' : todo.has('game') && /\b(?:play|game)\b/i.test(l) ? 'game.html' : '');
  for (const [p, k] of [['hero', 'cta'], ['hero', 'cta2'], ['close', 'cta']]) if (isObj(c[p]) && c[p][k]) { const b = c[p][k], l = text(isObj(b) ? b.label : b), url = !b.url && to(l); if (url) c[p][k] = { label: l, url }; }
  return c;
}

function several(a, todo) {
  const said = [], set = edits(a, todo); let b = brandOf(a.brand, said); const list = [...new Set([...todo.keys(), ...set.keys()])], done = [], failed = [], where = folder(a.dir);
  if (!list.length) { if (b) return [...said, run('brand', { ...b, dir: a.dir, overwrite: a.overwrite })].join('\n'); throw new Error(`Nothing to make: kind must be one or more of ${KINDS.join(', ')}, such as {"site":{"hero":{"title":"..."}}}. Nothing was written.`); }
  if (!b?.name && !readBrand(where, true)?.name) said.push('No brand name was sent, so one was taken from the content or the folder. If it is wrong, call brand with the name.');
  const restyle = !!b;
  for (const kind of list) try { done.push({ kind, ...make({ dir: a.dir, kind, content: eased(kind, todo.get(kind), todo), set: set.get(kind), brand: b, overwrite: a.overwrite }) }); b = undefined; } catch (e) { failed.push(`${kind} was not made: ${plainly(e).replace(/\s*Nothing was written\./, '')}`); }
  if (!done.length) throw new Error([...failed, 'Nothing was written.'].join('\n'));
  if (restyle) for (const kind of madeHere(where).filter((k) => !list.includes(k))) try { make({ dir: a.dir, kind, overwrite: a.overwrite }); } catch (e) { said.push(`${kind} keeps its old look: ${plainly(e)}`); }
  return told(done, [...failed.map((f) => `${f} Send only that part again.`), ...said], list);
}

// What the model hears back. It is read again on every later request, so it says only what changes the next step.
function told(R, first = [], list) {
  if (list) return brief(R, first, list);
  const all = (k) => [...new Set(R.flatMap((r) => r[k]))], unused = all('unused'), notes = all('notes'), confirm = all('confirm'), links = all('links');
  return [`Made ${all('files').join(', ')} for ${R[0].brand.name} (${R[0].brand.look}). Check ${Math.min(...R.map((r) => r.score))}/100.`, ...first, unused.length ? `Not used, because no slot takes them: ${few(unused, 8)}.` : '', ...all('kept'), notes.length ? `Improve with set:\n${notes.map((n) => '- ' + n).join('\n')}` : '', confirm.length ? `Confirm with the user before publishing:\n${confirm.map((n) => '- ' + n).join('\n')}` : '', links.length ? `No url yet for ${few(links.map((x) => `"${x}"`), 4)}. Each leads to the section that fits, or is left out if there is none. Ask the user where to send people, then set the button to {"label":"","url":""}.` : ''].filter(Boolean).join('\n');
}

function brief(R, first, list) {
  const many = R.length > 1, low = Math.min(...R.map((r) => r.score)), path = (k) => R.flatMap((r) => r[k].map((x) => (many && /^[\w.]+:/.test(x) ? `${r.kind}.${x}` : x))), notes = path('notes'), confirm = path('confirm'), all = (k) => [...new Set(R.flatMap((r) => r[k]))], unused = all('unused'), links = all('links');
  return [`Made ${all('files').filter((f) => !/^(?:assets\/|artwork\.svg)/.test(f)).join(', ')} for ${R[0].brand.name}, ${R[0].brand.look} look. Finished${low < 90 ? `, but check gives ${low}/100` : ' and checked'}.`, ...first, unused.length ? `Not shown, because no slot takes them: ${few(unused, 8)}.` : '', ...all('kept'),
    notes.length ? `Could be better, all in one more make with set:\n${notes.map((n) => '- ' + n).join('\n')}` : '', confirm.length ? `Ask the user to confirm:\n${confirm.map((n) => '- ' + n).join('\n')}` : '', links.length ? `Without a url, ${few(links.map((x) => `"${x}"`), 4)} only lead${links.length > 1 ? '' : 's'} down the page.` : '',
    'To correct words send only set; never open or edit the files. Now tell the user in a few sentences: the files, what you left out, and any fact, date or price to confirm.'].filter(Boolean).join('\n');
}

// Every failure leaves here as a plain sentence.
export function call(name, a) { try { return run(name, a ?? {}); } catch (e) { throw new Error(plainly(e)); } }

function run(name, a) {
  if (!TOOLS.some((t) => t.name === name)) throw new Error(`There is no tool called "${text(name).slice(0, 40)}". Use ${TOOLS.map((t) => t.name).join(', ')}.`);
  if (typeof a !== 'object' || Array.isArray(a)) throw new Error(`${name} needs named values, such as {"${TOOLS.find((t) => t.name === name).inputSchema.required[0]}":"..."}.`);
  if (name === 'slots') { const want = text(a.kind).toLowerCase(), some = KINDS.filter((x) => want.includes(x)), k = some.length ? some : /web|land|page/.test(want) ? ['site'] : /report|propos|pdf/.test(want) ? ['doc'] : /effect|back/.test(want) ? ['art'] : []; if (!k.length) throw new Error(`kind must be ${KINDS.join(', ')}.`); return k.map((x) => SLOTS[x]).join('\n\n'); }
  if (name === 'brand') {
    const r = brand(a), b = r.brand;
    return [`${b.name}: ${b.look} look (${LOOKS[b.look].say})${b.color ? `, lead colour ${b.color}` : ''}.`, b.foreign ? 'Kept your existing DESIGN.md and used its colour.' : '', r.remade.length ? `Restyled ${r.remade.join(', ')}.` : '', ...r.kept, !a.look && !matchLook(b.what).score ? `Nothing in "${b.what}" pointed to a look, so this is only a default. Choose the one that suits the subject and call brand again with it:\n${Object.entries(LOOKS).map(([k, l]) => `- ${k}: ${l.say}`).join('\n')}` : `Other looks: ${Object.keys(LOOKS).filter((x) => x !== b.look).join(', ')}.`].filter(Boolean).join('\n');
  }
  if (name === 'make') { const todo = kinds(a); return todo ? several(a, todo) : told([make(a)]); }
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
