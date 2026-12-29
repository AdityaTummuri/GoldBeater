// Tidies words: typographic quotes, no emoji, no stray arrows. Runs in Node and in the browser.
export const RAW = new Set(['url', 'install', 'usage', 'code', 'command', 'commands', 'options', 'csv', 'date', 'value', 'group', 'unit', 'email', 'phone', 'labels', 'lang', 'values', 'requires']);
const EMO = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
function tidy(s, key) {
  if (key === 'text' || key === 'summary') s = s.replace(/\r/g, ''); let t = s.replace(EMO, (m) => (/[\u00a9\u00ae\u2122]/.test(m) ? m : '')).replace(/\s*(?:→|->|»)\s*$/, '').replace(/<\/?[a-z][^>]*>/gi, '').replace(/\*\*(.+?)\*\*/g, '$1');
  t = t.replace(/\.\.\./g, '…').replace(/(^|[\s([{—-])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([{“])'(?=\S)/g, '$1‘').replace(/'/g, '’').replace(/‘(\d\ds)/g, '’$1');
  if (key === 'hours') t = t.replace(/(\d|am|pm|noon|midnight)\s?-\s?(?=\d|noon|midnight)/gi, '$1–').replace(/([a-z]{3,})\s?-\s?(?=[A-Z])/g, '$1–');
  if (/title|name|label|cta|tagline/.test(key) && t.length > 12 && /[A-Z]/.test(t) && t === t.toUpperCase() && /\s/.test(t)) t = t[0] + t.slice(1).toLowerCase();
  t = t.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)([a-z]*)\s?-\s?(?=(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))/g, '$1$2–');
  return t.replace(/[ \t]{2,}/g, ' ').trim();
}
export const clean = (v, k = '', md = false) => (typeof v === 'string' ? (RAW.has(k) ? v : md ? v.replace(EMO, '').trim() : tidy(v, k)) : Array.isArray(v) ? v.map((x) => clean(x, k, md)).filter((x) => x !== '' || k === 'rows') : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, RAW.has(a) ? b : clean(b, a, md)])) : v);


// Reads a number the way people write it: $1,200.50, 1.234,56, 1 234,56, (50), −50, 1.2M.
export const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '').trim(); if (/^[+-]?[\d.]+e[+-]?\d+$/i.test(s)) return Number(s);
  const neg = /^\(.*\)$/.test(s) || /^\D*[-−]/.test(s), mul = { k: 1e3, K: 1e3, M: 1e6, B: 1e9 }[(s.match(/\d\s?([kKMB])\b/) || [])[1]] || 1;
  s = s.replace(/[^\d.,]/g, ''); const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if ((c > d && !/^\d{1,3}(,\d{3})+$/.test(s)) || /\..*\./.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  const n = parseFloat(s) * mul; return Number.isFinite(n) ? (neg ? -n : n) : 0;
};
