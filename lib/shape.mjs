// Puts content into the shapes slots() promises, whatever a small model sent: numbers as words,
// "Bread" for {"title":"Bread"}, {"items":[]} or a bare list, one object where a list belongs.
// Anything that cannot be placed is kept and named, never dropped in silence.
// Runs in Node and in the browser: shape(kind, content) gives { content, notes, unused }, where unused names the fields no slot takes.
import { safeUrl } from './page.mjs';
import { KEYS } from './words.mjs';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const unsafe = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';
const none = (v) => v === null || v === undefined || (typeof v === 'string' ? !v.trim() : typeof v === 'object' && Object.values(v).every(none));
// Characters no page, SVG or front matter may hold: controls, half of a surrogate pair, and two non-characters.
export const strip = (s) => String(s).replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '');
export const text = (v, sep = ' ') => (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? '' : typeof v === 'object' ? Object.values(v).map((x) => text(x, sep)).filter(Boolean).join(sep) : strip(v));
const plain = (v) => (typeof v === 'string' ? strip(v) : Array.isArray(v) ? v.map(plain) : isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !unsafe(k)).map(([k, x]) => [strip(k), plain(x)])) : v);
const short = (v) => { const s = text(v).replace(/\s+/g, ' ').trim(); return s.length > 60 ? s.slice(0, 57) + '...' : s; };
const keyOf = (k) => String(k).toLowerCase().replace(/[\s_-]+/g, '');

// Stops content that would exhaust memory or the call stack, before anything recurses into it.
function measure(v) {
  let chars = 0, parts = 0; const todo = [[v, 0]];
  while (todo.length) {
    const [x, d] = todo.pop(); if (d > 24) throw new Error('The content is nested too deeply. Send it in the shape slots shows.');
    if (typeof x === 'string') chars += x.length; else if (x && typeof x === 'object') for (const k of Object.keys(x)) { chars += k.length; todo.push([x[k], d + 1]); }
    if (chars > 4e6 || ++parts > 4e5) throw new Error('The content is too large for one page. Send less, or put the numbers in a CSV file and send its name.');
  }
}

// ---- pieces. Each takes (value, path, say) and returns the promised shape, or undefined for nothing. ----
const word = (sep = ' ') => (v, p, say) => { if (isObj(v)) say(`${p}: expected plain words, so its parts were joined.`); const s = text(v, sep); return s.trim() ? s : undefined; };
const T = word(), LINES = word('\n'), RAWNUM = (v, p, say) => (typeof v === 'number' ? v : T(v, p, say)), FLAG = (v) => (typeof v === 'string' ? !/^\s*(?:|no|false|0|none)\s*$/i.test(v) : !!v);
// The page's own labels in the author's words. Only labels that page has are kept.
const labels = (kind) => (v, p, say) => { if (!isObj(v)) { say(`${p}: expected label names and words, such as {"search":"..."}.`); return undefined; } const own = new Set(KEYS[kind].split(' ')), o = {}; for (const [k, x] of Object.entries(v)) if (none(x)) continue; else if (own.has(k)) o[k] = text(x).slice(0, 300); else say.lost(`${p}.${k}`); return Object.keys(o).length ? o : undefined; };
const bullets = (v) => { const L = Array.isArray(v) ? v : isObj(v) ? Object.entries(v).map(([k, x]) => `${k}: ${text(x)}`) : String(v).split('\n'); return L.map((x) => (isObj(x) ? Object.values(x).map((y) => text(y)).filter(Boolean).join(': ') : text(x))).map((x) => x.replace(/\s*\n\s*/g, ' ').replace(/^\s*(?:[-*•]\s+|・\s*)/, '').trim()).filter(Boolean).map((x) => `- ${x}`).join('\n'); };
const PROSE = (v) => { const s = Array.isArray(v) ? v.filter((x) => !none(x)).map((x) => (isObj(x) || Array.isArray(x) ? bullets(isObj(x) ? [x] : x) : text(x))).join('\n\n') : text(v, '\n\n'); return s.trim() ? s : undefined; };

const BTN = { text: 'label', title: 'label', name: 'label', href: 'url', link: 'url', to: 'url' };
function button(v, p, say) {
  if (Array.isArray(v)) { const L = v.filter((x) => !none(x)); if (L.length > 1) say(`${p}: only one button fits here, so "${short(L.slice(1))}" is not shown.`); v = L[0]; }
  if (typeof v === 'boolean') { if (v) say(`${p}: send the words for the button.`); return undefined; }
  if (!isObj(v)) return T(v, p, say);
  const o = {}; for (const [k, x] of Object.entries(v)) { const n = has(BTN, keyOf(k)) ? BTN[keyOf(k)] : keyOf(k); if (none(x) || unsafe(k)) continue; if ((n === 'label' || n === 'url') && !has(o, n)) o[n] = text(x); else say.lost(`${p}.${k}`); }
  if (!o.label && !o.url) return undefined;
  if (!o.label) { say(`${p}: has a url but no label, so there is no button. Add one.`); return undefined; }
  if (o.url && !safeUrl(o.url)) { say(`${p}.url: "${short(o.url)}" is not a link that can be used, so it was left out. Send https://..., /page, page.html or #section.`); delete o.url; }
  return o;
}

