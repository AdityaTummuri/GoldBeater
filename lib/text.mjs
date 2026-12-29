// Tidies words: typographic quotes, no emoji, no stray arrows. Runs in Node and in the browser.
import { safeUrl } from './page.mjs';

export const RAW = new Set(['url', 'src', 'install', 'usage', 'code', 'command', 'commands', 'options', 'csv', 'date', 'value', 'group', 'unit', 'email', 'phone', 'labels', 'lang', 'values', 'requires', 'backdrop']);
const EMO = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
// Real HTML tags only, so "List<String>" and "if a <b then" keep their words.
const TAG = /<\/?(?:a|abbr|article|aside|b|big|blockquote|body|br|button|canvas|center|code|dd|details|div|dl|dt|em|embed|figcaption|figure|font|footer|form|h[1-6]|head|header|hr|html|i|iframe|img|input|ins|kbd|label|li|link|main|mark|meta|nav|object|ol|option|p|path|pre|s|script|section|select|small|source|span|strike|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|title|tr|tt|u|ul|video)(?:\s[^<>]*|\/)?>/gi;
// Lists where a blank holds a place: dropping it would shift everything after it.
const PLACED = new Set(['rows', 'columns', 'hours', 'next', 'lines', 'fields']);
// Code is kept exactly as written: it steps aside while the words around it are tidied.
function tidy(s, key, lang) {
  if (!s.includes('`')) return polish(s, key, lang);
  const kept = [], t = polish(s.replace(/[\uE000\uE001]/g, '').replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => `\uE000${kept.push(m) - 1}\uE001`), key, lang);
  return t.replace(/\uE000(\d+)\uE001/g, (_, i) => kept[i]);
}
// Quote marks for the languages that do not use “ ”. A straight quote in the content is turned into the right one.
const QUOTES = { fr: ['«\u00a0', '\u00a0»'], de: ['„', '“'], es: ['«', '»'], it: ['«', '»'], ru: ['«', '»'], uk: ['«', '»'], el: ['«', '»'], no: ['«', '»'], nb: ['«', '»'], ar: ['«', '»'], fa: ['«', '»'], ja: ['「', '」'], pl: ['„', '”'], cs: ['„', '“'], sk: ['„', '“'], ro: ['„', '”'], hu: ['„', '”'], bg: ['„', '“'], sv: ['”', '”'], fi: ['”', '”'] };
function polish(s, key, lang = '') {
  if (key === 'text' || key === 'summary') s = s.replace(/\r/g, ''); let t = s.replace(EMO, (m) => (/[\u00a9\u00ae\u2122\u3030\u303d\u3297\u3299\u203c\u2049]/.test(m) ? m : '')).replace(TAG, '').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
  t = t.replace(/(?:→|->)$/, ''); if (t.endsWith('»') && t.split('»').length > t.split('«').length) t = t.slice(0, -1); // a closing » stays when it has its «
  t = t.trimEnd();
  const [q1, q2] = QUOTES[lang.split('-')[0]] || ['“', '”']; if (lang.startsWith('he')) t = t.replace(/(?<=\p{L})"(?=\p{L}(?!\p{L}))/gu, '״');
  t = t.replace(/\.\.\./g, '…').replace(/(^|[\s([{—-])"/g, `$1${q1}`).replace(/"/g, q2).replace(/(^|[\s([{“])'(?=\S)/g, '$1‘').replace(/'/g, '’').replace(/‘(\d\ds)/g, '’$1');
  if (key === 'hours') t = t.replace(/(\d|am|pm|noon|midnight)\s?-\s?(?=\d|noon|midnight)/gi, '$1–').replace(/(?<=[a-z]{3})\s?-\s?(?=[A-Z])/g, '–');
  if (/title|name|label|cta|tagline/.test(key) && !/^de/.test(lang) && t.length > 12 && /[A-Z]/.test(t) && t === t.toUpperCase() && /\s/.test(t)) t = t[0] + t.slice(1).toLocaleLowerCase(lang.startsWith('und') ? [] : lang || 'en');
  if (lang.startsWith('fr')) t = t.replace(/ (?=[;:!?»%€])/g, '\u00a0').replace(/« /g, '«\u00a0'); // a line never starts with one of these
  t = t.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)([a-z]*)\s?-\s?(?=(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))/g, '$1$2–');
  return t.replace(/[ \t]{2,}/g, ' ').trim();
}
export const clean = (v, k = '', md = false, lang = '') => (typeof v === 'string' ? (RAW.has(k) ? v : md ? v.replace(EMO, '').trim() : tidy(v, k, lang)) : Array.isArray(v) ? v.map((x) => clean(x, k, md, lang)).filter((x) => x !== '' || PLACED.has(k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, RAW.has(a) ? b : clean(b, a, md, lang)])) : v);


// Reads a number the way people write it: $1,200.50, 1.234,56, 1 234,56, (50), −50, 1.2M.
export const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '').trim().replace(/[٠-٩۰-۹०-९๐-๙０-９]/g, (c) => { const n = c.charCodeAt(0); return n - [0x660, 0x6f0, 0x966, 0xe50, 0xff10].find((z) => n >= z && n < z + 10); }).replace(/٫/g, '.').replace(/٬/g, ''); if (/^[+-]?[\d.]+e[+-]?\d+$/i.test(s)) return Number(s);
  const neg = /^\(.*\)$/.test(s) || /^\D*[-−]/.test(s), mul = { k: 1e3, K: 1e3, M: 1e6, B: 1e9, Mio: 1e6, Mrd: 1e9, Md: 1e9, 千: 1e3, 万: 1e4, 萬: 1e4, 億: 1e8, 亿: 1e8, ألف: 1e3, مليون: 1e6, مليار: 1e9 }[(s.match(/\d\s?([kKMB]\b|(?:Mio|Mrd|Md)\b|[千万萬億亿]|ألف|مليون|مليار)/) || [])[1]] || 1;
  s = s.replace(/[^\d.,]/g, ''); const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if ((c > d && !/^\d{1,3}(,\d{3})+$/.test(s)) || /\..*\./.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  const n = parseFloat(s) * mul; return Number.isFinite(n) ? (neg ? -n : n) : 0;
};

// Markdown. literal() is for names, which must never act as markup; inline() and blocks() are for words that may
// hold simple Markdown: code, bold and links work, raw HTML and script links do not, and nothing stays open at the end.
const flat = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const literal = (s) => flat(s).replace(/[\\`*[\]<]|&(?=#?\w+;)|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])|~(?=~)|!(?=\[)/gu, (c) => (c === '<' ? '&lt;' : c === '&' ? '&amp;' : '\\' + c)).replace(/^([-+=#>|])/, '\\$1').replace(/^(\d+)([.)])/, '$1\\$2').replace(/(\s)(#+)$/, '$1\\$2');
const dest = (u) => (/^[\w./#?~-][^:&%]*$/.test(u) || safeUrl(u) ? u : '#');
const words = (s) => s.replace(/<(?=[a-z/!?])(?!(?:https?:\/\/|mailto:)[^\s<>]*>)/gi, '&lt;').replace(/(\]\(\s*)([^\s)]+)/g, (m, a, u) => a + dest(u)).replace(/^([\s>]*\[[^\]]*\]:\s*)(\S+)/, (m, a, u) => a + dest(u)).replace(/\](\(\s*|:\s*)$/, ']\\$1');
function row(s) {
  const runs = new Map(); for (const m of s.matchAll(/`+/g)) (runs.get(m[0].length) || runs.set(m[0].length, []).get(m[0].length)).push(m.index);
  let out = '', from = 0, i = 0;
  while (i < s.length) {
    if (s[i] === '\\') { i += 2; continue; } if (s[i] !== '`') { i++; continue; }
    let n = 1; while (s[i + n] === '`') n++; const L = runs.get(n) || []; L.from ??= 0; while (L[L.from] < i + n) L.from++; const end = L[L.from];
    out += words(s.slice(from, i)); if (end !== undefined) { out += s.slice(i, end + n); i = end + n; } else { out += '\\`'.repeat(n); i += n; } from = i;
  }
  return out + words(s.slice(from));
}
export const inline = (s) => row(flat(s)).replace(/^(?=~~~|#{1,6}\s|>)/, '\\');
export function blocks(s) {
  const out = []; let open = null;
  for (const r of String(s ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const m = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(r);
    if (open && r.trim() && r.search(/\S/) < open.pad) { out.push(' '.repeat(open.pad) + open.mark); open = null; }
    if (open) { out.push(r); if (m && m[2][0] === open.mark[0] && m[2].length >= open.mark.length && !m[3].trim()) open = null; } else if (m && !(m[2][0] === '`' && m[3].includes('`'))) { open = { mark: m[2], pad: m[1].length }; out.push(m[1] + m[2] + m[3].replace(/[^\w+#. -]/g, '')); } else out.push(row(r));
  }
  if (open) out.push(' '.repeat(open.pad) + open.mark); return out.join('\n').trim();
}
export const cell = (s) => inline(s).replace(/\\*\|/g, '\\|');
const fence = (s, min) => '`'.repeat(Math.max(min, ...(s.match(/`+/g) || []).map((x) => x.length + 1)));
export const codeCell = (s) => { const t = flat(s), f = fence(t, 1), p = /^`|`$/.test(t) ? ' ' : ''; return t ? `${f}${p}${t}${p}${f}`.replace(/\\*\|/g, '\\|') : ''; };
export const codeBlock = (s, lang) => { const f = fence(s, 3); return `${f}${/^[\w+#.-]{1,30}$/.test(lang) ? lang : ''}\n${s}\n${f}`; };
