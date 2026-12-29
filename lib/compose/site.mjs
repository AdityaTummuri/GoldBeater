// A website from a composed design. The content decides which sections exist; the design (index.mjs) says how each is built.
// Text never lies on artwork: every word stands on a ground whose colours were measured for it.
import { esc, img, logo, safeUrl, shell } from '../page.mjs';
import { canvas, runtime } from '../art.mjs';
import { sound } from '../motion.mjs';
import { voice, tags, tongue, bare as unmarked, span } from '../words.mjs';
import { WORDS, MENU } from '../site.mjs';
import { ensure, mix } from '../color.mjs';
import { design, rng } from './index.mjs';

const arr = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []);
const things = (v, k = 'title') => arr(v).map((x) => (typeof x === 'string' || typeof x === 'number' ? { [k]: String(x) } : x)).filter((x) => x && typeof x === 'object' && !Array.isArray(x));
const head = (v, d) => (v && !Array.isArray(v) && v.title) || d;
const slug = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
const same = (a, b) => String(a).toLowerCase().trim() === String(b).toLowerCase().trim();
const para = (t, cls = '') => (t ? `<p${cls && ` class="${cls}"`}>${esc(t)}</p>` : '');

// The size at which a headline's longest word fits its column and the whole of it stays within a few lines: --s on wide screens,
// --p on phones. wf is the width of an average letter in em. Words can still break, so a wrong guess never runs off the page.
export const fit = (text, wf, [vw, cap, lines], min = 34) => {
  const L = Math.max(1, ...String(text).split(/\s+/).map(span)), T = Math.max(1, span(text)), at = (w, n, most) => Math.min(most, w / (L * wf), (n * w) / (T * wf)).toFixed(2);
  return `--s:clamp(${Math.min(min, cap)}px,${at(vw, lines, cap / 14.4)}vw,${cap}px);--p:clamp(30px,${at(86, lines + 2, 13)}vw,${Math.min(cap, 76)}px)`;
};

