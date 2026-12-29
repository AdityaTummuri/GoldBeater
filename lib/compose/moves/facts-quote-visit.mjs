// Figures, a quotation and the way to find the place (the comp axis is described at the top of sections.mjs).
// A figure is never broken: it stays on one line and its size is worked out from its own length and the room it has.
import { span } from '../../words.mjs';

const C = (id, ok, o) => ({ axis: 'comp', id, ok, ...o });
const figures = (x) => x.s.key === 'facts' && (x.s.items || []).length > 1 && x.s.items.every((i) => i.title && span(i.title) <= 14);
// A figure as a number and what stands around it: '€1,200' is 1200 in '€|'. Anything else is null.
export const num = (v) => {
  const m = /^(\D*?)\s*(\d(?:[\d.,' \u00a0\u202f]*\d)?)\s*(\D*)$/.exec(String(v ?? '').trim()); if (!m) return null;
  const s = m[2].replace(/[' \u00a0\u202f]/g, ''), n = Number(/^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(',', '.'));
  return Number.isFinite(n) ? { n, unit: m[1] + '|' + m[3] } : null;
};
// Bars compare, so every figure must be in one unit; a year next to a head count would draw nonsense.
const comparable = (x) => figures(x) && x.s.items.length - (x.d?.heroFact ? 1 : 0) > 1 && x.s.items.every((i) => { const a = num(i.title), b = num(x.s.items[0].title); return a && b && a.n > 0 && a.unit !== '|' && a.unit === b.unit; });

export default [
  // One figure as large as the column, the others around it.
  C('giant', figures, {
    item: (i, p) => `<li style="--l:${Math.max(2, span(i.title))};--w:${Math.max(0, ...String(i.text || '').split(/\s+/).map(span))}">${p.t}${p.text}</li>`,
    css: '.c-giant{display:flex;flex-wrap:wrap;gap:clamp(24px,3vw,44px)}.c-giant>li{flex:1 1 max(11em,var(--w) * .62em);max-width:100%;overflow-wrap:break-word;container-type:inline-size;padding-top:16px;border-top:1px solid var(--line)}.c-giant>li:first-child{flex-basis:100%;padding:0;border:0}.c-giant>li .t{white-space:nowrap;font-size:clamp(20px,calc(100cqi / (var(--l) * .75)),64px)}.c-giant>li:first-child .t{font-size:clamp(28px,calc(100cqi / (var(--l) * .75)),300px);color:var(--accent)}.c-giant>li:first-child p{font-size:clamp(19px,2vw,26px)}',
  }),
  // Bars whose lengths are the figures themselves.
  C('bars', comparable, {
    // shortcut: an item cannot see its neighbours, so the column-count hook carries the full length of a bar in --k; give items their list when the renderer can.
    cols: (s) => { const all = s.items.slice(-s.n).map((i) => num(i.title)), max = Math.max(...all.map((a) => a.n)); return all[0].unit === '|%' && max <= 100 ? 100 : max; },
    item: (i, p) => `<li style="--v:${num(i.title).n}">${p.t}${p.text}</li>`,
    css: '.c-bars{display:block}.c-bars>li{container-type:inline-size;padding-block:14px;overflow-wrap:break-word}.c-bars>li .t{white-space:nowrap;font-size:clamp(26px,3.6vw,52px)}.c-bars>li p{margin-top:4px}.c-bars>li::after{content:"";display:block;height:14px;min-width:3px;width:calc(var(--v) / var(--k) * 100%);margin-top:10px;background:var(--accent);border-radius:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}',
  }),
  // A long quotation set across columns, as a magazine pulls one out.
  C('q-columns', (x) => x.s.key === 'quote' && span(x.s.quote || '') >= 100, {
    css: '.c-q-columns .f{font-size:max(18px,min(1em,(100cqi - 5vw)/2/var(--w)))}.c-q-columns blockquote{container-type:inline-size;overflow-wrap:break-word;columns:2 15em;column-gap:5vw;column-rule:1px solid var(--line);orphans:2;widows:2;text-wrap:pretty;font-size:clamp(24px,3vw,42px);line-height:1.25;padding-block:24px;border-block:2px solid var(--ink)}.c-q-columns figcaption{text-align:end}',
  }),
  // Opening hours as a strip of days. A cell is as wide as its words, so the strip wraps and no day or time is cut.
  C('v-week', (x) => x.s.key === 'visit', {
    css: '.c-v-week h2{container-type:inline-size}.c-v-week .vw{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px 5vw;align-items:start}.c-v-week .hrs{display:block;grid-column:1/-1}.c-v-week .hrs tbody{display:flex;flex-wrap:wrap;gap:8px}.c-v-week .hrs tr{display:flex;flex-direction:column;gap:10px;flex:1 0 auto;min-width:min(8em,100%);max-width:100%;padding:16px;border-top:3px solid var(--ink);background:var(--soft)}.c-v-week .va{overflow-wrap:break-word}.c-v-week .hrs :is(th,td){overflow-wrap:break-word;padding:0;border:0;text-align:start}.c-v-week .hrs th{font-weight:600}',
    small: '.c-v-week .vw{grid-template-columns:minmax(0,1fr)}',
  }),
  // A ticket: a printed head, a tear line, then where on one side and when on the other.
  C('v-ticket', (x) => x.s.key === 'visit', {
    css: '.c-v-ticket .vw{display:flex;flex-wrap:wrap;max-width:860px;margin-inline:auto;border:2px solid var(--ink);border-radius:var(--br);overflow:hidden}.c-v-ticket h2{container-type:inline-size;flex:1 0 100%;padding:clamp(20px,3vw,36px);background:var(--field);color:var(--on);border-bottom:3px dashed var(--on);print-color-adjust:exact;-webkit-print-color-adjust:exact}.c-v-ticket .va{overflow-wrap:break-word;flex:1 1 16em;padding:clamp(20px,3vw,36px)}.c-v-ticket .hrs{flex:1 1 16em;align-self:start;width:auto;margin:clamp(20px,3vw,36px)}.c-v-ticket .hrs,.c-v-ticket .hrs tbody{display:block}.c-v-ticket .hrs tr{display:flex;flex-wrap:wrap;justify-content:space-between;column-gap:20px;border-bottom:1px solid var(--line)}.c-v-ticket .hrs :is(th,td){max-width:100%;overflow-wrap:break-word;border:0}',
  }),
];
