// The four tools, shared by the MCP server and the command line.
import fs from 'node:fs';
import path from 'node:path';
import { ALIAS, brand, madeHere, make, SLOTS, KINDS, LOOKS } from './make.mjs';
import { check } from './check.mjs';
import { folder, load, place, plainly, why, commit, sha } from './files.mjs';
import { hex } from './color.mjs';
import { text } from './shape.mjs';
import { lookOf, readBrand } from './brand.mjs';
import { matchLook } from './looks.mjs';
import { langOf } from './words.mjs';

const str = (description) => ({ type: 'string', description });
const dir = str('Project folder, full path');
// What each look suits, in the few words the brand slot has room for. A look not listed here shows its own first two.
const SUITS = { porcelain: 'beauty, clinics', oxblood: 'food, culture', signal: 'events, trades', lagoon: 'travel', alloy: 'software, money', press: 'news, learning', orchard: 'produce', velvet: 'luxury' };
const page = (description) => ({ type: 'object', description });
// make carries the shape of every kind, so one call is enough; slots is for the rare field.
export const TOOLS = [
  { name: 'make', description: 'Make finished, matching files: website, records app, dashboard, printable document, README, game, animated background. Send brand and every kind wanted in ONE call. Words and facts, no HTML or CSS. Say only what you were told: no guessed rules, quotes, customers or numbers. Do not open or check the files.', inputSchema: { type: 'object', properties: { dir,
    brand: page(`{name,what:one line,look,color:hex if given,lang:code if not English,logo:image file in dir}, the first time. look: omit for a unique design, or ${Object.entries(LOOKS).map(([k, l]) => `${k} (${SUITS[k] || l.fits.split(' ').slice(0, 2).join(', ')})`).join(', ')}`),
    site: page('Live art, motion, sound. Only hero required. backdrop?:storm|stars|embers|waves to fit. hero{title:3-9 words,text,cta,cta2,image:{src:file,alt}} product{title,rows[{name,text,status,value}]}: software screen. facts[{value,label,tally?:draw it}] features, steps{title,items[{title,text,image}]} list{title,items[{name,text?,price}]} plans{title,items[{name,price,per,text,points[],cta,best}]} quote{text,by} faq[{q,a}] visit{address,hours[[days,times]],phone,email} close{title,text,cta} footer. cta: label or {label,url}'),
    doc: page('title subtitle author date summary points[{value,label}] sections[{title,text,table{columns[],rows[[]]},chart{title,unit,items[{name,value}]},note}] next[{what,who,when}] footer. Lines starting with - make a list'),
    app: page('title, item:one record, unit, fields[{name,type:text|long|status|date|money|number|email|phone|check,options[]}], rows[[values in field order, dates as 2026-05-31]]'),
    dashboard: page('From a CSV send only {csv:file,date:column,value:column,group:column,unit,label}, never sums. Else title note kpis[{label,value,change,good:up|down}] series{title,unit,labels[],lines[{name,values[]}]} breakdown{title,unit,items[{name,value}]} table{columns[],rows[[]]} source'),
    readme: page('tagline intro install requires usage{text,lang,code} features[{title,text}] commands[[cmd,what]] options[[name,default,what]] sections[{title,text}] license'),
    game: page('title words[8-20 short names from the brand]'), art: page('Not for sites'),
    set: page('Edits: {"site.hero.title":"New","doc.footer":null}'),
    overwrite: { type: 'boolean', description: 'Replace a file someone else wrote. Ask first' } }, required: ['dir'] } },
  { name: 'brand', description: 'Restyle all files made here.', inputSchema: { type: 'object', properties: { dir, name: { type: 'string' }, look: { type: 'string' }, color: str('Hex'), lang: str('Code'), logo: str('File'), art: { type: 'integer', description: 'New number: new art' } }, required: ['dir'] } },
  { name: 'slots', description: 'More on content. Optional.', inputSchema: { type: 'object', properties: { kind: { type: 'string' } }, required: ['kind'] } },
  { name: 'check', description: 'Score an HTML, CSS, JSX, Vue, Svelte or Markdown file not made here for a generated look. fix repairs what is safe.', inputSchema: { type: 'object', properties: { path: str('Full path'), fix: { type: 'boolean' } }, required: ['path'] } },
];

