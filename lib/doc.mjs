// Document renderer: reads well on screen and prints to clean A4 or Letter pages.
import { esc, safeUrl, shell } from './page.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { workLook } from './looks.mjs';
import { fmt } from './dashboard.mjs';
import { mix, rgb, ensure, on, contrast } from './color.mjs';
import { num } from './text.mjs';

// Every word the document itself says.
export const WORDS = { summary: 'In short', contents: 'Contents', next: 'What happens next', what: 'What', who: 'Who', when: 'When', none: 'no data' };

const arr = (v) => (Array.isArray(v) ? v : Array.isArray(v?.items) ? v.items : v == null || v === '' || typeof v === 'object' ? [] : [v]).filter((x) => x != null && x !== '');
const flat = (v) => (v == null ? '' : typeof v === 'object' ? Object.values(v).filter((x) => x != null && typeof x !== 'object').join(' ') : String(v));
const rec = (v, k) => (typeof v === 'object' ? v : { [k]: v });

// Code keeps the characters it was written with; the typographic pass may already have curled its quotes.
const plain = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...');
const block = (s) => `<pre tabindex="0" dir="ltr"><code>${esc(s.replace(/^\n+|\s+$/g, ''))}</code></pre>`;
const linked = (s) => s.split(/(\[[^[\]\n]{1,300}\]\([^()\s]{1,800}\))/).map((x, i) => { const m = i % 2 && /^\[(.+)\]\((.+)\)$/.exec(x), u = m && safeUrl(m[2]); return u ? `<a href="${esc(u)}">${esc(m[1])}</a>` : esc(x); }).join('');
// A backtick stuck to the end of a word or bracket closes nothing and opens nothing.
const inline = (s) => flat(s).split(/((?<![\w)}\]`])`[^`\n]+`)/).map((x, i) => (i % 2 ? `<code>${esc(plain(x.slice(1, -1)))}</code>` : linked(x))).join('');
// A line break stays a break, as in an address. Only text wrapped at a column by an editor is joined up again.
const lines = (L) => L.map((x, i) => (i ? (L[i - 1].length >= 60 && !/[.!?:;]$/.test(L[i - 1]) ? ' ' : '\n') : '') + inline(x)).join('');

