// Content in, finished files out. Forgiving on input, strict about not overwriting work.
import fs from 'node:fs';
import path from 'node:path';
import { LOOKS, resolve } from './looks.mjs';
import { lookOf, planBrand, readBrand, saveBrand } from './brand.mjs';
import { designMd } from './design.mjs';
import { composed } from './compose/site.mjs';
import { commit, decode, folder, load, note, picture, place, plainly, refuse, sha } from './files.mjs';
import { shape, text } from './shape.mjs';
import { foreign, isEnglish, langOf, nameOf, scriptOf, span, spot, tongue, voice } from './words.mjs';
import { framed, site, WORDS as SITE } from './site.mjs';
import { dashboard, fromCsv, WORDS as DASHBOARD, FROM_CSV } from './dashboard.mjs';
import { readme, WORDS as README } from './readme.mjs';
import { doc, WORDS as DOC } from './doc.mjs';
import { app, WORDS as APP } from './app.mjs';
import { game, SAY } from './game.mjs';
import { artwork, svgArt, seedOf } from './art.mjs';
import { check } from './check.mjs';
import { clean, RAW } from './text.mjs';

export const KINDS = ['site', 'app', 'dashboard', 'doc', 'readme', 'game', 'art'];
const FILE = { site: 'index.html', app: 'app.html', dashboard: 'dashboard.html', doc: 'document.html', readme: 'README.md', game: 'game.html', art: 'artwork.js' };
export const ALIAS = { website: 'site', landing: 'site', 'landing-page': 'site', page: 'site', web: 'site', dash: 'dashboard', data: 'dashboard', document: 'doc', report: 'doc', proposal: 'doc', pdf: 'doc', 'readme.md': 'readme', tracker: 'app', crm: 'app', tool: 'app', effect: 'art', effects: 'art', artwork: 'art', background: 'art', play: 'game' };

