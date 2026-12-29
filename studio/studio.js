// The studio page. Every preview comes from the same renderers the plugin uses; core.js holds the logic, this file the page.
import { LOOKS, resolve } from './lib/looks.js';
import { hex } from './lib/color.js';
import { svgArt } from './lib/art.js';
import { esc } from './lib/page.js';
import { check } from './lib/check.js';
import { SAMPLES, EXTRA } from './lib/samples.js';
import { ORDER, OUT, PROMPT, adopt, brandFiles, build, command, drop, editable, grow, isLook, lookOf, normal, numbers, progress, put, readmePage, sheet, turnstile, why, words, zip } from './core.js';

const $ = (i) => document.getElementById(i), KEY = 'goldbeater.v1', KINDS = Object.keys(OUT);
const IDEAS = ['A repair shop for old film cameras', 'Guided night walks in an ancient forest', 'A payroll tool for theatre crews', 'An open source weather station'];
const DATA = { alloy: { label: 'invoiced', group: 'plan', names: ['Trade', 'Crew', 'Solo', 'One-off'] }, oxblood: { label: 'takings', group: 'service', names: ['Dinner', 'Wine by the glass', 'Counter', 'Private hire'] }, signal: { label: 'places sold', unit: '', group: 'wave', names: ['Steady', 'Fast', 'Families', 'Tandems'], level: 0.02 }, lagoon: { label: 'bookings', group: 'trip', names: ['Skerry Loop', 'Outer Isles', 'Cape to Cape', 'Day trips'] }, porcelain: { label: 'sales', group: 'piece', names: ['Dinner plate', 'Deep bowl', 'Handleless cup', 'Repairs'] }, press: { label: 'installs', unit: '', group: 'platform', names: ['macOS', 'Linux', 'Windows', 'Web'], level: 0.3 }, orchard: { label: 'takings', unit: '£', group: 'crate', names: ['Mixed boxes', 'Apples and pears', 'Plums', 'Jam and juice'], level: 0.3 }, velvet: { label: 'print sales', unit: '€', group: 'room', names: ['Room one', 'Room two', 'Room three', 'Darkroom prints'] } };

let S, files = {}, own = null, dl = null, picked = {}, past = [], stale = false;
const flow = turnstile(), store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = (t) => { $('say').textContent = t; };

function sample(look) { const s = SAMPLES[look]; return normal({ brand: { ...s.brand, look }, site: s.site, readme: s.readme || { tagline: s.brand.what, intro: s.site.hero.text, features: s.site.features?.items?.slice(0, 3) }, data: DATA[look], ...EXTRA[look] }); }

// ---- previews ----
// Each page runs in frame.html, in a sandbox with an origin of its own. All it can do is send these few messages,
// and what they hold is only ever shown as text. The old picture stays until the new one is drawn, so nothing flashes.
const talk = new Map(), kill = (f) => { talk.delete(f.contentWindow); f.remove(); };
addEventListener('message', (e) => { const on = talk.get(e.source), d = e.data; if (on && d && typeof d === 'object' && Object.hasOwn(on, d.frame)) on[d.frame](d); });
function paint(box, html, live, y = 0) {
  const old = [...box.querySelectorAll('iframe')], f = make('iframe', { className: 'new', src: 'frame.html', title: live ? `${S.brand.name}, ${OUT[open][0]}` : 'Preview' });
  f.setAttribute('sandbox', live ? 'allow-scripts allow-forms allow-downloads' : 'allow-scripts'); if (!live) { f.inert = true; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); }
  const drawn = () => { if (!f.className) return; f.className = ''; old.forEach(kill); }; box.append(f); if (!live) fit(box);
  talk.set(f.contentWindow, { ready() { f.contentWindow.postMessage({ html, y }, '*'); this.ready = () => {}; }, drawn, y: (d) => { if (live) top = +d.y || 0; }, link: (d) => { if (live) tip(`Links are off in the preview. This one goes to ${String(d.url).slice(0, 200)}`); }, esc: () => { if (live && open !== 'app' && open !== 'game') $('dlg').close(); } });
  setTimeout(drawn, 2500);
}
function fit(box) { const w = innerWidth <= 640 ? 430 : ({ 'v-site': 1440, 'v-readme': 960 })[box.id] || 1180, k = box.clientWidth / w; if (k) for (const f of box.querySelectorAll('iframe')) Object.assign(f.style, { width: w + 'px', height: box.clientHeight / k + 'px', transform: `scale(${k})` }); }
const views = KINDS.map((k) => [k, $('v-' + k)]), near = new WeakSet(), todo = new WeakMap();
const flush = (v) => { if (near.has(v) && todo.has(v)) { const h = todo.get(v); todo.delete(v); paint(v, h); } };
const watch = new IntersectionObserver((L) => { for (const { target: v, isIntersecting: on } of L) if (on) { near.add(v); flush(v); } else near.delete(v); }, { rootMargin: '500px' }), sized = new ResizeObserver((L) => L.forEach((x) => fit(x.target)));
const htmlOf = (k) => (k === 'readme' ? readmePage(files) : files[OUT[k][1]]);

