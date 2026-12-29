// More ways to arrange a list (the axis is described at the top of sections.mjs). All use the usual item markup.
// A price or a word only breaks when it is wider than the whole line: items wrap to a new line before they shrink.
import { span } from '../../words.mjs';

const C = (id, ok, o) => ({ axis: 'comp', id, ok, ...o }), is = (x, ...keys) => keys.includes(x.s.key);
const longest = (x, key) => Math.max(0, ...(x.s.items || []).flatMap((i) => String(i[key] || '').split(/\s+/).map(span)));
const whole = 'overflow-wrap:break-word';

export default [
  // A numbered ledger: the number stands in the margin, the price drops under the words when the line is full.
  C('ledger', (x) => is(x, 'features', 'steps', 'list'), {
    css: `.c-ledger>li{container-type:inline-size;${whole}}.c-ledger .b{container-type:inline-size}.c-ledger{display:block;counter-reset:ledger;border-top:2px solid var(--ink)}.c-ledger>li{position:relative;counter-increment:ledger;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 24px;padding-block:20px;padding-inline:3.4em 0;border-bottom:1px solid var(--line)}.c-ledger>li::before{content:counter(ledger,decimal-leading-zero);position:absolute;inset-inline-start:0;top:22px;color:var(--mut);font-variant-numeric:tabular-nums}.c-ledger>li>.n{display:none}.c-ledger .b{flex:1 1 14em;max-width:100%}.c-ledger>li>.m{flex:none;max-width:100%;margin-inline-start:auto;${whole}}.c-ledger>li>.btn{margin:0}`,
    phone: '.c-ledger>li{padding-inline-start:2.4em}',
  }),
  // Cards that pin one over the last. Only where the screen is wide and tall enough to hold a whole card; a plain stack elsewhere.
  C('stack', (x) => is(x, 'features', 'steps', 'list') && x.s.n > 2 && x.s.n < 7 && x.s.len <= 160, {
    css: `.c-stack>li{container-type:inline-size;${whole}}.c-stack{display:block}.c-stack>li{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:clamp(180px,26vw,300px);margin-bottom:24px;padding:clamp(22px,3.4vw,48px);background:var(--bg);border:1.5px solid var(--ink);border-radius:var(--r)}.c-stack>li:last-child{margin-bottom:0}.c-stack .t{font-size:clamp(23px,2.6vw,36px)}.c-stack .b{max-width:36em}.c-stack>li>.m{max-width:100%;margin-top:auto;text-align:start;${whole}}
@media screen and (min-width:601px) and (min-height:600px){.c-stack>li{position:sticky;top:24px}${[2, 3, 4, 5, 6].map((i) => `.c-stack>li:nth-child(${i}){top:${24 + (i - 1) * 14}px}`).join('')}}`,
  }),
  // Plans side by side as one table: names, prices, sentences, points and buttons line up across the columns.
  C('table', (x) => is(x, 'plans') && x.s.n > 1 && x.s.n < 5 && longest(x, 'meta') <= 9 && longest(x, 'title') <= 16, {
    cols: (s, most) => (s.n <= most ? s.n : 2),
    css: `.c-table>li{${whole}}.c-table{container-type:inline-size;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:0;border-top:2px solid var(--ink)}.c-table>li,.c-table>.best{display:grid;grid-row:span 5;grid-template-rows:subgrid;gap:0;align-content:start;justify-items:start;padding:24px clamp(14px,1.8vw,26px);border-bottom:2px solid var(--ink)}.c-table>li+li{border-inline-start:1px solid var(--line)}.c-table .b{display:contents}.c-table .t{grid-row:1;justify-self:stretch;container-type:inline-size}.c-table .b>.m{grid-row:2;margin-block:12px 4px;${whole}}.c-table .b>p{grid-row:3}.c-table .pts{grid-row:4;align-content:start}.c-table>li>.btn{grid-row:5;align-self:end}
@container (max-width:44em){.c-table>li{grid-column:1/-1}.c-table>li+li{border-inline-start:0}}`,
  }),
  // Cards of their own heights, packed into as many columns as fit.
  C('masonry', (x) => is(x, 'features', 'list', 'faq') && x.s.n > 3 && x.s.texts, {
    cards: 1,
    css: `.c-masonry>li{container-type:inline-size;${whole}}.c-masonry{display:block;columns:16em;column-gap:24px}.c-masonry>li{break-inside:avoid;margin-bottom:24px}.c-masonry>li>.m{display:block;max-width:none;margin-top:12px;text-align:start;${whole}}`,
  }),
];
