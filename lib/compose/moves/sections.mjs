// The body of the page. flow orders the sections the content has; head places every section's heading; seam is how one section
// meets the next. comp arranges one section's items and surface gives it a ground: both are dealt section by section, and x.s is
// that section: { key, n items, meta: prices or values, texts: most items have a sentence, len: average sentence, tlen: longest title }.
// A comp is a class on the list (.c-id) and its rules: css, small for 900px and under, phone for 600px and under.
// cols(s, most) gives the column count; item(i, parts) replaces the usual item; scroll marks a list that scrolls sideways.
const has = (x, ...keys) => (x.c.sections || []).some((s) => keys.includes(s.key)), K = (x) => x.s.key, is = (x, ...keys) => keys.includes(K(x)), list = (x) => !is(x, 'quote', 'visit');
// Columns that leave no item alone on the last row; where no count can, the page stretches that last item across.
const cols = (s, most = 4) => { const n = s.n; for (let k = Math.min(most, n); k > 1; k--) if (n % k === 0) return k; for (let k = Math.min(most, n); k > 1; k--) if (n % k > 1) return k; return Math.min(most, n); };
const F = (id, order, ok) => ({ axis: 'flow', id, order: order.split(' '), ok }), HD = (id, fits, css, more) => ({ axis: 'head', id, fits, css, ...more }), SM = (id, fits, css) => ({ axis: 'seam', id, fits, css });
const C = (id, ok, o) => ({ axis: 'comp', id, ok, ...o }), SF = (id, w, ok, more) => ({ axis: 'surface', id, w, ok, ...more });