function dress(l) {
  for (const u of new Set([l.display.css, l.body.css])) if (!document.querySelector(`link[href="${u}"]`)) document.head.append(make('link', { rel: 'stylesheet', href: u }));
  const st = document.documentElement.style, v = { bg: l.bg, ink: l.ink, mut: l.mut, soft: l.soft, line: l.line, field: l.field, on: l.onField, link: l.link, r: Math.min(l.radius, 12) + 'px', display: l.display.stack, body: l.body.stack, dw: l.weight, dt: l.track, dl: Math.max(l.lh, 1), ds: l.scale, panel: l.dark ? l.soft : '#ffffff', pink: l.dark ? l.ink : '#111111' };
  for (const k in v) st.setProperty('--' + k, v[k]);
  st.colorScheme = l.dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]').content = l.bg;
  for (const b of $('looks').children) b.setAttribute('aria-pressed', b.dataset.l === l.id); level();
}
const lead = (b) => b.color || (b.look === 'signal' ? resolve(b).bg : resolve(b).field);
function heading(name) { $('title').replaceChildren(...(name ? [name] : ['One sentence in,', make('br'), 'a whole brand out'])); $('title').className = (name || '').length > 16 ? 'long' : ''; level(); }
// The line keeps to two rows in every typeface, however wide its letters are.
function level() { const t = $('title'), two = !!t.querySelector('br'); t.style.removeProperty('--k'); t.style.whiteSpace = two ? 'nowrap' : ''; const k = t.clientWidth / t.scrollWidth; if (two && k < 1) t.style.setProperty('--k', (k * 0.99).toFixed(3)); }