// A record: named slots, other names they go by, a type for each, and how to read a bare string.
const rec = (keys, { alias = {}, types = {}, split } = {}) => {
  const A = Object.assign(Object.create(null), Object.fromEntries(Object.entries(alias).map(([k, v]) => [keyOf(k), v])), Object.fromEntries(keys.map((k) => [keyOf(k), k])));
  const f = (v, p, say) => {
    if (none(v)) return undefined;
    if (Array.isArray(v)) { const extra = v.slice(keys.length); if (!none(extra)) say(`${p}: "${short(extra)}" does not fit and is not shown.`); v = Object.fromEntries(keys.map((k, i) => [k, v[i]])); } else if (!isObj(v)) { const s = strip(v); v = split && s.length < 600 ? split(s) : { [keys[0]]: s }; }
    const o = {}, rest = [];
    for (const [k, x] of Object.entries(v)) { if (unsafe(k) || x === null || x === undefined) continue; const n = A[keyOf(k)]; if (!n || (n !== k && (has(o, n) || !none(v[n])))) { rest.push([k, x]); continue; } const y = (types[n] || T)(x, p ? `${p}.${n}` : n, say); if (y !== undefined) o[n] = y; }
    for (const [k, x] of rest) if (!none(x) && !has(o, k)) { o[strip(k)] = plain(x); if (typeof x !== 'boolean') say.lost(`${p ? p + '.' : ''}${short(k)}`); }
    return Object.keys(o).length ? o : undefined;
  };
  return Object.assign(f, { keys, knows: (v) => Object.keys(v).some((k) => A[keyOf(k)]) });
};

// A picture: a path, or a path and what it shows.
const IMAGE = (v, p, say) => { const o = rec(['src', 'alt'], { alias: { url: 'src', path: 'src', file: 'src', href: 'src', text: 'alt', description: 'alt', caption: 'alt' } })(v, p, say); if (o && !o.src) { say(`${p}: names no file, so no picture is shown.`); return undefined; } return o; };

// A list of records, or of anything else that has a type.
const ROWS = ['items', 'rows', 'list', 'entries', 'data', 'values'];
function entries(v, type, pair, p, say) {
  if (none(v)) return [];
  if (isObj(v)) { const nested = Object.entries(v); v = type.knows?.(v) || !pair ? [v] : nested.map(([k, x]) => (isObj(x) ? { [type.keys[0]]: k, ...x } : pair(k, x))); }
  if (!Array.isArray(v)) v = strip(v).split('\n').map((x) => x.replace(/^\s*[-*•]\s+/, '')).filter((x) => x.trim());
  if (pair && type.knows) v = v.flatMap((x) => (isObj(x) && !none(x) && !type.knows(x) ? Object.entries(x).map(([k, y]) => (isObj(y) ? { [type.keys[0]]: k, ...y } : pair(k, y))) : [x]));
  return v.map((x, i) => type(x, `${p}.${i}`, say)).filter((x) => x !== undefined);
}
const list = (type, { pair, max, title } = {}) => (v, p, say) => {
  let head; if (isObj(v)) { const k = ROWS.find((x) => Array.isArray(v[x]) || isObj(v[x])); if (k && (!type.knows?.({ [k]: 1 }) || Object.values(v[k]).some(isObj))) { head = text(v.title); v = v[k]; } }
  const L = entries(v, type, pair, p, say); if (max && L.length > max) say(`${p}: only the first ${max} are shown.`);
  if (!L.length) return undefined; if (head && title) return { title: head, items: L }; if (head) say.lost(`${p}.title`); return L;
};
// A titled section that holds a list.
const sect = (type, { pair, max, key = 'items', extra = [], types = {} } = {}) => {
  const own = rec(['title', ...extra, key], { alias: { heading: 'title', headline: 'title', ...(extra.includes('text') && { description: 'text', subtitle: 'text', intro: 'text' }), ...Object.fromEntries(ROWS.map((k) => [k, key])) }, types: { ...types, [key]: (v, p, say) => { const L = entries(v, type, pair, p, say); if (max && L.length > max) say(`${p}: only the first ${max} are shown.`); return L.length ? L : undefined; } } });
  return (v, p, say) => {
    if (none(v)) return undefined;
    if (!isObj(v)) return own({ [key]: v }, p, say);
    const meta = ['title', ...extra], K = Object.keys(v), at = K.filter((k) => Array.isArray(v[k]) || (ROWS.includes(keyOf(k)) && isObj(v[k]))), known = K.filter((k) => type.knows({ [k]: 1 }));
    if (at.some((k) => ROWS.includes(keyOf(k)))) return own(v, p, say);
    if (at.length === 1 && !known.includes(at[0])) { const { [at[0]]: L, ...o } = v; return own({ ...o, [key]: L }, p, say); }
    if (known.some((k) => !meta.includes(k)) || (known.length > 1 && known.length === K.length)) return own({ [key]: [v] }, p, say); // one item, sent bare
    const rest = K.filter((k) => !meta.includes(k)); if (!rest.length) { say(`${p}: has no items, so it is not shown.`); return own(v, p, say); }
    v = { ...Object.fromEntries(meta.filter((k) => has(v, k)).map((k) => [k, v[k]])), [key]: Object.fromEntries(rest.filter((k) => !unsafe(k)).map((k) => [k, v[k]])) };
    return own(v, p, say);
  };
};

