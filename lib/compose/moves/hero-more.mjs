// More first screens; hero.mjs says what html(p, o), box(o) and ok get. None of these has a place for a product panel.
const art = (x) => !x.c.product, bare = (x) => !x.c.product && !x.c.photo, pick = (r, list) => list[Math.floor(r() * list.length)];
const H = (id, fits, o) => ({ axis: 'hero', id, fits, ...o });

export default [
  // A book cover: one colour wall to wall, no picture.
  H('cover', { bold: 0.5, warm: 0.2 }, { loud: 1, ok: bare,
    set: (k) => { const on = k.r() < 0.6 ? 'field' : 'flip', low = k.r() < 0.5, ins = k.r() < 0.4; return { heroTag: `${on}-${low ? 'low' : 'apart'}${ins ? '-in' : ''}`, heroO: { on, low, ins } }; },
    box: () => [86, 190, 4], html: (p, o) => `<section class="hero x-cover s-${o.on}${o.low ? ' low' : ''}${o.ins ? ' in' : ''}"><div class="tx">${p.h1}${p.sub}</div></section>`,
    css: '.x-cover .tx{container-type:inline-size;flex:1;display:flex;flex-direction:column;justify-content:inherit;gap:inherit}.x-cover{display:flex;flex-direction:column;justify-content:space-between;gap:clamp(28px,5vw,72px);min-height:min(86svh,860px);padding:clamp(40px,6vw,104px) var(--g) clamp(28px,4vw,56px)}.x-cover.low{justify-content:flex-end}.x-cover.in{margin:var(--in);border-radius:var(--br)}.x-cover .sub{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px 5vw;align-items:end;padding-top:24px;border-top:1.5px solid var(--ink)}.x-cover .acts{margin:0}',
    small: '.x-cover{min-height:68svh}.x-cover.in{margin:0;border-radius:0}.x-cover .sub{grid-template-columns:minmax(0,1fr)}' }),
  // A magazine opening: the headline across the page, then the sentence and the picture on unequal columns.
  H('offset', { formal: -0.2, lux: 0.2 }, { ok: art,
    set: (k) => { const fl = k.r() < 0.5; return { heroTag: fl ? 'start' : 'end', heroO: { fl } }; },
    box: () => [84, 136, 3], html: (p, o) => `<section class="hero x-offset${o.fl ? ' fl' : ''}"><div class="tx">${p.h1}</div>${p.sub}${p.vis}</section>`,
    css: '.x-offset{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(24px,4vw,56px) 5vw;align-items:end;padding:clamp(36px,5vw,84px) var(--g) 0}.x-offset.fl{grid-template-columns:minmax(0,7fr) minmax(0,5fr)}.x-offset .tx{container-type:inline-size;grid-column:1/-1}.x-offset .sub{grid-column:1;grid-row:2}.x-offset .vis{grid-column:2;grid-row:2;height:clamp(260px,42svh,480px);border-radius:var(--br)}.x-offset.fl .sub{grid-column:2}.x-offset.fl .vis{grid-column:1}',
    small: '.x-offset,.x-offset.fl{grid-template-columns:minmax(0,1fr)}.x-offset :is(.tx,.sub,.vis),.x-offset.fl :is(.sub,.vis){grid-column:1;grid-row:auto}' }),
  // A narrow strip of artwork down one edge, like the spine of a book.
  H('spine', { tech: 0.3, lux: 0.2 }, { ok: bare,
    set: (k) => { const fl = k.r() < 0.5, ins = k.r() < 0.5; return { heroTag: `${fl ? 'end' : 'start'}-${ins ? 'pill' : 'edge'}`, heroO: { fl, ins } }; },
    box: () => [68, 132, 4], html: (p, o) => `<section class="hero x-spine${o.fl ? ' fl' : ''}${o.ins ? ' in' : ''}">${p.vis}<div class="tx">${p.h1}${p.sub}</div></section>`,
    css: '.x-spine{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,9fr);min-height:min(84svh,820px)}.x-spine .tx{container-type:inline-size;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(40px,6vw,96px) var(--g)}.x-spine.fl{grid-template-columns:minmax(0,9fr) minmax(0,2fr)}.x-spine.fl .vis{order:2}.x-spine.in .vis{margin:var(--in);border-radius:999px}',
    small: '.x-spine,.x-spine.fl{grid-template-columns:minmax(0,1fr);min-height:0}.x-spine .vis,.x-spine.fl .vis{order:0;height:132px;min-height:0}' }),
  // An invitation: the words inside a printed frame, nothing else.
  H('plaque', { formal: 0.5, lux: 0.4, tech: -0.2 }, { ok: bare,
    set: (k) => { const fill = k.r() < 0.5; return { heroTag: fill ? 'fill' : 'double', heroO: { fill } }; },
    box: () => [64, 120, 4], html: (p, o) => `<section class="hero x-plaque"><div class="tx${o.fill ? ' s-soft fill' : ''}">${p.h1}${p.sub}</div></section>`,
    css: '.x-plaque{display:grid;grid-template-columns:minmax(0,1fr);padding:clamp(16px,3vw,48px) var(--g)}.x-plaque .tx{container-type:inline-size;display:grid;grid-template-columns:minmax(0,1fr);align-content:center;justify-items:center;text-align:center;width:100%;max-width:1200px;justify-self:center;min-height:min(72svh,700px);padding:clamp(32px,6vw,96px);border:4px double var(--ink);border-radius:var(--r)}.x-plaque .tx.fill{border:1.5px solid var(--ink);outline:1.5px solid var(--ink);outline-offset:-10px}.x-plaque .sub p{margin-inline:auto}.x-plaque .acts{justify-content:center}',
    small: '.x-plaque{padding-inline:calc(var(--g)/2)}.x-plaque .tx{min-height:0;padding:40px calc(var(--g)/2 + 4px)}' }),
  // Centred words over a wide stage that runs into the page below.
  H('proscenium', { warm: 0.3, bold: 0.2 }, { ok: art,
    set: (k) => { const edge = pick(k.r, ['dome', 'slope', 'card']); return { heroTag: edge, heroO: { edge } }; },
    box: () => [80, 120, 3], html: (p, o) => `<section class="hero x-proscenium p-${o.edge}"><div class="tx">${p.h1}${p.sub}</div>${p.vis}</section>`,
    css: '.x-proscenium{display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(28px,4vw,56px);padding:clamp(36px,5vw,88px) var(--g) 0;text-align:center}.x-proscenium .tx{container-type:inline-size;justify-self:center;width:100%;max-width:1100px}.x-proscenium .sub p{margin-inline:auto}.x-proscenium .acts{justify-content:center}.x-proscenium .vis{height:clamp(240px,42svh,500px)}.p-dome .vis{border-radius:50% 50% 0 0/24% 24% 0 0}.x-proscenium.p-slope .vis{clip-path:polygon(0 16%,100% 0,100% 100%,0 100%)}.p-card .vis{border-radius:var(--br) var(--br) 0 0}' }),
];
