// The studio page. Every preview comes from the same renderers the plugin uses.
import { LOOKS, resolve, pickLook } from './lib/looks.js';
import { hex, on, mix, contrast } from './lib/color.js';
import { site } from './lib/site.js';
import { dashboard, fromCsv } from './lib/dashboard.js';
import { readme } from './lib/readme.js';
import { doc } from './lib/doc.js';
import { app } from './lib/app.js';
import { game } from './lib/game.js';
import { svgArt, seedOf } from './lib/art.js';
import { clean } from './lib/text.js';
import { designMd, tokens } from './lib/design.js';
import { esc } from './lib/page.js';
import { check } from './lib/check.js';
import { SAMPLES, EXTRA, csv } from './lib/samples.js';

const $ = (i) => document.getElementById(i), KEY = 'goldbeater.v1';
const IDEAS = ['A repair shop for old film cameras', 'Guided night walks in an ancient forest', 'A payroll tool for theatre crews', 'An open source weather station'];
const DATA = { alloy: { label: 'invoiced', group: 'plan', names: ['Trade', 'Crew', 'Solo', 'One-off'] }, oxblood: { label: 'takings', group: 'service', names: ['Dinner', 'Wine by the glass', 'Counter', 'Private hire'] }, signal: { label: 'places sold', unit: '', group: 'wave', names: ['Steady', 'Fast', 'Families', 'Tandems'], level: 0.02 }, lagoon: { label: 'bookings', group: 'trip', names: ['Skerry Loop', 'Outer Isles', 'Cape to Cape', 'Day trips'] }, porcelain: { label: 'sales', group: 'piece', names: ['Dinner plate', 'Deep bowl', 'Handleless cup', 'Repairs'] }, press: { label: 'installs', unit: '', group: 'platform', names: ['macOS', 'Linux', 'Windows', 'Web'], level: 0.3 }, orchard: { label: 'takings', unit: '£', group: 'crate', names: ['Mixed boxes', 'Apples and pears', 'Plums', 'Jam and juice'], level: 0.3 }, velvet: { label: 'print sales', unit: '€', group: 'room', names: ['Room one', 'Room two', 'Room three', 'Darkroom prints'] } };

let S = sample('signal'), files = {}, own = null, sampleApi = null, dl = null, busy = false;

function sample(look) { const s = SAMPLES[look]; return { brand: { ...s.brand, look }, site: s.site, readme: s.readme || { tagline: s.brand.what, intro: s.site.hero.text, features: s.site.features.items.slice(0, 3) }, data: DATA[look], ...EXTRA[look], made: false }; }

// ---- render ----
function build() {
  const b = S.brand, l = resolve(b), d = S.data || {}, sc = clean(S.site);
  if (S.made) sc.footer = 'Draft words by Claude. Check every fact before you publish.';
  const unit = d.unit ?? '$', content = own ? { csv: own.name, unit: '' } : { csv: 'sample.csv', unit, label: d.label || 'sales' };
  const text = own ? own.text : csv(d.names || undefined, d.group || 'type', d.label || 'sales', +d.level || 1, seedOf(b.name));
  const data = fromCsv(content, text); if (!own) data.source = 'Sample numbers, made up for this preview';
  const r = readme(l, b, clean(S.readme, '', true));
  const x = clean({ app: S.app || EXTRA.alloy.app, doc: S.doc || { title: b.what, summary: S.site.hero.text, sections: S.site.features?.items || [] }, game: S.game || { words: [b.name] } });
  if (S.made) x.doc.footer = sc.footer;
  files = { 'index.html': site(l, b, sc), 'dashboard.html': dashboard(l, b, data), 'app.html': app(l, b, x.app), 'document.html': doc(l, b, x.doc), 'game.html': game(l, b, x.game), 'README.md': r.md, 'assets/banner-light.svg': r.light, 'assets/banner-dark.svg': r.dark, 'DESIGN.md': designMd(b), 'design.tokens.json': JSON.stringify(tokens(l), null, 2) };
  return l;
}
function frame(box, html, w) {
  box.querySelector('iframe')?.remove();
  const f = document.createElement('iframe'); f.title = 'Preview'; f.src = 'frame.html';
  if (w) { const k = box.clientWidth / w; Object.assign(f.style, { width: w + 'px', height: box.clientHeight / k + 'px', transform: `scale(${k})` }); }
  const ready = (e) => { if (e.source !== f.contentWindow || e.data?.frame !== 'ready') return; removeEventListener('message', ready); f.contentWindow.postMessage({ html }, '*'); };
  addEventListener('message', ready); box.append(f);
}
const PAGES = { site: 'index.html', dashboard: 'dashboard.html', app: 'app.html', doc: 'document.html', game: 'game.html' };
const width = (box) => (innerWidth < 640 ? 430 : box.id === 'v-site' ? 1440 : 1180);
function hit(box) { box.classList.remove('hit'); void box.offsetWidth; box.classList.add('hit'); }