const TT = { heading: 'title', headline: 'title', name: 'title', label: 'title', description: 'text', desc: 'text', body: 'text', content: 'text', detail: 'text', details: 'text', summary: 'text' };
const SPLIT = (s) => { const m = /^([^:：\n]{2,48})(?::\s+|：\s*)(\S[\s\S]*)$/.exec(s); return m ? { title: m[1], text: m[2] } : { title: s }; };
const TITLED = rec(['title', 'text'], { alias: TT, split: SPLIT });
const titled = (k, v) => ({ title: k, text: v });
const priceLike = (v) => typeof v === 'number' || /^\s*(?:[^\w\s]{0,3}|[A-Z]{3})\s*\d[\d.,\s]*(?:[^\w\s]|[A-Z]{3})?\s*$/.test(String(v));
export const BACKDROPS = ['storm', 'stars', 'embers', 'waves'];
const backdrop = (v, p, say) => { const s = text(v).trim().toLowerCase(); if (BACKDROPS.includes(s)) return s; say(`${p}: "${short(v)}" is not one of ${BACKDROPS.join(', ')}, so it was left out.`); };
const figures = (more, types) => rec(['value', 'label', ...more], { types, alias: { number: 'value', figure: 'value', amount: 'value', stat: 'value', name: 'label', title: 'label', text: 'label', description: 'label' }, split: (s) => { const m = /^(\S*\d\S*)\s+(\S[\s\S]*)$/.exec(s); return m ? { value: m[1], label: m[2] } : { value: s }; } });
// Only a website can draw a figure as that many marks.
const FIGURE = figures([]), COUNTED = figures(['tally'], { tally: FLAG });
const figure = (k, v) => ({ value: v, label: k });
const ITEM = rec(['name', 'text', 'price'], { alias: { title: 'name', label: 'name', item: 'name', service: 'name', description: 'text', desc: 'text', detail: 'text', details: 'text', note: 'text', cost: 'price', amount: 'price', value: 'price' }, split: (s) => { const m = /^(.{2,60}?)(?:\s*[:–—]\s*|\s+-\s+|\s+)([^\w\s]?\d[\d.,]*\s?[^\w\s]?)$/.exec(s); return m && priceLike(m[2]) && /[^\w\s.,]/.test(m[2]) ? { name: m[1], price: m[2] } : { name: s }; } });
const item = (k, v) => (priceLike(v) ? { name: k, price: v } : { name: k, text: v });
const QA = rec(['q', 'a'], { alias: { question: 'q', title: 'q', ask: 'q', answer: 'a', text: 'a', reply: 'a' }, split: (s) => { const i = s.search(/[?？؟]/); return i > 0 && s.slice(i + 1).trim() ? { q: s.slice(0, i + 1), a: s.slice(i + 1).trim() } : { q: s }; } });
const NAMED = rec(['name', 'text', 'status', 'value'], { alias: { title: 'name', label: 'name', description: 'text', detail: 'text', state: 'status', amount: 'value', price: 'value' } });
const POINTS = (v, p, say) => list(T, {})(v, p, say);
const PLAN = rec(['name', 'price', 'per', 'text', 'points', 'cta', 'best'], { alias: { title: 'name', cost: 'price', period: 'per', interval: 'per', description: 'text', features: 'points', items: 'points', button: 'cta', popular: 'best', featured: 'best', recommended: 'best', highlight: 'best' }, types: { points: POINTS, cta: button, best: FLAG } });