// The longest run of a text that cannot break, in average letters: wide and narrow letters are counted as such, and Chinese,
// Japanese and Korean break between any two characters.
const CJK = '[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}]', CUTS = new RegExp(`\\s+|(?<=${CJK})|(?=${CJK})`, 'u');
const broad = (c) => (/[mwMW@%]/.test(c) ? 1.5 : /[ijlIftr.,:;'’!|()]/.test(c) ? 0.62 : /\p{Lu}/u.test(c) ? 1.2 : span(c));
export const longest = (text) => Math.max(1, ...unmarked(String(text ?? '')).split(CUTS).map((w) => [...w].reduce((n, c) => n + broad(c), 0)));
// --w is that run's width in em. CSS shrinks the text until it fits the nearest measured column (cqi), or the screen where none is
// measured, so no word is cut in two. Only a very long one reaches the smallest size, and then it takes a hyphen.
const whole = (text, wf) => { const n = longest(text); return `<span class="f${n > 20 ? ' hy' : ''}" style="--w:${(n * wf * 1.08).toFixed(2)}">${esc(text)}</span>`; };

// Every section the content has, in one shape: a title, and items of { title, text, meta }.
export function sections(c, w) {
  const S = [], add = (key, title, items, more = {}) => {
    if (!items.length) return; const len = items.map((i) => span(i.text || ''));
    S.push({ key, id: key + (S.filter((s) => s.key === key).length || ''), title, items, n: items.length, meta: items.some((i) => i.meta), texts: items.filter((i) => i.text).length * 2 >= items.length, len: Math.round(len.reduce((a, b) => a + b, 0) / items.length), tlen: Math.max(0, ...items.map((i) => span(i.title || ''))), ...more });
  };
  add('facts', '', things(c.facts, 'value').filter((f) => f.value || f.label).slice(0, 4).map((f) => ({ title: f.value, text: f.label })));
  add('features', head(c.features, w('get')), things(c.features).filter((f) => f.title || f.text).map((f) => ({ title: f.title, text: f.text })));
  add('steps', head(c.steps, w('how')), things(c.steps).filter((s) => s.title || s.text).map((s) => ({ title: s.title, text: s.text })));
  for (const x of [].concat(c.list && (Array.isArray(c.list) && !(c.list[0] && c.list[0].items) ? { title: w('offer'), items: c.list } : c.list)).filter((x) => x && arr(x).length)) add('list', x.title || w('offer'), things(x, 'name').map((i) => ({ title: i.name || i.title, text: i.text && !same(i.text, i.name || i.title) ? i.text : '', meta: i.price })).filter((i) => i.title || i.text), { text: x.text });
  add('plans', head(c.plans, w('prices')), things(c.plans, 'name').map((p) => ({ title: p.name, text: p.text, meta: p.price, per: p.per, points: arr(p.points), cta: p.cta, best: !!p.best })));
  if (c.quote && c.quote.text) S.push({ key: 'quote', id: 'quote', n: 1, quote: c.quote.text, by: c.quote.by });
  add('faq', head(c.faq, w('questions')), things(c.faq, 'q').filter((f) => f.q).map((f) => ({ title: f.q, text: f.a })));
  const v = c.visit && typeof c.visit === 'object' ? c.visit : null; if (v && (v.address || v.phone || v.email || v.text || arr(v.hours).length)) S.push({ key: 'visit', id: 'visit', n: 1, title: v.title || w('visit') });
  return S;
}
// What the designer may know about the content: what there is, never what it says.
export const summary = (brand, c, pics, S) => ({ hero: true, photo: !!pics?.get(c.hero?.image?.src), product: things(c.product && (c.product.rows || c.product), 'name').length, facts: S.find((s) => s.key === 'facts')?.n || 0, fact: span(S.find((s) => s.key === 'facts')?.items[0].title || '') > 0 && span(S.find((s) => s.key === 'facts').items[0].title) < 8, nav: S.filter((s) => !['facts', 'quote'].includes(s.key)).length, logo: !!pics?.get(brand.logo), name: span(brand.name), word: Math.max(0, ...String(brand.name || '').split(/\s+/).map(span)), backdrop: c.backdrop || '', sections: S });

// The same, for choosing a design before a page is made.
export const outline = (brand, c, pics) => summary(brand, c, pics, sections(c, (k) => WORDS[k]));

const KEYS = ['bg', 'ink', 'mut', 'soft', 'line', 'field', 'on', 'link', 'accent'], GROUNDS = ['soft', 'flip', 'field'];

export function composed(brand, c, pics, lang) {
  const V = voice('site', WORDS, { lang }, c.words), w = V.s, lab = (k) => esc(V.p(k)), S0 = sections(c, w), D = design(brand, summary(brand, c, pics, S0)), l = tongue(D.look, lang), P = D.picks, h = c.hero || {};
  const SHORT = { features: ['details', w('about')], steps: ['how-it-works', w('how')], plans: ['prices', w('prices')], faq: ['questions', w('questions')], visit: ['visit', w('visit')] };
  // A list's own title never takes the id of another part of the page.
  const idOf = (t) => { const id = slug(unmarked(t)); return ['top', 'contact', ...Object.values(SHORT).map((x) => x[0])].includes(id) ? id + '-2' : id; }, nav = [];
  for (const s of D.sections) {
    if (s.key === 'facts' || s.key === 'quote') continue; let [id, t] = SHORT[s.key] || [idOf(s.title), span(unmarked(s.title)) < 20 ? s.title : w('offer')];
    while (nav.some((n) => n[0] === id)) id += '-2'; if (s.key !== 'visit' && span(unmarked(s.title)) <= (s.key === 'features' ? 20 : 15)) t = s.title; s.dom = id; nav.push([id, t]);
  }
  // Where a button goes when it was given no address: the section its words name, then the one that takes an order. One with nowhere real to go is left out.
  const lists = D.sections.filter((s) => s.key === 'list'), got = (k) => D.sections.some((s) => s.key === k), label = (b) => String((typeof b === 'string' ? b : b && b.label) || '');
  const url = (b) => { const u = (b && typeof b === 'object' && safeUrl(b.url)) || '', k = u.slice(1); return u[0] !== '#' ? u : k === 'list' && lists.length ? '#' + lists[0].dom : SHORT[k] && got(k) ? '#' + SHORT[k][0] : u; };
  const btn = (b, to = '', cls = '') => { const u = url(b) || to; return label(b) && u ? `<a class="btn${cls && ' ' + cls}" href="${esc(u)}">${esc(label(b))}</a>` : ''; };
  const v = c.visit && typeof c.visit === 'object' ? c.visit : null, cl = c.close || {}, cta = h.cta || cl.cta, v0 = got('visit') ? '#visit' : '';
  const tel = v && v.phone ? 'tel:' + String(v.phone).replace(/[^+\d]/g, '') : '', endTo = url(cl.cta) || url(cta) || (v && v.email ? 'mailto:' + v.email : tel) || v0, planTo = v0 || (endTo && label(cl.cta || cta) ? '#contact' : '');
  const shown = D.sections.length || cl.title || cl.text; // a page that is only a hero does not close by repeating itself
  const stems = (t) => String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 3).map((x) => x.replace(/s$/, '')), jobs = [v0, got('plans') && '#prices', ...lists.map((s) => '#' + s.dom), planTo === '#contact' && planTo, shown && endTo && label(cl.cta || cta) && '#contact', ...nav.map((n) => '#' + n[0])].filter(Boolean);
  const goes = (b, not) => { const words = stems(label(b)), hit = nav.find(([id, t]) => stems(`${id} ${t}`).some((x) => words.includes(x)) && '#' + id !== not); return url(b) || (hit ? '#' + hit[0] : jobs.find((x) => x !== not)) || ''; };
  const to = goes(cta), to2 = goes(h.cta2, to), links = (n) => nav.slice(0, n).map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('');

  // Artwork: drawn from the seed, or one of the live pieces, whose script is only sent when one is on the page.
  let live = false; const n0 = (D.seed % 90) / 9 + 1, art = (n) => { if (P.art.draw) return P.art.draw(rng(D.seed, 'art' + n), l.artC, { name: brand.name, what: brand.what }); live = true; return canvas(l, (n0 + n).toFixed(2)); };
  const pic = pics?.get(h.image?.src), rows = things(c.product && (c.product.rows || c.product), 'name').slice(0, 6), X = c.product || {};
  const panel = rows.length ? `<figure class="panel"><figcaption><strong>${esc(X.title || brand.name)}</strong>${X.note ? `<span>${esc(X.note)}</span>` : ''}</figcaption><ul>${rows.map((r) => `<li><div><b>${esc(r.name)}</b>${r.text ? `<span>${esc(r.text)}</span>` : ''}</div>${r.status ? `<i>${esc(r.status)}</i>` : ''}${r.value ? `<em>${esc(r.value)}</em>` : ''}</li>`).join('')}</ul></figure>` : '';
  const sized = (box, k = 1) => [box[0] * k, Math.round(box[1] * l.scale ** 0.7), box[2]], title = h.title || brand.name, o = l.heroO || {}, acts = btn(cta, to) + btn(h.cta2, to2, 'line'), f0 = S0.find((s) => s.key === 'facts')?.items[0];
  const top = P.hero.html({
    h1: `<h1 style="${fit(title, l.wf, sized(P.hero.box(o), P.nav.rail ? 0.84 : 1))}">${whole(title, l.wf)}</h1>`, sub: h.text || acts ? `<div class="sub">${para(h.text)}${acts ? `<div class="acts">${acts}</div>` : ''}</div>` : '',
    get vis() { return `<div class="vis${panel ? ' pn' : ''}">${panel || (pic ? img(pic, h.image.alt, 'fetchpriority="high"') : art(0))}</div>`; },
    idx: `<ul class="ix">${nav.slice(0, 5).map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ul>`,
    fig: f0 ? `<figure class="fg"><b style="--fs:clamp(72px,${(34 / (Math.max(2, span(f0.title)) * l.wf)).toFixed(1)}vw,340px)">${whole(f0.title, l.wf)}</b><figcaption>${esc(f0.text)}</figcaption></figure>` : '',
  }, o);
  const mark = logo(brand, pics, 1.7), header = P.nav.html({ logo: `<a class="logo" href="#top"${P.nav.id === 'mast' ? ` style="--ms:clamp(40px,${(86 / (Math.max(4, span(brand.name)) * l.wf * 1.1)).toFixed(1)}vw,240px)"` : ''}>${mark?.html || whole(brand.name, l.wf)}</a>`, links: nav.length ? `<nav aria-label="${lab('main')}">${links(4)}</nav>` : '', btn: btn(cta, to, 'small'), menu: nav.length ? `<details class="menu"><summary>${esc(w('menu'))}</summary><nav aria-label="${lab('menu')}">${links()}${btn(cta, to)}</nav></details>` : '' });

  const used = new Set([P.nav, P.hero, P.head, P.seam, P.foot]), most = P.head.most || 4;
  const sec = (s) => {
    const C = s.comp, id = s.dom ? ` id="${s.dom}"` : '', cls = `sec k-${s.key} s-${s.surface.id}`; used.add(C);
    if (s.key === 'quote') return `<section class="${cls} quote c-${C.id}"><figure class="w"><blockquote>${whole(s.quote, l.wf)}</blockquote>${s.by ? `<figcaption>${esc(s.by)}</figcaption>` : ''}</figure></section>`;
    if (s.key === 'visit') { const hrs = arr(v.hours).map((x) => (Array.isArray(x) ? x : typeof x === 'string' ? [x] : [x.day || x.days, x.hours || x.time])); return `<section${id} class="${cls} visit c-${C.id}"><div class="w"><div class="vw"><h2>${whole(s.title, l.wf)}</h2><div class="va">${para(v.address, 'big')}${para(v.text)}${v.phone ? `<p><a href="${esc(tel)}">${esc(v.phone)}</a></p>` : ''}${v.email ? `<p><a href="mailto:${esc(v.email)}">${esc(v.email)}</a></p>` : ''}</div>${hrs.length ? `<table class="hrs"><caption class="sr">${esc(w('hours'))}</caption><tbody>${hrs.map((x) => `<tr><th scope="row">${esc(x[0])}</th><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>` : ''}</div></div></section>`; }
    const items = s.key === 'facts' && l.heroFact ? s.items.slice(1) : s.items, n = items.length; if (!n) return ''; // the first figure is already the hero
    const k = C.cols ? C.cols({ ...s, n }, most) : 0, card = C.cards && (s.key === 'plans' || rng(D.seed, 'cards:' + s.id)() < C.cards), tag = s.key === 'steps' ? 'ol' : 'ul';
    const fs = s.key === 'facts' && `--fs:clamp(30px,${Math.min(6.6, (91 / (k || 2) - 3) / (Math.max(1, ...items.map((i) => Math.max(...String(i.title || '').split(/\s+/).map(span)))) * l.wf)).toFixed(2)}vw,96px)`;
    const li = (i, at) => {
      const t = i.title ? (s.key === 'facts' ? `<b class="t">${whole(i.title, l.wf)}</b>` : `<h3 class="t">${whole(i.title, l.wf)}</h3>`) : '', text = para(i.text); if (C.item) return C.item(i, { t, text });
      const c2 = [card && 'cd', i.best && 'best'].filter(Boolean).join(' '), m = i.meta || i.per ? `<b class="m">${span(i.meta) > 14 ? whole(i.meta, l.wf) : `<span class="nb">${esc(i.meta)}</span>`}${i.per ? ` <small>${esc(i.per)}</small>` : ''}</b>` : '';
      return `<li${c2 && ` class="${c2}"`}>${s.key === 'steps' ? `<span class="n">${at + 1}</span>` : ''}<div class="b">${t}${s.key === 'plans' ? m : ''}${text}${i.points?.length ? `<ul class="pts">${i.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>${s.key === 'plans' ? '' : m}${i.cta ? btn(i.cta, planTo, 'line') : ''}</li>`;
    };
    return `<section${id} class="${cls}${s.title ? ' hd-' + P.head.id : ''}"><div class="w">${s.title ? `<div class="sh"><h2>${whole(s.title, l.wf)}</h2>${para(s.text)}</div>` : ''}<${tag} class="it c-${C.id}${k > 1 && n % k === 1 ? ' lone' : ''}" style="${[`--n:${n}`, k && `--k:${k}`, C.id === 'bento' && `--rows:${n === 5 ? 2 : n - 1}`, fs].filter(Boolean).join(';')}"${C.scroll ? ` tabindex="0" aria-label="${esc(unmarked(s.title))}"` : ''}>${items.map(li).join('')}</${tag}></div></section>`;
  };
  const body = D.sections.map(sec).join('\n'), E = P.close, Z = P.foot, last = cl.title || brand.name; if (shown) used.add(E);
  const end = shown ? `<section class="end e-${E.id} s-${E.on}" id="contact">${E.html({ h2: `<h2${E.box ? ` style="${fit(last, l.wf, sized(E.box))}"` : ''}>${whole(last, l.wf)}</h2>`, text: para(cl.text), btn: btn(cl.cta || cta, endTo || goes(cl.cta || cta)), get vis() { return `<div class="vis">${art(7.3)}</div>`; } })}</section>` : '';
  const M = sound({ id: l.base }, n0, { label: w('sound') }), home = (x = '') => `<a class="logo${x && ' giant'}" href="#top"${x}>${whole(brand.name, l.wf)}</a>`, contact = v && [para(v.address), v.phone && `<a href="${esc(tel)}">${esc(v.phone)}</a>`, v.email && `<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>`].filter(Boolean).join('');
  const foot = `<footer class="z-${Z.id} s-${Z.on}">${Z.html({ logo: home(), links: nav.length ? `<nav aria-label="${lab('footer')}">${links()}</nav>` : '', note: para(c.footer), contact: contact ? `<address>${contact}</address>` : '', giant: home(` style="${fit(brand.name, l.wf, sized(Z.box || [91, 200, 2]))}"`), sound: M.html })}</footer>`;

  const paper = l.dark ? mix(l.S.plain.soft, l.ink, 0.04) : '#ffffff', paperInk = l.dark ? l.ink : '#101114', each = (k) => [...used].map((m) => m[k]).filter(Boolean).join('\n'), px = Math.round;
  const css = `
body{--g:max(20px,4.4vw,(100% - 1320px)/2);--sp:clamp(${px(52 * l.pace ** 0.5)}px,${(6.4 * l.pace).toFixed(2)}vw,${px(100 * l.pace)}px);--in:clamp(10px,1.1vw,18px);--br:${l.br}px;--rb:${l.rb}px}
.w{padding-inline:var(--g)}main>section{padding-block:var(--sp)}
h2{font-size:clamp(30px,${((l.h2 * l.scale ** 0.6) / 14.4).toFixed(2)}vw,${px(l.h2 * l.scale ** 0.6)}px)}${l.caps ? 'h1,h2,.logo{text-transform:uppercase}' : ''}
.nav{position:relative;z-index:6;display:flex;align-items:center;gap:14px 28px;padding:18px var(--g)}
.logo{font-family:var(--display);font-weight:var(--dw);letter-spacing:var(--dt);font-size:25px;line-height:1.05;text-decoration:none;overflow-wrap:break-word}
.f{display:block;font-size:max(var(--min,13px),min(1em,100cqi/var(--w)));letter-spacing:var(--dt);overflow-wrap:break-word}.hy{hyphens:auto}h1 .f{--min:22px}h2 .f{--min:20px}.quote .f{--min:18px}
.logo{min-width:min-content}.nav .logo .f{font-size:max(12px,min(1em,(100cqi - 150px)/var(--w)))}footer .logo .f{font-size:max(12px,min(1em,80cqi/var(--w)))}
.hero,:is(.hd-top,.hd-side,.hd-centre,.hd-split) .sh h2,:is(.c-v-wide,.c-v-card) h2,:is(.c-q-big,.c-q-side,.c-q-rule) blockquote,:is(.c-rows,.c-grid,.c-bento,.c-zig,.c-rail,.c-index,.c-timeline,.c-duo,.c-fold,.c-pair)>li,:is(.c-rows,.c-index) .t{container-type:inline-size}
.nav>nav{display:flex;flex-wrap:wrap;gap:0 28px;height:44px;overflow:hidden}.nav>nav a{line-height:44px;white-space:nowrap;text-decoration:none;font-size:16px}@media(hover:hover){.nav>nav a:hover,footer a:hover{text-decoration:underline;text-underline-offset:6px}}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:8px 26px;border-radius:var(--rb);background:var(--field);color:var(--on);border:1.5px solid transparent;text-decoration:none;font-weight:600;line-height:1.2;text-align:center;transition:transform .14s cubic-bezier(.23,1,.32,1),background-color .2s ease-out,color .2s ease-out}
.btn.line{background:none;color:var(--ink);border-color:currentColor}.btn.small{min-height:44px;padding-inline:18px;font-size:16px}@media(hover:hover){.btn:hover{background:var(--ink);color:var(--bg)}}.btn:active{transform:scale(.97)}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px;box-shadow:0 0 0 3px var(--bg)}
.menu{display:none}summary{list-style:none}summary::-webkit-details-marker{display:none}
.hero{position:relative;padding-block:0}.hero h1{font-size:var(--s)}.tx>.sub{margin-top:clamp(18px,2vw,28px)}.sub p{font-size:clamp(18px,1.5vw,21px);line-height:1.5;max-width:32em;color:var(--mut)}.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.vis{position:relative;overflow:hidden;min-height:240px}.vis>.art,.vis>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.art{--at:0 0 1}
.vis.pn{display:grid;place-items:center;min-height:0;padding:clamp(18px,3vw,48px);background:var(--soft);clip-path:none}
.panel{width:100%;max-width:560px;margin:0;background:${paper};color:${paperInk};border-radius:var(--r);box-shadow:0 0 0 1px color-mix(in srgb,${paperInk} 10%,transparent),0 18px 40px -24px rgb(0 0 0 / .45);overflow:hidden;font-size:16px;line-height:1.35;text-align:start}
.panel figcaption{display:flex;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid color-mix(in srgb,${paperInk} 14%,transparent)}.panel span{color:${l.dark ? ensure(l.mut, paper, 4.6) : '#5b5d66'}}
.panel li{display:flex;align-items:center;gap:16px;padding:13px 22px}.panel li+li{border-top:1px solid color-mix(in srgb,${paperInk} 9%,transparent)}.panel li div{flex:1}.panel b{display:block;font-weight:600}.panel i,.panel em{font-style:normal;white-space:nowrap}.panel em{font-weight:600;min-width:4.5em;text-align:end;font-variant-numeric:tabular-nums}
.sh{margin-bottom:clamp(28px,4vw,56px)}.sh h2{max-width:18em}.sh p{margin-top:16px;max-width:34em;color:var(--mut);font-size:18px}
.it{display:grid;gap:clamp(20px,2.4vw,36px)}
.t{display:block;font-family:var(--display);font-weight:var(--dw);letter-spacing:var(--dt);font-size:clamp(21px,1.9vw,27px);line-height:1.14;text-wrap:balance;overflow-wrap:break-word}.it p{margin-top:8px;color:var(--mut)}
.nb{white-space:nowrap}.fg b{white-space:nowrap}.m{flex:0 0 auto;max-width:60%;text-align:end;overflow-wrap:normal;font:var(--dw) clamp(22px,2.1vw,30px)/1.1 var(--display);font-variant-numeric:lining-nums tabular-nums}.b>.m{display:block;max-width:none;margin-top:10px;text-align:start}.m small{font:400 15px/1.3 var(--body);letter-spacing:0;color:var(--mut)}
.n{flex:none;font:var(--dw) clamp(40px,4.6vw,72px)/1 var(--display);color:var(--accent);font-variant-numeric:lining-nums}
.pts{display:grid;gap:8px;margin-top:14px}.pts li{position:relative;padding-inline-start:24px}.pts li::before{content:"";position:absolute;inset-inline-start:2px;top:.45em;width:11px;height:6px;border:solid currentColor;border-width:0 0 2px 2px;transform:rotate(-45deg)}
.it .btn{margin-top:18px;align-self:flex-start}
.it>.best{--bg:var(--field);--ink:var(--on);--mut:var(--on);--accent:var(--on);--line:var(--on);background:var(--field);color:var(--on);border-color:var(--field);border-radius:var(--r);padding:clamp(20px,2.2vw,32px);box-shadow:none}.best .btn{background:var(--on);color:var(--field);border-color:transparent}
.k-facts .t{font-size:var(--fs);line-height:1;font-variant-numeric:lining-nums}
.quote figure{margin:0}.quote blockquote{margin:0;font:var(--dw) clamp(28px,4vw,60px)/1.12 var(--display);letter-spacing:var(--dt);text-wrap:balance}.quote figcaption{margin-top:24px;color:var(--mut)}
.va{display:grid;gap:10px;align-content:start}.big{font:var(--dw) clamp(24px,2.5vw,36px)/1.14 var(--display);letter-spacing:var(--dt);text-wrap:balance}.visit a{display:inline-block;padding:6px 0;text-underline-offset:5px}.hrs{border-collapse:collapse;width:100%}.hrs th{overflow-wrap:anywhere}.hrs th,.hrs td{text-align:start;font-weight:400;padding:9px 0;border-bottom:1px solid var(--line);vertical-align:top}.hrs td{text-align:end;font-variant-numeric:tabular-nums}
.end h2{font-size:clamp(34px,5vw,76px)}.end p{font-size:19px;max-width:32em;margin-top:20px}.end .btn{margin-top:28px}
footer{padding-block:clamp(36px,5vw,72px)}footer p{color:var(--mut);font-size:15px}footer address{font-style:normal;display:grid;gap:4px;justify-items:start}footer :is(nav,address) a{display:inline-block;padding:8px 0;text-decoration:none}
${GROUNDS.map((n) => `.s-${n}{${KEYS.map((k) => `--${k}:var(--${n}-${k})`).join(';')};background:var(--bg);color:var(--ink)}`).join('\n')}
${l.cardCss}
${l.textureCss}
${each('css')}
${shown ? '' : 'body{display:flex;flex-direction:column;min-height:100svh}footer{flex:1 0 auto}'}
@media(max-width:900px){.nav{gap:14px}.nav>nav,.nav>.btn{display:none}.nav .logo{margin-inline-end:auto}.hero h1{font-size:var(--p)}
.menu{display:block;flex:none}.menu:not([open]) nav{display:none}.menu summary{cursor:pointer;display:flex;align-items:center;gap:12px;min-height:44px;font-weight:600}.menu summary::after{content:"";flex:none;width:22px;height:9px;border:solid currentColor;border-width:2px 0}.menu[open] summary::after{height:2px;border-width:2px 0 0}
.menu nav{position:absolute;inset-inline:0;top:100%;display:grid;padding:10px var(--g) 28px;background:var(--bg);border-bottom:1px solid var(--line)}.menu nav a:not(.btn){padding:15px 0;border-bottom:1px solid var(--line);font:var(--dw) 26px/1.15 var(--display);letter-spacing:var(--dt);text-decoration:none}.menu nav .btn{margin-top:22px}
${each('small')}}
@media(max-width:600px){body{font-size:16px}.acts .btn{flex:1 1 auto;padding-inline:18px}.panel li{flex-wrap:wrap;gap:4px 16px}
${each('phone')}}
${l.motionCss ? `@media screen and (prefers-reduced-motion:no-preference){${l.motionCss}}` : ''}
${M.css}
@media print{.menu{display:none}.vis,.s-soft,.s-flip,.s-field,.best{print-color-adjust:exact;-webkit-print-color-adjust:exact}main>section{break-inside:avoid}}`;
  const colors = { panel: paper, 'panel-ink': paperInk, ...Object.fromEntries(GROUNDS.flatMap((n) => KEYS.map((k) => [`${n}-${k}`, l.S[n][k]]))) };
  const html = shell(l, { title: brand.name + (h.title && h.title !== brand.name ? ': ' + h.title : ''), description: h.text, css, body: tags(`<div id="top"></div>\n${header}\n<main>\n${top}\n${body}\n${end}\n</main>\n${foot}`), script: (nav.length ? MENU : '') + (live ? runtime([l.art]) + '\n' : '') + M.js, colors });
  return { html, design: D };
}