const tok = (s) => Math.round(s.length / 4), num = (n) => n.toLocaleString('en'), usable = () => (own && !own.bad ? own : null);
function facts() {
  const w = words(S), a = tok(JSON.stringify(w)), z = tok(files['README.md'] + KINDS.filter((k) => k !== 'readme').map((k) => files[OUT[k][1]]).join(''));
  $('json').textContent = JSON.stringify(w, null, 2); $('n1').textContent = `about ${num(a)} tokens`; $('n2').textContent = `about ${num(z)} tokens`; $('b1').style.width = `${Math.min(62, a / z * 62)}%`; $('b2').style.width = '62%';
  $('cmd').textContent = command(S);
}
let checking;
function note(first = '') {
  const u = usable(), rest = [u ? `The dashboard uses ${u.name}. It is read only in this browser and is not kept when you close the page.` : 'The dashboard shows made-up numbers until you add your own.'], put = (x) => ($('note').textContent = [first, x, ...rest].filter(Boolean).join(' ')); put('');
  if (u) { const c = numbers(S, u).caveat; if (c) rest.push(c); }
  clearTimeout(checking); checking = setTimeout(() => { const c = Math.min(...KINDS.filter((k) => k !== 'readme').map((k) => check(files[OUT[k][1]], 'html').score)); put(`Goldbeater’s own check for generated-looking design gives every page ${c}${c < 100 ? ' or more' : ''} out of 100.`); }, 900);
}
function show(quiet, first) {
  const b = S.brand; files = { ...build(S, usable()), ...brandFiles(S) }; dress(resolve(b)); heading(S.made ? b.name : ''); stale = false;
  $('who').replaceChildren(make('bdi', { textContent: b.name }), ...(b.what ? [', ', make('bdi', { textContent: b.what })] : []), `. ${S.made ? 'Draft words by Claude.' : S.edited ? 'A sample with your changes.' : 'A made-up sample.'}`);
  for (const [k, v] of views) { todo.set(v, htmlOf(k)); flush(v); if (!quiet) { v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit'); } }
  $('color').value = lead(b); $('reset').hidden = !b.color; $('undo').hidden = !past.length; $('back').hidden = !(S.made || S.edited); $('csvx').hidden = !own;
  facts(); note(first); store.set(KEY, JSON.stringify(S));
}
const mark = () => { past.push(S); if (past.length > 30) past.shift(); };
const change = (s) => { mark(); S = s; show(); };

// ---- ask Claude ----
let claude = null;
function off(reason) { flow.stop(); busy(false); $('on').hidden = true; $('off').hidden = false; $('offwhy').textContent = reason; say(''); }
function busy(on) {
  const had = document.activeElement; for (const i of ['art', 'reset', 'edit', 'undo', 'zip', 'csvb', 'csvx', 'back']) $(i).disabled = on;
  $('go').hidden = $('try').hidden = on; $('stop').hidden = $('steps').hidden = !on; if (had === $('go') && on) $('stop').focus(); if (had === $('stop') && !on) $('go').focus();
  document.querySelector('.stage').classList.toggle('busy', on); if (on) step([]);
}
const step = (begun) => $('steps').replaceChildren(...ORDER.map((k) => { const at = begun.indexOf(k); return make('li', { textContent: OUT[k][0], className: at < 0 ? '' : at < begun.length - 1 ? 'on' : 'now' }); }));
const settle = () => { dress(resolve(S.brand)); heading(S.made ? S.brand.name : ''); $('color').value = lead(S.brand); };
const both = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
async function go(idea) {
  idea = idea.trim(); if (!idea) { say('Type what you are making first, in a few words.'); $('idea').focus(); return; }
  const run = flow.open(); picked = {}; let told = '', name = ''; const tell = (t) => { if (t !== told) say(told = t); }; settle(); busy(true); tell('Asking Claude. The first words can take a minute.');
  try {
    const api = await claude; if (!run.live()) return; if (!api) return off(NONE);
    const r = await api(PROMPT(idea), { cache: false, signal: run.signal, onText: ({ text }) => {
      if (!run.live()) return; const p = progress(text); if (p.name && p.name !== name) heading(name = p.name);
      if (p.look && !picked.look) { const k = lookOf(p.look, idea); if (picked.seen !== k) { picked.seen = k; dress(resolve({ name: p.name, look: k, color: picked.color })); } } step(p.begun);
      const at = p.begun.at(-1); tell(!at ? (p.name ? `The name is ${p.name}.` : 'Claude is choosing a name.') : at === 'site' ? `Writing the website: “${p.headline || '…'}”` : `Writing the ${{ readme: 'README', doc: 'document', dashboard: 'dashboard numbers' }[at] || at}.`);
    } });
    if (!run.live()) return; const a = adopt(r?.text, idea), s = a.S; if (picked.look) s.brand.look = picked.look; if (picked.color) s.brand.color = picked.color;
    mark(); S = s; own = null; try { show(); } catch { S = past.pop(); show(true); throw { code: 'invalid_json' }; } run.end(); busy(false);
    const lack = a.lacks.map((k) => OUT[k][0].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()));
    say([a.cut || r.truncated ? 'The answer stopped before the end, so this is what arrived.' : 'Done.', lack.length ? `Claude left out the ${both(lack)}, filled in here from the other words.` : '', a.long ? 'Some very long text was shortened.' : '', 'Change the look, the colour or any word, and all six follow.'].filter(Boolean).join(' '));
  } catch (e) {
    if (!run.live()) return; const w = why(e); run.end(); busy(false); settle(); if (w.off) off(w.say); else say(w.say);
  }
}

// ---- full size, and editing ----
let open = 'site', editing = false, phone = false, top = 0, tipT;
const small = matchMedia('(max-width:760px)');
function tip(t) { clearTimeout(tipT); $('tip').textContent = t; $('tip').hidden = !t; if (t) tipT = setTimeout(() => ($('tip').hidden = true), 6000); }
function page(y = 0) { top = y; paint($('df'), htmlOf(open), true, y); }
function room() {
  $('room').classList.toggle('edit', editing); $('df').classList.toggle('phone', phone); $('de').textContent = editing ? (small.matches ? 'See the page' : 'Done editing') : 'Edit words'; $('de').setAttribute('aria-expanded', editing); $('size').setAttribute('aria-pressed', phone);
  for (const t of $('tabs').children) { const on = t.dataset.o === open; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on) { t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('df').setAttribute('aria-labelledby', t.id); } }
}
function visit(k, edit = editing) { open = k; editing = edit; phone = phone && !small.matches; if (!$('dlg').open) $('dlg').showModal(); room(); tip(k === 'app' && !edit ? 'Try it: add, edit and sort. This preview forgets what you type. The file you download remembers it.' : ''); page(); if (editing) editor(); }
let later; function redraw(now) { clearTimeout(later); stale = true; later = setTimeout(() => { Object.assign(files, build(S, usable(), [open])); store.set(KEY, JSON.stringify(S)); dress(resolve(S.brand)); page(top); }, now ? 0 : 350); }

