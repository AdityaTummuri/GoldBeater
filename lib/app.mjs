// App renderer: a working records app (add, edit, search, filter, sort, undo, export) in one file.
import { esc, json, logo, shell } from './page.mjs';
import { workLook } from './looks.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { num } from './text.mjs';
import { fold, isEnglish, local, mark, span, voice, wordDate } from './words.mjs';
import { mix, ensure, on, contrast, rgb } from './color.mjs';

// Every word the app itself says. {} is filled in when it is shown.
export const WORDS = {
  search: 'Search', add: 'Add {}', sort: 'Sort', all: 'All', details: 'Details', back: 'Back to {}', close: 'Close', untitled: 'Untitled {}', saves: 'Changes save as you type', saved: 'Saved',
  revert: 'Undo changes', remove: 'Delete {}', deleted: 'Deleted {}.', undo: 'Undo', call: 'Call', write: 'Send email', yes: 'Yes', no: 'No', none: 'None', total: 'Total', late: 'late',
  open: 'still open, of {}', attention: 'need attention', across: '{}, still open', sum: '{}, all together', next: 'next: {}',
  noMatch: 'Nothing matches', noMatchText: 'Try another word, or show everything.', showAll: 'Show all {}', empty: 'No {} yet', emptyText: 'Add the first one and it will appear here.',
  badNumber: 'Write this as a number, such as 120.50.', badValue: 'This does not look right yet.', here: 'Saved in this browser only.', blocked: 'Not being saved: this browser is blocking storage. Export a CSV to keep your work.', unread: 'Saved records here could not be read, so this is the starting list. A copy of the old data was kept.',
  csv: 'Export CSV', wipe: 'Start over', wiped: 'Back to the starting {}.',
  count: '', name: 'Name', status: 'Status', opened: 'Open', done: 'Done', notes: 'Notes', view: 'View', table: 'Table', board: 'Board', agenda: 'Agenda', overdue: 'Overdue', earlier: 'Earlier', undated: 'No date', // count is only used where a plural cannot be formed
};

const TYPES = ['text', 'long', 'status', 'date', 'money', 'number', 'email', 'phone', 'check'];
const COIN = 'R\\$|[$£€¥₹₪₩₽₺]|円|元|ريال|درهم|دينار|جنيه|ليرة|zł|Kč|Ft|kr\\.?|руб\\.?|грн', MONEY = new RegExp(`^[(+−-]?\\s*(?:(?:${COIN})\\s?[+−-]?[\\d.,\\s]*\\d|\\d[\\d.,\\s]*\\s?(?:${COIN}))\\s*\\)?$`), OFF = /^(?:|false|no|n|0|off|none|[-–—]|nein|non|não|nej|not .*|لا|לא|いいえ|なし|否|无|無|नहीं)$/i, MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
// A money field takes a currency only, a sign or a code: models put the record word there ("lab cases"). Said as a word, it gives its sign.
const WORD = { dollar: '$', euro: '€', pound: '£', yen: '¥', rupee: '₹' }, currency = (u) => (/^\p{L}{0,3}\p{Sc}\p{L}{0,3}$/u.test(u) || new RegExp(`^(?:${COIN}|Rs\\.?|RM|Rp|Fr\\.?)$`, 'u').test(u) || Intl.supportedValuesOf('currency').includes(u) ? u : WORD[u.toLowerCase().replace(/s$/, '')] || '');
const arr = (v) => (Array.isArray(v) ? v : Array.isArray(v?.items) ? v.items : []);
const flat = (v) => (v == null ? '' : typeof v === 'object' ? Object.values(v).filter((x) => typeof x !== 'object').join(' ') : String(v));

// 2026-05-31 from the ways people write dates. Anything ambiguous, such as 05/06/2026, is left as it was.
export function isoDate(v, lang) {
  const s = flat(v).trim(), out = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(+y, +m, 0)).getUTCDate() ? `${y}-${String(+m).padStart(2, '0')}-${String(+d).padStart(2, '0')}` : s); let m;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ]\d\d:.*)?$/.exec(s))) return out(m[1], m[2], m[3]);
  if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s))) return out(m[3], m[2], m[1]);
  if ((m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s))) return m[1] > 12 ? out(m[3], m[2], m[1]) : m[2] > 12 ? out(m[3], m[1], m[2]) : s;
  if ((m = wordDate(s, lang)) && m.d) return out(String(m.y), m.m, m.d);
  const mon = (x) => MONTHS.indexOf(x.slice(0, 3).toLowerCase()) + 1;
  if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s+(\d{4})$/i.exec(s))) return out(m[3], mon(m[2]), m[1]);
  if ((m = /^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(s))) return out(m[3], mon(m[1]), m[2]);
  return s;
}
const ISO = /^\d{4}-\d\d-\d\d$/;

export function normalFields(c, lang, W = WORDS) {
  const rows = arr(c.rows).filter((r) => r && typeof r === 'object'), own = (r, k) => (Object.hasOwn(r, k) ? r[k] : undefined);
  const pick = (r, f, i) => (Array.isArray(r) ? r[i] : own(r, f.name) ?? own(r, f.key) ?? Object.entries(r).find(([k]) => k.toLowerCase() === f.name.toLowerCase())?.[1]);
  let F = arr(c.fields).map((f) => (f && typeof f === 'object' ? { ...f } : { name: f })).map((f) => ({ ...f, name: flat(f.name || f.label).trim() })).filter((f) => f.name);
  if (!F.length && rows[0] && !Array.isArray(rows[0])) F = Object.keys(rows[0]).map((name) => ({ name }));
  F = F.map((f, i) => {
    const vals = rows.map((r) => pick(r, f, i)).filter((v) => v != null && v !== ''), every = (test) => vals.length > 0 && vals.every(test);
    let t = String(f.type || '').toLowerCase(); t = { select: 'status', choice: 'status', enum: 'status', stage: 'status', notes: 'long', textarea: 'long', currency: 'money', price: 'money', tel: 'phone', boolean: 'check', checkbox: 'check', integer: 'number' }[t] || t;
    const opts = typeof f.options === 'string' ? f.options.split(/\s*[,|]\s*/) : arr(f.options);
    if (!TYPES.includes(t)) t = opts.length ? 'status' : /note|detail|description|remarque|comment|beschreibung|notiz|descri[pç]|observa|ملاحظ|וصף|הער|メモ|備考|备注|備註|说明|टिप्पणी/i.test(f.name) ? 'long' : /status|stage|statut|estado|stato|حالة|סטטוס|מצב|状態|ステータス|状态|狀態|स्थिति/i.test(f.name) ? 'status' : every((v) => ISO.test(isoDate(v, lang))) ? 'date' : every((v) => MONEY.test(flat(v).trim())) ? 'money' : every((v) => typeof v === 'number') ? 'number' : every((v) => typeof v === 'boolean') ? 'check' : 'text';
    return { name: f.name, type: t, ...(t === 'status' && { options: [...new Set([...opts, ...vals].map((x) => flat(x).trim()).filter(Boolean))], listed: new Set(opts.map((x) => flat(x).trim()).filter(Boolean)).size }) };
  });
  if (!F.length) F = [{ name: W.name, type: 'text' }, { name: W.status, type: 'status', options: [W.opened, W.done] }, { name: W.notes, type: 'long' }];
  const R = rows.map((r) => F.map((f, i) => { const v = pick(r, f, i); return f.type === 'money' || f.type === 'number' ? (/\p{Nd}/u.test(flat(v)) ? num(v) : '') : f.type === 'check' ? !OFF.test(flat(v).trim()) : f.type === 'date' ? isoDate(v, lang) : f.type === 'status' ? flat(v).trim() : flat(v); }));
  return { F, R };
}