// Small, forgiving text format: blank lines, - and 1. lists, ### headings, ``` code.
export function prose(t) {
  const out = []; let P = [], li = [], kind = '', code = null, fence = '';
  const flush = () => { if (P.length) out.push(`<p>${lines(P)}</p>`); if (li.length) out.push(`<${kind}>${li.map((x) => `<li>${lines(x)}</li>`).join('')}</${kind}>`); P = []; li = []; kind = ''; };
  const item = (k, x) => { if (kind !== k) flush(); kind = k; li.push([x]); };
  for (const raw of flat(t).replace(/\r\n?/g, '\n').split('\n')) {
    const x = raw.trim(); let m;
    if (code) { if (x.startsWith(fence) && !x.replace(/[`~]/g, '')) { out.push(block(plain(code.join('\n')))); code = null; } else code.push(raw); continue; }
    if ((m = /^(```+|~~~+)([^`]*)$/.exec(x))) { flush(); fence = m[1].slice(0, 3); code = []; continue; }
    if (!x) flush();
    else if ((m = /^#{1,6}\s+(.+)$/.exec(x))) { flush(); out.push(`<h3>${inline(m[1])}</h3>`); }
    else if ((m = /^[-*•]\s+(.+)$/.exec(x))) item('ul', m[1]);
    else if ((m = /^(\d{1,3})[.)]\s+(.+)$/.exec(x)) && (kind === 'ol' || +m[1] === 1)) item('ol', m[2]);
    else if (li.length && /^\s/.test(raw)) li.at(-1).push(x);
    else { if (li.length) flush(); P.push(x); }
  }
  if (code?.length) out.push(block(plain(code.join('\n')))); flush(); return out.join('');
}

// Bars start at one shared zero line. The words the author used for a value are kept when no unit is given.
function chart(h) {
  const I = arr(h.items).map((i) => rec(i, 'name')).map((i) => { const s = flat(i.value).trim(), v = /\d/.test(s) ? num(i.value) : null; return { n: flat(i.name || i.label), v, t: v === null ? WORDS.none : typeof i.value === 'string' && !h.unit ? s : fmt(v, flat(h.unit)) }; }); if (!I.length) return '';
  const V = I.map((i) => i.v ?? 0), lo = Math.min(0, ...V), hi = Math.max(0, ...V), span = hi - lo || 1, top = I.reduce((a, b, i) => (Math.abs(b.v ?? 0) > Math.abs(I[a].v ?? 0) ? i : a), 0), room = Math.max(...I.map((i) => [...i.t].length)) + 2, part = (x) => `calc((100% - ${room}ch)*${(x / span).toFixed(4)})`;
  return `<figure class="bars">${h.title ? `<figcaption>${esc(flat(h.title))}</figcaption>` : ''}${I.map((i, k) => `<div><span>${esc(i.n)}</span><p>${i.v === null ? '' : `<i${k === top ? ' class="top"' : ''} style="margin-inline-start:${part(Math.min(0, i.v) - lo)};width:${part(Math.abs(i.v))}"></i>`}<b${i.v === null ? ` class="none" style="margin-inline-start:${part(-lo)}"` : ''}>${esc(i.t)}</b></p></div>`).join('')}</figure>`;
}

const FIGURE = /^[(+−-]?\s*(?:[A-Z]{3}\s?|[$£€¥₹]\s?)?[+−-]?\d[\d.,\s]*\)?\s*(?:%|[$£€¥₹]|[A-Z]{3}|[a-z]{1,3})?\)?$/i, MONTH = /\d\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i, BLANK = /^(?:|[-–—]|n\/?a)$/i;
function table(t) {
  const C = arr(t.columns).map(flat), R = arr(t.rows).filter((r) => typeof r === 'object').map((r) => (Array.isArray(r) ? r : C.some((c) => Object.hasOwn(r, c)) ? C.map((c) => (Object.hasOwn(r, c) ? r[c] : '')) : Object.values(r)).map(flat)), w = Math.max(0, ...R.map((r) => r.length)); if (!w) return '';
  const N = Array.from({ length: w }, (_, i) => i > 0 && R.some((r) => /\d/.test(r[i] ?? '')) && R.every((r) => { const x = (r[i] ?? '').trim(); return BLANK.test(x) || (FIGURE.test(x) && !MONTH.test(x)); })), k = (i) => (N[i] ? ' class="n"' : i && R.every((r) => (r[i] ?? '').length < 15) ? ' class="s"' : i ? ' class="w"' : '');
  return `<div class="sc${R.length > 10 ? ' long' : ''}"><table>${C.length ? `<thead><tr>${N.map((_, i) => `<th scope="col"${k(i)}>${esc(C[i] ?? '')}</th>`).join('')}</tr></thead>` : ''}<tbody>${R.map((r) => `<tr${/^(?:grand |sub)?total\b/i.test(r[0] ?? '') ? ' class="tot"' : ''}>${N.map((_, i) => (i ? `<td${k(i)}>${inline(r[i] ?? '')}</td>` : `<th scope="row">${inline(r[0] ?? '')}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function doc(look, brand, c) {
  const l0 = workLook(look), dark = !!look.dark, id = look.id; // reading pages are always light, so they print
  const l = dark ? { ...l0, bg: '#ffffff', ink: mix(look.heroBg, '#000000', 0.25), soft: mix(look.artC[1], '#ffffff', 0.92), dark: false } : { ...l0 };
  if (dark) { l.field = ensure(look.artC[1], '#ffffff', 4.5); l.onField = '#ffffff'; } if (id === 'alloy') { l.bg = '#ffffff'; l.soft = '#eef0f2'; }
  l.mut = ensure(mix(l.ink, l.bg, 0.3), l.bg, 5); l.line = mix(l.ink, l.bg, 0.82); l.link = ensure(l.field, l.bg, 4.5);
  // Covers: porcelain sets type beside the art, press is a front page, the rest put type over the art.
  const open = id === 'porcelain' || id === 'press', cover = open ? '#ffffff' : dark || id === 'alloy' ? look.heroBg : id === 'signal' ? look.bg : look.field, ci = open ? l.ink : dark || id === 'alloy' ? look.heroInk : id === 'signal' ? look.ink : look.onField, a0 = `rgb(${rgb(cover).join(' ')} / `;
  // Halftone needs dots that show on their ground, whatever the brand colour.
  const art = id === 'press' && contrast(look.artC[0], look.artC[1]) < 1.6 ? { ...look, artC: [look.artC[0], on(look.artC[0]), ...look.artC.slice(2)] } : look;
  const seed = (seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1, S = arr(c.sections).map((s) => rec(s, 'text')).filter((s) => ['title', 'text', 'chart', 'table', 'note', 'code'].some((k) => s[k])), T = flat(c.title), long = T.length > 70 ? 0.66 : T.length > 42 ? 0.8 : 1;
  const by = [c.author, c.date].map(flat).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(''), P = arr(c.points).map((p) => rec(p, 'label')).filter((p) => flat(p.value) || flat(p.label)).slice(0, 4);
  const N = arr(c.next).map((n) => (Array.isArray(n) ? n.map(flat) : typeof n === 'object' ? [n.what, n.who, n.when].map(flat) : [flat(n)])).filter((n) => n.some(Boolean)), cols = [0, 1, 2].filter((i) => !i || N.some((n) => n[i])), num1 = id === 'alloy' && S.length > 3;
  // Short sections stay whole on paper; long ones may break between paragraphs or rows.
  const keep = (s) => flat(s.text).length + flat(s.note).length < 900 && arr(s.table?.rows).length <= 10 && arr(s.chart?.items).length <= 10 && flat(s.code?.code ?? s.code).split('\n').length < 20;
  const toc = S.length > 6 || (S.length > 3 && S.reduce((n, s) => n + flat(s.text).length + (s.table || s.chart || s.code ? 300 : 0), 0) > 700); // a page of one-line sections needs no contents list
  const body = `<header><div class="ca">${canvas(art, (seed + 2.1).toFixed(2))}</div><div class="cv"><p class="bn">${esc(brand.name)}</p><div class="ti"><h1>${esc(T)}</h1>${c.subtitle ? `<p class="st">${esc(flat(c.subtitle))}</p>` : ''}</div>${by ? `<p class="by">${by}</p>` : ''}</div></header>
<main>${c.summary ? `<section class="sum"><h2>${WORDS.summary}</h2><div>${prose(c.summary)}</div></section>` : ''}
${P.length ? `<dl class="pt" style="--n:${P.length}">${P.map((p) => `<div><dt>${esc(flat(p.label))}</dt><dd>${esc(flat(p.value))}</dd></div>`).join('')}</dl>` : ''}
${toc ? `<nav aria-label="${WORDS.contents}"><h2>${WORDS.contents}</h2><ol>${S.map((s, i) => (s.title ? `<li value="${i + 1}"><a href="#s${i + 1}">${esc(flat(s.title))}</a></li>` : '')).join('')}</ol></nav>` : ''}
${S.map((s, i) => `<section id="s${i + 1}"${keep(s) ? ' class="keep"' : ''}>${s.title ? `<h2>${num1 ? `<span class="no">${i + 1}</span> ` : ''}${esc(flat(s.title))}</h2>` : ''}<div>${prose(s.text)}${s.code ? block(typeof s.code === 'object' ? flat(s.code.code) : String(s.code)) : ''}${s.chart && typeof s.chart === 'object' ? chart(s.chart) : ''}${s.table && typeof s.table === 'object' ? table(s.table) : ''}${s.note ? `<p class="nt">${lines(flat(s.note).split('\n'))}</p>` : ''}</div></section>`).join('\n')}
${N.length ? `<section class="nx"><h2>${WORDS.next}</h2><div>${table({ columns: cols.length > 1 ? cols.map((i) => [WORDS.what, WORDS.who, WORDS.when][i]) : [], rows: N.map((n) => cols.map((i) => n[i] ?? '')) })}</div></section>` : ''}</main>
${c.footer ? `<footer>${lines(flat(c.footer).split('\n'))}</footer>` : ''}`;
  // Key figures are set as large as the longest one allows, so a number is never broken over two lines.
  const len = Math.max(1, ...P.map((p) => { const v = flat(p.value), w = Math.max(...v.split(/\s+/).map((x) => x.length)); return Math.max(w, Math.min(v.length, 9)); })), em = (id === 'signal' ? 0.54 : 0.6) * len, size = (max, room) => Math.round(Math.max(20, Math.min(max, room / em)));
  const h1 = 92 * look.scale ** 0.8 * long, W = 'width:min(1080px,100% - max(40px,8.8vw));margin-inline:auto', h2 = (a, b) => `font-size:clamp(${a}px,${(b / 13).toFixed(2)}vw,${b}px)`;
  const css = `
body{font-size:18px;line-height:1.6;font-variant-numeric:lining-nums}
header{position:relative;isolation:isolate;overflow:hidden;background:${cover};color:${ci};min-height:min(76svh,700px);display:grid}
.ca{position:absolute;inset:0;z-index:-1}.ca .art{position:absolute;inset:0}.ca::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,${a0}.97) 0,${a0}.88) 50%,${a0}0) 90%)}[dir=rtl] .ca::after{transform:scaleX(-1)}
.cv{${W};padding-block:28px 44px;display:flex;flex-direction:column}.bn{font:var(--dw) ${Math.round(24 * look.scale ** 0.5)}px/1 var(--display);letter-spacing:var(--dt)}.ti{margin-top:auto;padding-top:56px}.by{display:flex;flex-wrap:wrap;gap:2px 28px;font-size:17px;margin-top:32px}
h1{font-size:clamp(${Math.round(42 * look.scale ** 0.6 * long ** 0.6)}px,${(h1 / 14.4).toFixed(2)}vw,${Math.round(h1)}px);max-width:${long < 1 ? 14 : 10}em}.st{font-size:clamp(19px,1.7vw,24px);line-height:1.4;max-width:25em;margin-top:22px;text-wrap:balance}
main{${W};padding-block:clamp(44px,5.4vw,80px) clamp(40px,5vw,72px)}
main>section,nav{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:14px 48px;padding-block:clamp(32px,3.8vw,54px);border-top:1px solid var(--line);scroll-margin-top:0}main h2{${h2(Math.round(25 * look.scale ** 0.5), Math.round(33 * look.scale ** 0.6))};line-height:1.1;align-self:start}main>section:first-child,main>.pt:first-child,main>nav:first-child{border-top:0;padding-top:0;margin-top:0}.pt+section,.pt+nav{border-top:0}
section p,section li{max-width:35em;overflow-wrap:anywhere}section div>*+*{margin-top:.9em}section ul,section ol{display:grid;gap:7px;padding-inline-start:1.3em}section ul{list-style:disc}section ol{list-style:decimal}li::marker{color:var(--mut)}h3{font-size:${Math.round(21 * look.scale ** 0.4)}px;line-height:1.25}section div>h3:not(:first-child){margin-top:1.5em}section div>h3+*{margin-top:.4em}main a{color:var(--link);text-underline-offset:4px;text-decoration-thickness:1px}
.sum p{font-size:clamp(21px,1.85vw,26px);line-height:1.42;max-width:28em}
main p,main li,footer{white-space:pre-line}code{font:.9em/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere}p code,li code,td code,th code{background:var(--soft);padding:.1em .35em;border-radius:${Math.min(l.radius, 5)}px}pre{margin:22px 0 0;padding:18px 20px;background:var(--soft);border-radius:var(--r);overflow-x:auto;tab-size:2;text-align:left}pre code{font-size:15.5px;overflow-wrap:normal;white-space:pre}
.pt{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));margin:0 0 clamp(30px,3.8vw,54px)}.pt div{display:flex;flex-direction:column-reverse;justify-content:flex-end}.pt dd{--s:${size(id === 'signal' ? 84 : 56, id === 'press' ? 300 : 1080 / (P.length || 1) - 62)};font:var(--dw) clamp(20px,calc(var(--s)*100vw/1240),calc(var(--s)*1px))/1 var(--display);letter-spacing:var(--dt);overflow-wrap:break-word}.pt dt{margin-top:12px;font-size:17px;line-height:1.35}
nav ol{counter-reset:none;list-style:decimal;padding-inline-start:1.5em;columns:${S.length > 6 ? 2 : 1};column-gap:40px}nav li{break-inside:avoid}nav a{display:block;padding:6px 0}
section .bars{margin-top:30px}.bars{display:grid;gap:12px}.bars figcaption{font-weight:600;margin-bottom:4px;line-height:1.35}.bars div{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr);gap:16px;align-items:center;font-size:16px;line-height:1.25}.bars div>*{margin:0}.bars div p{display:flex;align-items:center;max-width:none}.bars i{flex:none;height:26px;background:var(--bar);min-width:2px;border-radius:0 ${Math.min(l.radius, 5)}px ${Math.min(l.radius, 5)}px 0}[dir=rtl] .bars i{border-radius:${Math.min(l.radius, 5)}px 0 0 ${Math.min(l.radius, 5)}px}.bars .top{background:var(--field)}.bars b{font-weight:600;font-variant-numeric:lining-nums tabular-nums;white-space:nowrap;padding-inline-start:10px}.bars .none{font-weight:400;color:var(--mut);padding:0}
section .sc{margin-top:26px}section .sc:first-child{margin-top:0}.sc{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:16.5px;line-height:1.4;font-variant-numeric:lining-nums tabular-nums}thead th{border-bottom:1.5px solid var(--ink);padding:0 20px 9px 0;text-align:start;vertical-align:bottom;font-weight:400;font-size:15.5px;color:var(--mut)}tbody th,td{padding:11px 20px 11px 0;border-bottom:1px solid var(--line);text-align:start;font-weight:400;vertical-align:top}tr>:last-child{padding-inline-end:0!important}[dir=rtl] :is(th,td){padding-inline:0 20px}tbody th{font-weight:600}.n{text-align:end!important}.n,.s{white-space:nowrap}.tot>*{border-top:1.5px solid var(--ink);border-bottom:0;font-weight:600}
section .nt{background:var(--soft);padding:16px 20px;margin-top:24px;border-radius:var(--r);max-width:none;font-size:17px}.nx tbody th{font-size:18px}.nx td,.nx tbody th{padding-block:14px}
footer{${W};padding:22px 0 48px;border-top:1px solid var(--line);color:var(--mut);font-size:16px}
${{ porcelain: `header{grid-template-columns:minmax(0,1fr) minmax(0,.86fr)}.ca{position:relative;order:2;z-index:0}.ca::after{content:none}.cv{width:auto;margin:0;padding-inline:max(20px,calc((100vw - 1080px)/2),4.4vw) 40px}h1{color:var(--field);font-size:clamp(42px,${(h1 * 0.88 / 14.4).toFixed(2)}vw,${Math.round(h1 * 0.88)}px)}.pt div{padding-inline:28px}.pt div:first-child{padding-inline-start:0}.pt div+div{border-inline-start:1px solid var(--line)}.pt dd{color:var(--field)}.pt{padding-block:6px}`,
    oxblood: `main>*{max-width:780px;margin-inline:auto}main>section,main>nav{display:block;border:0;padding-block:clamp(26px,3vw,40px)}main h2{${h2(30, 42)};color:var(--field);margin-bottom:.5em}.pt{background:${cover};color:${ci};max-width:none;padding:34px 0;margin-block:24px}.pt div{padding-inline:34px}.pt dd{color:${ensure(look.field, cover, 4.5)}}.sum p{font-size:clamp(22px,2vw,28px)}`,
    signal: `main>section,main>nav{border-top:8px solid var(--ink);padding-top:18px;gap:22px 48px}main>section:first-child{grid-template-columns:minmax(0,1fr) minmax(0,2fr)}main h2{grid-column:1/-1;${h2(38, 62)};line-height:.95}main>section>div,main>nav>ol{grid-column:2}main>section.sum{border:0}.sum h2{grid-column:1}.sum p{font-size:clamp(22px,2vw,29px)}.pt{background:${cover};color:${ci};padding:26px 0 28px}.pt div{padding-inline:28px}thead th{border-bottom-width:3px}`,
    lagoon: `main>section,main>nav{border:0;padding-block:clamp(24px,2.8vw,40px)}.pt{background:var(--field);color:var(--on);border-radius:var(--r);padding:32px 0}.pt div{padding-inline:32px}section .bars,section .sc{background:var(--soft);border-radius:var(--r);padding:24px 26px}section .sc{padding-bottom:12px}.sc tr:last-child>*{border-bottom:0}.sc tr>*{border-color:color-mix(in srgb,var(--ink) 18%,transparent)}`,
    alloy: `.pt{gap:28px}.pt div{border-top:2px solid var(--ink);padding-top:16px}.pt dd{color:var(--field)}.no{color:var(--mut);font-weight:400;font-variant-numeric:tabular-nums;margin-inline-end:.35em}main>section{border-top-color:var(--ink)}`,
    press: `header{display:block;padding-block:22px 40px}.ca{position:relative;z-index:0;grid-area:a;min-height:320px}.ca::after{content:none}.cv{display:contents}header{display:grid;${W};grid-template:"b b" auto "h h" auto "a s" minmax(0,1fr) "a y" auto/minmax(0,1.7fr) minmax(0,1fr);column-gap:40px;overflow:visible}.bn{grid-area:b;padding-bottom:16px;border-bottom:6px solid var(--ink)}.ti{display:contents}h1{grid-area:h;max-width:none;font-size:clamp(46px,${(h1 * 1.2 / 14.4).toFixed(2)}vw,${Math.round(h1 * 1.2)}px);line-height:.92;padding-block:26px 30px}.st{grid-area:s;margin:0}.by{grid-area:y;display:block;margin:0}.by span{display:block}main{padding-top:0}main>section,main>nav{border-top:4px solid var(--ink);padding-top:22px}main>section:first-child{border-top:4px solid var(--ink);padding-top:22px}.pt{display:block;border-top:1px solid var(--line)}.pt div{flex-direction:row-reverse;align-items:baseline;justify-content:start;gap:20px 48px;padding-block:12px 14px;border-bottom:1px solid var(--line)}.pt dd{color:var(--field);flex:0 0 calc((100% - 48px)/3);line-height:1.05}.pt dt{margin:0;flex:1;font-size:20px}` }[id] || ''}
@media(min-width:761px){${id === 'oxblood' || id === 'signal' ? '' : 'main>section>h2{position:sticky;top:28px}'}}
@media(max-width:760px){header{min-height:min(70svh,600px)}main>section,main>nav,main>section:first-child{grid-template-columns:minmax(0,1fr)}main>section>div,main>nav>ol,main h2{grid-column:1!important}.pt{grid-template-columns:repeat(${P.length === 3 ? 1 : 2},minmax(0,1fr));gap:26px 20px!important}.pt div{border-inline-start:0!important;padding-inline:${id === 'porcelain' || id === 'alloy' || id === 'press' ? 0 : 24}px!important}nav ol{columns:1}.pt dd{font-size:${size(id === 'signal' ? 60 : 40, P.length === 3 || id === 'press' ? 280 : open || id === 'alloy' ? 155 : 118)}px}tbody th{min-width:8em}.ca{inset:0 0 auto;height:300px}.ca::after{background:linear-gradient(0deg,${cover} 0,${a0}.1) 55%,${a0}.1) 68%,${a0}.86) 100%)!important}.ti{padding-top:240px}.bars div{grid-template-columns:minmax(0,6.5em) minmax(0,1fr);gap:12px}thead th,tbody th,td{padding-inline-end:14px}
${{ porcelain: 'header{display:flex;flex-direction:column;min-height:0}.ca{inset:auto;order:0;flex:none;height:240px}.cv{padding:22px 20px 8px}.ti{padding-top:40px}', press: 'header{display:flex;flex-direction:column;min-height:0;padding-bottom:28px}.ti{display:contents}h1{padding-block:20px 22px}.ca{inset:auto;order:1;min-height:0;height:230px;flex:none}.st{order:2;margin-top:20px}.by{order:3;margin-top:16px}.pt div{flex-direction:column-reverse;align-items:start;gap:4px;padding-block:16px!important}.pt dd{flex:none}.pt dt{font-size:17px}.pt{display:block}' }[id] || ''}}
@page{size:auto;margin:18mm 17mm 20mm}@page{@bottom-right{content:counter(page);font:9pt sans-serif;color:${l.mut}}}@page:first{margin:0;@bottom-right{content:none}}
@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-size:10.5pt;line-height:1.5}header{min-height:0;height:100lvh;break-after:page}main,footer{width:auto;margin:0;padding-top:0}main{padding-bottom:0}.cv{width:auto;margin:0;padding:17mm}.by{font-size:11pt}h1{font-size:${Math.round(50 * look.scale ** 0.7 * long)}pt}.st{font-size:15pt}:root{--bg:#fff}.ca{inset:0 0 auto;height:62%}.ca::after{background:linear-gradient(0deg,${cover} 0,${a0}0) 38%,${a0}0) 80%,${a0}.8) 100%)!important}
main>section,main>nav{grid-template-columns:44mm minmax(0,1fr);gap:2mm 8mm;padding-block:7mm}main h2{position:static!important;font-size:${Math.round(16 * look.scale ** 0.6)}pt}${id === 'oxblood' || id === 'signal' ? 'main h2{break-after:avoid}' : ''}h3{font-size:12pt;break-after:avoid}.sum p{font-size:14pt}.pt dd{font-size:${size(id === 'signal' ? 40 : 28, id === 'press' ? 150 : 498 / (P.length || 1) - 34)}pt}.pt dt,table,thead th,.bars div,section .nt,.nx tbody th{font-size:10pt}.pt{margin-bottom:7mm;break-inside:avoid}.bars i{height:5mm}.keep,.sum,.bars,.sc:not(.long),.nt,tr,li,section ul,section ol,pre,nav,.nx{break-inside:avoid}thead{display:table-header-group}pre code{font-size:9pt;white-space:pre-wrap;overflow-wrap:anywhere}p{orphans:3;widows:3}main a{color:inherit}nav a{text-decoration:none;padding:1mm 0}.sc,pre{overflow:visible}footer{font-size:9pt;padding-block:4mm 0;break-inside:avoid}
${{ porcelain: 'header{display:grid;grid-template:minmax(0,1.25fr) minmax(0,1fr)/minmax(0,1fr)}.ca{inset:auto;order:0;height:auto}.ca::after{content:none}', press: 'header{display:grid;height:100lvh;width:auto;padding:17mm;grid-template:"b" auto "h" auto "a" minmax(0,1fr) "s" auto "y" auto/minmax(0,1fr);row-gap:0}.ca{inset:auto;height:auto;min-height:0}.st{margin-top:8mm}.by{margin-top:6mm}', oxblood: 'main>*{max-width:none}main h2{font-size:20pt}main>section,main>nav{padding-block:5mm}.pt{padding:7mm 0;margin-block:3mm 6mm}.pt div{padding-inline:7mm}', signal: 'main h2{font-size:26pt}main>section,main>nav{padding-top:4mm}.pt{padding:6mm 0}' }[id] || ''}}`;
  return shell({ ...l, heroBg: cover }, { title: T, description: flat(c.subtitle || c.summary).replace(/[`\s]+/g, ' ').trim(), css, body, script: runtime([look.art]), colors: { cover, 'cover-ink': ci, bar: mix(l.ink, l.bg, 0.72) } });
}