const ROOT = { site: 'site', readme: 'readme', app: 'app', doc: 'doc', game: 'game', dashboard: 'data' };
function editor(keep) {
  const at = keep ? $('ed').scrollTop : 0, shut = keep && new Set([...$('ed').querySelectorAll('details:not([open])')].map((d) => d.dataset.p)), part = ROOT[open], root = S[part]; let n = 0;
  const box = (label, value, lines, long, set) => { const i = make(long ? 'textarea' : 'input', { id: 'e' + n++, value, dir: 'auto' }); if (long) i.rows = lines ? Math.min(8, String(value).split('\n').length + 1) : Math.min(6, Math.ceil(String(value).length / 38) + 1); let fresh = true; i.onfocus = () => (fresh = true); i.oninput = () => { if (fresh) { mark(); fresh = false; undoB.hidden = false; } set(i.value); S.edited = true; redraw(); }; return make('label', { className: 'f' }, make('span', { textContent: label }), i); };
  const field = (f) => box(f.label, f.value, f.lines, f.long, (v) => { S = { ...S, [part]: put(S[part], f.path, v) }; });
  const act = (fn, focus) => { mark(); S = { ...S, [part]: fn(S[part]), edited: true }; editor(true); if (focus) focus(); redraw(true); };
  const add = (p) => p.list && make('button', { type: 'button', className: 'btn line add', textContent: `Add ${/^[aeiou]/.test(p.list) ? 'an' : 'a'} ${p.list}`, onclick: () => act((r) => grow(r, p.at || p.path), () => { const L = $('ed').querySelectorAll(`[data-l="${(p.at || p.path).join('.')}"]`), e = L[L.length - 1]?.querySelector('input,textarea'); e?.focus(); }) });
  const group = (p) => { const parent = p.path.slice(0, -1); return typeof p.path.at(-1) === 'number' ? make('fieldset', {}, make('legend', { className: 'sr', textContent: p.label }), make('div', { className: 'lg' }, make('span', { textContent: p.label }), make('button', { type: 'button', className: 'txt', textContent: 'Remove', ariaLabel: `Remove ${p.label.toLowerCase()}`, onclick: () => act((r) => drop(r, p.path), () => $('ed').querySelector(`[data-p="${p.path[0]}"] summary`)?.focus()) })), ...inside(p)) : make('fieldset', {}, make('legend', { className: 'sr', textContent: p.label }), make('div', { className: 'lg' }, make('span', { textContent: p.label })), ...inside(p)); };
  const inside = (p) => [...p.fields.map(field), ...p.parts.map((x) => { const g = group(x); if (typeof x.path.at(-1) === 'number') g.dataset.l = x.path.slice(0, -1).join('.'); return g; }), add(p)].filter(Boolean);
  const undoB = make('button', { type: 'button', className: 'txt', textContent: 'Undo', hidden: !past.length, onclick: undo }), tree = editable(root, open);
  const name = box('Brand name', S.brand.name, 0, 0, (v) => { S = { ...S, brand: { ...S.brand, name: v.slice(0, 40) } }; }), what = box('What it is', S.brand.what, 0, 0, (v) => { S = { ...S, brand: { ...S.brand, what: v.slice(0, 120) } }; });
  const kids = [make('div', { className: 'top2' }, undoB), name, what];
  if (open === 'dashboard') {
    const swap = make('div', { className: 'top2' }, make('button', { type: 'button', className: 'txt', textContent: own ? 'Choose another CSV' : 'Use my own CSV', onclick: () => $('csv').click() }), ...(own ? [make('button', { type: 'button', className: 'txt', textContent: 'Go back to sample numbers', onclick: () => { own = null; editor(); redraw(true); } })] : []));
    if (own) {
      const pick = (label, k) => { const s = make('select', {}, make('option', { value: '', textContent: k === 'group' ? 'Choose for me' : 'Find it for me' }), ...own.cols.map((c) => make('option', { value: c, textContent: c }))); s.value = own[k]; s.onchange = () => { own[k] = s.value; retry(); }; return make('label', { className: 'f' }, make('span', { textContent: label }), s); }, bad = make('p', { className: 'bad', role: 'status', textContent: own.bad || '' });
      const retry = () => { delete own.bad; try { numbers(S, own); } catch (x) { own.bad = plain(x); } bad.textContent = own.bad || ''; redraw(true); }, type = (label, k) => { const w = box(label, own[k], 0, 0, (v) => { own[k] = v.slice(0, 40); }), i = w.querySelector('input'); i.oninput = () => { own[k] = i.value.slice(0, 40); redraw(); }; return w; };
      kids.push(make('details', { open: true }, make('summary', { textContent: own.name }), swap, bad, pick('Dates', 'date'), pick('Numbers to add up', 'value'), pick('Split by', 'group'), type('Name for the number', 'label'), type('Unit, such as $', 'unit')));
    } else kids.push(make('details', { open: true }, make('summary', { textContent: 'Sample numbers' }), swap, ...tree.fields.map((f) => { if (f.path[0] === 'label') f.label = 'What is counted'; return field(f); })));
  } else {
    const loose = tree.fields.length || !tree.parts.length ? make('details', { open: true }, make('summary', { textContent: { site: 'Footer', app: 'List', doc: 'Cover', readme: 'Start', game: 'Game' }[open] }), ...tree.fields.map(field)) : null; if (loose) loose.dataset.p = '';
    const parts = tree.parts.map((p, i) => { const d = make('details', { open: shut ? !shut.has(String(p.path[0])) : i === 0 && (open === 'site' || !loose) }, make('summary', { textContent: p.label }), ...inside(p)); d.dataset.p = p.path[0]; return d; });
    if (loose && open === 'site' && !shut) loose.open = false; if (loose && shut) loose.open = !shut.has(''); kids.push(...(open === 'site' ? [...parts, loose] : [loose, ...parts]).filter(Boolean));
  }
  $('ed').replaceChildren(...kids); $('ed').scrollTop = at;
}
const plain = (x) => (/Say which|Several columns/.test(x.message) ? 'Choose which column holds the dates and which holds the numbers.' : x.message);
function undo() { if (!past.length) return; S = past.pop(); if ($('dlg').open) { editor(true); redraw(true); $('ed').querySelector('.txt:not([hidden]),input')?.focus(); } else { show(); if (!past.length) $('art').focus(); } }

