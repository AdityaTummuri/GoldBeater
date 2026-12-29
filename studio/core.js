// What the studio knows, without the page: read an answer, keep it in shape, build the six files, list what can be edited.
// No document here, so test/studio.test.mjs can load it in Node.
import { LOOKS, resolve, pickLook } from './lib/looks.js';
import { hex } from './lib/color.js';
import { shape } from './lib/shape.js';
import { clean } from './lib/text.js';
import { site } from './lib/site.js';
import { dashboard, fromCsv, parseCsv } from './lib/dashboard.js';
import { readme } from './lib/readme.js';
import { doc } from './lib/doc.js';
import { app } from './lib/app.js';
import { game } from './lib/game.js';
import { seedOf } from './lib/art.js';
import { designMd, tokens } from './lib/design.js';
import { esc, safeUrl } from './lib/page.js';
import { DATA, csv } from './lib/samples.js';

export const OUT = { site: ['Website', 'index.html'], dashboard: ['Dashboard', 'dashboard.html'], readme: ['README', 'README.md'], app: ['App', 'app.html'], doc: ['Document', 'document.html'], game: ['Game', 'game.html'] };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), str = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, n) : ''), cap = (s) => s.replace(/^./u, (c) => c.toUpperCase());
export const isLook = (k) => typeof k === 'string' && Object.hasOwn(LOOKS, k);

// ---- the question ----
export const PROMPT = (idea) => `You write the words for a new brand. A tool handles all design. Idea from the user: <idea>${idea.replace(/[<>]/g, ' ')}</idea>

Reply with one JSON object and nothing else, keys in this order:
{"name":"short brand name, use theirs if given","what":"what it is, 4-8 plain words","look":"${Object.entries(LOOKS).map(([k, l]) => `${k} (${l.say})`).join(' | ')}: give only the one-word key that suits the subject best","lang":"code of the language you write in, such as en","headline":"site headline, 3-8 words, concrete, about this subject only","text":"1-2 sentences","cta":"button that names the action","cta2":"second button",
"product":null or, for software only, {"title":"","note":"","rows":[{"name":"","text":"","status":"","value":""}]} with 4 rows,
"features":{"title":"section title, 1-3 words preferred","items":[{"title":"2-5 words","text":"1-2 sentences"}]} with 4 items,
"steps":null or {"title":"","items":[{"title":"","text":""}]} with 3 items, only if order matters,
"list":{"title":"menu, services, prices or line-up","text":"","items":[{"name":"","text":"","price":""}]} with 3-5 items,
"faq":[{"q":"","a":""}] with 3 items,
"close":"closing line, 2-6 words",
"readme":{"tagline":"under 9 words","intro":"2 sentences","install":"a command, or empty if it is not software","usage":"a short command example, or empty","features":[{"title":"","text":""}]} with 3 features,
"app":{"title":"list the owner keeps every day","item":"one record, one word","fields":[{"name":"","type":"text|long|status|date|money|number|email|phone","options":["3-4 for status"]}] with 5 fields, main name first, then one short text, one status, one money or date, one long,"rows":[["values in field order, dates like 2026-05-31"]] with 4 made-up example rows},
"doc":{"title":"a useful guide this business would hand out, 3-7 words","subtitle":"","summary":"2 sentences: what to know and do","sections":[{"title":"","text":"2-4 sentences; lines starting with - make a list"}] with 3 sections},
"words":["8 short names from this world, 1-3 words each"],
"data":{"label":"the number this business watches most, 1-2 lowercase words","unit":"$ or empty","group":"one lowercase word","names":["4 real categories for it"],"level":1}}

Write like a good shop sign: plain verbs, exact details, sentence case, a little dry. No buzzwords, no emoji, no exclamation marks, no em dashes, no "not just X but Y", no groups of three one-word sentences. This is a draft, so do not invent customers, quotes, awards, statistics, addresses or phone numbers. Prices are fine as examples. Write in the language of the idea.`;

