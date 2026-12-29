// More section headings, seams, closing calls and footers. The rules of sections.mjs and ends.mjs apply.
const HD = (id, fits, css) => ({ axis: 'head', id, fits, css }), SM = (id, fits, css) => ({ axis: 'seam', id, fits, css });
const E = (id, fits, on, html, css, more) => ({ axis: 'close', id, fits, on, html, css, ...more }), Z = (id, fits, on, html, css, more) => ({ axis: 'foot', id, fits, on, html, css, ...more });
const TINTED = 'main>:is(.sec,.end):not(.s-plain)', stack = (p) => `<div class="w">${p.h2}${p.text}${p.btn}</div>`;

export default [
  HD('bar', { bold: 0.3, tech: 0.2 }, '.hd-bar .sh::before{content:"";display:block;width:56px;height:6px;margin-bottom:20px;background:var(--field);-webkit-print-color-adjust:exact;print-color-adjust:exact}'),
  HD('double', { formal: 0.5, lux: 0.2 }, '.hd-double .sh{padding-top:22px;border-top:4px double var(--ink)}'),
  HD('end', { lux: 0.2, formal: -0.2 }, '.hd-end .sh{text-align:end}.hd-end .sh :is(h2,p){margin-inline-start:auto}'),
  HD('chip', { formal: -0.4, bold: 0.4 }, '.hd-chip .sh h2{display:inline-block;padding:.08em .35em .14em;background:var(--field);color:var(--on);border-radius:var(--r);-webkit-print-color-adjust:exact;print-color-adjust:exact}.hd-chip .sh h2::after{background:var(--on)}'),

  SM('slant', { bold: 0.5, formal: -0.3 }, `${TINTED}{clip-path:polygon(0 clamp(14px,2.4vw,32px),100% 0,100% 100%,0 100%)}@media print{${TINTED}{clip-path:none}}`),
  SM('arch', { warm: 0.3, formal: -0.3 }, `${TINTED}{border-start-start-radius:clamp(24px,4vw,56px);border-start-end-radius:clamp(24px,4vw,56px)}`),
  SM('offset', { lux: 0.2, tech: 0.2 }, `${TINTED}{margin-inline-start:clamp(10px,6vw,96px);border-start-start-radius:var(--br);border-end-start-radius:var(--br)}`),
  SM('tick', { formal: 0.2, bold: -0.3 }, 'main>.s-plain+.s-plain{position:relative}main>.s-plain+.s-plain::before{content:"";position:absolute;top:0;inset-inline-start:calc(50% - 22px);width:44px;height:3px;background:var(--field)}'),

  E('frame', { lux: 0.3, formal: 0.2 }, 'plain', stack, '.e-frame .w{display:grid;justify-items:center;text-align:center;margin-inline:var(--g);padding:clamp(32px,6vw,96px) clamp(20px,4vw,64px);border:2px solid var(--ink);border-radius:var(--br)}'),
  E('offset', { tech: 0.2, formal: -0.2 }, 'soft', (p) => `<div class="w">${p.h2}<div>${p.text}${p.btn}</div></div>`, '.e-offset .w{display:grid;grid-template-columns:minmax(0,1fr);gap:28px}.e-offset h2{max-width:14em}.e-offset .w>div{justify-self:end;max-width:32em}.e-offset p{margin-top:0}', { small: '.e-offset .w>div{justify-self:start}' }),
  E('wide', { bold: 0.6 }, 'flip', stack, '.e-wide .btn{display:flex;width:100%;min-height:88px;font-size:clamp(21px,2.6vw,36px);overflow-wrap:anywhere}'),
  E('ruled', { formal: 0.5, bold: -0.2 }, 'plain', stack, '.e-ruled .w{display:grid;justify-items:center;text-align:center;margin-inline:var(--g);padding:var(--sp) 0;border-block:4px double var(--ink)}'),

  Z('halves', { formal: -0.2 }, 'flip', (p) => `<div class="w"><div>${p.logo}${p.note}${p.contact}</div><div>${p.links}${p.sound}</div></div>`, 'footer.z-halves .w{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px 5vw}footer.z-halves nav{display:grid;justify-items:end}', { small: 'footer.z-halves .w{grid-template-columns:minmax(0,1fr)}footer.z-halves nav{justify-items:start}' }),
  Z('index', { formal: 0.3, lux: 0.2 }, 'plain', (p) => `<div class="w">${p.links}<div class="fr">${p.logo}${p.contact}</div>${p.note}${p.sound}</div>`, 'footer.z-index nav{display:grid;border-bottom:1.5px solid var(--ink)}footer.z-index nav a{display:block;padding:14px 0;border-top:1.5px solid var(--ink);font:var(--dw) clamp(22px,2.6vw,38px)/1.15 var(--display);letter-spacing:var(--dt);overflow-wrap:break-word}footer.z-index .fr{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:start;gap:20px 5vw;padding-top:28px}'),
  Z('block', { bold: 0.4, warm: 0.2 }, 'field', (p) => `<div class="w">${p.logo}${p.note}<div class="fr">${p.links}${p.contact}</div>${p.sound}</div>`, 'footer.z-block .logo{font-size:clamp(34px,5vw,64px)}footer.z-block .fr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 5vw;margin-top:28px;padding-top:24px;border-top:1.5px solid currentColor}footer.z-block nav{display:flex;flex-wrap:wrap;align-content:start;gap:0 24px}', { small: 'footer.z-block .fr{grid-template-columns:minmax(0,1fr)}' }),
  Z('sign', { bold: 0.3, lux: 0.3 }, 'plain', (p) => `<div class="w"><div class="fr">${p.links}${p.contact}</div>${p.note}${p.sound}${p.giant}</div>`, 'footer.z-sign{border-top:1px solid var(--line)}footer.z-sign .fr{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px 5vw;padding-bottom:24px}footer.z-sign nav{display:flex;flex-wrap:wrap;gap:0 24px}footer.z-sign .giant{display:block;margin-top:28px;text-align:center;font-size:var(--s);line-height:1.05}', { ok: (x) => x.p.nav !== 'mast' && x.p.close !== 'giant', box: [91, 240, 1], small: 'footer.z-sign .giant{font-size:var(--p)}' }),
];