// What a status means: s needs someone to act, q is finished, r is everything between.
export const tone = (s) => {
  const t = String(s ?? '').toLowerCase().trim(), has = (w) => new RegExp('(?:^|[^\\p{L}])(?:' + w + ')', 'u').test(t);
  if (/^(?:not?|never|without)\s/.test(t) && !/^no.?show/.test(t)) return 'r';
  // Scripts without spaces between words, and Arabic, Hebrew and Hindi: found anywhere in the status.
  if (/期限切れ|期限超過|遅延|遅れ|未払|滞納|失敗|却下|要対応|至急|緊急|逾期|超时|逾時|未付|失败|拒绝|拒絕|紧急|緊急|阻塞|缺货|缺貨|متأخر|فشل|مرفوض|عاجل|محظور|غير مدفوع|באיחור|נכשל|נדחה|דחוף|חסום|לא שולם|विलंब|देरी|असफल|अस्वीकृत|तत्काल|बकाया/.test(t)) return 's';
  if (/^(?:未|不|待)|غير|لم |קרוב|לא |नहीं|अधूरा|まで|待ち/.test(t)) return 'r'; if (/済|完了|終了|返却|納品|完成|已|结束|結束|مكتمل|منجز|مدفوع|مغلق|تم |مسلّ?م|ملغى|منته|הושלם|שולם|נסגר|נמסר|בוטל|הסתיים|已?售出|売約|売却|تم البيع|נמכר|बिका|पूर्ण|पूरा|भुगतान हो|बंद|रद्द/.test(t)) return 'q';
  if (has('over ?due|late(?!\\p{L})|past due|unpaid|fail|block|error|reject|declin|denied|expired|missed|no.?show|urgent|critical|at risk|off track|stuck|broken|bounced|out of stock|problem|escalat|überfällig|verspätet|blockier|fehlgeschlagen|abgelehnt|dringend|en retard|urgente?(?!\\p{L})|refusé|rechazad|recusad|rifiutat|просроч|ошибк|отклон|срочно|impayé|bloqué|échou|vencid|atrasad|retrasad|bloquead|fallid|in ritardo|scadut|bloccat')) return 's';
  if (/\b(?:to be|partly|partially|part|half|almost|nearly|ready|awaiting|waiting|pending)\b/.test(t)) return 'r';
  return has('paid|done|closed|complete|collected|resolved|fixed|finished|deliver(?:ed|y complete)|shipped|sent back|returned|refunded|archived|cancell?ed|won(?!\\p{L})|lost|sold(?!er)|settled|received|solved|bezahlt|erledigt|abgeschlossen|fertig|geliefert|payée?(?!\\p{L})|terminé|livré|pagad|hecho|completad|cerrad|entregad|terminad|pago(?!\\p{L})|concluíd|fechad|pagat|completat|chius|consegnat|storniert|annulé|annullat|cancelad|remis|rendu(?!\\p{L})|réglé|restitu|devuelt|devolvid|vendue?s?(?!\\p{L})|vendid[oa]|vendut[oa]|verkauft|оплачен|закрыт|выполнен|готово|отменен|продан') ? 'q' : 'r';
};
// How a status is drawn: n (filled) is new or open, r (outlined) is under way. Without a word that says new, the first open choice is it.
export const chip = (s, options) => {
  const fresh = (o) => tone(o) === 'r' && /^(?:new|open|to.?do|not started|nouve(?:au|lle)|à faire|nuev[oa]|abiert[oa]|neu|offen|nov[oa]|abert[oa]|nuov[oa]|apert[oa]|новый|новая|открыт[оа]?|جديدة?|مفتوحة?|חדשה?|פתוחה?|新規|新着|新建|新|नया|नई)(?!\p{L})/iu.test(o), t = tone(s);
  return t === 'r' && (options.some(fresh) ? fresh(s) : s === options.find((o) => tone(o) === 'r')) ? 'n' : t;
};
// Late follows from the date alone: a real date gone by on a record that is neither finished nor still a draft.
export const late = (due, s, now) => /^\d{4}-\d\d-\d\d$/.test(due) && due < now && tone(s) !== 'q' && !/draft|brouillon|borrador|entwurf|rascunho|bozza|черновик|مسودة|טיוטה|下書き|草稿|मसौदा/i.test(s);
// One CSV cell. A leading = + - or @ would run as a formula in a spreadsheet, so it is quoted as text.
export const cell = (v) => (typeof v === 'number' ? String(v) : '"' + String(v ?? '').replace(/"/g, '""').replace(/^(?=\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20])/, "'") + '"');
// Saved records back into today's fields. Columns are matched by name; one that has gone is carried in x, so it returns with the field.
export const restore = (F, s, num) => {
  const L = Array.isArray(s) ? s : s && Array.isArray(s.r) ? s.r : null; if (!L) return null;
  const N = s.f && Array.isArray(s.f) ? s.f : F.map((f) => f.name), out = [], ids = new Set(), txt = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
  if (!F.some((f) => N.includes(f.name))) return null;
  for (const r of L) {
    if (!r || !Array.isArray(r.v) || (!s.f && r.v.length !== F.length)) continue;
    const x = Array.isArray(r.x) ? r.x.filter((p) => Array.isArray(p) && p.length === 2) : [];
    N.forEach((n, j) => { if (!F.some((f) => f.name === n) && r.v[j] != null && r.v[j] !== '') x.push([n, r.v[j]]); });
    const v = F.map((f) => { const j = N.indexOf(f.name), k = j < 0 ? x.findIndex((p) => p[0] === f.name) : -1, a = j >= 0 ? r.v[j] : k >= 0 ? x.splice(k, 1)[0][1] : ''; return f.type === 'check' ? a === true : f.type === 'money' || f.type === 'number' ? (typeof a === 'number' && Number.isFinite(a) ? a : /\d/.test(txt(a)) ? num(a) : '') : txt(a); });
    const id = Number.isSafeInteger(r.id) && r.id > 0 && !ids.has(r.id) ? r.id : 0; ids.add(id); out.push({ id, v, ...(x.length && { x }) });
  }
  if (L.length && !out.length) return null;
  let n = Math.max(0, ...ids); for (const r of out) r.id ||= ++n; return out;
};

// Minutes after midnight from 6.30pm, 19:00, 18h30 or 午後3時; null when it is not a time of day.
export const clock = (s) => {
  const m = /^(午前|上午|午後|下午)?\s?(\d{1,2})(?:\s?([:.h時点點时])\s?(\d\d)?\s?分?)?\s?(a\.?m\.?|p\.?m\.?|ص|م|uhr|h)?(?:\s?[-–—].*)?$/i.exec(String(s ?? '').trim()); if (!m || (!m[3] && !m[5]) || m[2] > 24 || m[4] > 59) return null;
  const half = m[1] || m[5] || '', pm = /^p|م|午後|下午/i.test(half); return (pm || /^a|ص|午前|上午/i.test(half) ? (m[2] % 12) + (pm ? 12 : 0) : +m[2]) * 60 + (+m[4] || 0);
};
// The statuses that end the work, so a past due date no longer makes them late. A known finished word says so. Where the model listed an order:
// a status the due date is named after ("Due back": Back) ends it, with those listed after it; else, with no finished word, the last of three or
// more does. Trouble never does, and nor does waiting or a priority.
export const finished = (F, DUE) => {
  const st = F.find((f) => f.type === 'status'); if (!st) return [];
  const done = st.options.filter((o) => tone(o) === 'q'), path = st.options.slice(0, st.listed).filter((o) => tone(o) !== 's'), name = DUE < 0 ? [] : F[DUE].name.toLowerCase().split(/[^\p{L}\p{M}]+/u);
  const met = path.findIndex((o) => !/^(?:due|date)$/i.test(o) && name.includes(o.toLowerCase())), last = path.at(-1);
  if (met > 0) return [...new Set([...done, ...path.slice(met)])];
  const going = /(?:^|[^\p{L}])(?:(?:in|on|to|re|en)(?!\p{L})|hold|paus|wait|pending|progress|ready|part|half|almost|active|open|book|confirm|schedul|plan|disput|review|check|low|medium|high|normal|cours|attente|curso|attesa|corso|aguard|espera|warten|arbeit)|中|待/iu;
  return DUE >= 0 && !done.length && path.length > 2 && !going.test(last) && chip(last, st.options) !== 'n' && !/priorit|severity|urgen|level|risk/i.test(st.name) ? [last] : done;
};
// The views a set of records can have, read from its fields: a status gives a board, a date an agenda, and the table is always there.
// It opens on the agenda when records have a time of day, else on the board for 2 to 7 statuses, else on the agenda when at least half have a
// date, else on the table. More than 100 records always open on the table.
export const plan = (F, R) => {
  const ST = F.findIndex((f) => f.type === 'status'), date = F.findIndex((f, i) => i && f.type === 'date'), DUE = F.findIndex((f) => f.type === 'date' && /due|deadline|expir|renew|fällig|frist|échéance|venc|scaden|prazo|plazo|entrega|consegna|retour|استحقاق|موعد|تسليم|יעד|תאריך סיום|期限|締切|納期|返却|到期|截止|अंतिम|नियत|срок/i.test(f.name)), DAY = DUE >= 0 ? DUE : date > 0 ? date : F.findIndex((f) => f.type === 'date');
  const said = (i) => R.map((r) => r[i]).filter((v) => v !== ''), TIME = DAY < 0 ? -1 : F.findIndex((f, i) => { const V = i && f.type === 'text' ? said(i) : []; return V.length > 0 && V.every((v) => clock(v) !== null) && !/need|taken|spent|total|durat|durée|dauer/i.test(f.name) && (V.some((v) => /[ap]\.?m\.?$/i.test(v.trim())) || /time|start|begin|arriv|slot|hour|heure|zeit|beginn|hora|\bor[ae]\b|orario|inizio|início|inicio|وقت|ساعة|שעה|時間|時刻|时间|समय/i.test(f.name)); });
  const SUB = F.findIndex((f, i) => i && i !== TIME && /^(text|email|phone)$/.test(f.type)), FIG = ['money', 'number'].map((k) => F.findIndex((f, i) => i && f.type === k)).find((i) => i > 0) ?? -1, steps = ST < 0 ? 0 : F[ST].options.length;
  return { DUE, DAY, TIME, SUB, FIG, DONE: finished(F, DUE), VIEWS: ['table', ...(ST < 0 ? [] : ['board']), ...(DAY < 0 ? [] : ['agenda'])], FIRST: R.length > 100 ? 'table' : TIME >= 0 ? 'agenda' : steps > 1 && steps < 8 ? 'board' : R.length && DAY >= 0 && R.filter((r) => ISO.test(r[DAY])).length * 2 >= R.length ? 'agenda' : 'table' };
};

// Runs in the page. Sent as source, so it may only use its arguments and num, tone, chip, late, clock, cell and restore.
function client({ F, SEED, U, ONE, MANY, KEY, OLD, W, X, AT, DUE, DAY, TIME, SUB, FIG, DONE, VIEWS, FIRST }) {
  const $ = (i) => document.getElementById(i), E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), w = (k, a) => W[k].replace('{}', () => a), LANG = AT || document.documentElement.lang || 'en', RTL = document.documentElement.dir === 'rtl', B = (s) => mark(s, RTL);
  // H gives one of our own words as HTML, marked as English where there is no translation; put shows it.
  const H = (k, a) => (X.includes(k) ? W[k].split('{}').map((x) => (x.trim() ? '<span lang="en" dir="ltr">' + E(x) + '</span>' : x)).join(B(a)) : B(w(k, a))), put = (el, k, a) => { el.innerHTML = H(k, a); };
  const ix = (t) => F.findIndex((f, i) => i && f.type === t), ST = F.findIndex((f) => f.type === 'status'), MO = ix('money'), CK = F.findIndex((f) => f.type === 'check' && tone(f.name) === 'q');
  const ADDS = MO > 0 && !/\b(?:rate|per|each|hourly|unit|average|avg|limit)\b|taux|horaire|unitaire|unitario|unitário|stundensatz|سعر الوحدة|単価|时薪|单价|單價/i.test(F[MO].name);
  const phone = matchMedia('(max-width:720px)');
  let D, n = 1, cur = null, flt = null, undo = null, timer, fresh = null, blank = null, was = null, pushed = false, unread = false, S = { i: DUE < 0 ? 0 : DUE, d: 1 }, view = FIRST; try { const v = localStorage.getItem(KEY + '-view'); if (VIEWS.includes(v)) view = v; } catch {}
  const rec = () => $(view === 'table' ? 'list' : 'cards');
  const seed = () => SEED.map((v) => ({ id: n++, v: [...v] }));
  const read = () => {
    let raw = null, got = null; unread = false; try { raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD); got = raw && restore(F, JSON.parse(raw), num); } catch { got = null; }
    if (raw && !got) { unread = true; try { localStorage.setItem(KEY + '-unread', raw); } catch {} }
    if (got) n = Math.max(0, ...got.map((r) => r.id)) + 1; D = got || seed();
    if (ST >= 0) for (const r of D) { const o = r.v[ST]; if (o && !F[ST].options.includes(o)) F[ST].options.push(o); }
  };
  const say = () => { put($('keep'), save.bad ? 'blocked' : unread ? 'unread' : 'here'); $('keep').className = save.bad || unread ? 'warn' : ''; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ f: F.map((f) => f.name), r: D.filter((r) => r.id !== fresh || !untouched(r)) })); save.bad = false; } catch { save.bad = true; } say(); };
  const untouched = (r) => blank && r.v.every((v, i) => v === blank[i]);
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = (n = 0) => { const d = new Date(); return iso(n ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + n) : d); };
  const day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(LANG, { day: 'numeric', month: 'short', ...(+m[1] === new Date().getFullYear() ? {} : { year: 'numeric' }) }) : s; };
  const cash = (v) => (AT ? local(v, U, AT) : (v < 0 ? '−' : '') + U + (/\w$/.test(U) ? ' ' : '') + Math.abs(v).toLocaleString(LANG, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }));
  const show = (f, v) => (v === '' || v == null ? '' : f.type === 'money' ? cash(v) : f.type === 'date' ? day(v) : f.type === 'check' ? W[v ? 'yes' : 'no'] : f.type === 'number' ? Number(v).toLocaleString(LANG) : String(v));
  const pill = (v) => '<i class="pill t-' + chip(v, F[ST].options) + '">' + B(v) + '</i>', ends = DONE.length > 0 || (ST < 0 && CK >= 0);
  const over = (r) => (ST >= 0 ? DONE.includes(r.v[ST]) || tone(r.v[ST]) === 'q' : CK >= 0 && r.v[CK] === true), total = (L) => L.reduce((s, r) => s + (+r.v[MO] || 0), 0), title = (r) => r.v[0] || w('untitled', ONE), behind = (r) => DUE >= 0 && !over(r) && late(r.v[DUE], ST < 0 ? '' : r.v[ST], today());
  // Replaces markup without losing the keyboard user's place.
  const fill = (el, html) => { const a = el.contains(document.activeElement) ? document.activeElement.dataset.k : null; el.innerHTML = html; if (a != null) el.querySelector('[data-k="' + a + '"]')?.focus({ preventScroll: true }); };

  const rows = () => {
    const q = fold($('q').value.trim()), { i, d } = S, t = F[i].type, opt = F[i].options, by = t === 'money' || t === 'number' || t === 'check' ? (x, y) => x - y : t === 'status' ? (x, y) => opt.indexOf(x) - opt.indexOf(y) : (x, y) => String(x).localeCompare(String(y), LANG, { numeric: true, sensitivity: 'base' });
    return D.filter((r) => r.id === fresh || ((flt == null || r.v[ST] === flt) && (!q || r.v.some((v, k) => F[k].type !== 'check' && (fold(show(F[k], v)).includes(q) || fold(v).includes(q)))))).sort((a, b) => (b.id === fresh) - (a.id === fresh) || (i === DUE && over(a) - over(b)) || (a.v[i] === '') - (b.v[i] === '') || by(a.v[i], b.v[i]) * d);
  };
  const figures = () => {
    const L = ends ? D.filter((r) => !over(r)) : D, out = [], bad = ST < 0 ? [] : F[ST].options.filter((o) => tone(o) === 's'), L2 = D.filter((r) => bad.includes(r.v[ST]) || behind(r)), one = bad.length === 1 && L2.every((r) => r.v[ST] === bad[0]);
    if (bad.length || L2.length) out.push([L2.length, (one ? E(AT ? bad[0] : bad[0].toLowerCase()) : H('attention')) + (ADDS && L2.length ? (/^ar/.test(AT) ? '\u060c ' : /^(?:ja|zh)/.test(AT) ? '\u3001' : ', ') + B(cash(total(L2))) : ''), L2.length ? 'hot' : '']);
    if (ends) out.push([L.length, H('open', D.length)]);
    if (ADDS) out.push([cash(total(L)), H(ends ? 'across' : 'sum', F[MO].name)]);
    const soon = DAY < 0 ? null : L.filter((r) => r.v[DAY] >= today() && /^\d{4}-/.test(r.v[DAY])).sort((a, b) => a.v[DAY].localeCompare(b.v[DAY]))[0]; if (soon) out.push([day(soon.v[DAY]), H('next', title(soon))]);
    $('figs').innerHTML = D.length ? out.map(([v, l, k]) => '<div' + (k ? ' class="' + k + '"' : '') + '><dt>' + l + '</dt><dd>' + B(v) + '</dd></div>').join('') : '';
  };
  const opts = (o, v) => (v && o.includes(v) ? '' : '<option value="">' + E(W.none) + '</option>') + o.map((x) => '<option value="' + E(x) + '"' + (x === v ? ' selected' : '') + '>' + E(x) + '</option>').join('');
  // Board and agenda are the same thing: records in groups, by status or by day. Each group is [heading, records, kind].
  const groups = (L) => {
    if (view === 'board') return (flt != null ? [flt] : [...F[ST].options, ...(L.some((r) => !r.v[ST]) ? [''] : [])]).map((o) => [o ? pill(o) : H('none'), L.filter((r) => r.v[ST] === o)]);
    const now = today(), G = new Map(), at = (r) => (TIME < 0 ? 0 : clock(r.v[TIME]) ?? 1441), near = (n) => { const s = new Intl.RelativeTimeFormat(LANG, { numeric: 'auto' }).format(n, 'day'); return s[0].toLocaleUpperCase(LANG) + s.slice(1); };
    for (const r of L) { const d = r.v[DAY], k = behind(r) ? '0' : !/^\d{4}-\d\d-\d\d$/.test(d) ? 'c' : d < now ? 'b' : 'a' + d; G.has(k) ? G.get(k).push(r) : G.set(k, [r]); }
    return [...G].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, l]) => {
      l.sort((a, b) => (k === 'c' ? 0 : a.v[DAY].localeCompare(b.v[DAY]) * (k === 'b' ? -1 : 1)) || at(a) - at(b)); if (k[1]) { const d = k.slice(1), [y, m, n] = d.split('-'), wd = new Date(+y, m - 1, +n).toLocaleDateString(LANG, { weekday: 'long' }), soon = d === now ? near(0) : d === today(1) ? near(1) : ''; return ['<b>' + B(soon || day(d)) + '</b> <span>' + B(wd) + (soon ? ' ' + B(day(d)) : '') + '</span>', l, 'day']; }
      return ['<b>' + H({ 0: 'overdue', b: 'earlier', c: 'undated' }[k]) + '</b>', l, k === '0' ? 'hot' : ''];
    });
  };
  const card = (r, kind) => {
    const v = r.v, own = (i) => i >= 0 && i !== 0 && v[i] !== '' && v[i] != null, named = (i, x) => '<span>' + B(F[i].name) + ' <b>' + x + '</b></span>', when = TIME >= 0 && v[TIME] ? B(v[TIME]) : '', ag = view === 'agenda';
    const facts = (own(FIG) ? (F[FIG].type === 'money' ? '<b>' + B(cash(v[FIG])) + '</b>' : named(FIG, B(show(F[FIG], v[FIG])))) : '') + (own(DAY) && kind !== 'day' ? named(DAY, B(day(v[DAY])) + (!ag && when ? ' ' + when : '')) + (!ag && behind(r) ? ' <b class="late">' + H('late') + '</b>' : '') : '');
    return '<li class="c' + (r.id === cur ? ' on' : '') + '" data-id="' + r.id + '">' + (ag && when ? '<b class="tm">' + when + '</b>' : '') + '<button type="button" class="cn" data-k="' + r.id + '"' + (r.id === cur ? ' aria-current="true"' : '') + '><span class="two">' + B(title(r)) + '</span></button>' + (own(SUB) ? '<p class="cs"><span class="two">' + (F[SUB].type === 'text' && !/\p{L}/u.test(v[SUB]) ? B(F[SUB].name) + ' ' : '') + B(v[SUB]) + '</span></p>' : '') + (facts ? '<p class="cf">' + facts + '</p>' : '')
      + (ST < 0 ? '' : '<label class="mv' + (ag && v[ST] ? ' pill t-' + chip(v[ST], F[ST].options) : '') + '"><span class="sr">' + E(F[ST].name) + ': ' + E(title(r)) + '</span><select data-k="m' + r.id + '">' + opts(F[ST].options, v[ST]) + '</select></label>') + '</li>';
  };
  const list = () => {
    const L = rows(), grid = view === 'table'; document.body.dataset.view = view; $('cards').dataset.many = D.length > 100; for (const b of $('views')?.children || []) b.setAttribute('aria-pressed', b.dataset.v === view);
    if (grid) { table(L); $('cards').innerHTML = ''; } else { $('list').innerHTML = $('foot').innerHTML = ''; fill($('cards'), L.length ? groups(L).map(([h, l, kind], i) => '<div class="g' + (kind ? ' ' + kind : '') + (l.length ? '' : ' no') + '" role="group" aria-labelledby="g' + i + '"><h2 id="g' + i + '">' + h + ' <small>' + l.length + '</small></h2><ul role="list">' + l.map((r) => card(r, kind)).join('') + '</ul></div>').join('') : ''); }
    if ($('sort').value !== String(S.i)) $('sort').value = S.i;
    const e = $('empty'), q = $('q').value || flt != null; $('table').hidden = !grid || !L.length; $('cards').hidden = grid || !L.length; e.hidden = !!L.length; e.className = q ? '' : 'first'; if (W.count) put($('sum'), 'count', L.length); else $('sum').textContent = L.length + ' ' + (L.length === 1 ? ONE : MANY); document.body.classList.toggle('bare', !D.length);
    if (!L.length) { put(e.querySelector('h2'), q ? 'noMatch' : 'empty', MANY); put(e.querySelector('p'), q ? 'noMatchText' : 'emptyText'); put(e.querySelector('button'), q ? 'showAll' : 'add', q ? MANY : ONE); if (!q) dispatchEvent(new Event('resize')); }
    if (ST >= 0) fill($('side'), [null, ...F[ST].options].map((o, i) => '<button type="button" data-k="' + (i - 1) + '" aria-pressed="' + (o === flt) + '">' + (o == null ? H('all') : B(o)) + ' <b>' + D.filter((r) => o == null || r.v[ST] === o).length + '</b></button>').join('')); figures();
  };
  const table = (L) => {
    const C = [...document.querySelectorAll('#head th')].map((h) => +h.dataset.i), sum = ADDS && L.length > 1;
    fill($('list'), L.map((r) => '<tr role="row" data-id="' + r.id + '"' + (r.id === cur ? ' class="on"' : '') + '>' + C.map((i, k) => { const f = F[i], v = r.v[i], c = document.querySelector('#head th[data-i="' + i + '"]').className; return k ? '<td role="cell" class="' + c + '">' + (i === ST ? (v ? pill(v) : '') : / sb/.test(c) ? '<span class="two">' + B(show(f, v)) + '</span>' : B(show(f, v)) + (i === DUE && behind(r) ? ' <b class="late">' + H('late') + '</b>' : '')) + '</td>' : '<th role="rowheader" scope="row" class="' + c + '"><button type="button" data-k="' + r.id + '"' + (r.id === cur ? ' aria-current="true"' : '') + '><span class="two">' + B(title(r)) + '</span></button></th>'; }).join('') + '</tr>').join(''));
    $('foot').innerHTML = sum ? '<tr role="row">' + C.map((i, k) => { const c = document.querySelector('#head th[data-i="' + i + '"]').className; return k ? '<td role="cell" class="' + c + '">' + (i === MO ? B(cash(total(L))) : '') + '</td>' : '<th role="rowheader" scope="row" class="' + c + '">' + H('total') + '</th>'; }).join('') + '</tr>' : '';
    for (const h of document.querySelectorAll('#head th')) +h.dataset.i === S.i ? h.setAttribute('aria-sort', S.d > 0 ? 'ascending' : 'descending') : h.removeAttribute('aria-sort');
  };
  // Half-width fields pair up; one left without a partner takes the whole row.
  const wide = F.map((f, i) => !i || f.type === 'long'); for (let i = 1; i < F.length; i++) if (!wide[i]) { if (i + 1 < F.length && !wide[i + 1]) i++; else wide[i] = true; }
  const link = (f, v) => (f.type === 'email' && /^[^\s@]+@[^\s@]+$/.test(v) ? '<a href="mailto:' + encodeURIComponent(v) + '">' + H('write') + '</a>' : f.type === 'phone' && /\d{3}/.test(v.replace(/\D/g, '')) ? '<a href="tel:' + v.replace(/[^\d+*#]/g, '') + '">' + H('call') + '</a>' : '');
  const field = (f, v, i) => {
    const a = (RTL ? ' dir="' + (/^(?:email|phone|money|number)$/.test(f.type) ? 'ltr' : 'auto') + '"' : '') + ' id="f' + i + '" data-i="' + i + '" aria-describedby="e' + i + '" ', num = f.type === 'money' || f.type === 'number'; if (f.type === 'check') return '<div class="fd ck' + (wide[i] ? ' w' : '') + '"><input type="checkbox"' + a + (v ? 'checked' : '') + '><label for="f' + i + '">' + E(f.name) + '</label></div>';
    const box = !i && f.type === 'text' ? '<textarea rows="1"' + a + '>\n' + E(v) + '</textarea>' : f.type === 'long' ? '<textarea' + a + '>\n' + E(v) + '</textarea>' : f.type === 'status' ? '<select' + a + '>' + opts(f.options, v) + '</select>' : '<input' + a + 'value="' + E(v) + '" autocomplete="off" type="' + (f.type === 'date' ? (v && !/^\d{4}-\d\d-\d\d$/.test(v) ? 'text' : 'date') : { email: 'email', phone: 'tel' }[f.type] || 'text') + '"' + (num ? ' inputmode="decimal"' : '') + '>';
    return '<div class="fd' + (wide[i] ? ' w' : '') + (i ? '' : ' nm') + '"><div class="lb"><label for="f' + i + '">' + E(f.name) + '</label>' + link(f, v) + '</div>' + (f.type === 'money' ? '<div class="mo"><span aria-hidden="true">' + E(U) + '</span>' + box + '</div>' : box) + '<p class="er" id="e' + i + '" role="alert"></p></div>';
  };
  // The name is a text area of one line that grows, so a long one is never cut.
  const grow = () => { const e = $('f0'); if (e?.tagName === 'TEXTAREA') { e.style.height = 'auto'; e.style.height = e.scrollHeight + 2 + 'px'; } };
  const detail = (focus) => {
    const r = D.find((x) => x.id === cur); document.body.classList.toggle('open', !!r); if (!r) { $('detail').innerHTML = ''; return; } was = [...r.v];
    $('detail').innerHTML = '<div class="dh"><button type="button" class="ghost back">' + H('back', MANY) + '</button><p id="saved">' + H('saves') + '</p><button type="button" class="ghost shut">' + H('close') + '</button></div><h2 class="sr" tabindex="-1">' + E(title(r)) + '</h2><form>' + F.map((f, i) => field(f, r.v[i], i)).join('') + '</form><div class="ac"><button type="button" class="ghost del">' + H('remove', ONE) + '</button><button type="button" class="ghost rev" hidden>' + H('revert') + '</button></div>'; $('detail').scrollTop = 0; grow();
    if (focus) $('f0').focus();
  };
  const toast = (m, u) => { undo = u; $('said').innerHTML = m; $('toast').hidden = false; clearTimeout(timer); timer = setTimeout(function off() { if ($('toast').matches(':hover,:focus-within')) timer = setTimeout(off, 2000); else $('toast').hidden = true; }, 10000); };
  // A record that was added and never filled in goes away by itself.
  const drop = () => { const i = D.findIndex((r) => r.id === fresh); if (i >= 0 && untouched(D[i])) D.splice(i, 1); fresh = null; };
  const push = () => { if (phone.matches && !pushed) try { history.pushState({ gb: 1 }, ''); pushed = true; } catch {} }, pop = () => { if (pushed) { pushed = false; try { history.back(); } catch {} } };
  const open = (id) => { if (id !== null && id === cur) return; drop(); if (id !== null) push(); cur = id; list(); detail(); if (!phone.matches) seek(); }, seek = () => { if (view !== 'table') $('cards').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  const shut = () => { pop(); const id = cur; open(null); (rec().querySelector('[data-k="' + id + '"]') || $('add')).focus(); };
  const add = () => { drop(); blank = F.map((f, i) => (f.type === 'status' ? flt ?? f.options[0] ?? '' : f.type === 'date' ? (i === DUE ? '' : today()) : f.type === 'check' ? false : '')); const r = { id: n++, v: [...blank] }; D.unshift(r); fresh = cur = r.id; $('q').value = ''; push(); list(); seek(); detail(true); };
  const set = (e) => {
    const i = e.target.dataset.i, r = D.find((x) => x.id === cur); if (i == null || !r) return; if (i === '0' && e.target.value.includes('\n')) e.target.value = e.target.value.replace(/\s*\n\s*/g, ' '); const f = F[i], v = e.target.value, isNum = f.type === 'money' || f.type === 'number', bad = isNum ? v.trim() !== '' && !/\p{Nd}/u.test(v) : e.target.validity && !e.target.validity.valid;
    if (e.type === 'change' || !bad) { if (bad) put($('e' + i), isNum ? 'badNumber' : 'badValue'); else $('e' + i).textContent = ''; bad ? e.target.setAttribute('aria-invalid', 'true') : e.target.removeAttribute('aria-invalid'); }
    if (bad && isNum) return; r.v[i] = f.type === 'check' ? e.target.checked : isNum ? (v.trim() === '' ? '' : num(v)) : v; if (isNum && e.type === 'change') e.target.value = r.v[i];
    if (e.type === 'change' && link(f, String(r.v[i])) !== (e.target.closest('.fd').querySelector('a')?.outerHTML || '')) { e.target.closest('.fd').querySelector('a')?.remove(); e.target.closest('.fd').querySelector('.lb')?.insertAdjacentHTML('beforeend', link(f, String(r.v[i]))); }
    if (i === '0') { $('detail').querySelector('h2').textContent = title(r); grow(); } $('detail').querySelector('.rev').hidden = r.v.every((x, k) => x === was[k]); save(); if (save.bad) $('saved').textContent = ''; else put($('saved'), 'saved'); list();
  };

  $('detail').addEventListener('input', set); $('detail').addEventListener('change', set); $('detail').addEventListener('submit', (e) => e.preventDefault()); $('detail').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'f0' && !e.isComposing) e.preventDefault(); });
  $('detail').addEventListener('click', (e) => {
    const r = D.find((x) => x.id === cur), b = e.target.closest('button'); if (!b || !r) return;
    if (b.matches('.back,.shut')) shut();
    if (b.matches('.rev')) { r.v = [...was]; save(); list(); detail(true); }
    if (b.matches('.del')) { const i = D.indexOf(r), k = rows().indexOf(r), id = r.id, empty = id === fresh && untouched(r); fresh = null; D.splice(i, 1); save(); pop(); cur = null; list(); detail(); const B = rec().querySelectorAll('button'); (B[Math.min(k, B.length - 1)] || $('add')).focus(); if (!empty) toast(H('deleted', title(r)), () => { D.splice(i, 0, r); cur = phone.matches ? null : id; return id; }); }
  });
  for (const el of [$('list'), $('cards')]) el.addEventListener('click', (e) => { const t = e.target.closest('[data-id]'); if (t && !e.target.closest('label')) { open(+t.dataset.id); if (phone.matches) $('detail').querySelector('h2').focus(); else if (e.detail === 0 && e.target.closest('button')) $('f0').focus(); else el.querySelector('[aria-current]')?.focus({ preventScroll: true }); } });
  for (const el of [$('list'), $('cards')]) el.addEventListener('keydown', (e) => { const B = [...el.querySelectorAll('button')], k = B.indexOf(document.activeElement); if (k < 0) return; const to = { ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: B.length - 1 }[e.key]; if (to == null || !B[to]) return; e.preventDefault(); B[to].focus(); if (cur !== null) open(+B[to].dataset.k); });
  // A card is moved with its status menu. When it is also open at the side, the field there does the work, so both stay the same.
  $('cards').addEventListener('change', (e) => {
    const id = +e.target.closest('[data-id]').dataset.id, r = D.find((x) => x.id === id), v = e.target.value; if (!r) return; const old = r.v[ST], f = id === cur && $('f' + ST);
    if (f) { f.value = v; f.dispatchEvent(new Event('change', { bubbles: true })); } else { r.v[ST] = v; save(); list(); }
    toast(B(title(r)) + ': ' + (v ? B(v) : H('none')), () => { const x = D.find((y) => y.id === id); if (x) x.v[ST] = old; return id; });
    const at = $('cards').querySelector('[data-k="m' + id + '"]') || $('cards').querySelector('button') || $('add'); at.focus({ preventScroll: true }); at.closest('.c')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  $('views')?.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; view = b.dataset.v; try { localStorage.setItem(KEY + '-view', view); } catch {} list(); seek(); });
  $('side')?.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { flt = +b.dataset.k < 0 ? null : F[ST].options[+b.dataset.k]; list(); } });
  $('head').addEventListener('click', (e) => { const h = e.target.closest('th'); if (h) { const i = +h.dataset.i; S = { i, d: i === S.i ? -S.d : F[i].type === 'money' || F[i].type === 'number' ? -1 : 1 }; list(); } });
  $('sort').onchange = () => { const i = +$('sort').value; S = { i, d: F[i].type === 'money' || F[i].type === 'number' ? -1 : 1 }; list(); };
  $('empty').querySelector('button').onclick = () => { if ($('q').value || flt != null) { $('q').value = ''; flt = null; list(); $('q').focus(); } else add(); };
  $('add').onclick = add; $('q').oninput = list; const back = () => { const id = undo?.(); undo = null; $('toast').hidden = true; save(); list(); detail(); (rec().querySelector('[data-k="' + id + '"]') || rec().querySelector('[aria-current]') || rec().querySelector('button') || $('add')).focus(); }; $('undo').onclick = back;
  $('wipe').onclick = () => { drop(); const old = D; D = seed(); cur = null; flt = null; unread = false; save(); list(); detail(); toast(H('wiped', MANY), () => { D = old; }); };
  $('out').onclick = () => { const t = '\ufeff' + [F.map((f) => cell(f.name)), ...D.filter((r) => r.id !== fresh || !untouched(r)).map((r) => r.v.map((v, i) => cell(F[i].type === 'check' ? W[v ? 'yes' : 'no'] : v)))].map((r) => r.join(',')).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = (MANY.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'records') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur !== null && !e.target.closest?.('#q')) shut(); if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !$('toast').hidden && !e.target.closest?.('input,textarea')) { e.preventDefault(); back(); } });
  addEventListener('popstate', () => { if (pushed) { pushed = false; open(null); } });
  // Another tab saved: show its records rather than writing over them.
  addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; read(); if (!D.some((r) => r.id === cur)) cur = null; list(); if (!$('detail').contains(document.activeElement)) detail(); });
  addEventListener('resize', grow); document.fonts?.ready?.then(grow);
  read(); say(); if (innerWidth > 1080 && view === 'table') cur = rows()[0]?.id ?? null; list(); detail();
}