export default [
  F('story', 'facts features steps list plans quote faq visit'),
  F('offer', 'list plans features facts steps quote faq visit', (x) => has(x, 'list', 'plans')),
  F('proof', 'quote facts features list steps plans faq visit', (x) => has(x, 'quote', 'facts')),
  F('guide', 'steps features facts list plans faq quote visit', (x) => has(x, 'steps')),
  F('slow', 'features list steps facts plans faq quote visit', (x) => has(x, 'facts', 'quote')),

  HD('top', {}, '', { w: 1.3 }),
  HD('side', { formal: 0.3, tech: 0.2 }, '@media(min-width:901px){.hd-side>.w{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:0 5vw;align-items:start}.hd-side .sh{position:sticky;top:28px;margin:0}.hd-side .c-rail{margin-inline-start:0;padding-inline-start:0}}', { most: 3 }),
  HD('centre', { lux: 0.3, bold: -0.2 }, '.hd-centre .sh{text-align:center}.hd-centre .sh :is(h2,p),.hd-centre :is(.c-timeline,.c-fold){margin-inline:auto}'),
  HD('split', { formal: 0.2 }, '@media(min-width:901px){.hd-split .sh{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:5vw;align-items:end;padding-bottom:28px;border-bottom:1.5px solid var(--ink)}.hd-split .sh p{margin:0}}'),

  SM('open', {}, ''),
  SM('ruled', { formal: 0.4 }, 'main>.s-plain+.s-plain{border-top:1px solid var(--line)}'),
  SM('sheets', { formal: -0.3, tech: 0.2 }, 'main>:is(.sec,.end):not(.s-plain){margin-inline:var(--in);border-radius:max(var(--br),12px)}main>:is(.sec,.end):not(.s-plain)+:is(.sec,.end):not(.s-plain){margin-top:var(--in)}'),
  SM('tight', { tech: 0.3 }, 'main>.s-plain+.s-plain{padding-top:0}'),

  C('rows', list, { css: '.c-rows{gap:0}.c-rows>li{display:flex;gap:12px 4vw;align-items:baseline;padding:22px 0;border-top:1px solid var(--line)}.c-rows>li:last-child{border-bottom:1px solid var(--line)}.c-rows .b{flex:1;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:4px 4vw}.c-rows .b>:not(.t){grid-column:2;margin-top:0}.c-rows .b>.t:only-child{grid-column:1/-1}.c-rows .n{font-size:clamp(22px,2vw,28px);min-width:1.5em}.c-rows>.best{padding-inline:20px}.c-rows .btn{align-self:center}', phone: '.c-rows>li{flex-wrap:wrap}.c-rows .b{flex-basis:60%;grid-template-columns:minmax(0,1fr)}.c-rows .b>:not(.t){grid-column:1}' }),
  C('grid', (x) => list(x) && x.s.n > 1 && !(is(x, 'faq') && x.s.len > 160), { cols, cards: 0.6, css: '.c-grid{grid-template-columns:repeat(var(--k),minmax(0,1fr))}.c-grid>li{display:flex;flex-direction:column;gap:4px}.c-grid>li>.m{margin-top:12px;max-width:none;text-align:start}.c-grid.lone>li:last-child{grid-column:1/-1}', small: '.c-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.c-grid>li:last-child:nth-child(odd){grid-column:1/-1}', phone: '.c-grid{grid-template-columns:minmax(0,1fr)}' }),
  C('bento', (x) => is(x, 'features') && x.s.n > 2 && x.s.n < 6 && x.s.texts, { cards: 1, cols: (s) => (s.n === 5 ? 2 : 1), css: '.c-bento{grid-template-columns:minmax(0,1.5fr) repeat(var(--k),minmax(0,1fr))}.c-bento>li{display:flex;flex-direction:column}.c-bento>li:first-child{grid-row:span var(--rows);justify-content:flex-end;min-height:clamp(260px,30vw,460px);background:var(--field);color:var(--on);--ink:var(--on);--mut:var(--on);border-color:var(--field)}.c-bento>li:first-child .t{font-size:clamp(28px,3.4vw,52px)}', small: '.c-bento{grid-template-columns:repeat(2,minmax(0,1fr))}.c-bento>li:first-child{grid-column:1/-1;grid-row:auto;min-height:0}.c-bento>li:last-child:nth-child(even){grid-column:1/-1}', phone: '.c-bento{grid-template-columns:minmax(0,1fr)}' }),
  C('zig', (x) => is(x, 'features', 'steps') && x.s.n < 6 && x.s.texts, { css: '.c-zig{gap:clamp(28px,4vw,64px)}.c-zig>li{display:flex;gap:20px;width:min(100%,34em)}.c-zig>li:nth-child(even){margin-inline-start:auto}.c-zig .t{font-size:clamp(24px,2.6vw,38px)}' }),
  C('rail', (x) => is(x, 'features', 'steps', 'list', 'plans') && x.s.n > 3, { cards: 1, scroll: true, css: '.c-rail{display:flex;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin;margin-inline:calc(var(--g)*-1);padding:6px var(--g) 20px;scroll-padding-inline:var(--g)}.c-rail>li{flex:0 0 min(78vw,340px);scroll-snap-align:start;display:flex;flex-direction:column;gap:4px}.c-rail>li>.m{margin-top:12px;max-width:none;text-align:start}' }),
  C('index', (x) => is(x, 'features', 'list', 'facts') && x.s.n > 2 && x.s.tlen < 27, { css: '.c-index{gap:0}.c-index>li{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr) auto;gap:8px 4vw;align-items:end;padding:clamp(16px,2vw,28px) 0;border-top:1.5px solid var(--ink)}.c-index .b{display:contents}.c-index .t{font-size:clamp(30px,4.4vw,68px);line-height:1.04}.c-index p{margin:0}', phone: '.c-index>li{grid-template-columns:minmax(0,1fr)}' }),
  C('timeline', (x) => is(x, 'steps') || (is(x, 'features') && x.s.n > 2 && x.s.texts), { css: '.c-timeline{gap:0;max-width:44em;margin-inline-start:10px;border-inline-start:2px solid var(--ink)}.c-timeline>li{position:relative;padding-block:0 clamp(28px,3.4vw,48px);padding-inline:clamp(28px,3vw,44px) 0}.c-timeline>li:last-child{padding-bottom:0}.c-timeline>li::before{content:"";position:absolute;inset-inline-start:-9px;top:.3em;width:16px;height:16px;border-radius:50%;background:var(--field);box-shadow:0 0 0 5px var(--bg)}.c-timeline .n{display:block;margin-bottom:6px;font:600 16px/1.2 var(--body);letter-spacing:0;color:var(--mut)}' }),
  C('duo', (x) => is(x, 'list', 'faq', 'features') && x.s.n > 3, { css: '.c-duo{display:block;columns:2;column-gap:5vw;column-rule:1px solid var(--line)}.c-duo>li{break-inside:avoid;padding-block:14px}.c-duo>li:has(>.m){display:flex;justify-content:space-between;align-items:baseline;gap:20px}', phone: '.c-duo{columns:1}' }),
  C('fold', (x) => is(x, 'faq') || (is(x, 'features') && x.s.len > 180), { item: (i, p) => `<li><details><summary>${p.t}</summary>${p.text}</details></li>`, css: '.c-fold{gap:0;max-width:52em}.c-fold>li{border-top:1px solid var(--line)}.c-fold>li:last-child{border-bottom:1px solid var(--line)}.c-fold summary{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:20px;min-height:44px;padding:18px 0}.c-fold summary::after{content:"+";flex:none;font:400 26px/1 var(--body)}.c-fold [open]>summary::after{content:"\\2212"}.c-fold details>p{margin:0;padding-bottom:22px;max-width:44em}' }),
  C('pair', (x) => list(x) && x.s.n < 3 && !is(x, 'plans'), { w: 3, css: '.c-pair{grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:5vw}.c-pair .t{font-size:clamp(28px,3.6vw,54px);line-height:1.06}', phone: '.c-pair{grid-template-columns:minmax(0,1fr)}' }),
  C('q-big', (x) => is(x, 'quote'), { css: '.c-q-big{text-align:center}.c-q-big blockquote{max-width:20em;margin-inline:auto}' }),
  C('q-side', (x) => is(x, 'quote') && x.s.by, { css: '.c-q-side figure{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,9fr);gap:24px 5vw;align-items:start}.c-q-side figcaption{order:-1;margin:0;padding-top:14px;border-top:1.5px solid var(--ink)}', phone: '.c-q-side figure{grid-template-columns:minmax(0,1fr)}.c-q-side figcaption{order:0}' }),
  C('q-rule', (x) => is(x, 'quote'), { css: '.c-q-rule blockquote{max-width:22em;padding-inline-start:clamp(20px,3vw,48px);border-inline-start:4px solid var(--accent)}.c-q-rule figcaption{padding-inline-start:clamp(24px,3vw,52px)}' }),
  C('v-wide', (x) => is(x, 'visit'), { css: '.c-v-wide .vw{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px 5vw;align-items:start}', small: '.c-v-wide .vw{grid-template-columns:minmax(0,1fr)}' }),
  C('v-card', (x) => is(x, 'visit'), { css: '.c-v-card .vw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 5vw;align-items:start;padding:clamp(24px,4vw,56px);background:var(--soft);border-radius:var(--br)}.c-v-card h2{grid-column:1/-1}', small: '.c-v-card .vw{grid-template-columns:minmax(0,1fr)}' }),

  SF('plain', 5),
  SF('soft', 3, (x) => !is(x, 'visit')),
  SF('flip', 1.2, (x) => is(x, 'list', 'plans', 'quote', 'features', 'steps'), { once: 1 }),
  SF('field', 0.9, (x) => is(x, 'quote', 'facts', 'steps', 'plans') && x.t.bold > -0.5 && x.d.S.field !== x.d.S.flip, { once: 1 }),
];