function hours(v, p) {
  if (isObj(v) && ROWS.some((k) => Array.isArray(v[k]))) v = v[ROWS.find((k) => Array.isArray(v[k]))];
  const DAY = ['day', 'days', 'name', 'label'], one = (x) => { if (!isObj(x)) return null; const d = DAY.find((k) => !none(x[k])); if (!d) return null; const rest = Object.entries(x).filter(([k]) => k !== d).map(([, y]) => text(y, '-')).filter(Boolean); return [text(x[d]), rest.join('-')]; };
  if (isObj(v)) v = one(v) ? [v] : Object.entries(v);
  if (!Array.isArray(v)) v = strip(v).split(/\n|;/);
  if (v.length === 2 && v.every((x) => typeof x === 'string') && !/\d/.test(v[0]) && /^\s*(?:\d|closed)/i.test(v[1])) v = [v];
  const cut = (s) => { const m = s.length < 300 && /^\s*([^\d:]*[^\d:\s])\s*:?\s+((?:\d|closed|noon|open|by )[\s\S]*)$/i.exec(s); return m ? [m[1], m[2]] : [s.trim(), '']; };
  const R = v.filter((x) => !none(x)).map((x) => (Array.isArray(x) ? [text(x[0]), x.slice(1).map((y) => text(y, '-')).filter(Boolean).join('-')] : isObj(x) ? one(x) || [Object.keys(x).join(' '), text(x)] : cut(text(x))));
  return R.length ? R : undefined;
}
// A menu in groups becomes one list for each group, which is what the page can show.
const GROUP = ['title', 'name', 'section', 'category', 'group', 'heading', 'label'];
const LIST = sect(ITEM, { pair: item, extra: ['text'] });
function LISTS(v, p, say) {
  const rows = (x) => isObj(x) && !has(x, 'price') && Object.keys(x).find((k) => Array.isArray(x[k]) && x[k].length && (ROWS.includes(k) || x[k].some(isObj)));
  if (isObj(v)) { const { title, text: about, ...o } = v, K = Object.keys(o).filter((k) => !none(o[k])), box = K.length === 1 && Array.isArray(o[K[0]]) ? o[K[0]] : null, map = K.length > 1 && K.every((k) => Array.isArray(o[k]) || rows(o[k])) ? K.map((k) => (Array.isArray(o[k]) ? { title: k, items: o[k] } : { title: k, ...o[k] })) : box?.some(rows) ? box : null; if (!map) return LIST(v, p, say); v = map; if (!none(title) && rows(v[0])) say.lost(`${p}.title`); else if (!none(title)) v = [{ title, items: v.filter((x) => !rows(x)) }, ...v.filter(rows)]; if (!none(about)) say.lost(`${p}.text`); }
  if (!Array.isArray(v) || !v.some(rows)) return LIST(v, p, say);
  const L = [], loose = v.filter((x) => !rows(x) && !none(x)); if (loose.length) L.push(LIST(loose, p, say));
  for (const x of v.filter(rows)) { const k = rows(x), g = GROUP.find((y) => !none(x[y]) && typeof x[y] !== 'object'), { [k]: items, ...o } = x; if (g && g !== 'title') { o.title = o[g]; delete o[g]; } const y = LISTS({ ...o, items }, p, say); if (y) L.push(...(Array.isArray(y) ? y : [y])); }
  return L.length > 1 ? L : L[0];
}
const QUOTE = (v, p, say) => { if (isObj(v) && Array.isArray(v.items)) v = v.items; if (Array.isArray(v)) { const L = v.filter((x) => !none(x)); if (L.length > 1) say(`${p}: only one quote is shown.`); v = L[0]; } return rec(['text', 'by'], { alias: { quote: 'text', author: 'by', name: 'by', person: 'by', source: 'by' } })(v, p, say); };

const label = (x) => (isObj(x) ? text(x.name ?? x.label ?? x.title ?? x.header ?? x.key ?? x) : text(x));
const cells = (v) => (Array.isArray(v) ? v : isObj(v) ? Object.values(v) : strip(v ?? '').split(/\s*[|\t]\s*|\s*,\s*/));
// Rows as objects are put in column order, short rows are filled, and long rows get a blank heading.
const table = (bare) => (v, p, say) => {
  if (none(v)) return undefined; if (!isObj(v)) v = { rows: v };
  const pick = (...n) => Object.keys(v).find((k) => n.includes(keyOf(k))), ck = pick('columns', 'headers', 'header', 'head', 'cols'), rk = pick('rows', 'items', 'data', 'body', 'values');
  let R = rk ? v[rk] : undefined, C = ck && !none(v[ck]) ? cells(v[ck]) : []; const o = {};
  for (const [k, x] of Object.entries(v)) if (k !== ck && k !== rk && !none(x) && !unsafe(k)) { if (['title', 'note', 'unit'].includes(k)) o[k] = text(x); else { o[strip(k)] = plain(x); say.lost(`${p}.${short(k)}`); } }
  if (isObj(R)) R = Object.entries(R).map(([k, x]) => [k, ...(typeof x === 'object' && x ? Object.values(x) : [x])]);
  if (typeof R === 'string') R = strip(R).split('\n').map((x) => x.split(/\s*[|\t]\s*/)); if (!Array.isArray(R)) R = none(R) ? [] : [[R]];
  if (R.length && R.every((x) => !Array.isArray(x) && !isObj(x)) && C.length > 1 && R.length === C.length) R = [R];
  R = R.filter((x) => !none(x)); if (!R.length) { if (C.some((x) => !none(x))) say(`${p}: has headings but no rows, so it is not shown.`); return undefined; }
  let keys = C.map((x) => (isObj(x) && !none(x.key ?? x.id ?? x.field) ? text(x.key ?? x.id ?? x.field) : label(x))); const objs = R.filter(isObj);
  if (objs.length) { const at = new Set(keys.map(keyOf)), seen = [...new Set(objs.flatMap((x) => Object.keys(x)))].filter((k) => !unsafe(k)); if (!keys.length || seen.some((k) => at.has(keyOf(k)))) for (const k of seen) if (!at.has(keyOf(k))) { at.add(keyOf(k)); keys.push(k); C.push(k); } }
  const map = new Set(keys.map(keyOf)); R = R.map((r) => { if (Array.isArray(r)) return r.map((x) => text(x)); if (!isObj(r)) return [text(r)]; if (!Object.keys(r).some((k) => map.has(keyOf(k)))) return Object.values(r).map((x) => text(x)); const by = new Map(Object.entries(r).map(([k, x]) => [keyOf(k), x])); return keys.map((k) => text(by.get(keyOf(k)))); });
  C = C.map(label); const w = R.reduce((m, r) => Math.max(m, r.length), C.length); if (w > 60) throw new Error(`${p}: has ${w} columns. Send 60 or fewer.`);
  if (w > C.length && !(bare && !C.length)) say(`${p}.columns: ${C.length ? 'fewer headings than the rows have cells' : 'no headings'}. Add ${C.length ? 'the rest' : 'them'}.`);
  const fill = (r) => (r.length < w ? [...r, ...Array(w - r.length).fill('')] : r); return { ...o, columns: bare && !C.length ? [] : fill(C), rows: R.map(fill) };
};