export function app(look, brand, c, pics) {
  const l = { ...workLook(look) }, dark = !!l.dark, eng = isEnglish(l.lang), V0 = voice('app', WORDS, l, c.words), W = V0.W, say = V0.t, w = V0.p, { F, R } = normalFields(c, l.lang, W), given = eng ? flat(c.item).trim().toLowerCase() : flat(c.item).trim(), plural = eng && /[^siu]s$/.test(given) && !/(?:lens|gas|canvas|atlas)$/.test(given);
  const t0 = flat(c.title), item = !eng ? given || flat(c.items_name) || t0 : plural ? (/ies$/.test(given) ? given.slice(0, -3) + 'y' : /(?:ch|sh|x|ss)es$/.test(given) ? given.slice(0, -2) : given.slice(0, -1)) : given || 'record', many = flat(c.items_name) || (!eng ? t0 || item || flat(brand.name) : plural ? given : /(?:s|x|ch|sh)$/.test(item) ? item + 'es' : /[^aeiou]y$/.test(item) ? item.slice(0, -1) + 'ies' : item + 's');
  const mi = F.findIndex((f) => f.type === 'money'), raw = mi < 0 ? [] : arr(c.rows).map((r) => flat(Array.isArray(r) ? r[mi] : r?.[F[mi].name])), unit = currency(flat(c.unit).trim()) || raw.map((v) => v.match(new RegExp(`${COIN}|\\b[A-Z]{3}\\b`))?.[0]).find(Boolean) || (eng ? '$' : ''), t = flat(c.title) || many[0].toUpperCase() + many.slice(1);
  const st = F.findIndex((f) => f.type === 'status'), P = plan(F, R);
  // Columns in the order a person needs them: name, status, a detail, the figure, then the rest as room allows.
  const sub = F.findIndex((f, i) => i && /^(text|email|phone)$/.test(f.type)), fig = ['money', 'number', 'date'].map((k) => F.findIndex((f, i) => i && f.type === k)).find((i) => i > 0) ?? -1;
  const rank = [...new Set([0, st, sub, fig, ...F.map((f, i) => (f.type === 'date' ? i : -1)), ...F.map((_, i) => i)])].filter((i) => i >= 0 && F[i].type !== 'long').slice(0, 8);
  const cls = (i) => [`k${rank.indexOf(i)}`, i === st && 'st', i === sub && 'sb', i === fig && 'fg', /^(money|number)$/.test(F[i].type) && 'n'].filter(Boolean).join(' '), cols = [...rank].sort((a, b) => a - b);

  // Surfaces. Each look keeps its own frame: signal a poster band, press a masthead, lagoon and alloy separate panels.
  const id = look.id, panels = id === 'lagoon' || id === 'alloy', bar = id === 'signal' || dark ? look.heroBg : id === 'alloy' ? '#0f1116' : l.bg, barInk = on(bar, dark ? look.bg : id === 'signal' ? look.ink : l.ink, dark ? look.ink : '#ffffff');
  const paper = dark ? mix(l.bg, l.ink, 0.1) : '#ffffff', pick = id === 'press' ? paper : id === 'signal' ? mix(l.soft, paper, 0.35) : mix(dark ? l.ink : l.field, paper, 0.9), text = (c, ...on) => on.reduce((x, b) => ensure(x, b, 4.6), c);
  l.mut = text(l.mut, l.bg, paper, pick, l.soft); l.link = text(l.link, l.bg, paper); const act = contrast(l.field, bar) >= 1.9 ? [l.field, l.onField] : [barInk, bar], hot = dark ? l.ink : '#c0271b', apart = Math.hypot(...rgb(l.field).map((v, i) => v - rgb(hot)[i])) >= 60, fresh = apart ? l.field : dark ? mix(l.ink, paper, 0.35) : l.ink; // a lead colour close to the warning colour would hide it
  const colors = { bar, 'bar-ink': barInk, paper, picked: pick, act: act[0], 'act-ink': act[1], hot, 'hot-ink': on(hot), 'hot-text': text(hot, paper, pick, l.bg, l.soft), fresh, 'fresh-ink': on(fresh), quiet: text(mix(l.ink, paper, 0.3), paper, pick, l.soft), edge: mix(l.ink, l.bg, 0.5) };
  const r = Math.min(l.radius, 10), rb = l.radius > 10 ? 99 : l.radius, h1 = { porcelain: [46, 34], oxblood: [48, 36], signal: [84, 54], lagoon: [42, 32], alloy: [34, 28], press: [60, 42], orchard: [42, 32], velvet: [48, 36] }[id] || [40, 32], side = panels ? 20 : 28, V = Object.fromEntries(Object.keys(colors).map((k) => [k, `var(--${k})`]));

  const seed = ((seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1).toFixed(2), th = cols.map((i) => `<th role="columnheader" scope="col" data-i="${i}" class="${cls(i)}"><button type="button">${esc(F[i].name)}</button></th>`).join('');
  const body = `<header><strong>${logo(brand, pics, 1.6, 7)?.html || esc(brand.name)}</strong><label class="q"><span class="sr">${say('search')} ${esc(many)}</span><input id="q"${V0.miss.includes('search') ? ' lang="en"' : ''} type="search" placeholder="${esc(W.search)}" autocomplete="off"></label><button class="btn" id="add" type="button">${say('add', item)}</button></header>
<div class="top"><h1>${esc(t)}</h1><dl id="figs"></dl><div class="sp">${canvas(look, seed)}</div></div>
<div class="bar">${st < 0 ? '' : `<div id="side" role="group" aria-label="${esc(F[st].name)}"></div>`}<p id="sum" role="status"></p><div class="tools"><label class="so">${say('sort')} <select id="sort">${cols.map((i) => `<option value="${i}">${esc(F[i].name)}</option>`).join('')}</select></label>${P.VIEWS.length < 2 ? '' : `<div id="views" role="group" aria-label="${esc(W.view)}">${P.VIEWS.map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === P.FIRST}">${say(v)}</button>`).join('')}</div>`}</div></div>
<main class="ly"><section class="li" aria-label="${esc(many)}"><table id="table" role="table"><thead role="rowgroup"><tr role="row" id="head">${th}</tr></thead><tbody role="rowgroup" id="list"></tbody><tfoot role="rowgroup" id="foot"></tfoot></table><div id="cards" hidden></div><div id="empty" hidden><div class="pic">${canvas(look, seed)}</div><h2></h2><p></p><button class="btn" type="button"></button></div></section><section class="dt" id="detail" aria-label="${esc(W.details)}"></section></main>
<footer><p id="keep" role="status"></p><button type="button" id="out">${say('csv')}</button><button type="button" id="wipe">${say('wipe')}</button></footer><div id="toast" role="status" hidden><span id="said"></span><button type="button" id="undo">${say('undo')}</button></div>`;
  // Board and agenda share one card; how it is cut follows the way the look already sets its lists.
  const cut = { catalog: 'ruled', index: 'ruled', menu: 'slips', stubs: 'tickets', stickers: 'tickets', frames: 'frames' }[look.list] || 'panels', round = Math.min(l.radius, 18), heavy = l.weight > 700 ? 6 : 1, m = st < 0 ? '' : ' [m] 176px';
  const tear = '--a:0 calc(100% - 52px);--b:100% calc(100% - 52px)', at = '[data-view=agenda] ';
  const cards = `#cards{padding:${panels ? '4px 0' : `16px ${side}px`} 0}[data-view]:not([data-view=table]) .li{--g:var(--bg);width:100%;border-radius:0;box-shadow:none}
.g h2{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;overflow-wrap:anywhere}.g h2 b{font-weight:inherit}.g small,.g h2 span{font:400 15px/1.3 var(--body);letter-spacing:0;color:var(--ink)}.g ul{display:grid;gap:10px;align-content:start}.hot h2 b{color:${V['hot-text']}}
.c{position:relative;display:grid;gap:4px 14px;align-content:start;padding:14px;background:${V.paper};border-radius:${round}px;cursor:pointer;overflow-wrap:anywhere;contain-intrinsic-size:auto 130px}:where(#cards[data-many=true]) .c{content-visibility:auto}.cn{display:block;min-height:24px;padding:0;border:0;background:none;text-align:start;font-weight:600;cursor:pointer}.cn::after{content:"";position:absolute;inset:0}.cn:focus-visible{outline:0}.c.on{outline:2px solid var(--ink);outline-offset:-2px}.c:has(.cn:focus-visible){outline:3px solid var(--link);outline-offset:-3px}@media(hover:hover){.c:hover .cn{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}}
.cs{font-size:15px;color:var(--mut)}.cf{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:15px;color:var(--mut);font-variant-numeric:lining-nums tabular-nums}.cf b{font-weight:600;color:var(--ink)}.tm{font:var(--dw) 20px/1.2 var(--display);letter-spacing:var(--dt);font-variant-numeric:lining-nums}
.mv{position:relative;z-index:1;display:flex;align-items:center;margin:8px -14px -14px;padding:3px 14px;border-top:1px solid var(--line);cursor:pointer}.mv.pill{margin:0;padding:0 11px;border:0}.mv.t-q{padding-inline:0}.mv select{appearance:none;flex:1;height:44px;padding:0;padding-inline-end:22px;border:0;font-size:15px;text-overflow:ellipsis;cursor:pointer;background:linear-gradient(45deg,transparent 50%,currentColor 50%) right 7px center/6px 6px no-repeat,linear-gradient(-45deg,transparent 50%,currentColor 50%) right 1px center/6px 6px no-repeat}.mv select:focus-visible{outline-offset:-2px}[dir=rtl] .mv select{background-position:left 1px center,left 7px center}.mv.pill select{height:36px}@media(pointer:coarse){.mv.pill select{height:44px}}
[data-view=board] #cards{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(216px,1fr);gap:0 14px}[data-view=board] .g h2{position:sticky;top:0;z-index:2;padding:8px 0;background:var(--col,var(--g));font:600 15px/1.3 var(--body);letter-spacing:0}[data-view=board] .g:only-child ul{grid-template-columns:repeat(auto-fill,minmax(216px,1fr))}
[data-view=agenda] .g{display:grid;grid-template-columns:minmax(130px,200px) minmax(0,1fr);gap:0 28px;padding-block:18px;border-top:1px solid var(--line)}[data-view=agenda] .g:first-child{border-top:0;padding-top:0}[data-view=agenda] .g h2{display:block;position:sticky;top:12px;align-self:start;font-size:26px;line-height:1.15}[data-view=agenda] .g h2 b{display:block;margin-bottom:4px}
[data-view=agenda] .c{grid-template-columns:${P.TIME < 0 ? '' : '[t] 5.4em '}[n] minmax(0,1fr) [f] minmax(0,max-content)${m};align-items:center;contain-intrinsic-size:auto 76px}[data-view=agenda] :is(.tm,.cf,.mv){grid-row:1/3}[data-view=agenda] :is(.cn,.cs){grid-column:n}[data-view=agenda] .tm{grid-column:t}[data-view=agenda] .cf{grid-column:f}[data-view=agenda] .mv{grid-column:m;justify-self:end;max-width:100%}[data-view=agenda] .mv:not(.pill){margin:0;padding-block:0;border:0}
${{ // columns are panels with cards in them; a day is one panel of rows
    panels: `[data-view=board] .g{--col:color-mix(in srgb,var(--ink) 7%,var(--bg));background:var(--col);border-radius:var(--r);padding:4px 10px 10px}[data-view=agenda] .g,[data-view=agenda] .g:first-child{border:0;border-radius:var(--r);background:${V.paper};margin-bottom:12px;padding-block:14px 8px;padding-inline:20px 8px}[data-view=agenda] .g ul{gap:0}[data-view=agenda] .c{border-radius:0;padding-inline:12px}[data-view=agenda] .c+.c{border-top:1px solid var(--line)}[data-view=agenda] .c.on{outline:0;background:${V.picked}}`,
    // columns and lines of a printed page, no boxes
    ruled: `.g ul{gap:0}.c{background:none;border-radius:0;padding-inline:0;border-top:1px solid var(--line)}.c.on{outline:0;box-shadow:inset 0 4px var(--field)}[data-view=board] .mv{margin:0;padding:0;border:0}[data-view=board] .g{border-top:${heavy}px solid var(--ink)}[data-view=board] .g+.g{border-inline-start:1px solid var(--line);padding-inline-start:14px}[data-view=agenda] .g{border-top:${heavy > 1 ? 2 : 1}px solid var(--ink)}[data-view=agenda] .c:first-child{border-top:0;padding-top:4px}`,
    // order slips: a coloured top edge and a torn foot on the board, a coloured side in the agenda
    slips: `[data-view=board] .c{border-top:3px solid var(--field);padding-bottom:18px;-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/12px 100%}[data-view=board] .mv{margin-bottom:-10px;border-top-style:dashed;border-color:${V.edge}}[data-view=agenda] .c{border-inline-start:3px solid var(--field)}`,
    // tickets: a stub with the status, torn along a notched line
    tickets: `.c{background:var(--soft);${st < 0 ? '' : `${tear};--m:radial-gradient(circle 8px at var(--a),#0000 97%,#000),radial-gradient(circle 8px at var(--b),#0000 97%,#000);-webkit-mask:var(--m);-webkit-mask-composite:source-in;mask:var(--m);mask-composite:intersect`}}.mv{height:52px;border-top:2px dashed ${V.edge}}${st < 0 ? '' : `[data-view=agenda] .c{--a:calc(100% - 198px) 0;--b:calc(100% - 198px) 100%}[dir=rtl] [data-view=agenda] .c{--a:198px 0;--b:198px 100%}[data-view=agenda] .c::before{content:"";position:absolute;inset-block:10px;inset-inline-end:197px;border-inline-start:2px dashed ${V.edge}}`}[data-view=agenda] .mv{height:auto}`,
    // pictures on a wall: rim, mount, inner line
    frames: `[data-view=board] .g ul{gap:16px}.c{padding:20px;box-shadow:inset 0 0 0 1px var(--field),inset 0 0 0 7px var(--bg),inset 0 0 0 8px var(--line)}.c.on{outline-color:var(--field)}[data-view=board] .mv{margin:8px 0 -8px;padding-inline:0}` }[cut]}
@container(max-width:640px){[data-view=agenda] .g{display:block}[data-view=agenda] .g h2{position:static;display:flex;align-items:baseline;margin-bottom:12px}[data-view=agenda] .g h2 b{margin:0}${at}.c{grid-template-columns:minmax(0,1fr) auto}${at}:is(.tm,.cn,.cs){grid-column:1/-1;grid-row:auto}${at}.cf{grid-column:1;grid-row:auto}${at}.mv{grid-column:2;grid-row:auto}${cut === 'tickets' && st >= 0 ? `[data-view=agenda] .c{${tear};padding-bottom:4px}[dir=rtl] [data-view=agenda] .c{${tear}}[data-view=agenda] .c::before{inset:auto 12px 51px;border:0;border-top:2px dashed ${V.edge}}[data-view=agenda] .cf{margin-top:8px;align-content:center}[data-view=agenda] .mv{margin-top:8px;height:44px}` : ''}}
@media(max-width:720px){#cards{padding-inline:${panels ? 0 : 20}px}[data-view=board] #cards{display:block}[data-view=board] .g{padding-inline-start:0;border-inline-start:0;margin-bottom:20px}[data-view=board] .g.no{display:none}.mv select{font-size:16px}}`;
  const css = `
html,body{height:100%}body{display:flex;flex-direction:column;font-size:16px;line-height:1.4}
header{display:flex;align-items:center;gap:12px;padding:12px ${side}px;background:${V.bar};color:${V['bar-ink']}}header strong{font:var(--dw) ${Math.round(24 * look.scale ** 0.5)}px/1 var(--display);letter-spacing:var(--dt);margin-inline-end:auto;overflow-wrap:anywhere}
.btn{min-height:44px;padding:0 20px;border:0;border-radius:${rb}px;background:${V.act};color:${V['act-ink']};font-weight:600;cursor:pointer;transition:transform .15s ease-out;white-space:nowrap}.btn:active{transform:scale(.97)}#empty .btn{background:var(--field);color:var(--on)}
.q input{width:min(300px,30vw);height:44px;padding:0 16px;border:1px solid color-mix(in srgb,${V['bar-ink']} 50%,transparent);border-radius:${rb}px;background:transparent}.q input::placeholder{color:inherit;opacity:.78}header :focus-visible{outline-color:${V['bar-ink']}}
.top{--pt:26px;--sd:${side}px;display:flex;align-items:end;gap:18px 48px;padding:var(--pt) ${side}px 22px;background:${id === 'signal' ? V.bar : 'var(--bg)'};color:${id === 'signal' ? V['bar-ink'] : 'var(--ink)'}}h1{font-size:clamp(${h1[1]}px,${(h1[0] / 14.4).toFixed(2)}vw,${h1[0]}px);max-width:16em}
.sp{position:relative;flex:1 0 96px;align-self:stretch;min-height:72px;max-height:96px;margin:calc(var(--pt)*-1) 0 0;margin-inline-end:calc(var(--sd)*-1)${look.art === 'contour' ? ';--at:0 0 5' : ''}}.sp .art{position:absolute;inset:0}${id === 'press' ? '' : '@media(min-width:1081px){.sp{-webkit-mask:linear-gradient(90deg,transparent,#000 45%);mask:linear-gradient(90deg,transparent,#000 45%)}[dir=rtl] .sp{-webkit-mask:linear-gradient(-90deg,transparent,#000 45%);mask:linear-gradient(-90deg,transparent,#000 45%)}}'}
#figs{display:flex;flex-wrap:wrap;gap:14px 40px}#figs div{display:flex;flex-direction:column-reverse;justify-content:flex-end;max-width:15em}#figs dd{font:var(--dw) ${Math.round(28 * look.scale ** 0.45)}px/1.1 var(--display);letter-spacing:var(--dt);font-variant-numeric:lining-nums}#figs dt{font-size:15px;line-height:1.3;margin-top:4px;color:${id === 'signal' ? 'inherit' : 'var(--mut)'}}${id === 'signal' ? '' : `#figs .hot dd{color:${V['hot-text']}}`}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;padding:8px ${side}px;min-height:58px}.tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px 20px;margin-inline-start:auto;max-width:100%}#side{display:flex;flex-wrap:wrap;gap:4px;min-width:0;margin-inline-start:-3px;padding:3px}#side button{max-width:100%;overflow-wrap:anywhere;min-height:40px;padding:0 14px;border:0;border-radius:${rb}px;background:none;cursor:pointer}#side b{font-weight:400;font-variant-numeric:tabular-nums;color:var(--mut);padding-inline-start:5px}#side button:hover{background:var(--soft)}#side [aria-pressed=true]{background:var(--ink);color:var(--bg);font-weight:600}#side [aria-pressed=true] b{color:inherit}
#sum{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.so{display:none;font-size:15px;color:var(--mut);white-space:nowrap;margin-inline-start:auto}.so select{max-width:min(16em,56vw);text-overflow:ellipsis;height:40px;padding:0 4px;border:0;background:none;font-weight:600;color:var(--ink);cursor:pointer}#views{display:flex;max-width:100%;gap:2px;padding:2px;box-shadow:inset 0 0 0 1px ${V.edge};border-radius:${rb}px}#views button{min-width:0;overflow-wrap:anywhere;min-height:40px;padding:0 14px;border:0;border-radius:${rb && rb - 2}px;background:none;cursor:pointer}#views button:hover{background:var(--soft)}#views [aria-pressed=true]{background:var(--ink);color:var(--bg);font-weight:600}[data-view=board] .so{display:block}[data-view=agenda] .so{display:none!important}select option{background:${V.paper};color:var(--ink)}
.ly{flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);border-top:1px solid var(--line)}.open .ly{grid-template-columns:minmax(0,1fr) minmax(0,min(420px,48%))}.ly>*{overflow-y:auto}.li{align-self:start;max-height:100%;--g:${V.paper};background:var(--g);container-type:inline-size}.li::after{content:"";display:block;position:sticky;z-index:3;bottom:0;inset-inline-start:0;height:32px;background:linear-gradient(transparent,var(--g));pointer-events:none}.li:has(#foot tr)::after{display:none}
table{width:100%;border-collapse:separate;border-spacing:0;font-variant-numeric:lining-nums tabular-nums}[hidden]{display:none!important}
thead th{position:sticky;top:0;z-index:1;background:${V.paper};padding:0;border-bottom:1px solid var(--ink);text-align:start;font-weight:400}thead button{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 12px;border:0;background:none;color:var(--mut);font-size:15px;cursor:pointer;white-space:nowrap}thead button:hover,[aria-sort] button{color:var(--ink)}[aria-sort] button{font-weight:600}
thead button::after{content:"";width:9px;height:6px;background:currentColor;clip-path:polygon(0 100%,50% 0,100% 100%);opacity:0}[aria-sort] button::after{opacity:1}[aria-sort=descending] button::after{transform:scaleY(-1)}thead button:hover::after{opacity:.6}
tbody th,tbody td,tfoot th,tfoot td{padding:0 12px;height:${id === 'alloy' ? 46 : 50}px;border-bottom:1px solid var(--line);text-align:start;font-weight:400;max-width:17em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}tr>:first-child{padding-inline-start:${side}px}thead tr>:first-child{padding-inline-start:${side - 12}px}tr>:last-child{padding-inline-end:${side}px}thead tr>:last-child{padding-inline-end:${side - 12}px}
tbody tr{cursor:pointer}tbody button{display:block;width:100%;height:100%;padding:0;border:0;background:none;text-align:start;font-weight:600;cursor:pointer}.two{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal;overflow-wrap:break-word}tbody button:focus-visible{outline:0}tbody tr:has(button:focus-visible){outline:3px solid var(--link);outline-offset:-3px}tbody tr:hover>*{background:var(--soft)}tbody tr.on>*{background:${V.picked}}tbody td{color:var(--mut)}tbody .n,tbody .fg{color:var(--ink)}
.n{text-align:end}[dir=rtl] .n{text-align:right}tr>.n:not(:last-child){padding-inline-end:28px}thead tr>.n:not(:last-child){padding-inline-end:16px}.n button{flex-direction:row-reverse}tfoot th,tfoot td{position:sticky;bottom:0;z-index:1;height:${(id === 'alloy' ? 46 : 50) + 24}px;padding-top:24px;border:0;background:linear-gradient(transparent,var(--g) 24px);font-weight:600}.late{font-weight:600;color:var(--ink)}
.pill{display:inline-flex;align-items:center;gap:7px;font-style:normal;font-size:15px;line-height:1;padding-block:6px;padding-inline:9px 11px;border-radius:${rb}px;color:var(--ink);box-shadow:inset 0 0 0 1px ${V.edge}}.pill::before{content:"";flex:none;width:9px;height:9px;border:2px solid;border-radius:9px}.t-n{background:${V.fresh};color:${V['fresh-ink']};box-shadow:none}.t-s{box-shadow:none;background:${V.hot};color:${V['hot-ink']};font-weight:600}.t-s::before{border:0;border-radius:0;width:10px;height:9px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%)}.t-q{padding-inline:0;box-shadow:none;color:${V.quiet}}.t-q::before{border:0;border-radius:0;width:11px;background:currentColor;clip-path:polygon(0 52%,14% 37%,37% 62%,86% 5%,100% 20%,38% 94%)}
${[2, 3, 4, 5, 6, 7].map((k) => `@container(max-width:${[0, 0, 560, 560, 680, 820, 940, 1080][k]}px){.k${k}{display:none}}`).join('')}
@container(max-width:560px){thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}table,tbody{display:block}tbody tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 14px;padding:12px ${panels ? 16 : 20}px;border-bottom:1px solid var(--line);align-items:center}tbody tr>*,tbody tr>:first-child,tbody tr>:last-child,tbody tr>.n:not(:last-child){height:auto;padding:0;border:0;max-width:none}tbody .k0{grid-area:1/1}tbody .st{grid-area:1/2;justify-self:end}tbody .sb{display:block;grid-area:2/1;font-size:15px}tbody .fg{display:block;grid-area:2/2;text-align:end;font-weight:600}tbody button{font-size:17px;min-height:24px}tbody tr:hover>*,tbody tr.on>*{background:none}tbody tr:hover{background:var(--soft)}tbody tr.on{background:${V.picked}}tfoot{display:none}}
@container(min-width:561px){tr>.k0{min-width:9em}tr>.sb{min-width:7em}}@container(min-width:561px) and (max-width:900px){tbody td:not(.sb,.st){max-width:11em}}
@media(hover:none){tbody tr:hover>*{background:none}}
${cards}
#empty{padding:clamp(32px,7vh,72px) 24px;display:grid;justify-items:center;text-align:center;gap:10px}.pic{display:none}.first .pic{display:block;width:min(420px,100%);height:170px;margin-bottom:18px;border-radius:var(--r);overflow:hidden}#empty h2{font-size:${Math.round(32 * look.scale ** 0.6)}px}#empty p{color:var(--mut);max-width:26em;margin-bottom:10px}.bare .bar{display:none}
.dt{background:${panels ? V.paper : 'var(--bg)'};border-inline-start:1px solid var(--line);padding:0 ${side}px 32px}body:not(.open) .dt{display:none}.dh{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;margin-inline:-6px;padding-inline:6px;background:inherit;font-size:15px;color:var(--mut)}.dh .ghost{color:var(--ink);margin-inline-end:-14px}
.dt form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 14px;margin-top:4px}.w{grid-column:1/-1}.lb{display:flex;justify-content:space-between;gap:10px;font-size:15px;color:var(--mut);min-height:24px;align-items:center;margin-bottom:5px}.lb a{color:var(--link);text-underline-offset:3px;padding-block:1px;min-height:24px}
.dt input:not([type=checkbox]),.dt textarea,.dt select{display:block;width:100%;height:46px;padding:0 12px;font-size:16px;color:var(--ink);background-color:${dark && !panels ? 'transparent' : V.paper};border:1px solid ${V.edge};border-radius:${r}px;font-variant-numeric:lining-nums tabular-nums}.dt textarea{height:auto;min-height:96px;padding-block:10px;resize:vertical;line-height:1.5}.dt [aria-invalid]{border:2px solid ${V['hot-text']}!important}.er{color:${V['hot-text']};font-size:15px;line-height:1.3}.er:not(:empty){margin-top:5px}
.dt select{appearance:none;padding-inline-end:34px;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(-45deg,transparent 50%,currentColor 50%);background-size:6px 6px;background-position:right 19px center,right 13px center;background-repeat:no-repeat}[dir=rtl] .dt select{background-position:left 13px center,left 19px center}
.dt .nm textarea{min-height:54px;padding-block:11px;resize:none;overflow:hidden}.dt .nm input{height:54px}.dt .nm input,.dt .nm textarea{font:var(--dw) ${Math.round(25 * look.scale ** 0.5)}px/1.2 var(--display);letter-spacing:var(--dt)}.mo{position:relative}.mo span{position:absolute;inset-block:0;inset-inline-start:13px;display:grid;place-items:center;color:var(--mut)}.dt .mo input{padding-inline-start:calc(${Math.min(span(unit), 6)}ch + 18px)}.ck{display:flex;align-items:center;gap:10px;min-height:46px;align-self:end}.ck label{padding-block:10px;flex:1;cursor:pointer}.ck input{flex:none;width:24px;height:24px;accent-color:${ensure(l.field, paper, 3)}}
.ac{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px;justify-content:space-between;margin-inline:-14px}.ghost{min-height:44px;padding:0 14px;border:0;background:none;border-radius:${rb}px;cursor:pointer;font-weight:600}.ghost:hover{background:var(--soft)}.del{color:${V['hot-text']}}.dh .back{display:none}
footer{display:flex;flex-wrap:wrap;gap:0 22px;align-items:center;padding:4px ${side}px;border-top:1px solid var(--line);font-size:15px;color:var(--mut)}footer p{margin-inline-end:auto;padding-block:6px}.warn{color:var(--ink);font-weight:600}footer button{border:0;background:none;min-height:40px;padding:0;text-decoration:underline;text-underline-offset:4px;cursor:pointer}footer button:hover{color:var(--ink)}
#side button:active,#views button:active,.ghost:active,footer button:active,#toast button:active{opacity:.65}
#toast{position:fixed;inset-inline:0;margin-inline:auto;width:max-content;max-width:calc(100% - 32px);bottom:64px;z-index:5;display:flex;gap:18px;align-items:center;padding:6px 8px;padding-inline-start:20px;background:var(--ink);color:var(--bg);border-radius:${rb}px;box-shadow:0 18px 40px -14px rgb(0 0 0/.6)}#toast span{overflow-wrap:anywhere}#toast button{min-height:40px;border:0;background:none;font-weight:700;text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:0 12px}#toast :focus-visible{outline-color:var(--bg);outline-offset:-3px}
${{ porcelain: 'header{border-bottom:1px solid var(--line)}#figs div+div{border-inline-start:1px solid var(--line);padding-inline-start:40px}.top{--pt:28px;padding-bottom:20px}',
    oxblood: '.top{--pt:14px;padding-bottom:26px}#figs dd{color:var(--field)}.ly{border-top:0}thead th{border-color:var(--field)}',
    signal: '.top{--pt:6px;padding-bottom:20px}h1{line-height:.95}#side [aria-pressed=true]{background:var(--ink)}thead th{border-bottom-width:3px}.ly{border-top:0}#figs dd{font-size:42px;line-height:1}',
    lagoon: '.top{--pt:12px;padding-bottom:18px}.ly{border:0;gap:12px;padding:0 12px 8px}.li,.dt{border-radius:var(--r);border:0}thead th{border-color:var(--line)}footer{border:0}',
    alloy: '.top{--pt:20px;padding-bottom:12px;align-items:center}.ly{border:0;gap:12px;padding:0 20px 8px}.li,.dt{border-radius:var(--r);border:0}.li{box-shadow:0 0 0 1px var(--line)}.dt{box-shadow:0 0 0 1px var(--line)}thead th{border-color:var(--line)}footer{border:0}#figs dd{font-size:24px}#figs{gap:10px 32px}',
    press: 'header{border-bottom:6px solid var(--ink)}.top{--pt:24px;padding-bottom:20px}h1{line-height:.92}tbody tr.on>:first-child{box-shadow:inset 4px 0 var(--field)}[dir=rtl] tbody tr.on>:first-child{box-shadow:inset -4px 0 var(--field)}@container(max-width:560px){tbody tr.on>:first-child{box-shadow:none!important}tbody tr.on{box-shadow:inset 4px 0 var(--field)}[dir=rtl] tbody tr.on{box-shadow:inset -4px 0 var(--field)}}.ly{border-top:0}thead th{border-top:1px solid var(--ink);border-bottom-width:2px}#figs dd{font-size:32px}' }[id] || ''}
@media(max-width:720px){html,body{height:auto}body{min-height:100svh}body.open{overflow:hidden}header{flex-wrap:wrap;padding:12px 20px}.q{order:3;flex:1 0 100%}.q input{width:100%}.top{--pt:20px;--sd:20px;padding:20px 20px 18px}#figs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 20px;width:100%;margin-top:4px}#figs div,#figs div+div{border:0;padding:0;max-width:none}#figs dd{font-size:${Math.round(26 * look.scale ** 0.45)}px}#figs dt{overflow-wrap:anywhere}
.bar{padding:6px 20px}.tools{display:contents}#views{order:1;flex:1 0 100%}#views button{flex:1}.li::after{display:none}tfoot th,tfoot td{position:static}#side{order:2;flex:1 0 100%}.ly,.open .ly{grid-template:auto/minmax(0,1fr);flex:1 0 auto;align-items:start}.ly>*{overflow:visible}.li{overflow:clip;max-height:none}.open .dt{position:fixed;inset:0;z-index:4;overflow-y:auto;overscroll-behavior:contain;border:0;border-radius:0;padding-inline:20px;background:${panels ? V.paper : 'var(--bg)'}}.dh .back{display:block;margin:0 -14px}.dh .shut{display:none}.dt form{gap:16px 12px}footer{padding:10px 20px}footer p{flex:1 0 100%}#toast{bottom:20px}}
@media(max-width:1080px){.top{flex-wrap:wrap}.sp{order:-1;flex:1 0 100%;margin-inline-start:calc(var(--sd)*-1)}#figs{flex:1 0 100%}.open .so{display:flex;align-items:center;flex:none}}@media(max-width:560px){.so{display:block}#sum{position:static;width:auto;height:auto;clip-path:none;font-weight:600}}
@media(max-height:640px) and (min-width:721px){.top{--pt:12px;padding-bottom:12px}}@media(max-height:640px) and (min-width:721px) and (max-width:1080px){.sp{display:none}}
@media print{html,body{height:auto;display:block}header,.bar,.dt,.sp,footer,#toast{display:none!important}.ly,.open .ly{display:block}.ly>*,.li{overflow:visible;max-height:none;container-type:normal}tr,.c{break-inside:avoid}thead th,tfoot th,tfoot td,.g h2{position:static!important}.li::after{display:none!important}[data-view] #cards{display:block}.c{content-visibility:visible;-webkit-mask:none!important;mask:none!important}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;
  const js = `{const num=${num};
const tone=${tone};
const chip=${chip};
const late=${late};
const clock=${clock};
const cell=${cell};
const mark=${mark};
const fold=${fold};
const local=${local};
const restore=${restore};
(${client})(${json({ F, SEED: R, U: unit, ONE: item, MANY: many, KEY: 'gb-' + seedOf(`${brand.name}|${given || t}`).toString(36), OLD: 'gb-' + seedOf(brand.name + item + F.map((f) => f.name).join()).toString(36), W, X: V0.miss, AT: l.loc && l.loc !== 'en' ? l.loc : '', ...P })});}
${runtime([look.art])}`;
  return shell({ ...l, heroBg: bar }, { title: `${brand.name} ${t}`, description: flat(c.text), css, body, script: js, colors });
}