// ---- controls ----
const L = Object.entries(LOOKS); document.documentElement.style.setProperty('--n', L.length); document.documentElement.style.setProperty('--s', L.length % 4 ? 3 : 4);
$('looks').innerHTML = L.map(([k, l]) => `<button type="button" data-l="${k}" aria-pressed="false" title="${esc(l.say)}"><svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svgArt(l.art, l.artC, 77, 0, 0, 300, 120)}</svg><span style="background:${l.bg};color:${l.ink}">${k}</span></button>`).join('');
$('looks').onclick = (e) => {
  const k = e.target.closest('button')?.dataset.l; if (!k) return;
  if (flow.busy) { picked.look = k; dress(resolve({ ...S.brand, look: k, color: picked.color })); return; } if (k === S.brand.look) return;
  if (S.made || S.edited) return change({ ...S, brand: { ...S.brand, look: k } }); const s = sample(k); if (S.brand.color) s.brand.color = S.brand.color; S = s; show();
};
let wait, held = null; $('color').oninput = (e) => {
  const c = hex(e.target.value); if (!c) return; if (flow.busy) { picked.color = c; dress(resolve({ ...S.brand, look: picked.look || picked.seen || S.brand.look, color: c })); return; }
  held ??= S; S = { ...S, brand: { ...S.brand, color: c } }; dress(resolve(S.brand)); clearTimeout(wait); wait = setTimeout(() => { past.push(held); held = null; show(); }, 250);
};
$('reset').onclick = () => { const { color, ...b } = S.brand; change({ ...S, brand: b }); $('color').focus(); };
$('art').onclick = () => change({ ...S, brand: { ...S.brand, art: (S.brand.art || 1) + 1 } });
$('undo').onclick = undo; $('back').onclick = () => { own = null; change(sample(S.brand.look)); $('looks').querySelector('[aria-pressed=true]').focus(); };
$('f').onsubmit = (e) => { e.preventDefault(); go($('idea').value); }; $('stop').onclick = () => { flow.stop(); busy(false); settle(); say(why({ code: 'cancelled' }).say); };
$('idea').value = store.get(KEY + '.idea') || ''; $('idea').oninput = () => store.set(KEY + '.idea', $('idea').value);
$('try').replaceChildren(...IDEAS.map((x) => make('button', { type: 'button', className: 'txt', textContent: x, onclick: () => { $('idea').value = x; go(x); } })));

