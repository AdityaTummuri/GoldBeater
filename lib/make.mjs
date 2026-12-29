// Content in, finished files out. Forgiving on input, strict about not overwriting work.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LOOKS, resolve } from './looks.mjs';
import { saveBrand, readBrand } from './brand.mjs';
import { site } from './site.mjs';
import { dashboard, fromCsv } from './dashboard.mjs';
import { readme } from './readme.mjs';
import { doc } from './doc.mjs';
import { app } from './app.mjs';
import { game } from './game.mjs';
import { artwork, svgArt, seedOf } from './art.mjs';
import { check } from './check.mjs';
import { clean, RAW } from './text.mjs';

export const KINDS = ['site', 'app', 'dashboard', 'doc', 'readme', 'game', 'art'];
const FILE = { site: 'index.html', app: 'app.html', dashboard: 'dashboard.html', doc: 'document.html', readme: 'README.md', game: 'game.html', art: 'artwork.js' };
const ALIAS = { website: 'site', landing: 'site', 'landing-page': 'site', page: 'site', web: 'site', dash: 'dashboard', data: 'dashboard', document: 'doc', report: 'doc', proposal: 'doc', pdf: 'doc', 'readme.md': 'readme', tracker: 'app', crm: 'app', tool: 'app', effect: 'art', effects: 'art', artwork: 'art', background: 'art', play: 'game' };

export const SLOTS = {
  site: `Site content. Only hero is required; leave out anything you have no real facts for.
{"hero":{"title":"what it is or does, 3-9 words","text":"1-2 sentences","cta":"button label","cta2":"optional"},
"product":{"title":"","note":"","rows":[{"name":"","text":"","status":"","value":""}]},  a small screen of the product, 3-5 rows, for software
"facts":[{"value":"","label":""}],  true numbers only
"features":{"title":"","items":[{"title":"2-5 words","text":"1-2 sentences"}]},  3-6
"steps":{"title":"","items":[{"title":"","text":""}]},  only for a real sequence
"list":{"title":"Menu, services, line-up...","text":"","items":[{"name":"","text":"only if it adds something","price":""}]},
"plans":{"title":"","items":[{"name":"","price":"","per":"","text":"","points":[""],"cta":"","best":true}]},
"quote":{"text":"","by":""},  a real quote only
"faq":[{"q":"","a":""}],
"visit":{"address":"","hours":[["Mon-Fri","9-5"]],"phone":"","email":""},
"close":{"title":"","text":"","cta":""},"footer":""}
A button can be {"label":"","url":""}.`,
  dashboard: `Dashboard content. If the numbers are in a CSV, send only this and every sum is done for you:
{"csv":"sales.csv","date":"date column","value":"number column","group":"category column","unit":"$","label":"revenue","good":"up or down"}
Otherwise:
{"title":"the finding, as a sentence","note":"period covered",
"kpis":[{"label":"","value":"$48.2k","change":"+6.1% on May","good":"up or down"}],  2-5
"series":{"title":"","unit":"$","labels":["Jan"],"lines":[{"name":"","values":[1]}]},
"breakdown":{"title":"","unit":"$","items":[{"name":"","value":1}]},
"table":{"title":"","columns":[""],"rows":[[""]]},"source":""}`,
  app: `A working app for keeping records: add, edit, search, filter, undo. Saved in the browser.
{"title":"what the list is","item":"one record, such as repair","unit":"$",
"fields":[{"name":"","type":"text|long|status|date|money|number|email|phone|check","options":["for status"]}],  4-8, the main name first
"rows":[["values in field order, dates as 2026-05-31"]]}  4-8 starting records`,
  doc: `Document content: report, proposal, guide or brief. Prints cleanly.
{"title":"","subtitle":"","author":"","date":"",
"summary":"the conclusion and what the reader should do, 2-3 sentences",
"points":[{"value":"","label":""}],  up to 4 key figures
"sections":[{"title":"","text":"blank line between paragraphs; lines starting with - make a list",
 "chart":{"title":"","unit":"","items":[{"name":"","value":1}]},"table":{"columns":[""],"rows":[[""]]},"note":""}],
"next":[{"what":"","who":"","when":""}],"footer":""}`,
  game: `A stacking game with real physics, built from the brand's own words.
{"title":"","text":"one line on how to play","words":["8-20 short names from this brand"]}`,
  art: `Nothing to send. Call make with kind "art" and content {}. It writes artwork.js for any existing page:
<script src="artwork.js"></script>
<brand-art style="height:480px"></brand-art>`,
  readme: `README content. Leave out anything that is not true of the project.
{"name":"only if the project is not called the same as the brand","tagline":"what it does, under 12 words","intro":"2-3 sentences: who it is for and why",
"install":"npm i thing","requires":"Node 22 or newer","usage":{"text":"","lang":"js","code":""},
"features":[{"title":"","text":""}],"commands":[["cmd","what it does"]],"options":[["name","default","what it does"]],
"sections":[{"title":"","text":"markdown"}],"contributing":"","license":"MIT"}`,
};

