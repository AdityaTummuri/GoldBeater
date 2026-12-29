// The first screen. html(p, o) gets p.h1, p.sub (sentence and buttons), p.vis (artwork, the user's photo, or the product panel),
// p.idx (the page's sections as a list), p.fig (the first figure), and o, the choices its own set() made. box(o) is the room the
// headline has: [width in vw on a wide screen, largest size in px, lines]. small is for 900px and under.
// A move that has no place for a photo or a product panel says so in ok, so neither is ever dropped.
const seen = (x) => !x.c.photo && !x.c.product, pick = (r, list) => list[Math.floor(r() * list.length)];
const H = (id, fits, o) => ({ axis: 'hero', id, fits, ...o });
const TX = (p) => `<div class="tx">${p.h1}${p.sub}</div>`;

export default [
  H('split', {}, { w: 1.4,
    set: (k) => { const [a, b] = pick(k.r, [[6, 6], [7, 5], [5, 7]]), fl = k.r() < 0.5, ins = k.r() < 0.5; return { heroTag: `${fl ? 'r' : 'l'}${ins ? 'i' : 'b'}`, heroO: { a, b, fl, ins, va: k.r() < 0.5 ? 'center' : 'end' } }; },
    box: (o) => [(91 * o.a) / 12 - 8, 104, 4], html: (p, o) => `<section class="hero x-split${o.fl ? ' fl' : ''}${o.ins ? ' in' : ''}" style="--a:${o.a}fr;--b:${o.b}fr;--va:${o.va}">${TX(p)}${p.vis}</section>`,
    css: '.x-split{display:grid;grid-template-columns:minmax(0,var(--a)) minmax(0,var(--b));min-height:min(84svh,800px)}.x-split .tx{align-self:var(--va);padding-block:clamp(40px,6vw,96px);padding-inline:var(--g) 4vw}.x-split.fl .tx{order:2;padding-inline:4vw var(--g)}.x-split .tx{container-type:inline-size}.x-split.in .vis{margin:var(--in);border-radius:var(--br)}',
    small: '.x-split{grid-template-columns:minmax(0,1fr);min-height:0}.x-split .tx,.x-split.fl .tx{order:0;padding-inline:var(--g)}.x-split .vis{min-height:clamp(240px,62vw,480px)}' }),
  H('poster', { bold: 0.8 }, { loud: 1, ok: seen,
    set: (k) => { const band = k.r() < 0.5; return { heroTag: band ? 'band' : 'bare', heroO: { band } }; },
    box: () => [91, 210, 3], html: (p, o) => `<section class="hero x-poster">${TX(p)}${o.band ? p.vis : ''}</section>`,
    css: '.x-poster{padding:clamp(36px,6vw,100px) var(--g) clamp(32px,4vw,64px)}.x-poster .sub{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px 5vw;align-items:end;margin-top:clamp(28px,4vw,56px);padding-top:24px;border-top:1.5px solid var(--ink)}.x-poster .acts{margin:0}.x-poster .tx{container-type:inline-size}.x-poster .vis{height:clamp(90px,15vw,220px);min-height:0;margin-top:clamp(28px,4vw,56px);border-radius:var(--br)}',
    small: '.x-poster .sub{grid-template-columns:minmax(0,1fr)}' }),
  H('stage', { lux: 0.4, bold: 0.3 }, { loud: 1, ok: (x) => !x.c.product,
    set: (k) => { const end = k.r() < 0.5; return { heroTag: end ? 'end' : 'start', heroO: { end } }; },
    box: () => [40, 76, 5], html: (p, o) => `<section class="hero x-stage"${o.end ? ' style="--js:end"' : ''}>${p.vis}${TX(p)}</section>`,
    css: '.x-stage{position:relative;min-height:min(92svh,900px);display:grid;align-items:end;padding:var(--in)}.x-stage .vis{position:absolute;inset:0}.x-stage .tx{position:relative;container-type:inline-size;width:100%;justify-self:var(--js,start);background:var(--bg);padding:clamp(24px,3.4vw,52px);max-width:min(100%,720px);border-radius:var(--br)}',
    small: '.x-stage{display:block;min-height:0;padding:0}.x-stage .vis{position:relative;height:56svh}.x-stage .tx{max-width:none;border-radius:0;padding:32px var(--g)}' }),
  H('ledge', { formal: 0.2 }, {
    set: (k) => { const top = k.r() < 0.6, ins = k.r() < 0.5; return { heroTag: `${top ? 't' : 'b'}${ins ? 'i' : 'b'}`, heroO: { top, ins } }; },
    box: () => [50, 110, 3], html: (p, o) => `<section class="hero x-ledge${o.ins ? ' in' : ''}">${o.top ? p.vis + TX(p) : TX(p) + p.vis}</section>`,
    css: '.x-ledge .vis{height:clamp(220px,44svh,500px)}.x-ledge .vis.pn{height:auto;margin-inline:var(--g)}.x-ledge.in .vis{margin-inline:var(--g);border-radius:var(--br)}.x-ledge .tx{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:24px 5vw;align-items:end;padding:clamp(28px,4vw,60px) var(--g)}.x-ledge .sub{margin-top:0}.x-ledge h1{container-type:inline-size}',
    small: '.x-ledge .tx{grid-template-columns:minmax(0,1fr)}' }),
  H('corridor', { bold: -0.6, lux: 0.3 }, { ok: (x) => !x.c.photo, // a photo deserves more than a medallion
    box: () => [56, 92, 4], html: (p) => `<section class="hero x-corridor">${p.vis}${TX(p)}</section>`,
    css: '.x-corridor{display:grid;justify-items:center;text-align:center;padding:clamp(40px,7vw,110px) var(--g) clamp(32px,4vw,64px)}.x-corridor .vis{width:clamp(120px,16vw,220px);aspect-ratio:1;min-height:0;border-radius:50%;margin-bottom:36px}.x-corridor .vis.pn{order:2;width:min(100%,920px);aspect-ratio:auto;border-radius:var(--br);margin:48px 0 0}.x-corridor .tx{container-type:inline-size;width:100%;max-width:820px}.x-corridor .sub p{margin-inline:auto}.x-corridor .acts{justify-content:center}' }),
  H('frame', { lux: 0.3, formal: -0.2 }, { ok: (x) => !x.c.product,
    set: (k) => { const mask = pick(k.r, ['arch', 'circle', 'slant', 'soft']), fl = k.r() < 0.4; return { heroTag: mask, heroO: { mask, fl } }; },
    box: () => [49, 104, 4], html: (p, o) => `<section class="hero x-frame m-${o.mask}${o.fl ? ' fl' : ''}">${TX(p)}${p.vis}</section>`,
    css: '.x-frame{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:5vw;align-items:center;padding:clamp(36px,5vw,84px) var(--g)}.x-frame.fl .tx{order:2}.x-frame .tx{container-type:inline-size}.x-frame .vis{aspect-ratio:4/5;width:100%;max-height:76svh;justify-self:center}.m-arch .vis{border-radius:999px 999px 0 0}.x-frame.m-circle .vis{aspect-ratio:1;max-height:none;border-radius:50%}.m-slant .vis{clip-path:polygon(14% 0,100% 0,86% 100%,0 100%)}.m-soft .vis{border-radius:var(--br)}',
    small: '.x-frame{grid-template-columns:minmax(0,1fr)}.x-frame.fl .tx{order:0}.x-frame .vis{max-width:440px}' }),
  H('index', { formal: 0.4, tech: 0.2 }, { ok: (x) => seen(x) && x.c.nav >= 3,
    box: () => [41, 96, 4], html: (p) => `<section class="hero x-index">${TX(p)}${p.idx}</section>`,
    css: '.x-index{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5vw;align-items:end;padding:clamp(36px,6vw,96px) var(--g)}.x-index .tx{container-type:inline-size}.ix{border-bottom:1.5px solid var(--ink)}.ix a{display:block;padding:clamp(12px,1.4vw,20px) 0;border-top:1.5px solid var(--ink);font:var(--dw) clamp(24px,3vw,44px)/1.1 var(--display);letter-spacing:var(--dt);text-decoration:none;overflow-wrap:break-word}@media(hover:hover){.ix a:hover{color:var(--link)}}',
    small: '.x-index{grid-template-columns:minmax(0,1fr)}' }),
  H('figure', { tech: 0.3, formal: 0.2 }, { ok: (x) => seen(x) && x.c.fact && (x.c.facts === 1 || x.c.facts > 2),
    set: () => ({ heroFact: true }),
    box: () => [45, 100, 4], html: (p) => `<section class="hero x-figure">${TX(p)}${p.fig}</section>`,
    css: '.x-figure{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:5vw;align-items:end;padding:clamp(36px,6vw,96px) var(--g)}.x-figure .tx{container-type:inline-size}.fg{container-type:inline-size;margin:0;padding-top:18px;border-top:1.5px solid var(--ink)}.fg b{display:block;white-space:nowrap;font:var(--dw) var(--fs)/1 var(--display);letter-spacing:var(--dt);color:var(--accent);font-variant-numeric:lining-nums}.fg figcaption{margin-top:14px;color:var(--mut);max-width:20em}',
    small: '.x-figure{grid-template-columns:minmax(0,1fr)}' }),
  H('billboard', { bold: 0.7 }, { loud: 1,
    set: (k) => { const vis = k.r() < 0.5 || !seen(k); return { heroTag: vis ? 'vis' : 'bare', heroO: { vis } }; },
    box: (o) => [o.vis ? 56 : 88, 170, 3], html: (p, o) => `<section class="hero x-billboard"><div class="bb s-field"><div class="tx">${p.h1}</div>${o.vis ? p.vis : ''}</div><div class="lo">${p.sub}</div></section>`,
    css: '.x-billboard .bb{display:grid;grid-template-columns:minmax(0,1fr);gap:4vw;align-items:end;padding:clamp(40px,7vw,120px) var(--g) clamp(28px,4vw,56px)}.x-billboard .bb:has(.vis){grid-template-columns:minmax(0,8fr) minmax(0,4fr)}.x-billboard .vis{aspect-ratio:1;min-height:0;border-radius:var(--br)}.x-billboard .vis.pn{aspect-ratio:auto}.x-billboard .tx{container-type:inline-size}.x-billboard .lo{padding:clamp(24px,3vw,44px) var(--g)}.x-billboard .sub{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px 5vw;align-items:center}.x-billboard .acts{margin:0}',
    small: '.x-billboard .bb:has(.vis),.x-billboard .sub{grid-template-columns:minmax(0,1fr)}' }),
];
