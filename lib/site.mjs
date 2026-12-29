// Website renderer. Three heroes and three feature layouts, chosen by the look.
import { esc, safeUrl, shell } from './page.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { mix, rgb, on, ensure, contrast } from './color.mjs';

const arr = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []);
const head = (v, d) => (v && !Array.isArray(v) && v.title) || d;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

// Title size from its length, so long headlines still fit the first screen.
const fit = (t, max, scale = 1) => { const n = String(t).length, long = Math.max(...String(t).split(/\s+/).map((w) => w.length), 1); const k = n <= 14 ? 1 : n <= 24 ? 0.84 : n <= 38 ? 0.68 : n <= 56 ? 0.55 : 0.45; const px = max * k * scale; return `clamp(${Math.round(Math.min(42 * Math.sqrt(scale), 560 * scale / long))}px,${(px / 13.6).toFixed(2)}vw,${Math.round(px)}px)`; };

export function site(l, brand, c) {
  const seed = (seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1, h = c.hero || {}, S = [], nav = [];
  const SHORT = { features: ['details', 'Details'], steps: ['how-it-works', 'How it works'], plans: ['prices', 'Prices'], faq: ['questions', 'Questions'], visit: ['visit', 'Visit'] };
  const add = (key, label, html) => { let [id, t] = SHORT[key] || [slug(label), label.length < 20 ? label : 'What we offer']; while (nav.some((n) => n[0] === id)) id += '-2'; if (label.length <= 15) t = label; S.push(html.replace('<section', `<section id="${id}"`)); nav.push([id, t]); };
  const btn = (b, cls = '') => { const o = typeof b === 'string' ? { label: b } : b || {}; if (!o.label) return ''; return `<a class="btn ${cls}" href="${esc(safeUrl(o.url) || (c.visit ? '#visit' : c.plans ? '#prices' : '#contact'))}">${esc(o.label)}</a>`; };
  const H2 = (t) => `<h2>${esc(t)}</h2>`;

  const facts = arr(c.facts);
  if (facts.length) S.push(`<section class="facts band"><dl>${facts.slice(0, 4).map((f) => `<div><dd${String(f.value).length > 6 ? ' class="long"' : ''}>${esc(f.value)}</dd><dt>${esc(f.label)}</dt></div>`).join('')}</dl></section>`);

  const fe = arr(c.features);
  if (fe.length) {
    const t = head(c.features, 'What you get'), items = fe.map((f) => `<li><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('');
    add('features', t, l.features === 'sticky'
      ? `<section class="sticky band"><div class="stick">${H2(t)}<div class="tile">${canvas(l, (seed + 3.7).toFixed(2))}</div></div><ul>${items}</ul></section>`
      : l.features === 'ledger' ? `<section class="ledger">${`<div class="band">${H2(t)}</div>`}<ul>${items}</ul></section>`
        : `<section class="rows band">${H2(t)}<ul>${items}</ul></section>`);
  }
  const st = arr(c.steps);
  if (st.length) { const t = head(c.steps, 'How it works'); add('steps', t, `<section class="steps band">${H2(t)}<ol style="--n:${Math.min(st.length, 4)}">${st.map((s, i) => `<li><b>${i + 1}</b><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol></section>`); }

  for (const L of [].concat(c.list && (Array.isArray(c.list) && !(c.list[0] && c.list[0].items) ? { title: 'What we offer', items: c.list } : c.list)).filter(Boolean)) {
    const it = arr(L); if (!it.length) continue; const t = L.title || 'What we offer';
    add('list', t, `<section class="list band"><div class="lt">${H2(t)}${L.text ? `<p>${esc(L.text)}</p>` : ''}</div><ul>${it.map((i) => `<li><div><h3>${esc(i.name || i.title)}</h3>${i.text && String(i.text).toLowerCase().trim() !== String(i.name || i.title).toLowerCase().trim() ? `<p>${esc(i.text)}</p>` : ''}</div>${i.price ? `<b>${esc(i.price)}</b>` : ''}</li>`).join('')}</ul></section>`);
  }
  const pl = arr(c.plans);
  if (pl.length) {
    const t = head(c.plans, 'Prices'), best = Math.max(0, pl.findIndex((p) => p.best)), mark = pl.some((p) => p.best);
    add('plans', t, `<section class="plans band">${H2(t)}<div class="pg" style="--n:${Math.min(pl.length, 4)}">${pl.map((p, i) => `<article${mark && i === best ? ' class="best"' : ''}><h3>${esc(p.name)}</h3><p class="pr">${esc(p.price)}${p.per ? `<small>${esc(p.per)}</small>` : ''}</p><p>${esc(p.text)}</p><ul>${arr(p.points).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${btn(p.cta, mark && i === best ? 'inv' : 'line')}</article>`).join('')}</div></section>`);
  }
  if (c.quote && c.quote.text) S.push(`<section class="quote"><figure class="band"><blockquote>${esc(c.quote.text)}</blockquote>${c.quote.by ? `<figcaption>${esc(c.quote.by)}</figcaption>` : ''}</figure></section>`);
  const fq = arr(c.faq);
  if (fq.length) { const t = head(c.faq, 'Questions'); add('faq', t, `<section class="faq band">${H2(t)}<div>${fq.map((f, i) => `<details${i ? '' : ' open'}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section>`); }
  const v = c.visit;
  if (v) {
    const hrs = arr(v.hours).map((x) => (Array.isArray(x) ? x : [x.day || x.days, x.hours || x.time]));
    add('visit', 'Visit', `<section class="visit band"><h2>${esc(v.title || 'Visit')}</h2><div>${v.address ? `<p class="big">${esc(v.address)}</p>` : ''}${v.text ? `<p>${esc(v.text)}</p>` : ''}${v.phone ? `<p><a href="tel:${esc(String(v.phone).replace(/[^+\d]/g, ''))}">${esc(v.phone)}</a></p>` : ''}${v.email ? `<p><a href="mailto:${esc(v.email)}">${esc(v.email)}</a></p>` : ''}</div>${hrs.length ? `<table><caption class="sr">Opening hours</caption><tbody>${hrs.map((x) => `<tr><th scope="row">${esc(x[0])}</th><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>` : ''}</section>`);
  }

  const cta = h.cta || (c.close && c.close.cta), P = c.product;
  const panel = P && arr(P.rows || P).length ? `<figure class="panel"><figcaption><strong>${esc(P.title || brand.name)}</strong>${P.note ? `<span>${esc(P.note)}</span>` : ''}</figcaption><ul>${arr(P.rows).slice(0, 6).map((r) => `<li><div><b>${esc(r.name)}</b>${r.text ? `<span>${esc(r.text)}</span>` : ''}</div>${r.status ? `<i>${esc(r.status)}</i>` : ''}${r.value ? `<em>${esc(r.value)}</em>` : ''}</li>`).join('')}</ul></figure>` : '';
  const menu = nav.slice(0, 4).map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('');
  const header = `<header class="nav"><a class="logo" href="#top">${esc(brand.name)}</a><nav aria-label="Main">${menu}</nav>${btn(cta, 'small')}</header>`;
  const copy = `<div class="copy"><h1 style="font-size:${fit(h.title || brand.name, l.hero === 'poster' ? 172 : l.hero === 'full' ? 158 : 134, l.scale)}">${esc(h.title || brand.name)}</h1><div class="sub"><p>${esc(h.text)}</p><div class="acts">${btn(cta)}${btn(h.cta2, 'line')}</div></div></div>`;
  const art = canvas(l, seed.toFixed(2));
  const top = l.hero === 'split' ? `<div class="hero split${panel ? ' has' : ''}">${header}${copy}<div class="pic">${art}${panel}</div></div>`
    : l.hero === 'poster' ? `<div class="hero poster${panel ? ' has' : ''}">${header}${copy}<div class="pic">${art}${panel}</div></div>`
      : `<div class="hero full${panel ? ' has' : ''}">${art}${header}${copy}</div>${panel ? `<div class="under band">${panel}</div>` : ''}`;
  const cl = c.close || {};
  const end = `<section class="end" id="contact">${canvas(l, (seed + 7.3).toFixed(2))}<div class="band"><h2 style="font-size:${fit(cl.title || brand.name, 112, l.scale)}">${esc(cl.title || brand.name)}</h2>${cl.text ? `<p>${esc(cl.text)}</p>` : ''}${btn(cl.cta || cta)}</div></section>`;
  const foot = `<footer class="band"><a class="logo" href="#top">${esc(brand.name)}</a><nav aria-label="Footer">${nav.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav>${c.footer ? `<p>${esc(c.footer)}</p>` : ''}</footer>`;

  const rgba = (x, a) => `rgb(${rgb(x).join(' ')} / ${a})`, ds = l.scale, ground = l.id === 'signal' && contrast('#ffffff', l.artC[3]) >= 7 ? l.artC[3] : l.artC[0],
    artInk = l.id === 'alloy' ? l.heroInk : l.dark ? l.ink : on(ground), scrim = ensure(ground, artInk, 7);
  const paper = l.dark ? mix(l.soft, l.ink, 0.04) : '#ffffff';
  const css = `
.band{padding-inline:max(20px,calc((100% - 1320px)/2),4.4vw)}
section{padding-block:clamp(60px,7.4vw,116px)}
section h2{font-size:clamp(${Math.round(36 * ds ** 0.6)}px,${(4.7 * ds).toFixed(2)}vw,${Math.round(66 * ds)}px)}
section{scroll-margin-top:0}
.nav{position:relative;z-index:3;display:flex;align-items:center;gap:28px;padding:22px max(20px,calc((100% - 1320px)/2),4.4vw)}
.logo{font-family:var(--display);font-weight:var(--dw);letter-spacing:var(--dt);font-size:${Math.round(25 * ds ** 0.5)}px;line-height:1;text-decoration:none;margin-right:auto}
.nav nav{display:flex;gap:28px}.nav nav a,footer nav a{text-decoration:none;font-size:16px;white-space:nowrap}.nav nav a:hover,footer nav a:hover{text-decoration:underline;text-underline-offset:5px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:${l.radius > 10 ? 99 : l.radius}px;background:var(--field);color:var(--on);text-decoration:none;font-weight:600;line-height:1.2;text-align:center;border:1.5px solid transparent;transition:transform .16s ease-out,background-color .16s ease-out,color .16s ease-out}
.btn:hover{background:color-mix(in srgb,var(--field) 86%,var(--ink))}.btn:active{transform:scale(.97)}
.btn.line{background:none;color:inherit;border-color:currentColor}.btn.line:hover{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.btn.inv{background:var(--on);color:var(--field)}.btn.small{min-height:44px;padding:0 18px;font-size:16px}
.hero{position:relative;color:var(--hero-ink);background:var(--hero)}
.sub p{font-size:clamp(18px,1.5vw,21px);line-height:1.5;max-width:34em}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.full{min-height:min(100svh,1000px);display:flex;flex-direction:column;isolation:isolate;overflow:hidden}
.full>.art{position:absolute;inset:0;z-index:-2}
.full::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to bottom,${rgba(l.heroBg, 0.9)} 0,${rgba(l.heroBg, 0.78)} 72px,${rgba(l.heroBg, 0)} 190px),linear-gradient(to top,${rgba(l.heroBg, 0.94)} 0,${rgba(l.heroBg, 0.7)} 30%,${rgba(l.heroBg, 0.05)} 66%,${rgba(l.heroBg, 0)} 100%)}
.full .copy{margin-top:auto;padding:150px max(20px,calc((100% - 1320px)/2),4.4vw) clamp(32px,4.4vw,64px);display:grid;grid-template-columns:minmax(0,1.75fr) minmax(280px,1fr);gap:28px 5vw;align-items:end}
.full.has .copy{padding-bottom:clamp(120px,12vw,180px)}
.under{position:relative;z-index:2;margin-top:clamp(-130px,-8.6vw,-84px)}
.split{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);grid-template-rows:auto 1fr;min-height:min(100svh,960px)}
.split .nav{grid-column:1/-1;border-bottom:1px solid var(--line)}
.split .copy{align-self:end;padding:clamp(48px,6vw,96px) 4vw clamp(32px,4.4vw,64px) max(20px,calc((100vw - 1320px)/2),4.4vw)}
.split .sub{margin-top:clamp(24px,3vw,44px);max-width:32em}
.split .pic{position:relative;min-height:380px;overflow:hidden}.split .art{position:absolute;inset:0}
.split .panel{position:absolute;inset:auto auto clamp(20px,3vw,44px) clamp(20px,3vw,44px);width:min(430px,calc(100% - 40px))}
.poster{padding-bottom:0}.poster .copy{padding:clamp(28px,4vw,56px) max(20px,calc((100% - 1320px)/2),4.4vw) clamp(28px,3.4vw,48px)}
.poster h1{text-transform:none}.poster .sub{display:flex;flex-wrap:wrap;gap:20px 5vw;align-items:end;justify-content:space-between;margin-top:clamp(22px,2.6vw,38px)}.poster .acts{margin:0}
.poster .pic{position:relative;height:clamp(280px,42vh,460px)}.poster .art{position:absolute;inset:0}
.poster .panel{position:absolute;right:max(20px,calc((100% - 1320px)/2),4.4vw);top:clamp(20px,3vw,40px);width:min(470px,calc(100% - 40px))}
.poster.has .pic{height:clamp(440px,56vh,520px)}
.panel{background:${paper};color:${l.dark ? l.ink : '#101114'};border-radius:${Math.max(l.radius, 0)}px;box-shadow:0 1px 0 ${rgba(l.dark ? l.ink : '#000000', 0.08)},0 34px 70px -22px ${rgba('#000000', l.dark ? 0.7 : 0.38)};overflow:hidden}
.panel figcaption{display:flex;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid ${rgba(l.dark ? l.ink : '#000000', 0.12)};font-size:16px}.panel figcaption span,.panel li span{color:${l.dark ? l.mut : '#5b5d66'}}
.panel li{display:flex;align-items:center;gap:16px;padding:13px 22px;font-size:16px;line-height:1.35}.panel li+li{border-top:1px solid ${rgba(l.dark ? l.ink : '#000000', 0.08)}}
.panel li div{flex:1}.under .panel li div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:4px 24px;align-items:baseline}.under .panel li{padding-block:17px}.under .panel li span{font-size:16px}.panel b{display:block;font-weight:600}.panel span{font-size:15px}.panel i{font-style:normal;font-size:14px;font-weight:600;padding:3px 10px;border-radius:99px;background:${l.dark ? l.field : mix(l.field, '#ffffff', 0.86)};color:${l.dark ? l.onField : ensure(l.field, mix(l.field, '#ffffff', 0.86), 4.6)};white-space:nowrap}.panel em{font-style:normal;font-weight:600;min-width:4.5em;text-align:right}
.facts dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:36px 4vw}.facts div{display:flex;flex-direction:column}.facts dd{font:var(--dw) clamp(${Math.round(46 * ds ** 0.5)}px,${(5.4 * ds).toFixed(1)}vw,${Math.round(78 * ds)}px)/1 var(--display);letter-spacing:var(--dt)}.facts dd{white-space:nowrap}.facts .long{font-size:clamp(${Math.round(30 * ds ** 0.5)}px,${(3.3 * ds).toFixed(1)}vw,${Math.round(48 * ds)}px);line-height:1.6}.facts dt{color:var(--mut);margin-top:10px;max-width:22em}.facts+section{padding-top:0}
li h3{font-size:clamp(${Math.round(23 * ds ** 0.6)}px,${(2 * ds).toFixed(2)}vw,${Math.round(29 * ds ** 0.8)}px);line-height:1.12}li p{color:var(--mut);font-size:18px}
.sticky{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px 7vw}.stick{position:sticky;top:40px;align-self:start}.tile{margin-top:36px;aspect-ratio:5/4;overflow:hidden;border-radius:var(--r)}.sticky li{padding:32px 0;border-top:1px solid var(--line)}.sticky li:first-child{padding-top:6px;border:0}.sticky li p{margin-top:12px;max-width:34em}
.rows h2{max-width:15em}.rows ul{margin-top:clamp(36px,5vw,72px);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:7vw}.rows li h3{font-size:clamp(26px,2.5vw,37px)}.rows li{display:grid;grid-template-columns:1fr;gap:12px;align-content:start;padding:24px 0 44px;border-top:1.5px solid var(--ink)}
.ledger{padding-bottom:0}.ledger .band{padding-bottom:clamp(28px,4vw,56px)}.ledger li{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:10px 5vw;align-items:center;padding:clamp(20px,2.2vw,32px) max(20px,calc((100% - 1320px)/2),4.4vw);border-top:2px solid var(--ink);transition:background-color .18s ease-out,color .18s ease-out}.ledger li h3{font-size:clamp(${Math.round(31 * ds ** 0.6)}px,${(4.1 * ds).toFixed(2)}vw,${Math.round(58 * ds)}px);line-height:.98}.ledger li:hover{background:var(--field);color:var(--on)}.ledger li:hover p{color:inherit}
.steps{background:var(--soft)}.steps ol{margin-top:clamp(36px,5vw,68px);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:36px 3.4vw}.steps b{display:block;font:var(--dw) clamp(54px,5.4vw,84px)/.9 var(--display);letter-spacing:var(--dt);color:var(--link);margin-bottom:22px}.steps p{margin-top:10px}
.list{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:36px 7vw}.lt p{margin-top:18px;color:var(--mut);max-width:28em}.list ul{border-top:1.5px solid var(--ink)}.list li{display:flex;justify-content:space-between;gap:24px;align-items:baseline;padding:20px 0;border-bottom:1px solid var(--line)}.list li p{margin-top:4px}.list li b{font:var(--dw) clamp(20px,1.9vw,27px)/1 var(--display);white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}
.list+.list{padding-top:0}
.pg{margin-top:clamp(36px,5vw,68px);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));border-top:1.5px solid var(--ink)}.pg article{display:flex;flex-direction:column;gap:14px;padding:30px clamp(18px,2.2vw,34px) 34px;border-left:1px solid var(--line)}.pg article:first-child{border-left:0}.pg article:not(.best):first-child{padding-left:0}.pg h3{font-size:clamp(22px,2vw,28px)}.pr{font:var(--dw) clamp(44px,4.6vw,66px)/1 var(--display);letter-spacing:var(--dt)}.pr small{font:400 16px var(--body);letter-spacing:0;margin-left:8px}.pg ul{display:grid;gap:9px;padding:14px 0 10px}.pg ul li{padding-left:26px;position:relative}.pg ul li::before{content:"";position:absolute;left:2px;top:.42em;width:12px;height:6px;border:solid currentColor;border-width:0 0 2px 2px;transform:rotate(-45deg)}.pg .btn{margin-top:auto}
.best{background:var(--field);color:var(--on);border-radius:0 0 var(--r) var(--r)}
.quote{background:var(--field);color:var(--on)}blockquote{margin:0;font:var(--dw) clamp(30px,${(3.9 * ds ** 0.7).toFixed(2)}vw,${Math.round(56 * ds ** 0.7)}px)/1.12 var(--display);letter-spacing:var(--dt);max-width:21em;text-wrap:balance}figcaption{font-size:17px}.quote figcaption{margin-top:28px}
.faq{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:36px 7vw}details{border-top:1px solid var(--line)}details:last-child{border-bottom:1px solid var(--line)}summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:20px;padding:21px 0;font-size:19px;font-weight:600;line-height:1.35}summary::-webkit-details-marker{display:none}summary::after{content:"";flex:none;width:12px;height:12px;margin:4px 4px 0 0;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .18s ease-out}details[open] summary::after{transform:translateY(5px) rotate(225deg)}details p{padding:0 44px 26px 0;color:var(--mut);max-width:40em}
.visit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:36px 5vw;background:var(--soft)}.visit div{display:grid;gap:10px;align-content:start}.visit a{display:inline-block;padding:6px 0;text-underline-offset:4px}footer nav a,.nav nav a{padding:8px 0}.big{font-size:clamp(20px,1.8vw,25px);line-height:1.35}.visit table{border-collapse:collapse;align-self:start;width:100%}.visit th,.visit td{text-align:left;font-weight:400;padding:9px 0;border-bottom:1px solid var(--line);vertical-align:top}.visit td{text-align:right;font-variant-numeric:tabular-nums}
.end{position:relative;isolation:isolate;overflow:hidden;color:${artInk};padding-block:clamp(110px,15vw,220px);background:${scrim}}.end .art{position:absolute;inset:0;z-index:-2}.end::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,${rgba(scrim, 0.97)} 0,${rgba(scrim, 0.88)} 44%,${rgba(scrim, 0)} 86%)}.end h2{max-width:10em;line-height:var(--dl)}.end p{font-size:19px;max-width:32em;margin-top:22px}.end .btn{margin-top:34px;${l.id === 'alloy' || l.dark ? '' : `background:${artInk};color:${scrim}`}}
footer{display:flex;flex-wrap:wrap;gap:20px 32px;align-items:center;padding-block:36px}footer nav{display:flex;flex-wrap:wrap;gap:10px 24px}footer p{flex-basis:100%;color:var(--mut);font-size:15px}
@media(max-width:860px){.under .panel li div{grid-template-columns:minmax(0,1fr)}li p{font-size:17px}.nav nav{display:none}.full .copy,.sticky,.rows ul,.ledger li,.list,.faq,.visit{grid-template-columns:minmax(0,1fr)}.stick{position:static}.split{display:flex;flex-direction:column}.split .copy{padding:44px max(20px,4.4vw) 34px}.split .pic{min-height:360px;flex:1}.split.has .pic{min-height:500px}.steps ol{grid-template-columns:minmax(0,1fr)}.steps li{display:grid;grid-template-columns:64px 1fr;column-gap:12px}.steps b{grid-row:span 2;margin:0}.pg{grid-template-columns:minmax(0,1fr)}.pg article,.pg article:not(.best):first-child{border-left:0;border-bottom:1px solid var(--line);padding-inline:20px}.end::before{background:${rgba(scrim, 0.84)}}.poster .sub{display:block}.poster .acts{margin-top:24px}}
@media(max-width:480px){body{font-size:16px}.panel li{gap:10px;padding-inline:16px}.panel li i{order:3}.panel em{min-width:0}.acts .btn{flex:1 1 auto;padding-inline:18px;white-space:nowrap}.nav{gap:14px}}`;
  return shell(l, { title: brand.name + (h.title && h.title !== brand.name ? ': ' + h.title : ''), description: h.text, css, body: `<div id="top"></div>\n${top}\n<main>\n${S.join('\n')}\n${end}\n</main>\n${foot}`, script: runtime([l.art]), colors: { paper, 'paper-ink': l.dark ? l.ink : '#101114', 'art-ink': artInk, 'art-deep': scrim } });
}