export const SLOTS = {
  site: `Site content. Only hero is required; leave out anything you have no real facts for.
{"hero":{"title":"what it is or does, 3-9 words","text":"1-2 sentences","cta":"button label","cta2":"optional","image":{"src":"photo.jpg","alt":"what it shows"}},  image only if there is one: an svg, png, jpg or webp file in the project folder
"product":{"title":"","note":"","rows":[{"name":"","text":"","status":"","value":""}]},  a small screen of the product, 3-5 rows, for software
"facts":[{"value":"","label":""}],  true numbers only
"features":{"title":"","items":[{"title":"2-5 words","text":"1-2 sentences","image":"as in hero"}]},  3-6
"steps":{"title":"","items":[{"title":"","text":""}]},  only for a real sequence
"list":{"title":"Menu, services, line-up...","text":"","items":[{"name":"","text":"only if it adds something","price":""}]},
"plans":{"title":"","items":[{"name":"","price":"","per":"","text":"","points":[""],"cta":"","best":true}]},
"quote":{"text":"","by":""},  a real quote only
"faq":[{"q":"","a":""}],
"visit":{"address":"","hours":[["Mon-Fri","9-5"]],"phone":"","email":""},
"close":{"title":"","text":"","cta":""},"footer":"","lang":"if not English",
"backdrop":"storm|stars|embers|waves"}  optional: live full-screen art behind the first screen and the close, when one suits the subject
A fact may add "tally":true to also draw a whole number up to 1000 as that many marks.
A button can be {"label":"","url":""}.`,
  dashboard: `Dashboard content. If the numbers are in a CSV, send only this and every sum is done for you:
{"csv":"sales.csv","date":"date column","value":"number column","group":"category column","unit":"$","label":"revenue","good":"up or down"}
It also takes title, note and text. rows cannot be filtered: every dated row is added up.
Otherwise:
{"title":"the finding, as a sentence","note":"period covered",
"kpis":[{"label":"","value":"$48.2k","change":"+6.1% on May","good":"up or down"}],  2-5
"series":{"title":"","unit":"$","labels":["Jan"],"lines":[{"name":"","values":[1]}]},
"breakdown":{"title":"","unit":"$","items":[{"name":"","value":1}]},
"table":{"title":"","columns":[""],"rows":[[""]]},"source":"","lang":"if not English"}`,
  app: `A working app for keeping records: add, edit, search, filter, undo. Saved in the browser.
{"title":"what the list is","item":"one record, such as repair","unit":"$","lang":"if not English",
"fields":[{"name":"","type":"text|long|status|date|money|number|email|phone|check","options":["for status"]}],  4-8, the main name first
"rows":[["values in field order, dates as 2026-05-31"]]}  4-8 starting records`,
  doc: `Document content: report, proposal, guide or brief. Prints cleanly.
{"title":"","subtitle":"","author":"","date":"",
"summary":"the conclusion and what the reader should do, 2-3 sentences",
"points":[{"value":"","label":""}],  up to 4 key figures
"sections":[{"title":"","text":"blank line between paragraphs; lines starting with - make a list",
 "chart":{"title":"","unit":"","items":[{"name":"","value":1}]},"table":{"columns":[""],"rows":[[""]]},"note":"","code":"shown exactly as written"}],
"next":[{"what":"","who":"","when":""}],"footer":"","lang":"if not English"}`,
  game: `A stacking game with real physics, built from the brand's own words.
{"title":"","text":"one line on how to play","words":["8-20 short names from this brand"],"lang":"if not English"}`,
  art: `Nothing to send. Call make with kind "art" and content {}. It writes artwork.js for any existing page:
<script src="artwork.js"></script>
<brand-art style="height:480px"></brand-art>`,
  readme: `README content. Leave out anything that is not true of the project.
{"name":"only if the project is not called the same as the brand","tagline":"what it does, under 12 words","intro":"2-3 sentences: who it is for and why",
"install":"npm i thing","requires":"Node 22 or newer","usage":{"text":"","lang":"js","code":""},
"features":[{"title":"","text":""}],"commands":[["cmd","what it does"]],"options":[["name","default","what it does"]],
"sections":[{"title":"","text":"markdown"}],"contributing":"","license":"MIT","lang":"if not English"}`,
};

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), yes = (v) => v === true || v === 1 || /^\s*(?:true|yes|1)\s*$/i.test(typeof v === 'string' ? v : '');
// Content may arrive as text: fenced, or with a comma too many.
function obj(v, name = 'content') {
  if (typeof v !== 'string') return v; const s = v.trim().replace(/^```(?:json)?\s*|\s*```$/g, '').replace(/^\uFEFF/, ''); if (!s) return undefined;
  try { return JSON.parse(s); } catch { try { return JSON.parse(s.replace(/,(\s*[}\]])/g, '$1')); } catch (e) { const at = +(/position (\d+)/.exec(e.message) || [])[1]; throw new Error(`${name} is not valid JSON${at >= 0 && at < s.length ? ` near "${s.slice(Math.max(0, at - 15), at + 15).replace(/\s+/g, ' ')}"` : ': it stops before the end'}. Send an object as slots shows.`); } }
}

// Applies {"path": value}. Paths may skip "items"; a number past the end adds to the list; null removes.
// Removals are collected first and applied last, from the end, so every path means the list as it was.
function edit(root, set) {
  const gone = new Map(), missing = [];
  for (const [p, v] of Object.entries(set)) {
    const k = p.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean); if (!k.length || k.some((x) => ['__proto__', 'constructor', 'prototype'].includes(x))) { missing.push(p); continue; }
    let c = root, ok = true; const into = (x) => { if (/^\d+$/.test(x) && isObj(c) && Array.isArray(c.items || c.rows) && !(x in c)) c = c.items || c.rows; };
    for (let i = 0; i < k.length - 1 && ok; i++) {
      let x = k[i]; into(x); if (Array.isArray(c)) { if (x === 'items' || x === 'rows') continue; if (!/^\d+$/.test(x)) throw new Error(`set: "${p}" needs a number after "${k.slice(0, i).join('.') || 'the list'}", such as ${[...k.slice(0, i), 0, ...k.slice(i)].join('.')}. Nothing was written.`); if (+x >= c.length) { if (v === null) { ok = false; break; } x = c.length; } }
      const old = c[x]; if (typeof old !== 'object' || old === null) {
        if (v === null) { ok = false; break; } const full = old !== undefined && old !== null && old !== '';
        if (full && ['label', 'url'].includes(k[i + 1])) c[x] = { label: String(old) }; else if (full) throw new Error(`set: "${k.slice(0, i + 1).join('.')}" holds words, so "${p}" cannot be set. Set "${k.slice(0, i + 1).join('.')}" itself. Nothing was written.`); else c[x] = /^\d+$/.test(k[i + 1]) ? [] : {};
      }
      c = c[x];
    }
    if (!ok) { missing.push(p); continue; }
    const last = k.at(-1); into(last);
    if (Array.isArray(c)) {
      if (!/^\d+$/.test(last)) { if (last === 'items' || last === 'rows') { if (Array.isArray(v)) c.splice(0, c.length, ...v); else missing.push(p); continue; } throw new Error(`set: "${p}" needs a number, because "${k.slice(0, -1).join('.')}" is a list. Nothing was written.`); }
      if (v !== null) c[Math.min(+last, c.length)] = v; else if (+last >= c.length) missing.push(p); else if (k.at(-2) === 'values') c[+last] = null; else if (/^\d+$/.test(k.at(-2)) && k.at(-3) === 'rows') c[+last] = ''; else gone.set(c, (gone.get(c) || new Set()).add(+last));
    } else if (v !== null) c[last] = v; else if (Object.hasOwn(c, last)) delete c[last]; else missing.push(p);
  }
  for (const [c, at] of gone) for (const i of [...at].sort((a, b) => b - a)) c.splice(i, 1);
  return missing;
}

