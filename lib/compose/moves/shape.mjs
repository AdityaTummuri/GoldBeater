// Shape language and surface texture. A shape gives the corner sizes and how a card is told from its ground: one statement each,
// a line, a fill or a hard shadow, never two. A texture lies behind the words and is faint enough to leave their contrast alone.
const P = 'padding:clamp(20px,2.2vw,32px)', H = (id, fits, radius, rb, br, card, more) => ({ axis: 'shape', id, fits, ...more, set: () => ({ radius, rb, br, cardCss: card }) });
const X = (id, fits, css, more) => ({ axis: 'texture', id, fits, ...more, set: (k) => ({ textureCss: typeof css === 'function' ? css(k) : css }) });
const faint = (n) => `color-mix(in srgb,var(--ink) ${n}%,transparent)`;

export default [
  H('sharp', { formal: 0.3, bold: 0.2 }, 0, 0, 0, `.cd{border:1.5px solid var(--ink);${P}}`),
  H('soft', { tech: 0.3 }, 10, 10, 18, `.cd{background:var(--soft);border-radius:var(--r);${P}}`),
  H('round', { formal: -0.6, warm: 0.3 }, 24, 999, 40, `.cd{background:var(--soft);border-radius:var(--r);${P}}`),
  H('hairline', { lux: 0.6, bold: -0.3 }, 2, 2, 2, '.cd{border-top:1.5px solid var(--ink);padding-top:22px}'),
  H('slab', { bold: 0.7, formal: -0.3 }, 6, 6, 6, `.cd{background:var(--bg);border:2px solid var(--ink);border-radius:var(--r);box-shadow:6px 6px 0 var(--ink);${P}}.btn{box-shadow:4px 4px 0 var(--ink)}.btn:active{box-shadow:1px 1px 0 var(--ink)}[dir=rtl] :is(.cd,.btn){box-shadow:-6px 6px 0 var(--ink)}`, { loud: 1 }),
  H('cut', { tech: 0.4, bold: 0.3 }, 0, 0, 0, `.cd,.vis{clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px))}.cd{background:var(--soft);${P}}`),

  X('none', {}, '', { w: 2 }),
  X('grain', { warm: 0.4, tech: -0.3 }, (k) => `body{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2' seed='${Math.floor(k.r() * 90)}'/%3E%3CfeColorMatrix values='0 0 0 0 ${k.d.dark ? 1 : 0} 0 0 0 0 ${k.d.dark ? 1 : 0} 0 0 0 0 ${k.d.dark ? 1 : 0} 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E")}`),
  X('grid', { tech: 0.6 }, (k) => { const n = 24 + Math.floor(k.r() * 4) * 8; return `body{background-image:linear-gradient(${faint(6)} 1px,transparent 1px),linear-gradient(90deg,${faint(6)} 1px,transparent 1px);background-size:${n}px ${n}px}`; }),
  X('dots', { formal: -0.2 }, `body{background-image:radial-gradient(${faint(16)} 1px,transparent 1.6px);background-size:22px 22px}`),
  X('columns', { formal: 0.4, lux: 0.2 }, `body{background-image:repeating-linear-gradient(90deg,${faint(8)} 0 1px,transparent 1px calc(100%/6));background-size:calc(100% - 2*var(--g)) 100%;background-position:50% 0;background-repeat:no-repeat}`),
];