const ago = (f) => { let d = path.dirname(f); for (let i = 0; i < 5; i++) { try { const b = readBrand(d, true); if (b?.allow) return b.allow; } catch {} d = path.dirname(d); } return []; };
const save = (f, t) => { try { fs.writeFileSync(f, t); } catch (e) { throw new Error(`Cannot write ${f}: ${why(e)}. Nothing was changed.`); } };
const few = (L, n) => L.slice(0, n).join(', ') + (L.length > n ? ` and ${L.length - n} more` : '');

const PICK = () => `Choose the one that suits the subject and call brand again with it:\n${Object.entries(LOOKS).map(([k, l]) => `- ${k}: ${l.say}`).join('\n')}`;
const noAlt = (L, at = '') => (L.length ? `No alt text yet for ${few(L.map((p) => at + p), 7)}. Say in a few words what each shows and send it with set, as "${at}${L[0]}.alt".` : '');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const parsed = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { return v; } };

// The kinds sent by name, or null for the older form: one kind with content or set.
function kinds({ dir, brand: b, kind, set, overwrite, ...rest }) {
  if (kind) return null; const todo = new Map(), sent = new Map(), strays = [], lost = [];
  for (const [k, v] of Object.entries(rest)) { const n = KINDS.includes(k) ? k : Object.hasOwn(ALIAS, k) && ALIAS[k]; if (!v) continue; if (!n) strays.push(k.slice(0, 40)); else if (todo.has(n)) lost.push(`${sent.get(n)} and ${k} both mean ${n}, so only the first was used.`); else { sent.set(n, k); todo.set(n, v === true ? {} : v); } }
  if (strays.length) lost.push(`Not read, because make has no such name: ${few(strays, 6)}. The kinds are ${KINDS.join(', ')}.`);
  return { todo, lost };
}

// Every path in set starts with its kind. Without one, it can only mean the single file made here.
function edits(a, here) {
  const e = parsed(a.set) ?? {}, by = new Map(); if (!isObj(e)) throw new Error('set must be an object of path and value, such as {"site.hero.title":"New"}.');
  for (const [p, v] of Object.entries(e)) { const [, k, q] = /^(\w+)\.(.+)$/.exec(p) || [], own = KINDS.includes(k), to = own ? k : here.length === 1 && here[0]; if (!to) throw new Error(`set: start "${p}" with its file, such as "${here[0] || 'site'}.${p}". Made here: ${here.join(', ') || 'nothing yet'}. Nothing was written.`); by.set(to, { ...by.get(to), [own ? q : p]: v }); }
  return by;
}

// A slip in the brand is put right and mentioned: a refusal would mean sending all the content again.
function brandOf(v, said) {
  v = parsed(v); if (typeof v === 'string' && v.trim()) v = { name: v }; if (!isObj(v)) return undefined;
  const o = { ...v }, look = text(o.look).toLowerCase().trim(), color = text(o.color).trim();
  if (look && look !== 'new' && !Object.hasOwn(LOOKS, look)) { o.look = matchLook(`${look} ${text(o.what)}`).look; said.push(`There is no look called "${look.slice(0, 40)}", so ${o.look} was used. The looks are ${Object.keys(LOOKS).join(', ')}.`); }
  if (color && !hex(color)) { said.push(`The colour "${color.slice(0, 40)}" was left out. Send a hex value.`); delete o.color; }
  if (text(o.lang).trim() && !langOf(text(o.lang).trim())) { said.push(`The language "${text(o.lang).slice(0, 40)}" is not one I know, so it was left out. Send a code such as fr.`); delete o.lang; }
  return o;
}

// Slips that each used to cost another request: facts strung on middle dots, a menu sent as a software screen,
// and buttons with no link whose words name the phone or another page made in the same call.
const undot = (v) => (typeof v === 'string' ? (v.split(' · ').length > 2 ? v.replaceAll(' · ', ', ') : v) : Array.isArray(v) ? v.map(undot) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, undot(x)])) : v);
function eased(kind, v, todo) {
  const c = undot(parsed(v)); if (kind !== 'site' || !isObj(c)) return c;
  if (isObj(c.product) && !c.list && Array.isArray(c.product.rows) && c.product.rows.length > 6 && c.product.rows.every(isObj)) { const { rows, ...o } = c.product; c.list = { ...o, items: rows.map(({ value, status, ...x }) => ({ ...x, ...(status && { text: [x.text, status].filter(Boolean).join('. ') }), ...(value !== undefined && { price: value }) })) }; delete c.product; }
  const n = text(c.visit?.phone).replace(/[^+\d]/g, ''), to = (l) => (n.length > 5 && (l.replace(/[^+\d]/g, '') === n || /\b(?:call|phone|ring)\b/i.test(l)) ? `tel:${n}` : todo.has('doc') && /\b(?:guide|sheet|brochure|document|pdf|report|proposal)\b/i.test(l) ? 'document.html' : todo.has('game') && /\b(?:play|game)\b/i.test(l) ? 'game.html' : '');
  for (const [p, k] of [['hero', 'cta'], ['hero', 'cta2'], ['close', 'cta']]) if (isObj(c[p]) && c[p][k]) { const b = c[p][k], l = text(isObj(b) ? b.label : b), url = !b.url && to(l); if (url) c[p][k] = { label: l, url }; }
  return c;
}