const store = (dir, f) => path.join(dir, '.goldbeater', f);

// Look at every target first, so a refusal means nothing at all was written.
function guard(dir, name, body, made) {
  const old = load(path.join(dir, name), name); if (!old || old.equals(Buffer.from(body)) || made.value?.[name] === sha(old)) return;
  throw new Error(`${name} already exists and ${made.bad ? 'the record of what Goldbeater made (.goldbeater/made.json) is damaged, so it may be someone else\'s' : made.value?.[name] ? 'was edited by hand since' : 'was not made by Goldbeater'}. Nothing was written. Ask the user, then send overwrite:true to replace it (the old one is kept in .goldbeater/backup), or use another dir.`);
}

const strings = (v, p = '') => (typeof v === 'string' ? [[p, v]] : Array.isArray(v) ? v.flatMap((x, i) => strings(x, `${p}.${i}`)) : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => !RAW.has(k)).flatMap(([k, x]) => strings(x, p ? `${p}.${k}` : k)) : []);
function notes(kind, c, allow, first, lang) {
  const out = first.slice(0, 6);
  for (const [p, s] of strings(c)) for (const f of check(s, 'copy', { allow, lang }).found.filter((x) => x.sev)) out.push(`${p}: "${f.near.slice(0, 40)}" ${f.say}`);
  if (kind === 'site') {
    const h = c.hero || {}; if (String(h.title ?? '').split(/\s+/).length > 12 || span(h.title) > 90) out.push('hero.title: over 12 words. Shorten it.');
    if (span(h.text) > 260) out.push('hero.text: keep it to two sentences.');
    if (/^(get started|learn more|submit|click here|explore|sign up now)$/i.test(typeof h.cta === 'string' ? h.cta : h.cta?.label || '')) out.push('hero.cta: name what happens, such as "Book a table".');
    if (!c.features && !c.list && !c.product) out.push('Thin page: add features or a list.');
  }
  return [...new Set(out)].slice(0, 9);
}