// ---- the answer ----
// Copies the object that starts at t[a] and repairs what models get wrong on the way: line breaks and quotes inside
// strings, commas too many, and an ending that never came. A cut answer goes back to the last whole value.
export function mend(t, a) {
  const run = /[^"\\\x00-\x1f]+/y, open = []; let out = '', gap = '', q = false, safe = null;
  const mark = () => (safe = [out.length, open.join('')]); // gap: a comma waits here until something follows it
  for (let i = a; i < t.length; i++) {
    const c = t[i];
    if (q) {
      run.lastIndex = i; const m = run.exec(t); if (m) { out += m[0]; i += m[0].length - 1; continue; }
      if (c === '\\') { const n = t[++i]; if (n === undefined) break; out += /["\\/bfnrt]/.test(n) || (n === 'u' && /^[\da-f]{4}/i.test(t.slice(i + 1, i + 5))) ? c + n : '\\\\' + (n < ' ' ? ' ' : n); } else if (c === '"') { let k = i + 1; while (k < t.length && t[k] <= ' ') k++; if (k >= t.length || ',:}]'.includes(t[k])) { q = false; out += c; if (open.at(-1) === ']') mark(); } else out += '\\"'; } else out += c === '\n' ? '\\n' : c === '\t' ? '\\t' : '';
    } else if (c === '}' || c === ']') { gap = ''; out += open.pop(); if (!open.length) return { json: out, cut: false }; mark(); } else if (c === ',') { mark(); gap = c; } else if (c > ' ') { out += gap + c; gap = ''; if (c === '"') q = true; else if (c === '{' || c === '[') open.push(c === '{' ? '}' : ']'); }
  }
  return { json: safe ? out.slice(0, safe[0]) + [...safe[1]].reverse().join('') : '', cut: true };
}
export function read(t) {
  t = String(t ?? '');
  for (let a = t.indexOf('{'), n = 0; a >= 0 && n < 12; a = t.indexOf('{', a + 1), n++) {
    const r = mend(t, a); try { const j = JSON.parse(r.json); if (isObj(j) && ['name', 'headline', 'site', 'brand', 'hero'].some((k) => j[k])) return { j, cut: r.cut }; } catch {}
  }
  throw Object.assign(new Error('no brand in the answer'), { code: 'invalid_json' });
}