const obj = (v) => { if (typeof v !== 'string') return v; const s = v.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''); try { return JSON.parse(s); } catch { try { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } catch (e) { throw new Error(`content is not valid JSON: ${e.message}`); } } };
function put(o, p, v) { const k = p.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean); if (k.some((x) => ['__proto__', 'constructor', 'prototype'].includes(x))) return; let c = o; k.slice(0, -1).forEach((x, i) => { if (typeof c[x] !== 'object' || c[x] === null) c[x] = /^\d+$/.test(k[i + 1]) ? [] : {}; c = c[x]; }); if (v === null) { if (Array.isArray(c)) c.splice(+k.at(-1), 1); else delete c[k.at(-1)]; } else c[k.at(-1)] = v; }

const store = (dir, f) => path.join(dir, '.goldbeater', f), read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

// Look at every target first, so a refusal means nothing at all was written.
function guard(dir, name, text, made) {
  const f = path.join(dir, name); if (!fs.existsSync(f)) return;
  const old = fs.readFileSync(f); if (old.equals(Buffer.from(text)) || made[name] === sha(old)) return;
  throw new Error(`${name} already exists and ${made[name] ? 'was edited by hand since' : 'was not made by Goldbeater'}. Nothing was written. Ask the user, then send overwrite:true to replace it (the old one is kept in .goldbeater/backup), or use another dir.`);
}
function write(dir, name, text, made) {
  const f = path.join(dir, name);
  if (fs.existsSync(f)) { const old = fs.readFileSync(f), h = sha(old); if (!old.equals(Buffer.from(text)) && made[name] !== h) { const b = store(dir, `backup/${h}-${path.basename(name)}`); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(f, b); } }
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); made[name] = sha(text);
}

const strings = (v, p = '') => (typeof v === 'string' ? [[p, v]] : Array.isArray(v) ? v.flatMap((x, i) => strings(x, `${p}.${i}`)) : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => !RAW.has(k)).flatMap(([k, x]) => strings(x, p ? `${p}.${k}` : k)) : []);
function notes(kind, c, allow) {
  const out = [];
  for (const [p, s] of strings(c)) for (const f of check(s, 'copy', { allow }).found.filter((x) => x.sev)) out.push(`${p}: "${f.near.slice(0, 40)}" ${f.say}`);
  if (kind === 'site') {
    const h = c.hero || {}; if (String(h.title ?? '').split(/\s+/).length > 12) out.push('hero.title: over 12 words. Shorten it.');
    if (String(h.text ?? '').length > 260) out.push('hero.text: keep it to two sentences.');
    if (/^(get started|learn more|submit|click here|explore|sign up now)$/i.test(typeof h.cta === 'string' ? h.cta : h.cta?.label || '')) out.push('hero.cta: name what happens, such as "Book a table".');
    if (!c.features && !c.list && !c.product) out.push('Thin page: add features or a list.');
  }
  return [...new Set(out)].slice(0, 6);
}

const csvText = (dir, p) => { const f = path.resolve(dir, String(p)); if (!fs.existsSync(f)) throw new Error(`Cannot find ${p} in ${dir}.`); return fs.readFileSync(f, 'utf8'); };

const claims = (c, allow) => [...strings(c).flatMap(([p, s]) => check(s, 'copy', { allow }).found.filter((x) => !x.sev).map((f) => `${p}: "${s.slice(0, 60)}"`)), ...(c.quote?.text ? [`quote: a real person must have said this`] : [])].slice(0, 5);

export function brand(args) {
  const dir = path.resolve(args.dir || '.'), b = saveBrand(dir, args), done = [], kept = [];
  for (const k of KINDS) if (fs.existsSync(store(dir, k + '.json'))) { try { make({ dir: args.dir, kind: k, overwrite: args.overwrite }); done.push(FILE[k]); } catch (e) { kept.push(e.message); } }
  return { brand: b, remade: done, kept };
}