const csvPath = (dir, p) => path.resolve(dir, /^~(?=$|[/\\])/.test(p) ? place(p, 'csv') : p);
function csvText(dir, p) {
  const name = p.length > 80 ? p.slice(0, 77) + '...' : p; if (p.includes('\0') || p.includes('\n')) throw new Error('csv must be the name of a file, such as sales.csv.'); if (/\.(?:xlsx?|numbers|ods)$/i.test(p)) throw new Error(`${name} is a spreadsheet, not a CSV. Save it as CSV first and send that name.`);
  const raw = load(csvPath(dir, p), name, 1e8); if (!raw) throw new Error(`Cannot find ${name} in ${dir}.`); return decode(raw, name);
}
// The user's own pictures: found and measured, or named with the reason they are not on the page, which then keeps its artwork.
function pictures(dir, kind, b, l, c) {
  const pics = new Map(), bad = [], said = [], unseen = [], alt = []; if (['readme', 'game', 'art'].includes(kind)) return { pics, said, unseen, alt };
  const find = (src, left) => { try { if (!pics.has(src)) pics.set(src, picture(dir, src)); return true; } catch (e) { left(plainly(e)); } };
  if (b.logo) find(b.logo, (e) => said.push(`The logo was left out: ${e}.`)); if (kind !== 'site') return { pics, said, unseen, alt };
  const L = [['hero.image', c.hero], ...(Array.isArray(c.features) ? c.features : c.features?.items || []).map((f, i) => [`features.${i}.image`, f])].filter(([p, x]) => x?.image?.src && find(x.image.src, (e) => bad.push(`${p} (${e})`))), on = new Set([c.hero, ...framed(l, c, pics)]);
  for (const [p, x] of L) if (!on.has(x)) unseen.push(p); else if (!x.image.alt) alt.push(p);
  if (bad.length) said.push(`Pictures left out: ${bad.slice(0, 6).join(', ')}${bad.length > 6 ? ` and ${bad.length - 6} more` : ''}.`);
  return { pics, said, unseen, alt };
}
// Where the file really is, so a link that leaves the project is said too.
const outside = (dir, p) => { const r = path.relative(fs.realpathSync(dir), fs.realpathSync(csvPath(dir, p))); return r.split(path.sep)[0] === '..' || path.isAbsolute(r); };

// The buttons nobody has given an address.
const noUrl = (c) => [...new Set([c.hero?.cta, c.hero?.cta2, ...(c.plans?.items || []).map((p) => p.cta), c.close?.cta].filter(Boolean).filter((b) => !b.url).map((b) => (typeof b === 'string' ? b : b.label)))].filter(Boolean);
const titleOf = (kind, c) => text(kind === 'site' ? c.hero?.title : kind === 'readme' ? c.name || c.tagline : c.title || c.csv);

const claims = (c, allow, lang) => [...strings(c).flatMap(([p, s]) => check(s, 'copy', { allow, lang }).found.filter((x) => !x.sev).map((f) => `${p}: "${s.slice(0, 60)}"`)), ...(c.quote?.text ? [`quote: a real person must have said this`] : [])].slice(0, 5);

const OWN = { app: APP, doc: DOC, dashboard: DASHBOARD, readme: README, site: SITE, game: SAY };
// The language of a page: what the content says, then the brand, then what its letters show beyond doubt. Notes say what was decided.
function language(c, brand) {
  const said = text(c.lang).trim(), asked = langOf(said), words = strings(c).map((x) => x[1]).join(' '), seen = asked ? '' : spot(words), notes = said && !asked ? [`lang: "${said.slice(0, 40)}" is not a language I know, so it was left out. Send a code such as fr, pt-BR or zh-Hant.`] : [];
  if (asked) return [asked, notes]; if (brand && (!seen || scriptOf(seen) === scriptOf(brand))) return [brand, notes];
  if (seen.startsWith('und')) return [seen, [...notes, `lang: these words are in ${new Intl.DisplayNames(['en'], { type: 'script' }).of(scriptOf(seen))} letters, which several languages use. Send lang, such as ${{ Cyrl: 'uk, ru or bg', Arab: 'ar, fa or ckb', Deva: 'hi, mr or ne' }[scriptOf(seen)]}.`]];
  if (seen) return [seen, [...notes, `lang: set to ${seen} (${nameOf(seen)}) from the letters used. Send lang if that is wrong.`]];
  return ['', foreign(words) && !notes.length ? ['lang: these words do not look English. Send lang, such as fr, so the page is marked correctly and its own labels match.'] : notes];
}
export const madeHere = (dir) => KINDS.filter((k) => fs.existsSync(store(dir, k + '.json')));

export function brand(args) {
  const dir = folder(args.dir), { brand: b, guessed, spotted, said } = saveBrand(dir, args), done = [], kept = said;
  for (const k of madeHere(dir)) try { const r = make({ dir, kind: k, overwrite: args.overwrite }); done.push(FILE[k]); kept.push(...r.kept, ...(r.unused.length ? [`The ${b.look} look has no place for ${r.unused.join(', ')}.`] : [])); } catch (e) { kept.push(`${FILE[k]} keeps its old look: ${plainly(e)}`); }
  return { brand: b, remade: done, kept: [...new Set(kept)], guessed, spotted };
}

