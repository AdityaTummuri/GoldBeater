// Navigation. html(p) gets the finished parts: p.logo, p.links (a <nav> or ''), p.btn, p.menu (the phone menu). css holds the
// rules for wide screens with their own media query; at 900px and under every header is the same bar with a menu.
const N = (id, fits, css, more) => ({ axis: 'nav', id, fits, css, html: (p) => `<header class="nav n-${id}">${p.logo}${p.links}${p.btn}${p.menu}</header>`, ...more });
const wide = (css) => `@media(min-width:901px){${css}}`;

export default [
  N('bar', {}, wide('.n-bar .logo{margin-inline-end:auto}'), { w: 1.3 }),
  N('split', { lux: 0.3 }, wide('.n-split{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}.n-split>nav{order:-1}.n-split>.btn{justify-self:end}.n-split .logo{text-align:center}'), { ok: (x) => x.c.nav > 0 }),
  N('stack', { formal: 0.3, lux: 0.3 }, wide('.n-stack{flex-direction:column;gap:8px;padding-top:28px}.n-stack .logo{font-size:36px;text-align:center}.n-stack>nav{justify-content:center;width:100%;border-block:1px solid var(--line)}.n-stack>.btn{display:none}'), { ok: (x) => x.c.nav > 1 }),
  N('rail', { tech: 0.2, bold: 0.2 }, '@media(min-width:1101px){body{--rail:236px;padding-inline-start:var(--rail)}.n-rail{position:fixed;inset-block:0;inset-inline-start:0;width:var(--rail);flex-direction:column;align-items:flex-start;padding:32px 26px;border-inline-end:1px solid var(--line);background:var(--bg);overflow-y:auto}.n-rail>nav{flex-direction:column;height:auto;margin-top:36px;overflow:visible}.n-rail>nav a{white-space:normal;line-height:1.3;padding:9px 0}.n-rail>.btn{margin-top:auto;white-space:normal;max-width:100%}}@media(min-width:901px) and (max-width:1100px){.n-rail .logo{margin-inline-end:auto}}@media print{body{padding-inline-start:0!important}.n-rail{position:static!important;width:auto!important}}', { ok: (x) => x.c.nav > 1, rail: 1 }),
  N('pill', { tech: 0.4, formal: -0.2 }, wide('.n-pill{position:sticky;top:14px;margin:14px auto 0;width:fit-content;max-width:calc(100% - 2*var(--g));padding:8px 10px 8px 24px;border-radius:999px;background:var(--bg);border:1px solid var(--line)}html{scroll-padding-top:96px}.n-pill~main .hd-side .sh{top:96px}@media print{.n-pill{position:static}}'), { ok: (x) => x.c.nav > 0 }),
  N('mast', { bold: 0.5, formal: 0.2 }, wide('.n-mast{flex-wrap:wrap;padding-top:12px}.n-mast .logo{flex:0 0 100%;font-size:var(--ms);line-height:1;padding-bottom:.1em;text-align:center;border-bottom:1.5px solid var(--ink)}.n-mast>nav{margin-inline-end:auto}'), { loud: 1, ok: (x) => !x.c.logo && x.c.name <= 22 }),
];
