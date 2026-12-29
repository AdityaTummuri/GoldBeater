// More navigation; nav.mjs says what html(p) gets. Every rule here is for wide screens, so phones keep the shared bar and menu.
const N = (id, fits, css, more, on = '') => ({ axis: 'nav', id, fits, css, html: (p) => `<header class="nav n-${id}${on}">${p.logo}${p.links}${p.btn}${p.menu}</header>`, ...more });
const wide = (css) => `@media(min-width:901px){${css}}`;
// The name keeps its width and the links take what is left, so a long brand name is not squeezed until it breaks.
const room = (n) => `.n-${n} .logo{max-width:36%;overflow-wrap:break-word}.n-${n} .logo .f{font-size:max(12px,min(1em,36cqi/var(--w)))}.n-${n}>nav{flex:1 1 0}`;

export default [
  // A strip of the opposite ground. A logo file may only read on the page's own ground, so it keeps to names set as text.
  N('band', { bold: 0.3, tech: 0.2 }, wide(`${room('band')}.n-band{padding-block:14px}.n-band>nav{justify-content:flex-end}`), { ok: (x) => !x.c.logo }, ' s-flip'),
  // A drafting table: full-height cells divided by hairlines.
  N('ruled', { formal: 0.3, tech: 0.4 }, wide(`${room('ruled')}.n-ruled{align-items:stretch;gap:0;padding-block:0;border-bottom:1px solid var(--line)}.n-ruled .logo{display:flex;align-items:center;padding-inline-end:32px;border-inline-end:1px solid var(--line)}.n-ruled>nav{gap:0;height:68px}.n-ruled>nav a{line-height:68px;padding-inline:clamp(14px,1.8vw,28px);border-inline-end:1px solid var(--line)}.n-ruled>.btn{align-self:center;margin-inline-start:20px}`), { ok: (x) => x.c.nav > 0 }),
  // The links float at the foot of the window; the top keeps only the name and the button.
  N('dock', { formal: -0.4, tech: 0.3 }, `${wide('.n-dock .logo{margin-inline-end:auto}.n-dock>nav{position:fixed;inset-inline:0;inset-block-end:16px;margin-inline:auto;width:fit-content;max-width:calc(100% - 2*var(--g));height:58px;padding:6px 28px;border:1px solid var(--ink);border-radius:999px;background:var(--bg)}body{padding-block-end:90px}html{scroll-padding-block-end:90px}')}@media print{body{padding-block-end:0}.n-dock>nav{position:static}}`, { ok: (x) => x.c.nav > 0 }),
];