const AMOUNT = rec(['name', 'value'], { alias: { label: 'name', title: 'name', category: 'name', key: 'name', amount: 'value', count: 'value', total: 'value', number: 'value' }, types: { value: RAWNUM }, split: (s) => { const m = /^(\S[\s\S]*?)[\s:]+([^\w\s]?\d[\d.,]*\s?(?:%|[kKMB])?)$/.exec(s); return m ? { name: m[1], value: m[2] } : { name: s }; } });
// gaps: keep an item that has no value, for a chart that says "no data".
const parts = (v, p, say, gaps) => {
  if (isObj(v) && Array.isArray(v.labels) && Array.isArray(v.values)) { const { labels, values, ...o } = v; v = { ...o, items: labels.map((n, i) => ({ name: n, value: values[i] })) }; }
  const o = sect(AMOUNT, { pair: (k, x) => ({ name: k, value: x }), extra: ['unit'] })(v, p, say); if (!o || !o.items) return o;
  const L = o.items.filter((x) => x.value !== undefined); if (gaps && L.length) return { ...o, items: o.items.map((x) => ({ ...x, value: x.value ?? null })) }; if (L.length < o.items.length) say(`${p}.items: "${short(o.items.filter((x) => x.value === undefined).map((x) => x.name))}" has no value, so it is not shown.`);
  if (!L.length) return undefined; return { ...o, items: L };
};
// A null inside values means "no data" and stays null.
const point = (x) => (none(x) ? null : isObj(x) ? point(x.value ?? x.y ?? x.v ?? Object.values(x).find((y) => typeof y === 'number')) : Array.isArray(x) ? point(x.at(-1)) : typeof x === 'number' ? (Number.isFinite(x) ? x : null) : text(x));
const points = (v) => (Array.isArray(v) ? v : isObj(v) ? Object.values(v) : typeof v === 'string' ? v.split(/[;|]/.test(v) ? /[;|]/ : /,\s/.test(v) ? /,\s/ : ',').map((x) => x.trim()) : [v]).map(point);
function series(v, p, say) {
  if (none(v)) return undefined; const o = {}; let L, X;
  if (Array.isArray(v)) v = v.every((x) => !isObj(x)) ? { values: v } : v.some((x) => isObj(x) && (x.values ?? x.data)) ? { lines: v } : { labels: v.map((x) => label(isObj(x) ? { name: x.name ?? x.label ?? x.x ?? x.date ?? x.month ?? '' } : '')), values: v };
  if (!isObj(v)) { say(`${p}: expected labels and lines, so "${short(v)}" is not shown.`); return undefined; }
  for (const [k, x] of Object.entries(v)) { if (unsafe(k) || none(x)) continue; const n = keyOf(k); if (n === 'title' || n === 'unit') o[n] = text(x); else if (['labels', 'x', 'categories', 'months'].includes(n)) X = x; else if (['lines', 'series', 'datasets', 'items'].includes(n)) L = x; else if (n !== 'values' && n !== 'data' && n !== 'y') { o[strip(k)] = plain(x); say.lost(`${p}.${short(k)}`); } }
  const own = v.values ?? v.data ?? v.y; if (L === undefined && own !== undefined) L = isObj(own) ? (X ??= Object.keys(own), [{ values: Object.values(own) }]) : [{ values: own }];
  if (isObj(L)) L = has(L, 'values') || has(L, 'data') ? [L] : Object.entries(L).map(([k, x]) => ({ name: k, values: x })); if (Array.isArray(L) && L.length && L.every((x) => !isObj(x) && !Array.isArray(x))) L = [{ values: L }];
  L = (Array.isArray(L) ? L : []).filter((x) => !none(x)).map((x, i, a) => { const y = isObj(x) ? x : { values: x }, z = y.values ?? y.data ?? y.y; if (isObj(z)) X ??= Object.keys(z); return { name: text(y.name ?? y.label ?? y.title) || (a.length > 1 ? `Line ${i + 1}` : o.title || 'Value'), values: points(z ?? []) }; });
  X = (typeof X === 'string' ? cells(X) : X === undefined ? [] : Array.isArray(X) ? X : isObj(X) ? Object.values(X) : [X]).map(label); const n = Math.max(0, ...L.map((x) => x.values.length));
  if (!n) { if (X.length || L.length) say(`${p}: has no numbers, so it is not shown.`); return undefined; }
  if (X.length < n) { say(`${p}.labels: ${X.length} labels for ${n} values. Add the rest.`); X = [...X, ...Array.from({ length: n - X.length }, (_, i) => String(X.length + i + 1))]; }
  if (L.length > 5) say(`${p}.lines: only the first 5 are shown.`); return { ...o, labels: X, lines: L };
}
const KPI = rec(['label', 'value', 'change', 'good', 'dir'], { alias: { name: 'label', title: 'label', number: 'value', amount: 'value', delta: 'change', trend: 'change', note: 'change' }, types: { dir: (v) => (Number.isFinite(+v) ? Math.sign(+v) : undefined) }, split: (s) => { const m = /^([^:\n]+):\s*(\S.*)$/.exec(s); if (m) return { label: m[1], value: m[2] }; const f = FIGURE(s, '', () => {}); return { label: f.label || '', value: f.value }; } });

