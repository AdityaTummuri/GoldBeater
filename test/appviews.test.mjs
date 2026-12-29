import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { app, clock, normalFields, plan } from '../lib/app.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { tongue } from '../lib/words.mjs';
import { CONTENT } from '../lib/samples-extra.mjs';
import { contrast } from '../lib/color.mjs';

const looks = Object.keys(LOOKS), ODD = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b'], css = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1], vars = (h, n) => h.match(new RegExp(`--${n}:(#[0-9a-f]{6})`))[1];
const page = (c, look = 'alloy', color = '', lang = '') => app(tongue(resolve({ look, color }), lang), { name: 'Test' }, c), views = (c) => { const { F, R } = normalFields(c); return plan(F, R); };
const on = (n = 0) => { const d = new Date(), x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map((v) => String(v).padStart(2, '0')).join('-'); };
const S = (...options) => ({ name: 'Status', type: 'status', options }), DATE = { name: 'Due', type: 'date' };
const jobs = (rows) => ({ title: 'Jobs', item: 'job', fields: [{ name: 'Job' }, S('New', 'Started', 'Done'), { name: 'Cost', type: 'money' }, DATE], rows });

// The app's own script against a small stand-in for the browser: elements keep their listeners, and fire() calls them.
function run(html, store = {}, width = 1440) {
  const ids = {}, focused = [], el = (id, x = {}) => ({ id, on: {}, dataset: {}, style: {}, attrs: {}, innerHTML: '', textContent: '', value: '', className: '', hidden: false, classList: { toggle() {} }, contains: () => false, matches: () => false, addEventListener(t, f) { (this.on[t] ??= []).push(f); }, dispatchEvent(e) { (ids.detail.on[e.type] || []).forEach((f) => f({ type: e.type, target: this })); }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, insertAdjacentHTML() {}, focus() { focused.push(id); }, querySelector(q) { const k = /^\[data-k="(m?\d+)"\]$/.exec(q)?.[1]; return k ? (this.innerHTML.includes(`data-k="${k}"`) ? el(`${id} ${k}`) : null) : el(`${id} ${q}`); }, querySelectorAll: () => [], closest: () => el('closest'), scrollIntoView() {}, ...x });
  const heads = [...html.matchAll(/<th role="columnheader" scope="col" data-i="(\d+)" class="([^"]*)"/g)].map(([, i, className]) => el('th', { dataset: { i }, className })), has = (i) => html.includes(`id="${i}"`) || /^[fe]\d+$/.test(i);
  const buttons = [...html.matchAll(/data-v="(\w+)"/g)].map(([, v]) => el('v', { dataset: { v } }));
  const get = (i) => (has(i) ? (ids[i] ??= el(i, i === 'views' ? { children: buttons } : /^f\d+$/.test(i) ? { dataset: { i: i.slice(1) } } : {})) : null), document = { getElementById: get, body: el('body'), documentElement: { lang: 'en', dir: '' }, querySelector: (s) => heads.find((h) => s === `#head th[data-i="${h.dataset.i}"]`) || null, querySelectorAll: (s) => (s === '#head th' ? heads : []) };
  const win = {}; vm.runInNewContext(html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1].replace(/\n\{const FX=[\s\S]*$/, ''), { document, localStorage: { getItem: (k) => store[k] ?? null, setItem(k, v) { store[k] = v; } }, matchMedia: () => ({ matches: width <= 720 }), addEventListener(t, f) { (win[t] ??= []).push(f); }, innerWidth: width, Event: class { constructor(type) { this.type = type; } }, dispatchEvent() {}, setTimeout: () => 0, clearTimeout() {}, history: { pushState() {}, back() {} } });
  const fire = (id, type, target) => ids[id].on[type].forEach((f) => f({ type, target, preventDefault() {} }));
  return { ids, store, focused, body: document.body, buttons, fire, view: (v) => fire('views', 'click', { closest: () => ({ dataset: { v } }) }), move: (id, value) => fire('cards', 'change', { value, closest: () => ({ dataset: { id } }) }), filter: (k) => fire('side', 'click', { closest: () => ({ dataset: { k } }) }), open: (id, where = 'cards') => fire(where, 'click', { closest: (q) => (q === '[data-id]' ? { dataset: { id } } : null) }), saved: () => JSON.parse(Object.entries(store).find(([k]) => /^gb-[^-]+$/.test(k))[1]) };
}
const groups = (x) => x.ids.cards.innerHTML.split('<div class="g').slice(1).map((g) => [g.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), [...g.matchAll(/class="cn"[^>]*><span class="two">([^<]*)/g)].map((m) => m[1])]);