$('csvb').onclick = () => $('csv').click(); $('csvx').onclick = () => { own = null; show(); $('csvb').focus(); };
$('csv').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let o; try { if (f.size > 2e7) sheet(f.name, { byteLength: f.size }); o = sheet(f.name, await f.arrayBuffer()); } catch (x) { return $('dlg').open ? tip(plain(x)) : note(`${f.name.slice(0, 80)} was not used. ${plain(x)}`); }
  try { numbers(S, o); } catch (x) { o.bad = plain(x); } own = o; if (o.bad || $('dlg').open) { visit('dashboard', true); redraw(true); } else { show(); }
};

const copy = async (b, t, fallback) => { const was = b.dataset.t ??= b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { $('cmd').textContent = fallback; getSelection().selectAllChildren($('cmd')); b.textContent = 'Selected. Press copy on your keyboard'; } clearTimeout(b.t); b.t = setTimeout(() => (b.textContent = was), 2600); };
$('copy').onclick = () => copy($('copy'), command(S), command(S)); $('copyall').onclick = () => copy($('copyall'), command(S, true), command(S, true));
$('zip').onclick = async () => {
  const filename = `${S.brand.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand'}.zip`, data = zip(files);
  try { if (dl) await dl.save({ filename, data }); else { const a = make('a', { href: URL.createObjectURL(data), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } } catch { note('The download was not saved. Press the button to try again.'); }
};

$('tabs').replaceChildren(...KINDS.map((k) => { const b = make('button', { type: 'button', id: 't-' + k, role: 'tab', textContent: OUT[k][0], onclick: () => visit(k) }); b.dataset.o = k; b.setAttribute('aria-controls', 'df'); return b; }));
$('tabs').onkeydown = (e) => { const T = [...$('tabs').children], i = T.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: T.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const t = T.at(to % T.length); t.focus(); t.click(); };
document.querySelectorAll('.open').forEach((b) => { b.setAttribute('aria-label', `${b.textContent}: ${OUT[b.dataset.o][0]}`); b.onclick = () => visit(b.dataset.o, false); });
$('edit').onclick = $('edit0').onclick = () => visit('site', true); $('de').onclick = () => { visit(open, !editing); if (editing) $('ed').querySelector('input,textarea')?.focus(); };
$('size').onclick = () => { phone = !phone; room(); }; $('dx').onclick = () => $('dlg').close(); $('ed').onsubmit = (e) => e.preventDefault();
$('dlg').onclose = () => { clearTimeout(later); tip(''); editing = false; $('df').querySelectorAll('iframe').forEach(kill); if (own?.bad) { own = null; stale = true; } if (stale) { S = normal(S); show(true); } };

// ---- start ----
const NONE = `This page is not open inside Claude, so there is nobody here to write the words. Everything else works: ${['six', 'seven', 'eight', 'nine', 'ten'][L.length - 6] || L.length} sample brands, any colour, new artwork, your own CSV, and every word is yours to edit.`;
document.fonts?.addEventListener('loadingdone', level); addEventListener('resize', level);
for (const [, v] of views) { watch.observe(v); sized.observe(v); }
try { const s = JSON.parse(store.get(KEY)); if (s?.brand?.name && s.site && isLook(s.brand.look)) S = normal(s); } catch {}
try { S ??= sample('signal'); show(true); } catch { S = sample('signal'); show(true); }
self.studioReady = true; say('');
const use = (n) => { try { return Promise.resolve(window.claude.use(n)).catch(() => null); } catch { return Promise.resolve(null); } };
if (typeof window.claude?.use === 'function') { claude = use('sample'); claude.then((s) => { if (typeof s !== 'function') { claude = null; off(NONE); } }); use('downloads').then((d) => { dl = d; $('zip').hidden = !d && self.top !== self; }); } else { off(NONE); $('zip').hidden = false; }