function several(a, { todo, lost }) {
  const where = folder(a.dir), said = [...lost], set = edits(a, madeHere(where)), list = [...new Set([...todo.keys(), ...set.keys()])], done = [], failed = []; let b = brandOf(a.brand, said);
  if (!list.length) { if (b) return [...said, run('brand', { ...b, dir: a.dir, overwrite: a.overwrite })].join('\n'); throw new Error(`Nothing to make: kind must be one or more of ${KINDS.join(', ')}, such as {"site":{"hero":{"title":"..."}}}. Nothing was written.`); }
  if (!b?.name && !readBrand(where, true)?.name) said.push('No brand name was sent, so one was taken from the content or the folder. If it is wrong, call brand with the name.');
  const restyle = !!b;
  for (const kind of list) try { done.push({ kind, ...make({ dir: a.dir, kind, content: eased(kind, todo.get(kind), todo), set: set.get(kind), brand: b, overwrite: a.overwrite }) }); b = undefined; } catch (e) { failed.push(`${kind} was not made: ${plainly(e).replace(/\s*Nothing was written\./, '')}`); }
  if (done[0]?.guessed) said.push(`${done[0].brand.look} is only a default look. ${PICK()}`);
  if (!done.length) throw new Error([...failed, 'Nothing was written.'].join('\n'));
  if (restyle) for (const kind of madeHere(where).filter((k) => !list.includes(k))) try { said.push(...make({ dir: a.dir, kind, overwrite: a.overwrite }).kept); } catch (e) { said.push(`${kind} keeps its old look: ${plainly(e)}`); }
  return brief(done, [...failed.map((f) => `${f} Send only that part again.`), ...said]);
}

// A brand's design in a few words: the look it names, or the number of the design made for it.
const named = (b) => (b.design ? `its own design (no. ${b.design})` : `${b.look} look`), another = 'For a different design call brand with look "new".';
// What the model hears back. It is read again on every later request, so it says only what changes the next step.
function brief(R, first) {
  const many = R.length > 1, low = Math.min(...R.map((r) => r.score)), path = (k) => R.flatMap((r) => r[k].map((x) => (many && /^[\w.]+:/.test(x) ? `${r.kind}.${x}` : x))), notes = path('notes'), confirm = path('confirm'), all = (k) => [...new Set(R.flatMap((r) => r[k]))], unused = all('unused'), links = all('links');
  return [...new Set([`Made ${all('files').filter((f) => !/^(?:assets\/|artwork\.svg)/.test(f)).join(', ')} for ${R[0].brand.name}, ${named(R[0].brand)}. Finished${low < 90 ? `, but check gives ${low}/100` : ' and checked'}.`, ...first, unused.length ? `Not shown, because no slot takes them: ${few(unused, 8)}.` : '', ...all('kept'), noAlt(all('alt'), 'site.'),
    R.some((r) => r.kind === 'site') ? 'The website has live artwork, scroll and page motion and a sound button (off until pressed).' : '', notes.length ? `Could be better, all in one more make with set:\n${notes.map((n) => '- ' + n).join('\n')}` : '', confirm.length ? `Ask the user to confirm:\n${confirm.map((n) => '- ' + n).join('\n')}` : '', links.length ? `Without a url, ${few(links.map((x) => `"${x}"`), 4)} only lead${links.length > 1 ? '' : 's'} down the page.` : '',
    'To correct words send only set; never open or edit the files. Now tell the user in a few sentences: the files, what you left out, and any fact, date or price to confirm.'])].filter(Boolean).join('\n');
}

// Every failure leaves here as a plain sentence.
export function call(name, a) { try { return run(name, a ?? {}); } catch (e) { throw new Error(plainly(e)); } }