function fields(c, say) {
  let F = c.fields, R = c.rows; const field = rec(['name', 'type', 'options'], { alias: { label: 'name', title: 'name', kind: 'type', choices: 'options', values: 'options', key: 'key' }, types: { key: T, options: (v) => { const L = (Array.isArray(v) ? v : isObj(v) ? Object.values(v) : strip(v).split(/\s*[,|\n]\s*/)).map(label).filter((x) => x.trim()); return L.length ? L : undefined; } } });
  if (isObj(R)) R = ROWS.some((k) => Array.isArray(R[k])) ? R[ROWS.find((k) => Array.isArray(R[k]))] : Object.values(R).every((x) => Array.isArray(x) || isObj(x)) ? Object.values(R) : [R];
  R = (R === undefined || R === null ? [] : Array.isArray(R) ? R : strip(R).split('\n')).filter((x) => !none(x));
  if (isObj(F)) { const typed = Object.values(F).every((x) => isObj(x) || /^(?:text|long|status|date|money|number|email|phone|check)$/.test(x)); F = (has(F, 'name') || has(F, 'label')) && (!typed || has(F, 'type')) ? [F] : Object.entries(F).map(([k, x]) => (isObj(x) ? { name: k, ...x } : { name: k, type: x })); }
  if (typeof F === 'string') F = F.split(/\s*[,|\n]\s*/); if (!Array.isArray(F)) F = none(F) ? [] : [F];
  const wide = R.reduce((m, r) => Math.max(m, Array.isArray(r) ? r.length : 0), 0); if (wide > 60 || F.length > 60) throw new Error('rows: more than 60 fields in a record. Send 60 or fewer.');
  F = F.map((x, i) => { const f = field(x, `fields.${i}`, say); return f && !none(f.name) ? f : R.some((r) => Array.isArray(r) && !none(r[i])) ? { ...f, name: `Field ${i + 1}` } : null; });
  if (F.includes(null)) { const keep = F.map(Boolean); R = R.map((r) => (Array.isArray(r) ? r.filter((_, i) => keep[i] ?? true) : r)); F = F.filter(Boolean); }
  if (!F.length) for (const k of [...new Set(R.filter(isObj).flatMap((r) => Object.keys(r)))].filter((k) => !unsafe(k))) F.push({ name: strip(k) });
  if (F.length || wide > 3) { const n = R.reduce((m, r) => Math.max(m, Array.isArray(r) ? r.length : 0), 0); if (n > F.length) say(`fields: ${F.length} fields for rows of ${n} values. Name the rest.`); while (F.length < n) F.push({ name: F.length ? `Field ${F.length + 1}` : 'Name' }); }
  const lost = new Set(), cell = (x) => (typeof x === 'number' || typeof x === 'boolean' ? x : text(x));
  R = R.map((r) => { if (Array.isArray(r)) return r.map(cell); if (!isObj(r)) return [cell(r)]; const by = new Map(Object.entries(r).map(([k, x]) => [keyOf(k), x])); for (const [k, x] of Object.entries(r)) if (!none(x) && !F.some((f) => [f.name, f.key].some((n) => n && keyOf(n) === keyOf(k)))) lost.add(short(k)); return F.map((f) => cell(by.get(keyOf(f.name)) ?? by.get(keyOf(f.key ?? '')))); }).filter((r) => !none(r));
  for (const k of lost) say.lost(`rows.${k}`);
  return { ...(F.length && { fields: F.map(({ key, ...f }) => f) }), ...(R.length && { rows: R }) };
}