function dress(l) {
  for (const u of new Set([l.display.css, l.body.css])) if (!document.querySelector(`link[href="${u}"]`)) { const k = document.createElement('link'); k.rel = 'stylesheet'; k.href = u; document.head.append(k); }
  const st = document.documentElement.style, v = { bg: l.bg, ink: l.ink, mut: l.mut, soft: l.soft, line: l.line, field: l.field, on: l.onField, link: l.link, r: Math.min(l.radius, 12) + 'px', display: l.display.stack, body: l.body.stack, dw: l.weight, dt: l.track, dl: l.lh, ds: l.scale, panel: l.dark ? l.soft : '#ffffff', pink: l.dark ? l.ink : '#111111' };
  for (const k in v) st.setProperty('--' + k, v[k]);
  st.colorScheme = l.dark ? 'dark' : 'light';
}
const svgUrl = (s) => 'data:image/svg+xml,' + encodeURIComponent(s);
function readmeView() {
  const r = clean(S.readme, '', true), b = S.brand, li = (Array.isArray(r.features) ? r.features : r.features?.items || []), code = typeof r.usage === 'string' ? r.usage : r.usage?.code;
  return `<img alt="${esc(b.name)} banner" src="${svgUrl(files['assets/banner-light.svg'])}"><h3>${esc(b.name)}</h3><p>${esc(r.intro || r.tagline)}</p>${r.install ? `<h4>Install</h4><pre>${esc(r.install)}</pre>` : ''}${code ? `<h4>Use it</h4><pre>${esc(code)}</pre>` : ''}${li.length ? `<h4>What it does</h4><ul>${li.map((f) => `<li><b>${esc(f.title)}:</b> ${esc(f.text)}</li>`).join('')}</ul>` : ''}`;
}
const tok = (s) => Math.round(s.length / 4), num = (n) => n.toLocaleString('en');
function show(quiet) {
  const l = build(); dress(l);
  $('title').textContent = S.made ? S.brand.name : 'One sentence in, a whole brand out';
  for (const k in PAGES) { const v = $('v-' + k); frame(v, files[PAGES[k]], width(v)); } $('rd').innerHTML = readmeView();
  if (!quiet) for (const v of document.querySelectorAll('.view')) hit(v);
  $('color').value = l.id === 'signal' && S.brand.color ? S.brand.color : S.brand.color || (l.id === 'signal' ? l.bg : l.field); $('reset').hidden = !S.brand.color;
  for (const b of $('looks').children) b.setAttribute('aria-pressed', b.dataset.l === l.id);
  const words = JSON.stringify({ brand: { name: S.brand.name, what: S.brand.what }, site: S.site, readme: S.readme, app: S.app, doc: S.doc, game: S.game }, null, 2), a = tok(JSON.stringify(JSON.parse(words))), z = tok(files['README.md'] + Object.values(PAGES).map((f) => files[f]).join(''));
  $('json').textContent = words; $('n1').textContent = `about ${num(a)} tokens`; $('n2').textContent = `about ${num(z)} tokens`; $('b1').style.width = `${a / z * 62}%`; $('b2').style.width = '62%';
  const c = Math.min(...Object.values(PAGES).map((f) => check(files[f], 'html').score)); $('note').textContent = `Slop check: every page scores ${c}${c < 100 ? ' or better' : ''} out of 100.${S.made ? '' : ' This is a made-up sample brand.'} ${own ? `The dashboard uses ${own.name}, read only in your browser.` : 'The dashboard uses sample numbers until you add your own.'}`;
  $('cmd').textContent = `Use goldbeater to set up this brand here, then make a site, app, dashboard, document, README and game.\nName: ${S.brand.name}\nWhat it is: ${S.brand.what}\nLook: ${S.brand.look}${S.brand.color ? `\nColour: ${S.brand.color}` : ''}${S.brand.art > 1 ? `\nArtwork: ${S.brand.art}` : ''}`;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
}