test('views: the data decides which there are, and which one opens', () => {
  const V = (fields, row, n = 1) => { const p = views({ fields, rows: Array.from({ length: n }, () => row) }); return [p.VIEWS.join(), p.FIRST]; };
  assert.deepEqual(V(['A', 'B'], ['a', 'b']), ['table', 'table']); assert.deepEqual(V(['A', S('x', 'y')], ['a', 'x']), ['table,board', 'board']);
  assert.deepEqual(V(['A', S('only')], ['a', 'only']), ['table,board', 'table']); assert.deepEqual(V(['A', S(...'abcdefgh')], ['a', 'a']), ['table,board', 'table']);
  assert.deepEqual(V(['A', DATE], ['a', '2026-01-02']), ['table,agenda', 'agenda']); assert.deepEqual(V(['A', DATE], ['a', '']), ['table,agenda', 'table']);
  assert.deepEqual(V(['A', S('x', 'y'), DATE], ['a', 'x', '2026-01-02']), ['table,board,agenda', 'board']); assert.deepEqual(V(['A', S('x', 'y'), DATE, 'Time'], ['a', 'x', '2026-01-02', '6.30pm']), ['table,board,agenda', 'agenda']);
  assert.deepEqual(V(['A', S('x', 'y'), DATE], ['a', 'x', '2026-01-02'], 101), ['table,board,agenda', 'table']);
  assert.deepEqual(V(['A', 'Time'], ['a', '6.30pm']), ['table', 'table'], 'a time without a day is only a column'); assert.equal(views({ fields: ['A', DATE, 'Version'], rows: [['a', '2026-01-02', '2.10']] }).TIME, -1); assert.equal(views({ fields: ['A', DATE, 'Time needed'], rows: [['a', '2026-01-02', '6h']] }).TIME, -1);
  assert.deepEqual(looks.map((k) => views(CONTENT[k].app).FIRST).sort().join(), 'agenda,' + Array(7).fill('board').join());
});
test('views: times of day as people write them', () => {
  for (const [s, m] of [['6.30pm', 1110], ['8pm', 1200], ['12am', 0], ['12:15 pm', 735], ['19:00', 1140], ['18h30', 1110], ['18h', 1080], ['18.30 Uhr', 1110], ['午後3時', 900], ['15時30分', 930], ['7:30 م', 1170], ['10:00–11:00', 600]]) assert.equal(clock(s), m, s);
  for (const s of ['', null, 'soon', '7', '2.0.1', '25:00', '10:75', '30 by 40 cm']) assert.equal(clock(s), null, String(s));
});
test('views: the switch is labelled, and is not there when the table is the only view', () => {
  const h = page(jobs([['A', 'New', 1, '2999-01-01']])); assert.match(h, /<div id="views" role="group" aria-label="View"><button type="button" data-v="table" aria-pressed="false">Table<\/button><button type="button" data-v="board" aria-pressed="true">Board<\/button><button type="button" data-v="agenda" aria-pressed="false">Agenda<\/button><\/div>/);
  const plain = page({ fields: ['Name', 'Town'], rows: [['Ann', 'Hove']] }); assert.doesNotMatch(plain, /id="views"/); const x = run(plain); assert.match(x.ids.list.innerHTML, /Ann/); assert.equal(x.ids.cards.hidden, true); assert.equal(x.ids.table.hidden, false);
  assert.match(page(jobs([['A', 'New', 1, '']]), 'alloy', '', 'de'), /data-v="board"[^>]*>Board<.*>Termine</);
});
test('views: the switch changes the view, the choice is remembered, and a bad saved choice is ignored', () => {
  const h = page(jobs([['A', 'New', 1, '2999-01-01']])), x = run(h); assert.equal(x.body.dataset.view, 'board'); assert.equal(x.ids.list.innerHTML, ''); assert.equal(x.ids.table.hidden, true);
  x.view('table'); assert.equal(x.body.dataset.view, 'table'); assert.match(x.ids.list.innerHTML, /<tr/); assert.equal(x.ids.cards.innerHTML, ''); assert.deepEqual(x.buttons.map((b) => b.attrs['aria-pressed']), [true, false, false]);
  assert.equal(run(h, x.store).body.dataset.view, 'table'); const key = Object.keys(x.store).find((k) => k.endsWith('-view')); assert.equal(run(h, { [key]: 'gone' }).body.dataset.view, 'board');
});
test('board: a column for each status in its order, with counts, and one for records without a status', () => {
  const x = run(page(jobs([['A', 'Done', 1, ''], ['B', 'New', 2, ''], ['C', '', 3, ''], ['D', 'New', 4, '']]))); assert.deepEqual(groups(x), [['New 2', ['B', 'D']], ['Started 0', []], ['Done 1', ['A']], ['None 1', ['C']]]);
  assert.match(x.ids.cards.innerHTML, /<b>\$2<\/b>/); assert.doesNotMatch(run(page(jobs([['A', 'Done', 1, '']]))).ids.cards.innerHTML, /<h2[^>]*>None/);
});
test('board: a card moves by a named menu, is saved, can be undone, and keeps the focus', () => {
  const x = run(page(jobs([['A', 'New', 1, ''], ['B', 'New', 2, '']]))); assert.match(x.ids.cards.innerHTML, /<label class="mv"><span class="sr">Status: A<\/span><select data-k="m1"><option value="New" selected>New<\/option><option value="Started">Started<\/option><option value="Done">/);
  x.move(1, 'Done'); assert.deepEqual(groups(x), [['New 1', ['B']], ['Started 0', []], ['Done 1', ['A']]]); assert.equal(x.saved().r[0].v[1], 'Done'); assert.equal(x.focused.at(-1), 'cards m1'); assert.equal(x.ids.said.innerHTML, 'A: Done'); assert.equal(x.ids.toast.hidden, false);
  x.ids.undo.onclick(); assert.deepEqual(groups(x)[0], ['New 2', ['A', 'B']]); assert.equal(x.saved().r[0].v[1], 'New'); assert.equal(x.focused.at(-1), 'cards 1');
  x.open(2); x.move(2, 'Started'); assert.equal(x.ids.f1.value, 'Started', 'the open panel follows'); assert.deepEqual(groups(x)[1], ['Started 1', ['B']]); assert.equal(x.saved().r[1].v[1], 'Started');
});
test('agenda: overdue first, then days by the clock, then what is past, then no date', () => {
  const c = { fields: ['Who', S('Asked', 'Finished'), { name: 'Due', type: 'date' }, 'Time'], rows: [['Late one', 'Asked', on(-3), '8pm'], ['Later one', 'Asked', on(-9), '8pm'], ['Past', 'Finished', on(-2), '7pm'], ['Evening', 'Asked', on(), '7.30pm'], ['Noon', 'Asked', on(), '12pm'], ['Tomorrow', 'Asked', on(1), '9am'], ['Open', 'Asked', '', '6pm'], ['Far', 'Asked', '2999-05-01', '9am']] };
  const x = run(page(c)), G = groups(x); assert.equal(x.body.dataset.view, 'agenda'); assert.deepEqual(G.map((g) => g[1]), [['Later one', 'Late one'], ['Noon', 'Evening'], ['Tomorrow'], ['Far'], ['Past'], ['Open']]);
  assert.match(G[0][0], /^Overdue 2/); assert.match(G[1][0], /^Today \w+day \w+ \d+/); assert.match(G[2][0], /^Tomorrow/); assert.match(G[3][0], /2999/); assert.match(G[4][0], /^Earlier/); assert.match(G[5][0], /^No date/); assert.match(x.ids.cards.innerHTML, /<b class="tm">12pm<\/b>/);
  x.move(1, 'Finished'); assert.deepEqual(groups(x)[0][1], ['Later one'], 'a finished record is not overdue');
});
test('views: search, filter, adding, editing, deleting and undo work the same in each', () => {
  for (const [view, where] of [['table', 'list'], ['board', 'cards'], ['agenda', 'cards']]) {
    const x = run(page(jobs([['Ann', 'New', 1, '2999-01-01'], ['Bob', 'Started', 2, '2999-01-01'], ['Cid', 'New', 3, '']]))); x.view(view); const seen = () => ['Ann', 'Bob', 'Cid', 'Dee'].filter((n) => x.ids[where].innerHTML.includes(`>${n}<`)).join();
    x.ids.q.value = 'bo'; x.ids.q.oninput(); assert.equal(seen(), 'Bob', view); x.ids.q.value = 'zzz'; x.ids.q.oninput(); assert.equal(x.ids.empty.hidden, false); assert.equal(x.ids[view === 'table' ? 'table' : 'cards'].hidden, true); x.ids.q.value = ''; x.ids.q.oninput();
    x.filter(0); assert.equal(seen(), 'Ann,Cid', view); if (view === 'board') assert.deepEqual(groups(x).map((g) => g[0]), ['New 2']); x.filter(-1); assert.equal(seen(), 'Ann,Bob,Cid', view);
    x.ids.add.onclick(); assert.match(x.ids[where].innerHTML, /Untitled job/); x.fire('detail', 'input', { value: 'Dee', dataset: { i: '0' }, closest: () => null, setAttribute() {}, removeAttribute() {} }); assert.equal(seen(), 'Ann,Bob,Cid,Dee', view); assert.equal(x.saved().r[0].v[0], 'Dee');
    x.open(2, where); x.fire('detail', 'click', { closest: () => ({ matches: (q) => q === '.del' }) }); assert.equal(seen(), 'Ann,Cid,Dee', view); x.ids.undo.onclick(); assert.equal(seen(), 'Ann,Bob,Cid,Dee', view);
  }
});
test('views: saved records from an earlier version open in the board, with a status it did not know', () => {
  const h = page(jobs([['A', 'New', 1, '']])), key = h.match(/"KEY":"([^"]+)"/)[1], x = run(h, { [key]: JSON.stringify({ f: ['Job', 'Status', 'Cost', 'Due'], r: [{ id: 7, v: ['Old', 'Parked', 5, '']}] }) }); assert.deepEqual(groups(x).at(-1), ['Parked 1', ['Old']]); assert.doesNotMatch(x.ids.cards.innerHTML, />A</);
});
test('views: nothing a record holds becomes markup in a card, in either direction', () => {
  const X = '"><img src=x onerror=alert(1)></script>'; for (const lang of ['', 'ar']) for (const v of ['board', 'agenda']) {
    const x = run(page({ words: { none: X }, fields: [{ name: X }, { ...S(X, 'b'), name: X + 1 }, { name: X + 2, type: 'number' }, { name: X + 3, type: 'date' }, { name: X + 4 }], rows: [[X, X, 5, X, X], [X, '', 5, '2020-01-01', X]] }, 'alloy', '', lang)); x.view(v); const h = x.ids.cards.innerHTML; assert.match(h, /img/); assert.doesNotMatch(h, /<img|<script|<\/script/);
  }
});
test('views: 500 records redraw without delay, and cards off the screen cost no layout', () => {
  const h = page(jobs(Array.from({ length: 500 }, (_, i) => ['Record ' + i + ' ' + 'long'.repeat(20), ['New', 'Started', 'Done'][i % 3], i, on(i % 90)]))), x = run(h); assert.equal(x.body.dataset.view, 'table');
  for (const v of ['board', 'agenda']) { x.view(v); const at = process.cpuUsage(); x.ids.q.oninput(); const ms = process.cpuUsage(at).user / 1000; assert.ok(ms < 1500, `${v}: ${ms.toFixed(0)} ms of processor time`); assert.equal(x.ids.cards.innerHTML.match(/<li /g).length, 500); assert.equal(x.ids.cards.dataset.many, true); } assert.match(css(h), /\.c\{[^}]*overflow-wrap:anywhere/);
});
test('views: five ways to cut a card, chosen by how the look sets its lists, readable with any brand colour', () => {
  const cut = (c) => (/conic-gradient/.test(c) ? 'slips' : /mask-composite/.test(c) ? 'tickets' : /--col:color-mix/.test(c) ? 'panels' : /inset 0 0 0 7px/.test(c) ? 'frames' : 'ruled');
  assert.deepEqual(looks.map((k) => cut(css(page(CONTENT[k].app, k)))), looks.map((k) => ({ alloy: 'panels', lagoon: 'panels', oxblood: 'slips', signal: 'tickets', orchard: 'tickets', porcelain: 'ruled', press: 'ruled', velvet: 'frames' })[k]));
  for (const k of looks) for (const color of ODD) {
    const h = page(CONTENT[k].app, k, color), c = css(h).replace(/@font-face[\s\S]*/, ''); assert.equal(c.split('{').length, c.split('}').length, k); assert.doesNotMatch(c, /undefined|NaN|\$\{/);
    const paint = (n) => { const v = c.match(new RegExp(`--${n}:(#[0-9a-f]{6}|var\\(--([\\w-]+)\\))`)); return v[2] ? paint(v[2]) : v[1]; }; for (const [a, b] of [['ink', 'soft'], ['ink', 'paper'], ['ink', 'bg'], ['mut', 'soft'], ['mut', 'paper'], ['mut', 'bg'], ['mut', 'picked'], ['quiet', 'soft'], ['hot-text', 'soft'], ['hot-text', 'paper'], ['hot-text', 'bg']]) assert.ok(contrast(paint(a), paint(b)) >= 4.5, `${k} ${color} ${a} on ${b}`);
    const print = c.split('@media print')[1]; assert.match(print, /\[data-view\] #cards\{display:block\}/); assert.match(print, /mask:none!important/); assert.match(print, /\.g h2\{position:static/);
  }
});
test('phone and tablet: the picture strip stands above the title, never pulled up into it', () => {
  for (const k of looks) { const c = css(page(CONTENT[k].app, k)), narrow = c.split('@media(max-width:1080px)')[1]; assert.match(narrow, /^\{\.top\{flex-wrap:wrap\}\.sp\{order:-1;flex:1 0 100%;margin-inline-start:calc\(var\(--sd\)\*-1\)\}/, k); assert.match(c, /\.top\{--pt:20px;--sd:20px;padding:20px 20px 18px\}/); assert.match(c, /\.top\{[^}]*gap:18px/); }
});
test('lagoon: the map in the strip is cropped, not shrunk until its lines break', () => { assert.match(css(page({}, 'lagoon')), /\.sp\{[^}]*--at:0 0 5\}/); assert.doesNotMatch(css(page({}, 'press')), /--at:/); });
test('a long name is never cut in its field: it wraps, grows, and stays one line of text', () => {
  const x = run(page({ fields: ['Issue', 'Version'], rows: [['Copy a note with its page number', '2.0']] }, 'press')); assert.match(x.ids.detail.innerHTML, /<textarea rows="1" id="f0"[^>]*>\nCopy a note with its page number<\/textarea>/);
  x.ids.f0 ??= {}; Object.assign(x.ids.f0, { tagName: 'TEXTAREA', scrollHeight: 90, style: {} }); x.fire('detail', 'input', { value: 'Two\n lines', dataset: { i: '0' }, closest: () => null, setAttribute() {}, removeAttribute() {} }); assert.equal(x.ids.f0.style.height, '92px'); assert.equal(x.saved().r[0].v[0], 'Two lines');
  let kept = 0; x.ids.detail.on.keydown.forEach((f) => f({ key: 'Enter', target: { id: 'f0' }, preventDefault() { kept++; } })); assert.equal(kept, 1); assert.match(css(page({}, 'press')), /\.dt \.nm textarea\{[^}]*overflow:hidden/);
  assert.match(run(page({ fields: [{ name: 'Day', type: 'date' }, 'What'], rows: [['2026-01-01', 'x']] }), {}, 1440).ids.cards.innerHTML, /class="cn"/);
});
test('the list ends cleanly: the total stays above the footer and rows fade out under it', () => {
  for (const k of looks) { const c = css(page(CONTENT[k].app, k)); assert.match(c, /tfoot th,tfoot td\{position:sticky;bottom:0;[^}]*linear-gradient\(transparent,var\(--g\) 24px\)/, k); assert.match(c, /\.li::after\{[^}]*position:sticky;[^}]*bottom:0;[^}]*height:32px/); assert.doesNotMatch(c, /\.li\{[^}]*padding-bottom/); }
});
test('a field whose label has a link beside it lines up with its neighbour', () => { assert.match(css(page({}, 'oxblood')), /\.lb\{[^}]*min-height:24px/); assert.match(css(page({})), /\.lb a\{[^}]*min-height:24px/); });
const lab = (options, rows, extra = {}) => ({ title: 'Lab work', item: 'lab case', fields: [{ name: 'Item' }, S(...options), { name: 'Due back', type: 'date' }, { name: 'Cost', type: 'money' }], rows, ...extra });
const lates = (options, field = 'Due back') => { const c = lab(options, options.map((o) => [o, o, '2020-01-01', 1])); c.fields[2].name = field; const x = run(page(c)); x.view('table'); return [...x.ids.list.innerHTML.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/g)].filter((m) => m[0].includes('class="late"')).map((m) => m[0].match(/<span class="two">([^<]*)/)[1]).sort(); };