export function make(args) {
  const dir = path.resolve(args.dir || '.'); let kind = String(args.kind || '').toLowerCase().trim(); kind = ALIAS[kind] || kind;
  if (kind === 'all') { const r = KINDS.filter((k) => fs.existsSync(store(dir, k + '.json'))).map((k) => make({ ...args, kind: k, content: undefined, set: undefined })); if (!r.length) throw new Error('Nothing made here yet.'); return { files: r.flatMap((x) => x.files), notes: r.flatMap((x) => x.notes), confirm: r.flatMap((x) => x.confirm || []), score: Math.min(...r.map((x) => x.score)), brand: r[0].brand }; }
  if (!KINDS.includes(kind)) throw new Error(`kind must be ${KINDS.join(', ')} or all.`);
  // Small models often put content fields beside "kind" instead of inside "content".
  let c = obj(args.content); if (!c && !args.set) { const rest = Object.fromEntries(Object.entries(args).filter(([k, v]) => v !== undefined && !['kind', 'dir', 'brand', 'overwrite', 'content', 'set'].includes(k))); if (Object.keys(rest).length) c = rest; }
  if (c && c.content && Object.keys(c).length === 1) c = c.content;
  if (c && c[kind] && typeof c[kind] === 'object' && !c.hero) c = c[kind];
  if (kind === 'art') c = c || {};
  const saved = read(store(dir, kind + '.json'), null);
  if (!c) { if (!saved) throw new Error(`No content yet. Call slots with kind "${kind}" to see what to send.`); c = saved; }
  if (args.set) { c = structuredClone(c); for (const [p, v] of Object.entries(obj(args.set))) put(c, p, v); }
  if (kind === 'site' && !c.hero) { if (c.title || c.headline) c = { ...c, hero: { title: c.title || c.headline, text: c.text || c.subtitle || c.description, cta: c.cta } }; else throw new Error('site needs content.hero with a title.'); }
  if (kind === 'doc' && !c.title) throw new Error('doc needs a title.');
  c = clean(c, '', kind === 'readme');
  let b = readBrand(dir); const want = obj(args.brand);
  if (want || !b) b = saveBrand(dir, { name: (kind !== 'readme' && c.name) || c.brand || path.basename(dir), what: c.hero?.title, ...(typeof want === 'string' ? { name: want } : want || {}) });
  const l = resolve(b), made = read(store(dir, 'made.json'), {}), files = [];
  const todo = [], out = (n, t) => { todo.push([n, t]); files.push(n); };
  let html;
  if (kind === 'readme') { const r = readme(l, b, c); html = r.md; out(FILE.readme, r.md); out('assets/banner-light.svg', r.light); out('assets/banner-dark.svg', r.dark); }
  else if (kind === 'art') { const n = seedOf(b.name + (b.art || '')); html = ''; out(FILE.art, artwork(l, +((n % 90) / 9 + 1).toFixed(2))); out('artwork.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${svgArt(l.art, l.artC, n, 0, 0, 1600, 900)}</svg>\n`); }
  else { const full = kind === 'dashboard' && c.csv ? fromCsv(c, csvText(dir, c.csv)) : c; if (kind === 'dashboard' && !full.title && !full.kpis && !full.series) throw new Error('dashboard needs csv, or a title with kpis or a series.'); html = kind === 'site' ? site(l, b, c) : kind === 'app' ? app(l, b, c) : kind === 'doc' ? doc(l, b, c) : kind === 'game' ? game(l, b, c) : dashboard(l, b, { title: b.name, ...full }); out(FILE[kind], html); }
  if (!args.overwrite) for (const [n, t] of todo) guard(dir, n, t, made);
  for (const [n, t] of todo) write(dir, n, t, made);
  fs.mkdirSync(store(dir, ''), { recursive: true }); fs.writeFileSync(store(dir, kind + '.json'), JSON.stringify(c, null, 1)); fs.writeFileSync(store(dir, 'made.json'), JSON.stringify(made));
  const r = kind === 'art' ? { score: 100, found: [] } : check(html, kind === 'readme' ? 'md' : 'html', { allow: b.allow });
  return { files, notes: notes(kind, c, b.allow), confirm: kind === 'art' ? [] : claims(c, b.allow), score: r.score, found: r.found, brand: b };
}

export { LOOKS };