// ---- ask Claude ----
const PROMPT = (idea) => `You write the words for a new brand. A tool handles all design. Idea from the user: <idea>${idea.replace(/[<>]/g, ' ')}</idea>

Reply with one JSON object and nothing else, keys in this order:
{"name":"short brand name, use theirs if given","what":"what it is, 4-8 plain words","look":"${Object.entries(LOOKS).map(([k, l]) => `${k} (${l.say})`).join(' | ')}: give only the one-word key that suits the subject best","headline":"site headline, 3-8 words, concrete, about this subject only","text":"1-2 sentences","cta":"button that names the action","cta2":"second button",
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

const grab = (t, k) => { const m = t.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`)); if (!m) return ''; try { return JSON.parse(`"${m[1]}"`); } catch { return ''; } };
function parse(t) { const a = t.indexOf('{'), z = t.lastIndexOf('}'); if (a < 0 || z < a) throw new Error('empty'); const s = t.slice(a, z + 1); try { return JSON.parse(s); } catch { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } }
const look = (v, w) => Object.keys(LOOKS).find((k) => String(v).toLowerCase().includes(k)) || pickLook(w);

async function go(idea) {
  if (busy || !sampleApi) return; idea = idea.trim(); if (!idea) { $('idea').focus(); $('say').textContent = 'Type what you are making first.'; return; }
  busy = true; $('go').disabled = true; $('go').textContent = 'Writing'; $('say').textContent = 'Claude is choosing a name and a look.'; let seen = '';
  try {
    const r = await sampleApi(PROMPT(idea), { cache: false, onText: ({ text }) => {
      const n = grab(text, 'name'), k = grab(text, 'look'), h = grab(text, 'headline'); if (n) $('title').textContent = n;
      if (k && seen !== k) { seen = k; dress(resolve({ name: n, look: look(k, idea) })); $('say').textContent = `${n} gets the ${look(k, idea)} look. Writing the words.`; } if (h && !$('say').dataset.h) { $('say').dataset.h = 1; $('say').textContent = `“${h}”`; }
    } });
    const j = parse(r.text), b = { name: String(j.name || 'Untitled').slice(0, 40), what: String(j.what || idea).slice(0, 120), look: look(j.look, idea + ' ' + j.what) };
    const keep = Object.fromEntries(['product', 'features', 'steps', 'list', 'faq'].filter((k) => j[k]).map((k) => [k, j[k]]));
    S = { brand: b, site: { hero: { title: j.headline, text: j.text, cta: j.cta, cta2: j.cta2 }, ...keep, close: { title: j.close, cta: j.cta } }, readme: j.readme || { tagline: b.what, intro: j.text }, data: j.data || {}, app: j.app?.fields?.length ? j.app : undefined, doc: j.doc?.title ? j.doc : undefined, game: { title: `Stack ${b.name}`, words: Array.isArray(j.words) ? j.words : [] }, made: true }; own = null;
    show(); $('say').textContent = 'Done. Change the look, colour or artwork below and all six follow.';
  } catch (e) {
    dress(resolve(S.brand)); $('title').textContent = S.made ? S.brand.name : 'One sentence in, a whole brand out';
    $('say').textContent = e?.code === 'rate_limited' ? 'You have reached a usage limit for now. The samples and all the controls still work.' : e?.code === 'not_granted' ? 'Claude was not allowed to write here. The samples and all the controls still work.' : 'That draft did not come back complete. Press the button to try again.';
  }
  delete $('say').dataset.h; busy = false; $('go').disabled = false; $('go').textContent = 'Make the brand';
}

// ---- a small zip writer, stored without compression ----
function zip(o) {
  const enc = new TextEncoder(), T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }, parts = [], dir = []; let at = 0;
  const head = (sig, n, d, extra) => { const a = new Uint8Array(extra ? 46 : 30), v = new DataView(a.buffer), k = extra ? 2 : 0; v.setUint32(0, sig, true); if (extra) v.setUint16(4, 20, true); v.setUint16(4 + k, 20, true); v.setUint16(6 + k, 0x800, true); v.setUint16(12 + k, 0x21, true); v.setUint32(14 + k, crc(d), true); v.setUint32(18 + k, d.length, true); v.setUint32(22 + k, d.length, true); v.setUint16(26 + k, n.length, true); if (extra) v.setUint32(42, at, true); return a; };
  for (const [name, t] of Object.entries(o)) { const n = enc.encode(name), d = enc.encode(t); dir.push(head(0x02014b50, n, d, true), n); parts.push(head(0x04034b50, n, d), n, d); at += 30 + n.length + d.length; }
  const size = dir.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer), c = Object.keys(o).length; v.setUint32(0, 0x06054b50, true); v.setUint16(8, c, true); v.setUint16(10, c, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e], { type: 'application/zip' });
}