const tuple = (keys, alias, split) => (v, p, say) => { if (none(v)) return undefined; if (Array.isArray(v)) { if (v.length > keys.length && !none(v.slice(keys.length))) say(`${p}: "${short(v.slice(keys.length))}" does not fit and is not shown.`); if (v.length === 2 && keys.length === 3) v = [v[0], '', v[1]]; return keys.map((_, i) => text(v[i])); } const o = rec(keys, { alias, split })(v, p, say) || {}; return keys.map((k) => o[k] ?? ''); };
const dash = (a, b) => (s) => { const m = /^(\S[\s\S]*?)(?:\s+[-–—]\s+|:\s+)(\S[\s\S]*)$/.exec(s); return m ? { [a]: m[1], [b]: m[2] } : { [a]: s }; };
const pairs = (type, keys) => Object.assign(type, { keys, knows: (v) => Object.keys(v).some((k) => [...keys, 'cmd', 'command', 'option', 'setting', 'flag'].includes(keyOf(k))) });
const COMMAND = pairs(tuple(['name', 'text'], { command: 'name', cmd: 'name', title: 'name', what: 'text', description: 'text' }, dash('name', 'text')), ['name', 'text']);
const OPTION = pairs(tuple(['name', 'default', 'text'], { option: 'name', setting: 'name', flag: 'name', key: 'name', value: 'default', what: 'text', description: 'text' }, dash('name', 'text')), ['name', 'default', 'text']);
const usage = (v, p, say) => { if (Array.isArray(v)) v = v.every((x) => !isObj(x)) ? text(v, '\n') : { text: v.map((x) => text(x?.text)).filter(Boolean).join('\n\n'), code: v.map((x) => text(isObj(x) ? x.code : x, '\n')).filter(Boolean).join('\n'), lang: v.find((x) => x?.lang)?.lang }; return rec(['text', 'lang', 'code'], { alias: { description: 'text', language: 'lang', example: 'code', command: 'code' }, types: { code: LINES, text: PROSE }, split: (s) => ({ code: s }) })(v, p, say); };
const install = (v, p, say) => (isObj(v) ? LINES(v.code ?? v.command ?? v.cmd ?? Object.values(v), p, say) : LINES(v, p, say));

const part = (keys) => (v, p, say) => {
  if (typeof v === 'string') { const s = strip(v); return none(s) ? undefined : /[.!?\n。！？؟।]/.test(s) || s.length > 60 ? { text: s } : { title: s }; } if (Array.isArray(v)) v = { title: v[0], text: v.slice(1) };
  if (isObj(v)) { const k = ['items', 'points', 'bullets', 'list'].find((x) => !none(v[x])); if (k) { const { [k]: L, ...o } = v, t = o.text ?? o.body ?? o.content; delete o.body; delete o.content; v = { ...o, text: [none(t) ? '' : PROSE(t), bullets(L)].filter(Boolean).join('\n\n') }; } }
  return rec(keys, { alias: { heading: 'title', name: 'title', body: 'text', content: 'text', paragraphs: 'text' }, types: { text: PROSE, chart: (x, q, say) => parts(x, q, say, true), table: table(true), code: plain } })(v, p, say);
};
const NEXT = rec(['what', 'who', 'when'], { alias: { action: 'what', task: 'what', title: 'what', text: 'what', step: 'what', owner: 'who', by: 'when', due: 'when', date: 'when' } });
const sections = (...more) => list(Object.assign(part(['title', 'text', ...more]), { keys: ['title'], knows: (v) => ['title', 'text', 'heading', 'body', 'content', 'chart', 'table', 'note', 'code', 'items', 'points', 'bullets'].some((k) => has(v, k)) }), { pair: titled });
const WORDS = (v, p, say) => { if (isObj(v)) v = Object.values(v); const L = (Array.isArray(v) ? v : strip(v).split(/[\n,;]+/)).map((x) => (isObj(x) ? text(x.name ?? x.title ?? x.text ?? x) : text(x)).trim()).filter(Boolean); if (L.length > 40) say(`${p}: only the first 40 are used.`); return L.length ? L : undefined; };