function run(name, a) {
  if (!TOOLS.some((t) => t.name === name)) throw new Error(`There is no tool called "${text(name).slice(0, 40)}". Use ${TOOLS.map((t) => t.name).join(', ')}.`);
  if (typeof a !== 'object' || Array.isArray(a)) throw new Error(`${name} needs named values, such as {"${TOOLS.find((t) => t.name === name).inputSchema.required[0]}":"..."}.`);
  if (name === 'slots') { const want = text(a.kind).toLowerCase(), k = KINDS.find((x) => want.includes(x)) || (/web|land|page/.test(want) ? 'site' : /report|propos|pdf/.test(want) ? 'doc' : /effect|back/.test(want) ? 'art' : null); if (!k) throw new Error(`kind must be ${KINDS.join(', ')}.`); return SLOTS[k]; }
  if (name === 'brand') {
    const r = brand(a), b = r.brand;
    return [`${b.name}: ${named(b)}, ${lookOf(b).say}${b.color ? `, lead colour ${b.color}` : ''}.`, b.design ? another : '', b.foreign ? 'Kept your existing DESIGN.md and used its colour.' : '', r.remade.length ? `Restyled ${r.remade.join(', ')}.` : '', ...r.kept, r.spotted === 'und' ? 'Several languages use these letters. Call brand again with lang, such as uk or ru.' : r.spotted ? `Language set to ${r.spotted} from the letters used. Send lang if that is wrong.` : '', r.guessed ? `Nothing in "${b.what}" pointed to a look, so this is only a default. ${PICK()}` : `${b.design ? 'Or a fixed look' : 'Other looks'}: ${Object.keys(LOOKS).filter((x) => b.design || x !== b.look).join(', ')}.`].filter(Boolean).join('\n');
  }
  if (name === 'make') {
    const todo = kinds(a); if (todo) return several(a, todo);
    const r = make(a);
    return [`Made ${r.files.join(', ')} for ${r.brand.name} (${r.brand.design ? named(r.brand) : r.brand.look}). Check ${r.score}/100.`, r.guessed ? `${r.brand.look} is only a default look. Call brand with the one that suits: ${Object.entries(LOOKS).map(([k, l]) => `${k} (${l.say.split(',')[0]})`).join(', ')}.` : '', r.unused.length ? `Not used, because no slot takes them: ${few(r.unused, 8)}.` : '', ...r.kept, noAlt(r.alt), r.notes.length ? `Improve with set:\n${r.notes.map((n) => '- ' + n).join('\n')}` : '', r.confirm?.length ? `Confirm with the user before publishing:\n${r.confirm.map((n) => '- ' + n).join('\n')}` : '', r.links.length ? `No url yet for ${few(r.links.map((x) => `"${x}"`), 4)}. Each leads to the section that fits, or is left out if there is none. Ask the user where to send people, then set the button to {"label":"","url":""}.` : ''].filter(Boolean).join('\n');
  }
  if (name === 'check') {
    const f = place(a.path, 'path'), raw = load(f, a.path, 2e7); if (!raw) throw new Error(`No file at ${a.path}.`);
    const ext = path.extname(f).slice(1).toLowerCase().replace(/^(scss|less)$/, 'css').replace(/^mdx$/, 'md').replace(/^htm$/, 'html');
    if (!['html', 'css', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'js', 'ts', 'md'].includes(ext)) throw new Error(`Cannot check .${ext} files.`);
    const fix = a.fix === true || a.fix === 'true'; let src; try { src = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw); } catch { throw new Error(`${a.path} is not UTF-8 text. Nothing was changed.`); }
    const r = check(src, ext, { allow: ago(f), fix }); if (r.fixed.length) { commit(path.dirname(f), [[`.goldbeater/backup/${sha(raw)}-${path.basename(f)}`, raw]]); save(f, r.text); } // the file is the user's: keep its old bytes
    const top = r.found.slice(0, 12);
    return [`${path.basename(f)}: ${r.score}/100${r.fixed.length ? ` (was ${r.before}). Fixed ${r.fixed.join(', ')}. The old file is in .goldbeater/backup` : ''}.${fix && !r.fixed.length && r.found.some((x) => x.sev) ? ' Nothing here can be repaired automatically; edit the file yourself.' : ''}`, ...top.map((x) => `- ${['confirm with the user', 'broken', 'generated look', 'polish'][x.sev]}, ${x.id}${x.n > 1 ? ` x${x.n}` : ''}, line ${x.lines.join(', ')}: ${x.say}${x.fixable && !fix ? ' (fixable)' : ''}`), r.found.length > top.length ? `and ${r.found.length - top.length} more.` : '', r.found.length ? '' : 'Nothing to fix.'].filter(Boolean).join('\n');
  }
}