const grab = (t, k) => { const m = t.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`)); if (!m) return ''; try { return String(JSON.parse(`"${m[1]}"`)); } catch { return ''; } };
const WRITES = [['site', 'headline'], ['readme', 'readme'], ['app', 'app'], ['doc', 'doc'], ['game', 'words'], ['dashboard', 'data']];
// How far a half-written answer has come: the outputs begun, last one still being written.
export const ORDER = WRITES.map(([k]) => k);
export const progress = (t) => ({ name: grab(t, 'name').slice(0, 40), look: grab(t, 'look'), headline: grab(t, 'headline').slice(0, 160), begun: WRITES.filter(([, k]) => t.includes(`"${k}":`) || new RegExp(`"${k}"\\s+:`).test(t)).map(([k]) => k) });
export const lookOf = (v, words) => Object.keys(LOOKS).find((k) => String(v).toLowerCase().includes(k)) || pickLook(words);

// Nothing an answer sends may be longer than a page can hold. Commands and code are cut later than words.
function trim(v, key, seen) {
  if (typeof v === 'string') { const most = /^(?:title|name|headline|label|tagline|what|cta2?|price|q|item)$/.test(key) ? 160 : 2400; if (v.length <= most) return v; seen.long = true; return v.slice(0, most).replace(/\s+\S*$/, '') + '…'; }
  if (Array.isArray(v)) { if (v.length > 40) seen.long = true; return v.slice(0, 40).map((x) => trim(x, key, seen)); }
  return isObj(v) ? Object.fromEntries(Object.entries(v).slice(0, 60).map(([k, x]) => [k, trim(x, k, seen)])) : v;
}
const part = (kind, v) => { try { return v === undefined || v === null ? {} : shape(kind, v).content; } catch { return {}; } };
const items = (v) => (Array.isArray(v) ? v : isObj(v) && Array.isArray(v.items) ? v.items : []), lists = (v) => (Array.isArray(v) ? (v[0]?.items ? v.flatMap(items) : v) : items(v));

export function brandOf(b) {
  b = isObj(b) ? b : {}; const what = str(b.what, 120), o = { name: str(b.name, 40) || 'Untitled', what, look: isLook(b.look) ? b.look : lookOf(b.look ?? '', what) }, c = hex(b.color), art = Math.floor(+b.art);
  if (c) o.color = c; if (art > 1 && art < 1e6) o.art = art; return o;
}
function dataOf(v) {
  v = isObj(v) ? v : {}; const names = items(v.names).map((x) => str(isObj(x) ? x.name : x, 40)).filter(Boolean).slice(0, 4), level = +v.level;
  return { label: str(v.label, 40) || 'sales', unit: str(v.unit ?? '$', 4), group: str(v.group, 30) || 'type', names: names.length > 1 ? names : ['North', 'South', 'East', 'West'], level: level >= 1e-3 && level <= 1e6 ? level : 1 };
}
// Every part in the shape the renderers promise to take, with a plain stand-in built from the site for any part that is
// not there. Saved work comes through here too, because storage can hold anything.
export function normal(s) {
  const brand = brandOf(s.brand), o = { brand, site: part('site', s.site), readme: part('readme', s.readme), app: part('app', s.app), doc: part('doc', s.doc), game: part('game', s.game), data: dataOf(s.data), made: !!s.made, edited: !!s.edited }, lang = str(s.lang, 12); if (/^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i.test(lang)) o.lang = lang;
  const h = isObj(o.site.hero) ? o.site.hero : {}; o.site = { ...o.site, hero: h.title ? h : { title: brand.what ? cap(brand.what) : brand.name, ...h } };
  const F = items(o.site.features), L = lists(o.site.list), called = [...L.map((x) => x.name), ...F.map((x) => x.title)].filter(Boolean), text = o.site.hero.text || cap(brand.what || brand.name) + '.';
  if (!items(o.app.fields).length) { const st = ['New', 'Confirmed', 'Done']; o.app = { title: 'Requests', item: 'request', fields: [{ name: 'Request' }, { name: 'For' }, { name: 'Status', type: 'status', options: st }, { name: 'Date', type: 'date' }, { name: 'Notes', type: 'long' }], rows: (called.length ? called : ['First request']).slice(0, 4).map((n, i) => [n, '', st[i % 3], '', '']) }; }
  if (!o.doc.title) o.doc = { title: cap(brand.what || brand.name), summary: text, sections: F.length ? F.map((f) => ({ ...f })) : [{ title: brand.name, text }], ...o.doc };
  if (!o.readme.tagline && !o.readme.intro) o.readme = { tagline: brand.what, intro: text, features: F.slice(0, 3).map((f) => ({ ...f })), ...o.readme };
  if (!o.game.title) o.game.title = `Stack ${brand.name}`; if (!items(o.game.words).length) o.game.words = called.length ? called : [brand.name];
  return o;
}
// An answer becomes a brand. lacks names the outputs that had to be filled in from the rest.
export function adopt(answer, idea = '') {
  const seen = {}, { j, cut } = read(answer), v = trim(j, '', seen), from = isObj(v.site) ? v.site : {}, hero = isObj(v.hero) ? v.hero : isObj(from.hero) ? from.hero : {}, b = isObj(v.brand) ? { ...v, ...v.brand } : v;
  const keep = Object.fromEntries(['product', 'facts', 'features', 'steps', 'list', 'plans', 'faq', 'visit'].map((k) => [k, v[k] ?? from[k]]).filter(([, x]) => x)), close = v.close ?? from.close, title = v.headline || hero.title, cta = v.cta || hero.cta;
  const what = str(b.what, 120) || str(idea, 120), lead = str(idea, 40).split(' ').slice(0, 3).join(' '), brand = { name: str(b.name, 40) || cap(lead) || 'Untitled', what, look: lookOf(b.look ?? '', `${idea} ${what}`) };
  const S = normal({ brand, lang: v.lang, made: true, readme: v.readme, app: v.app, doc: v.doc, data: v.data, game: { words: Array.isArray(v.words) ? v.words : isObj(v.game) ? v.game.words : [] },
    site: { hero: { title, text: v.text || hero.text, cta, cta2: v.cta2 || hero.cta2 }, ...keep, close: isObj(close) ? { cta, ...close } : { title: close, cta }, footer: 'Draft words by Claude. Check every fact before you publish.' } });
  const got = { site: title && keep.features, readme: isObj(v.readme), app: items(part('app', v.app).fields).length, doc: isObj(v.doc) && v.doc.title, game: v.words || v.game, dashboard: isObj(v.data) };
  return { S, lacks: Object.keys(got).filter((k) => !got[k]), cut, long: !!seen.long };
}

// What to tell a person when Claude does not answer. off means it will not work again in this visit.
const OFF = 'You can still use the samples, looks, colours and your own CSV, and edit every word by hand.';
const SAY = {
  cancelled: ['Stopped. Nothing was changed.'],
  not_granted: [`Claude was not allowed to write on this page. Reload the page to be asked again. ${OFF}`, 1], sampling_disabled: [`Claude is switched off for this account. ${OFF}`, 1], not_declared: [`This copy of the page was published without access to Claude. ${OFF}`, 1], capability_disabled: [`Claude cannot be used in this view. ${OFF}`, 1], capability_removed: [`Claude cannot be used in this view. ${OFF}`, 1],
  rate_limited: ['You have reached a Claude usage limit for now. Your sentence is still here, so try again later. Everything else on the page still works.'], session_expired: ['Claude has signed you out. Sign in again, then press the button.'],
  refused: ['Claude declined to write this one. Describe the idea another way and try again.'], empty_completion: ['Claude sent back nothing. Try a shorter or plainer sentence.'], prompt_too_large: ['That is too long. Say it in a sentence or two.'],
  invalid_json: ['The answer came back in a form this page cannot read, so nothing was changed. Try again.'], upstream_error: ['The connection to Claude broke before the answer was finished. Nothing was changed. Try again.'],
};
export const why = (e) => { const [say, off] = SAY[Object.hasOwn(SAY, e?.code) ? e.code : 'upstream_error']; return { say, off: !!off }; };

// One question at a time. A newer one ends the older, and nothing late from the older gets through.
export function turnstile() {
  let now = null; const stop = () => { now?.abort(); now = null; };
  return { stop, get busy() { return !!now; }, open() { stop(); const c = now = new AbortController(); return { signal: c.signal, live: () => now === c && !c.signal.aborted, end() { if (now === c) now = null; } }; } };
}

// ---- the six files ----
// What each sample brand counts, in the few words that can be edited here. As long as they are untouched, the dashboard
// adds up that brand's own spreadsheet.
export const FIGURES = Object.fromEntries(Object.entries(DATA).map(([k, { use }]) => {
  const [head, ...rows] = csv(k).trim().split('\n').map((r) => r.split(',')), g = head.indexOf(use.group), v = head.indexOf(use.value), sum = {};
  for (const r of rows) sum[r[g]] = (sum[r[g]] || 0) + +r[v];
  return [k, dataOf({ label: use.label, unit: use.unit || '', group: use.group.replace(/_/g, ' '), names: Object.keys(sum).sort((a, b) => sum[b] - sum[a]) })];
}));
const FOOT = 'Sample numbers, made up for this preview';
export function numbers(S, own) {
  const say = (c) => clean(shape('dashboard', c).content);
  if (own) return fromCsv(say({ csv: own.name, unit: own.unit || undefined, label: own.label || undefined, date: own.date || undefined, value: own.value || undefined, group: own.group || undefined }), own.text);
  const own4 = JSON.stringify(dataOf(S.data)), look = Object.keys(FIGURES).find((k) => JSON.stringify(FIGURES[k]) === own4);
  if (look) { const r = fromCsv(say(DATA[look].use), csv(look)); r.source = FOOT; delete r.caveat; return r; }
  const d = dataOf(S.data), bad = (x) => /^date$/i.test(x), label = bad(d.label) ? 'total' : d.label, group = bad(d.group) || d.group.toLowerCase() === label.toLowerCase() ? 'type' : d.group;
  const run = (names) => fromCsv(say({ csv: 'sample.csv', date: 'date', value: label, group, unit: d.unit || undefined, label }), csv(names, group, label, d.level, seedOf(S.brand.name)));
  let r; try { r = run(d.names); } catch { r = run(undefined); } r.source = FOOT; delete r.caveat; return r;
}
const RUN = {
  site: (l, b, S, c) => site(l, b, c), app: (l, b, S, c) => app(l, b, c), doc: (l, b, S, c) => doc(l, b, c.title ? c : { ...c, title: b.name }), game: (l, b, S, c) => game(l, b, c),
};
export function build(S, own, kinds = Object.keys(OUT)) {
  const b = S.brand, l = resolve(b), o = {}, lang = S.lang && { lang: S.lang };
  for (const k of kinds) {
    if (k === 'dashboard') o['dashboard.html'] = dashboard(l, b, { title: b.name, ...lang, ...numbers(S, own) });
    else if (k === 'readme') { const r = readme(l, b, clean(shape('readme', { ...S.readme, ...lang }).content, '', true)); Object.assign(o, { 'README.md': r.md, 'assets/banner-light.svg': r.light, 'assets/banner-dark.svg': r.dark }); } else o[OUT[k][1]] = RUN[k](l, b, S, clean(shape(k, { ...S[k], ...lang }).content));
  }
  return o;
}
export const brandFiles = (S) => ({ 'DESIGN.md': designMd(S.brand), 'design.tokens.json': JSON.stringify(tokens(resolve(S.brand)), null, 2) });
export const words = (S) => { const { brand, site, readme, app, doc, game, data, lang } = S; return { brand, ...(lang && { lang }), site, readme, app, doc, game, data }; };
export const command = (S, full) => { const b = S.brand; return `Use goldbeater to set up this brand here, then make a site, app, dashboard, document, README and game.\nName: ${b.name}\nWhat it is: ${b.what}\nLook: ${b.look}${b.color ? `\nColour: ${b.color}` : ''}${b.art > 1 ? `\nArtwork: ${b.art}` : ''}${full ? `\n\nUse exactly this content for each kind:\n${JSON.stringify(words(S), null, 1)}` : ''}`; };

// ---- a spreadsheet of one's own ----
export function sheet(name, bytes) {
  if (/\.(?:xlsx?|numbers|ods)$/i.test(name)) throw new Error('This is a spreadsheet file. Save it as CSV first, then choose the CSV.');
  if (bytes.byteLength > 2e7) throw new Error('This file is over 20 MB, which is too much for the preview. The plugin can read it from your disk.');
  const u = new Uint8Array(bytes), enc = u[0] === 0xff && u[1] === 0xfe ? 'utf-16le' : u[0] === 0xfe && u[1] === 0xff ? 'utf-16be' : null; let text;
  try { text = new TextDecoder(enc || 'utf-8', { fatal: true }).decode(u); } catch { text = new TextDecoder('windows-1252').decode(u); }
  if (text.includes('\0')) throw new Error('This is not a text file. Choose a CSV.');
  const rows = parseCsv(text), cols = Object.keys(rows[0] || {}).filter(Boolean); if (!rows.length || cols.length < 2) throw new Error('No table was found in this file. It needs a row of headings, a column of dates and a column of numbers.');
  return { name: str(name, 80) || 'data.csv', text, cols, unit: '', date: '', value: '', group: '', label: '' };
}

// ---- README as GitHub would show it ----
// Reads only the Markdown our own renderer writes. Every character is escaped before any tag goes in.
export function readmePage(files) {
  const kept = [], hold = (h) => `\uE000${kept.push(h) - 1}\uE001`, data = (f) => 'data:image/svg+xml,' + encodeURIComponent(files[f] || '').replace(/'/g, '%27');
  const line = (s) => {
    s = s.replace(/[\uE000\uE001]/g, '').replace(/(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (m, f, c) => hold(`<code>${esc(c.replace(/^ (.*[^ ].*) $/, '$1'))}</code>`)).replace(/\\([!-/:-@[-`{-~])/g, (m, c) => hold(esc(c)));
    s = esc(s).replace(/&amp;(#?\w+;)/g, '&$1').replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (m, t, u) => `${hold(`<a href="${esc(safeUrl(u.replace(/&amp;/g, '&')) || '#')}">`)}${t}${hold('</a>')}`).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])[*_]([^\s*_][^*_]*)[*_](?=$|[\s).,:;!?])/g, '$1<em>$2</em>');
    while (/\uE000\d+\uE001/.test(s)) s = s.replace(/\uE000(\d+)\uE001/g, (m, i) => kept[i]); return s;
  };
  const L = String(files['README.md'] || '').split('\n'), out = []; let i = 0;
  while (i < L.length) {
    const r = L[i]; let m;
    if (!r.trim()) i++;
    else if (r === '<picture>') { while (i < L.length && L[i] !== '</picture>') i++; i++; out.push(`<p><img alt="" src="${data('assets/banner-light.svg')}"></p>`); } else if ((m = /^\s*(`{3,}|~{3,})/.exec(r))) { const b = []; for (i++; i < L.length && !(L[i].trim().startsWith(m[1]) && /^[`~]+$/.test(L[i].trim())); i++) b.push(L[i]); i++; out.push(`<pre tabindex="0"><code>${esc(b.join('\n'))}</code></pre>`); } else if ((m = /^(#{1,6}) (.*)/.exec(r))) { out.push(`<h${m[1].length}>${line(m[2])}</h${m[1].length}>`); i++; } else if (/^\|/.test(r) && /^\|[\s|:-]+$/.test(L[i + 1] || '')) {
      const cells = (x) => x.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => line(c.trim().replace(/\\\|/g, '|'))), h = cells(r), b = []; for (i += 2; i < L.length && L[i].startsWith('|'); i++) b.push(cells(L[i]));
      out.push(`<div class="sc" tabindex="0"><table><thead><tr>${h.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${b.map((x) => `<tr>${x.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (/^\s*(?:[-*+]|\d+[.)]) /.test(r)) { const n = /^\s*\d/.test(r), b = []; for (; i < L.length && L[i].trim(); i++) if (/^\s*(?:[-*+]|\d+[.)]) /.test(L[i])) b.push(L[i].replace(/^\s*(?:[-*+]|\d+[.)]) /, '')); else b[b.length - 1] += ' ' + L[i].trim(); out.push(`<${n ? 'ol' : 'ul'}>${b.map((x) => `<li>${line(x)}</li>`).join('')}</${n ? 'ol' : 'ul'}>`); } else { const b = [], quote = /^>/.test(r); for (; i < L.length && L[i].trim() && !(b.length && /^(?:#{1,6} |\s*(?:`{3}|~{3}|[-*+] )|\|)/.test(L[i])); i++) b.push(L[i].replace(/^>\s?/, '')); out.push(quote ? `<blockquote><p>${line(b.join('\n'))}</p></blockquote>` : `<p>${line(b.join('\n'))}</p>`); }
  }
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>README</title><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#1f2328;font:16px/1.55 system-ui,sans-serif;overflow-wrap:break-word}main{max-width:900px;margin:auto;padding:32px 32px 64px}@media(max-width:600px){main{padding:16px 16px 40px}}
img{display:block;width:100%}h1,h2,h3{line-height:1.25;font-weight:600;margin:26px 0 14px}h1{font-size:30px}h2{font-size:23px}h1,h2{padding-bottom:8px;border-bottom:1px solid #d1d9e0}p,ul,ol,pre,.sc,blockquote{margin:0 0 16px}ul,ol{padding-inline-start:28px}li+li{margin-top:4px}a{color:#0969da}
code{font:14px/1.5 ui-monospace,Menlo,monospace;background:#eff1f3;padding:3px 6px;border-radius:6px}pre{padding:16px;background:#f6f8fa;border-radius:6px;overflow-x:auto}pre code{padding:0;background:none}.sc{overflow-x:auto}table{border-collapse:collapse}th,td{padding:7px 13px;border:1px solid #d1d9e0;text-align:start}tr:nth-child(2n) td{background:#f6f8fa}blockquote{padding:0 16px;border:0;color:#59636e}:focus-visible{outline:3px solid #0969da;outline-offset:2px}
</style></head><body><main>${out.join('\n')}</main></body></html>`;
}

// ---- editing by hand ----
const LABEL = { title: 'Title', text: 'Text', cta: 'Button', cta2: 'Second button', label: 'Label', url: 'Link', name: 'Name', price: 'Price', per: 'Per', value: 'Figure', q: 'Question', a: 'Answer', note: 'Note', status: 'Status', points: 'Points, one on each line', by: 'Who said it', address: 'Address', phone: 'Phone', email: 'Email', hero: 'Opening', product: 'Product screen', facts: 'Figures', features: 'Features', steps: 'Steps', list: 'List', plans: 'Prices', quote: 'Quote', faq: 'Questions', visit: 'Visit', close: 'Closing', footer: 'Footer', tagline: 'Tagline', intro: 'Introduction', install: 'Install command', requires: 'Needs', usage: 'Use', code: 'Code', lang: 'Language', commands: 'Commands', options: 'Settings', sections: 'Sections', license: 'Licence', contributing: 'Contributing', item: 'One record is called', fields: 'Columns', rows: 'Records', type: 'Kind of value', subtitle: 'Subtitle', author: 'Author', date: 'Date', summary: 'Summary', next: 'Next steps', what: 'What', who: 'Who', when: 'When', chart: 'Chart', table: 'Table', columns: 'Headings, one on each line', words: 'Names on the blocks, one on each line', unit: 'Unit', group: 'Split by', names: 'Parts, one on each line', hours: 'Opening hours', items: 'Items' };
const ONE = { features: 'Feature', steps: 'Step', list: 'Item', plans: 'Price', faq: 'Question', facts: 'Figure', sections: 'Section', rows: 'Record', fields: 'Column', commands: 'Command', options: 'Setting', points: 'Figure', next: 'Step', product: 'Row', hours: 'Line' };
const HIDE = new Set(['image', 'lang', 'brand', 'best', 'level', 'type']), scalar = (v) => typeof v === 'string' || typeof v === 'number', bare = (v) => Array.isArray(v) && v.every(scalar);
// A tree of what can be changed: { label, path, fields: [{ label, path, value, lines, long }], parts: [...], list }.
export function editable(root, kind) {
  const leaf = (label, path, v) => ({ label, path, value: Array.isArray(v) ? v.join('\n') : v, lines: Array.isArray(v), long: Array.isArray(v) || String(v).length > 48 || /text|intro|summary|code|^a$/.test(path.at(-1)) });
  const walk = (v, path, label, under) => {
    const n = { label, path, fields: [], parts: [] }, one = ONE[under] || 'Item';
    if (Array.isArray(v)) { n.list = one.toLowerCase(); const cols = under === 'rows' && kind === 'app' ? items(root.fields).map((f) => f.name) : null; v.forEach((x, i) => { const p = [...path, i]; if (scalar(x)) n.fields.push(leaf(`${one} ${i + 1}`, p, x)); else if (bare(x)) n.parts.push({ label: `${one} ${i + 1}`, path: p, parts: [], fields: x.map((y, k) => leaf(cols?.[k] || (under === 'commands' ? ['Command', 'What it does'] : under === 'options' ? ['Setting', 'Default', 'What it does'] : under === 'hours' ? ['Days', 'Hours'] : [])[k] || `Cell ${k + 1}`, [...p, k], y)) }); else if (isObj(x)) n.parts.push(walk(x, p, `${one} ${i + 1}`, under)); }); return n; }
    for (const [k, x] of Object.entries(v)) {
      if (HIDE.has(k) || x === null || typeof x === 'boolean') continue; const p = [...path, k], t = under === 'fields' && k === 'options' ? 'Choices, one on each line' : LABEL[k] || cap(k);
      if (scalar(x)) n.fields.push(leaf(t, p, x)); else if (bare(x) && k !== 'rows') n.fields.push(leaf(t, p, x)); else if (k === 'items' || (k === 'rows' && under === 'product')) Object.assign(n, { inner: walk(x, p, t, under) }); else n.parts.push(walk(x, p, t, k));
    }
    if (n.inner) { n.parts.push(...n.inner.parts); n.fields.push(...n.inner.fields); n.list = n.inner.list; n.at = n.inner.path; delete n.inner; }
    return n;
  };
  return walk(root, [], '', kind);
}
const safeKey = (k) => typeof k === 'number' || (typeof k === 'string' && !['__proto__', 'constructor', 'prototype'].includes(k));
const reach = (root, path) => path.reduce((o, k) => (safeKey(k) && o && Object.hasOwn(o, k) ? o[k] : undefined), root);
export function put(root, path, text) {
  const o = structuredClone(root), at = reach(o, path.slice(0, -1)), k = path.at(-1); if (!at || !safeKey(k)) return o;
  const old = at[k], n = String(text).trim(); at[k] = Array.isArray(old) ? String(text).split('\n').map((x) => x.trim()).filter(Boolean) : typeof old === 'number' && n && Number.isFinite(+n) ? +n : String(text); return o;
}
export const drop = (root, path) => { const o = structuredClone(root), at = reach(o, path.slice(0, -1)); if (Array.isArray(at)) at.splice(path.at(-1), 1); return o; };
const blank = (v) => (Array.isArray(v) ? (v.every(scalar) ? v.map(() => '') : v.slice(0, 1).map(blank)) : isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'boolean').map(([k, x]) => [k, blank(x)])) : '');
export const grow = (root, path) => { const o = structuredClone(root), at = reach(o, path); if (Array.isArray(at)) at.push(at.length ? blank(at.at(-1)) : { title: '', text: '' }); return o; };

// ---- a small zip writer, stored without compression ----
export function zip(o) {
  const enc = new TextEncoder(), T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }, parts = [], dir = []; let at = 0;
  const head = (sig, n, d, extra) => { const a = new Uint8Array(extra ? 46 : 30), v = new DataView(a.buffer), k = extra ? 2 : 0; v.setUint32(0, sig, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + k, 20, true); v.setUint16(6 + k, 0x800, true); v.setUint16(12 + k, 0x21, true); v.setUint32(14 + k, crc(d), true); v.setUint32(18 + k, d.length, true); v.setUint32(22 + k, d.length, true); v.setUint16(26 + k, n.length, true); if (extra) v.setUint32(42, at, true); return a; };
  for (const [name, t] of Object.entries(o)) { const n = enc.encode(name), d = enc.encode(t); dir.push(head(0x02014b50, n, d, true), n); parts.push(head(0x04034b50, n, d), n, d); at += 30 + n.length + d.length; }
  const size = dir.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer), c = Object.keys(o).length; v.setUint32(0, 0x06054b50, true); v.setUint16(8, c, true); v.setUint16(10, c, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e], { type: 'application/zip' });
}