const ABOUT = { heading: 'title', headline: 'title', name: 'title', subtitle: 'text', subheading: 'text', subheadline: 'text', tagline: 'text', description: 'text', body: 'text', button: 'cta', primarycta: 'cta', secondarycta: 'cta2', button2: 'cta2' };
// "url" beside "cta" means the button's own link.
const linked = (f) => (v, p, say) => { if (isObj(v) && typeof v.cta === 'string') { const k = ['url', 'href', 'link'].find((x) => typeof v[x] === 'string'); if (k) { const { [k]: url, ...o } = v; v = { ...o, cta: { label: v.cta, url } }; } } return f(v, p, say); };
const STEPS = sect(TITLED, { pair: titled }), FEATURES = sect(rec(['title', 'text', 'image'], { alias: { ...TT, photo: 'image', picture: 'image', img: 'image' }, types: { image: IMAGE }, split: SPLIT }), { pair: titled });
const KIND = {
  site: rec(['hero', 'product', 'facts', 'features', 'steps', 'list', 'plans', 'quote', 'faq', 'visit', 'close', 'footer', 'name', 'brand', 'lang', 'words', 'backdrop'], {
    alias: { header: 'hero', stats: 'facts', numbers: 'facts', benefits: 'features', process: 'steps', howitworks: 'steps', menu: 'list', services: 'list', products: 'list', pricing: 'plans', prices: 'plans', testimonial: 'quote', testimonials: 'quote', faqs: 'faq', questions: 'faq', contact: 'visit', location: 'visit', closing: 'close' },
    types: {
      words: labels('site'), backdrop, hero: linked(rec(['title', 'text', 'cta', 'cta2', 'image'], { alias: { ...ABOUT, photo: 'image', picture: 'image', img: 'image' }, types: { cta: button, cta2: button, image: IMAGE } })), product: sect(NAMED, { key: 'rows', extra: ['note'], max: 6 }), facts: list(COUNTED, { pair: figure, max: 4 }), features: FEATURES, steps: STEPS, list: LISTS, plans: sect(PLAN, { pair: (k, v) => ({ name: k, price: v }) }), quote: QUOTE, faq: list(QA, { pair: (k, v) => ({ q: k, a: v }), title: true }),
      visit: rec(['address', 'hours', 'phone', 'email', 'title', 'text'], { alias: { location: 'address', where: 'address', opening: 'hours', openinghours: 'hours', times: 'hours', tel: 'phone', telephone: 'phone', mail: 'email' }, types: { hours } }), close: linked(rec(['title', 'text', 'cta'], { alias: ABOUT, types: { cta: button } })),
    },
  }),
  dashboard: rec(['csv', 'date', 'value', 'group', 'unit', 'label', 'good', 'title', 'note', 'text', 'kpis', 'series', 'breakdown', 'table', 'source', 'name', 'brand', 'lang', 'words'], { alias: { headline: 'title', metrics: 'kpis', stats: 'kpis', chart: 'series', file: 'csv' }, types: { kpis: list(KPI, { pair: (k, v) => ({ label: k, value: v }), max: 5 }), series, breakdown: parts, table: table(false), words: labels('dashboard') } }),
  app: (v, p, say) => { const c = isObj(v) ? v : { rows: v }, { fields: F, rows: R, ...rest } = c; return { ...rec(['title', 'item', 'unit', 'text', 'items_name', 'name', 'brand', 'lang', 'words'], { alias: { itemname: 'item', plural: 'items_name' }, types: { words: labels('app') } })(rest, p, say), ...fields({ fields: F ?? undefined, rows: R ?? undefined }, say) }; },
  doc: rec(['title', 'subtitle', 'author', 'date', 'summary', 'points', 'sections', 'next', 'footer', 'name', 'brand', 'lang', 'words'], { alias: { headline: 'title', by: 'author', abstract: 'summary', figures: 'points', facts: 'points', nextsteps: 'next', actions: 'next' }, types: { words: labels('doc'), summary: PROSE, points: list(FIGURE, { pair: figure, max: 4 }), sections: sections('chart', 'table', 'note', 'code'), next: list(NEXT, { pair: (k, v) => ({ what: k, who: v }) }) } }),
  readme: rec(['name', 'tagline', 'intro', 'install', 'requires', 'usage', 'features', 'commands', 'options', 'sections', 'contributing', 'license', 'brand', 'lang', 'words'], { alias: { title: 'name', description: 'intro', requirements: 'requires', settings: 'options', config: 'options', licence: 'license' }, types: { words: labels('readme'), intro: PROSE, install, usage, features: list(TITLED, { pair: titled, title: true }), commands: list(COMMAND, { pair: (k, v) => [k, v] }), options: list(OPTION, { pair: (k, v) => [k, v, ''] }), sections: sections(), contributing: PROSE } }),
  game: (v, p, say) => rec(['title', 'text', 'words', 'name', 'brand', 'lang', 'ui'], { alias: { blocks: 'words', items: 'words', description: 'text' }, types: { words: WORDS, ui: labels('game') } })(isObj(v) ? v : { words: v }, p, say) || {},
  art: (v, p, say) => { rec([])(isObj(v) ? v : {}, p, say); return {}; },
};

export function shape(kind, content) {
  const notes = [], unused = [], say = (s) => { if (notes.length < 40 && !notes.includes(s)) notes.push(s); };
  say.lost = (p) => { p = p.replace(/\.\d+(?=\.|$)/g, ''); if (unused.length < 40 && !unused.includes(p)) unused.push(p); };
  measure(content); if (!has(KIND, kind)) return { content: plain(content), notes, unused };
  if (kind !== 'app' && kind !== 'game' && kind !== 'art' && !isObj(content)) throw new Error(`The content for a ${kind} must be an object. Call slots with kind "${kind}" to see it.`);
  let c = content;
  if (kind === 'site' && !none(c.title ?? c.headline) && none(c.hero?.title) && (none(c.hero) || isObj(c.hero))) { const { title, headline, text: t, subtitle, description, cta, cta2, hero, ...o } = c; c = { ...o, hero: { title: title ?? headline, text: t ?? subtitle ?? description, cta, cta2, ...hero } }; }
  return { content: KIND[kind](c, '', say) || {}, notes, unused };
}