// ---- controls ----
$('looks').innerHTML = Object.entries(LOOKS).map(([k, l]) => `<button type="button" data-l="${k}" aria-pressed="false" title="${esc(l.say)}"><svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svgArt(l.art, l.artC, 77, 0, 0, 300, 120)}</svg><span style="background:${l.bg};color:${l.ink}">${k}</span></button>`).join('');
$('looks').onclick = (e) => { const k = e.target.closest('button')?.dataset.l; if (!k || busy) return; if (S.made) S.brand = { ...S.brand, look: k }; else { const c = S.brand.color; S = sample(k); if (c) S.brand.color = c; } show(); };
let wait; $('color').oninput = (e) => { S.brand.color = hex(e.target.value); clearTimeout(wait); dress(resolve(S.brand)); wait = setTimeout(show, 250); };
$('reset').onclick = () => { delete S.brand.color; show(); };
$('art').onclick = () => { S.brand.art = (S.brand.art || 1) + 1; show(); };
$('f').onsubmit = (e) => { e.preventDefault(); go($('idea').value); };
$('try').innerHTML = IDEAS.map((x) => `<button type="button">${esc(x)}</button>`).join(''); $('try').onclick = (e) => { if (e.target.tagName === 'BUTTON') { $('idea').value = e.target.textContent; go(e.target.textContent); } };
$('csvb').onclick = () => $('csv').click();
$('csv').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const was = own; own = { name: f.name, text: await f.text() }; try { show(); } catch (x) { own = was; $('note').textContent = `That file could not be read: ${x.message}`; } e.target.value = ''; };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('cmd').textContent); $('copy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('cmd')); $('copy').textContent = 'Selected, press copy'; } setTimeout(() => ($('copy').textContent = 'Copy'), 1800); };
$('zip').onclick = async () => { try { await dl.save({ filename: `${S.brand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'brand'}.zip`, data: zip(files) }); } catch { $('note').textContent = 'The download was not saved. Press the button to try again.'; } };
let open = 'site', phone = false;
const page = () => { const box = $('df'); if (open === 'readme') { box.innerHTML = ''; const d = $('rd').cloneNode(true); d.id = 'rdf'; d.style.cssText = `width:min(100%,${phone ? 390 : 900}px);height:100%;overflow:auto;background:#fff;color:#1f2328;font:16px/1.55 system-ui,sans-serif`; const im = d.querySelector('img'); if (im) im.style.width = '100%'; box.append(d); } else { box.innerHTML = ''; frame(box, files[PAGES[open]]); const f = box.querySelector('iframe'); f.style.width = phone ? '390px' : '100%'; f.title = open; } $('dw').setAttribute('aria-pressed', !phone); $('dp').setAttribute('aria-pressed', phone); $('dt').textContent = `${S.brand.name} ${{ readme: 'README', site: 'website', doc: 'document' }[open] || open}`; };
document.querySelectorAll('.open').forEach((b) => (b.onclick = () => { open = b.dataset.o; phone = false; $('dlg').showModal(); page(); }));
$('dw').onclick = () => { phone = false; page(); }; $('dp').onclick = () => { phone = true; page(); }; $('dx').onclick = () => $('dlg').close(); $('dlg').onclose = () => ($('df').innerHTML = '');
let rw; const last = { w: innerWidth }; addEventListener('resize', () => { if (innerWidth === last.w) return; last.w = innerWidth; clearTimeout(rw); rw = setTimeout(() => show(true), 200); });

// ---- start ----
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.brand?.name && s.site?.hero && LOOKS[s.brand.look]) S = s; } catch {}
try { show(true); } catch { S = sample('signal'); show(true); }
const off = () => { $('f').hidden = $('try').hidden = true; $('say').textContent = 'Pick a look below to see a sample brand. Writing a new one needs this page open in Claude.'; };
if (window.claude?.use) {
  window.claude.use('sample').then((s) => { sampleApi = s; if (!s) off(); }, off);
  window.claude.use('downloads').then((d) => { dl = d; $('zip').hidden = !d; }, () => {});
} else off();