test('a finished status is not late: the last one listed, or the one the due date is named after and those after it', () => {
  assert.deepEqual(lates(['Sent', 'Back', 'Fitted', 'Late']), ['Late', 'Sent']);
  assert.deepEqual(lates(['Sent', 'Late', 'Back', 'Fitted']), ['Late', 'Sent']);
  assert.deepEqual(lates(['Envoyé', 'Essayage', 'Posé'], 'Échéance'), ['Envoyé', 'Essayage']);
  const x = run(page(lab(['Sent', 'Back', 'Fitted', 'Late'], [['a', 'Fitted', '2020-01-01', 210], ['b', 'Back', '2020-01-01', 5], ['c', 'Late', '2020-01-01', 60]])));
  assert.match(x.ids.figs.innerHTML, /<div class="hot"><dt>late, \$60<\/dt><dd>1<\/dd><\/div><div><dt>still open, of 3<\/dt><dd>1<\/dd>/);
});
test('an end state is not guessed from the order of waiting words, priorities, two statuses or an order nobody gave', () => {
  assert.equal(lates(['Sent', 'Making', 'On hold']).length, 3); assert.equal(lates(['Sent', 'Made', 'Waiting for fitting']).length, 3);
  assert.equal(lates(['Low', 'Medium', 'High']).length, 3); assert.equal(lates(['Sent', 'Made']).length, 2); assert.equal(lates(['Sent', 'Done', 'Rework']).length, 2);
  const c = lab([], [['a', 'Sent', '2020-01-01', 1], ['b', 'Cut', '2020-01-01', 1], ['c', 'Shaped', '2020-01-01', 1]]), x = run(page(c)); x.view('table'); assert.equal(x.ids.list.innerHTML.match(/class="late"/g).length, 3);
});
test('a unit that is not a currency never goes on a money field', () => {
  const cost = (unit, v = 1420) => { const x = run(page(lab(['Sent'], [['a', 'Sent', '', v]], { unit }))); x.view('board'); return x.ids.cards.innerHTML.match(/<p class="cf"><b>([^<]*)/)[1]; };
  for (const unit of ['case', 'lab cases', 'per visit', 'PCS', '']) assert.equal(cost(unit), '$1,420', unit);
  assert.equal(cost('lab cases', '£1,420'), '£1,420');
  for (const [unit, want] of [['£', '£1,420'], ['US$', 'US$1,420'], ['CHF', 'CHF 1,420'], ['kr', 'kr 1,420'], ['euros', '€1,420'], ['pounds', '£1,420']]) assert.equal(cost(unit), want, unit);
});
test('toolbar: tabs and controls wrap, so nothing can lie over its neighbour or be cut at the edge', () => {
  for (const k of looks) for (const lang of ['', 'de', 'ar']) {
    const h = page(CONTENT[k].app, k, '', lang), c = css(h); assert.match(h, /<div class="tools"><label class="so">[\s\S]*?<\/label><div id="views"/);
    assert.match(c, /\.bar\{[^}]*flex-wrap:wrap/); assert.match(c, /#side\{[^}]*flex-wrap:wrap;[^}]*min-width:0/); assert.doesNotMatch(c, /#side\{[^}]*(overflow-x|width:calc)/);
    assert.match(c, /#side button\{[^}]*max-width:100%;[^}]*overflow-wrap:anywhere/); assert.match(c, /\.tools\{[^}]*flex-wrap:wrap;[^}]*margin-inline-start:auto/); assert.match(c, /\.so select\{[^}]*max-width:min\(/); assert.match(c, /#views button\{[^}]*overflow-wrap:anywhere/);
  }
});
test('cards: painting is put off only past 100 records, so ordinary lists draw in full', () => {
  const some = (n) => jobs(Array.from({ length: n }, (_, i) => ['R' + i, 'New', 1, ''])), x = run(page(some(100))); assert.equal(x.ids.cards.dataset.many, false);
  x.view('board'); x.ids.add.onclick(); assert.equal(x.ids.cards.dataset.many, true, 'the 101st record'); const c = css(page(some(1)));
  assert.match(c, /:where\(#cards\[data-many=true\]\) \.c\{content-visibility:auto\}/); assert.equal(c.match(/content-visibility:auto/g).length, 1); assert.match(c.split('@media print')[1], /\.c\{content-visibility:visible/);
});
test('cards: a detail that is only a number is shown with its field name', () => {
  const x = run(page({ fields: ['Guest', 'Table', S('New', 'Done')], rows: [['Ann', '5', 'New'], ['Bob', 'by the door', 'New']] }));
  assert.match(x.ids.cards.innerHTML, /<span class="two">Table 5<\/span>/); assert.match(x.ids.cards.innerHTML, /<span class="two">by the door<\/span>/);
});