export function make(args) {
  const dir = folder(args.dir); let kind = text(args.kind).toLowerCase().trim(); if (Object.hasOwn(ALIAS, kind)) kind = ALIAS[kind];
  if (kind === 'all') {
    if ([args.content, args.set].some((x) => x !== undefined && x !== null && x !== '' && !(isObj(x) && !Object.keys(x).length))) throw new Error('kind "all" only remakes what is already here and takes no content. Call make once for each kind.');
    const r = [], left = []; for (const k of madeHere(dir)) try { r.push(make({ ...args, kind: k, content: undefined, set: undefined })); } catch (e) { left.push(`${k}: ${plainly(e)}`); }
    if (!r.length) throw new Error(left.join('\n') || 'Nothing made here yet.'); const all = (k) => [...new Set(r.flatMap((x) => x[k]))];
    return { files: all('files'), notes: [...left, ...all('notes')], unused: all('unused'), links: all('links'), kept: all('kept'), alt: all('alt'), confirm: all('confirm'), score: Math.min(...r.map((x) => x.score)), brand: r[0].brand };
  }
  if (!KINDS.includes(kind)) throw new Error(`kind must be ${KINDS.join(', ')} or all.`);
  // Small models often put content fields beside "kind" instead of inside "content".
  let c = obj(args.content); if (!c && !args.set) { const rest = Object.fromEntries(Object.entries(args).filter(([k, v]) => v !== undefined && !['kind', 'dir', 'brand', 'overwrite', 'content', 'set'].includes(k))); if (Object.keys(rest).length) c = rest; }
  if (c && c.content && Object.keys(c).length === 1) c = obj(c.content);
  if (isObj(c) && c[kind] && typeof c[kind] === 'object' && !c.hero) { const { [kind]: own, ...o } = c; c = isObj(own) ? { ...o, ...own } : own; }
  if (kind === 'art') c = c || {};
  const saved = note(dir, kind + '.json'), fresh = !!c; let was = null; try { was = saved.value && shape(kind, saved.value).content; } catch {}
  if (!c) { if (saved.bad || (saved.value && !was)) throw new Error(`.goldbeater/${kind}.json is damaged, so there is nothing to work from. Send the whole content again.`); if (!was) throw new Error(`No content yet. Call slots with kind "${kind}" to see what to send.`); c = was; }
  let s = shape(kind, c), missing = []; const told = fresh ? [] : s.unused; // said once, when the words arrive
  if (args.set) { const e = obj(args.set, 'set'); if (!isObj(e)) throw new Error('set must be an object of path and value, such as {"hero.title":"New"}.'); c = structuredClone(s.content); missing = edit(c, e); const t = shape(kind, c); s = { ...t, notes: [...new Set([...s.notes, ...t.notes])] }; }
  const [lang, said] = language(s.content, readBrand(dir, true)?.lang); s.notes.unshift(...said);
  c = clean(s.content, '', kind === 'readme', lang);
  if (kind === 'site' && !c.hero) throw new Error('site needs content.hero with a title.');
  if (kind === 'doc' && !c.title) throw new Error('doc needs a title.');
  let b = readBrand(dir), plan = null; const want = typeof args.brand === 'string' && !/^\s*\{/.test(args.brand) ? { name: args.brand } : obj(args.brand, 'brand');
  if (b?.blank) b = null; if (isObj(want) || !b) { plan = planBrand(dir, { name: (kind !== 'readme' && c.name) || c.brand || undefined, what: c.hero?.title, lang: lang && !lang.startsWith('und') ? lang : undefined, ...(isObj(want) ? want : {}), overwrite: yes(args.overwrite) }); b = plan.brand; }
  // A brand with a design of its own has its website composed; its other files take the nearest look in the design's lead colour.
  const mine = b.design ? lookOf(b) : null, l = tongue(mine ? (kind === 'site' ? mine : resolve({ ...b, color: b.color || mine.field })) : resolve(b), lang), made = note(dir, 'made.json'), todo = [], out = (n, t) => todo.push([n, t]), P = pictures(dir, kind, b, l, c);
  let html, caveat = '';
  if (kind === 'readme') { const r = readme(l, b, c); html = r.md; out(FILE.readme, r.md); out('assets/banner-light.svg', r.light); out('assets/banner-dark.svg', r.dark); }
  else if (kind === 'art') { const n = seedOf(b.name + (b.art || '')); html = ''; out(FILE.art, artwork(l, +((n % 90) / 9 + 1).toFixed(2))); out('artwork.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${svgArt(l.art, l.artC, n, 0, 0, 1600, 900)}</svg>\n`); }
  else { const full = kind === 'dashboard' && c.csv ? fromCsv(c, csvText(dir, c.csv), l) : c; if (kind === 'dashboard' && !['title', 'kpis', 'series', 'breakdown', 'table'].some((k) => full[k])) throw new Error('dashboard needs csv, or a title with kpis or a series.'); caveat = full.caveat || ''; const R = kind === 'site' && mine ? composed(b, c, P.pics, lang) : null; if (R && R.design.moves !== b.moves && !b.foreign) { b = { ...b, moves: R.design.moves }; plan = { ...plan, files: [...(plan?.files || []).filter((f) => f[0] !== 'DESIGN.md'), ['DESIGN.md', designMd(b, mine), true]] }; }
    html = R ? R.html : kind === 'site' ? site(l, b, c, P.pics) : kind === 'app' ? app(l, b, c, P.pics) : kind === 'doc' ? doc(l, b, c, P.pics) : kind === 'game' ? game(l, b, c) : dashboard(l, b, { title: b.name, ...full, words: c.words }, P.pics); out(FILE[kind], html); }
  const files = todo.map(([n]) => n); refuse(dir, files);
  if (!yes(args.overwrite)) for (const [n, t] of todo) guard(dir, n, t, made);
  // New content under another title is another piece of work, so the last one is kept rather than lost.
  const other = fresh && !args.set && was && titleOf(kind, was) && titleOf(kind, was) !== titleOf(kind, c), record = JSON.stringify(c, null, 1);
  const kept = commit(dir, [...(plan?.files || []), ...todo.map(([n, t]) => [n, t, other || ((old) => made.value?.[n] !== sha(old))]), [`.goldbeater/${kind}.json`, record, other || saved.bad], ['.goldbeater/made.json', JSON.stringify({ ...made.value, ...Object.fromEntries(todo.map(([n, t]) => [n, sha(t)])) }), made.bad]]);
  const r = kind === 'art' ? { score: 100, found: [] } : check(html, kind === 'readme' ? 'md' : 'html', { allow: b.allow, lang }), confirm = kind === 'art' ? [] : claims(c, b.allow, lang);
  if (c.csv && outside(dir, c.csv)) confirm.unshift(`csv: the numbers come from ${c.csv}, which is outside this project`);
  if (caveat && c.csv) confirm.unshift(`csv: ${caveat}`);
  const put = kind === 'game' ? 'ui' : 'words', own = OWN[kind] && voice(kind, OWN[kind], l, c[put]).miss.filter((k) => kind !== 'dashboard' || !FROM_CSV.has(k) || c.csv);
  if (own?.length) s.notes.unshift(`${put}: there is no ${nameOf(lang)} yet for the words the page says itself, so ${own.length} of them are in English. Translate these and send them with set as "${put}": ${JSON.stringify(Object.fromEntries(own.map((k) => [k, OWN[kind][k]])))}`);
  if (missing.length) s.notes.unshift(`set: nothing at ${missing.slice(0, 5).join(', ')}, so nothing was removed there.`);
  const lost = args.set && !/image/.test(JSON.stringify(args.set)) ? [] : P.unseen; // a change of words does not bring it up again
  return { files, notes: notes(kind, c, b.allow, s.notes, lang), unused: [...s.unused.filter((x) => !told.includes(x)), ...lost], alt: P.alt, links: kind === 'site' ? noUrl(c) : [], kept: [...(plan?.said || []), ...P.said, ...(other ? [`The last ${kind} was "${titleOf(kind, was).slice(0, 60)}". It is kept as ${kept.filter((x) => !/DESIGN|tokens|made\.json/.test(x)).join(' and ')}.`] : [])], confirm, score: r.score, found: r.found, brand: b, guessed: !!plan?.guessed };
}

export { LOOKS };
