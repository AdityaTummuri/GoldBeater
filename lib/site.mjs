// Website renderer. Content decides which sections exist; the look decides how each is built.
// A look names one variant per part (see looks.mjs). A variant is { html, css, small, move }: small holds its
// rules for tablets and phones, phone for phones alone, photo those for a hero whose words lie over a photo, move its motion, which only ever shifts or draws things that are already on the page. Only the variants a page uses are written into its file.
import { esc, img, logo, safeUrl, shell, letter } from './page.mjs';
import { canvas, runtime, seedOf } from './art.mjs';
import { scene } from './scene.mjs';
import { mix, on, ensure, contrast, veil, lum } from './color.mjs';
import { BACKDROPS } from './shape.mjs';
import { turn } from './looks.mjs';
import { motion } from './motion.mjs';
import { voice, tags, bare as unmarked, span } from './words.mjs';

// Every word the page says itself.
export const WORDS = { about: 'About', how: 'How it works', prices: 'Prices', questions: 'Questions', visit: 'Visit', offer: 'What we offer', get: 'What you get', hours: 'Opening hours', menu: 'Menu', main: 'Main', footer: 'Footer', sound: 'Sound' };

const arr = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []);
const things = (v, k = 'title') => arr(v).map((x) => (typeof x === 'string' || typeof x === 'number' ? { [k]: String(x) } : x)).filter((x) => x && typeof x === 'object' && !Array.isArray(x));
const head = (v, d) => (v && !Array.isArray(v) && v.title) || d;
const slug = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
const same = (a, b) => String(a).toLowerCase().trim() === String(b).toLowerCase().trim();
const para = (t, cls = '') => (t ? `<p${cls && ` class="${cls}"`}>${esc(t)}</p>` : '');

// Real letter widths, so a headline can be set to fill its column instead of guessed from its length.
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u, W = {};
const wide = (l, t) => [...String(t)].reduce((n, c) => n + (W[l.glyph + c] ??= /\p{M}/u.test(c) ? 0 : letter(l.glyph, c === '\u00a0' ? ' ' : c, 1000, 0, 0, '').width / 1000 || (WIDE.test(c) ? 1 : 0.58)) + (parseFloat(l.track) || 0), 0);
// Words of a short title that belong on one line: those up to a comma, and in three plain words the first two, or the last two when
// the middle one is as small as "and" or "to". They are tied with a no-break space, so the markup is the same whatever the words are.
// A longer title breaks well enough by itself, and a long pair must still be able to break in a narrow column.
const SPACES = /[^\S\u00a0]+/, phrases = (t, three) => {
  const w = String(t).trim().split(SPACES), stop = /[,;:،؛–—]$/; if (w.length < 3 || w.length > 5 || WIDE.test(t)) return String(t);
  const tie = (a, b) => { const x = w.slice(a, b).join('\u00a0'); return x.length > 16 ? String(t) : [...w.slice(0, a), x, ...w.slice(b)].join(' '); };
  const at = w.slice(0, -1).findIndex((x) => stop.test(x)) + 1;
  return at ? (at > 1 && at < 4 ? tie(0, at) : String(t)) : three && w.length === 3 ? (span(w[1]) < 4 ? tie(1, 3) : tie(0, 2)) : String(t);
};
// Largest size in px at which text fits w by h, trying each number of lines.
function largest(l, text, w, h, max, lh = l.lh) {
  const t = String(text), words = (WIDE.test(t) ? (t.length < 9 && !/\s/.test(t) ? [t] : t.match(/[\p{L}\p{N}]|[^\p{L}\p{N}]+/gu)) : t.split(SPACES)).filter(Boolean).map((x) => wide(l, x)), gap = WIDE.test(t) ? 0 : wide(l, ' ');
  let best = [0, 0]; // size, and the width of its widest line in em
  for (let k = 1; k <= Math.min(9, words.length); k++) {
    let lo = Math.max(...words), hi = words.reduce((a, b) => a + b + gap, 0);
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; let n = 1, x = 0; for (const u of words) { if (x && x + gap + u > m) { n++; x = u; } else x += (x ? gap : 0) + u; } if (n > k) lo = m; else hi = m; }
    const s = Math.min((w * 0.98) / Math.max(hi, 0.01), h / (k * lh), max); if (s > best[0]) best = [s, hi];
  }
  return best[0] ? best : [max, w / max];
}
// The box is measured on a 1440 by 900 screen and on a 390 wide phone; both sizes follow the window.
// A short price such as 3.25 JOD stays on one line.
const whole = (p, by = '\u00a0') => (String(p).length < 12 ? String(p).replace(/\s+/g, by) : p);
const fit = (l, t, [w, h, max], [pw, ph, pmax] = [350, 260, 84], lh) => { const [d, dw] = largest(l, t, w, h, max, lh), [p] = largest(l, t, pw, ph, pmax, lh); return ` style="--s:min(${(d / 14.4).toFixed(2)}vw,${(d / 7.9).toFixed(1)}svh,${Math.round(d)}px);--p:min(${(p / 3.9).toFixed(2)}vw,${Math.round(p * 1.7)}px);--w:${(dw * 1.04).toFixed(2)}em"`; };

const HEROES = {
  // Artwork fills the screen. Words keep to one column; a product screen overlaps the edge below.
  stage: {
    box: [730, 330, 118], html: (p) => `<div class="hero stage${p.panel ? ' has' : ''}">${p.art}${p.nav}<div class="copy">${p.h1}${p.sub}</div></div>${p.panel ? `<div class="under band">${p.panel}</div>` : ''}`,
    css: `.stage{min-height:min(100svh,1000px);display:flex;flex-direction:column;isolation:isolate}.stage>.art{position:absolute;inset:0;z-index:-1}
.stage .copy{margin-block:auto;padding:clamp(28px,4vw,56px) var(--g) clamp(36px,4.6vw,68px);max-width:none}.stage .copy>*{max-width:min(730px,54vw)}.stage .sub{margin-top:clamp(22px,2.2vw,32px)}.stage .sub p{max-width:27em}
.stage.has{min-height:min(88svh,900px)}.stage.has .copy{padding-bottom:clamp(110px,11vw,170px)}
.under{position:relative;z-index:1;margin-top:clamp(-120px,-7.6vw,-76px)}
.under .panel ul{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto auto}.under .panel li{display:grid;grid-column:1/-1;grid-template-columns:subgrid;gap:0 32px;padding-block:17px}.under .panel li div{display:contents}.under .panel i{grid-column:3}.under .panel em{grid-column:4}`,
    // Solid as far as the words can reach, then clear. On a phone the words stand below the picture.
    photo: `.stage>.art{z-index:-2}@media(min-width:861px){.stage::before{content:"";position:absolute;inset:0;z-index:-1;--e:calc(var(--g) + min(730px,54vw) + 12px);background:linear-gradient(to var(--to,right),var(--veil) var(--e),transparent calc(var(--e) + 22vw))}[dir=rtl] .stage{--to:left}}`,
    small: `.stage,.stage.has{min-height:0}.stage>.art{top:70px;height:min(82vw,440px);mask-image:linear-gradient(transparent,#000 14%,#000 66%,transparent)}.stage .copy{margin:0;padding-top:min(84vw,450px)}.stage .copy>*{max-width:none}
.under .panel ul{display:block}.under .panel li{grid-column:auto;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;padding-block:14px}.under .panel b{grid-area:1/1}.under .panel li span{grid-area:2/1}.under .panel em{grid-area:1/2}.under .panel i{grid-area:2/2;text-align:end}.under .panel li:not(:has(em)) i{grid-row:1}`,
  },
  // Artwork fills the screen and one very wide headline sits at its foot.
  curtain: {
    box: [1313, 330, 220], html: (p) => `<div class="hero curtain${p.panel ? ' has' : ''}">${p.art}${p.nav}${p.panel}<div class="copy">${p.h1}${p.sub}</div></div>`,
    css: `.curtain{min-height:min(100svh,1080px);display:flex;flex-direction:column;isolation:isolate}.curtain>.art{position:absolute;inset:0;z-index:-2}
.curtain::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to bottom,color-mix(in srgb,var(--hero) 84%,transparent) 0,color-mix(in srgb,var(--hero) 70%,transparent) 76px,transparent 200px),linear-gradient(to top,color-mix(in srgb,var(--hero) 95%,transparent) 0,color-mix(in srgb,var(--hero) 72%,transparent) 34%,transparent 74%)}
.curtain .copy{margin-top:auto;padding:200px var(--g) clamp(32px,4vw,60px)}.curtain .sub{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px 5vw;margin-top:clamp(24px,2.6vw,38px)}.curtain .acts{margin:0}
.curtain .panel{align-self:flex-end;width:min(470px,100% - 40px);margin:clamp(20px,3vw,44px) var(--g) 0}.curtain.has .copy{padding-top:60px}`,
    // The veil belongs to the words, not to the screen, so it is as tall as they are. --pt is the space above them, where it fades in.
    photo: `.curtain::before{background:linear-gradient(var(--veil),transparent 200px)}.curtain .copy{--pt:200px;padding-top:var(--pt);background:linear-gradient(transparent,var(--veil) calc(var(--pt) - 12px))}@media(max-width:860px){.curtain .copy{--pt:46svh}}.curtain.has .copy{--pt:60px;padding-top:var(--pt)}`,
    small: `.curtain .copy{padding-top:30svh}.curtain .sub{display:block}.curtain .acts{margin-top:26px}.curtain .panel{margin-inline:max(20px,4.4vw);width:auto;align-self:stretch}`,
  },
  // Everything centred over a great disc that rises from the foot of the screen.
  dish: {
    box: [1120, 300, 148], html: (p) => `<div class="hero dish${p.panel ? ' has' : ''}">${p.nav}<div class="copy">${p.h1}${p.sub}</div><div class="pic">${p.art}${p.panel}</div></div>`,
    css: `.dish{display:flex;flex-direction:column;min-height:min(100svh,1060px)}.dish .copy{padding:clamp(26px,3.6vw,54px) var(--g) clamp(30px,3.4vw,50px);display:grid;justify-items:center;text-align:center}.dish .copy h1{max-width:9em}.dish .sub{margin-top:clamp(18px,2vw,28px)}.dish .acts{justify-content:center}
.dish .pic{flex:1;min-height:clamp(270px,25vw,380px)}.dish .pic .art{top:var(--rim);height:calc(100% - var(--rim));clip-path:circle(calc(var(--d)/2) at 50% calc(var(--d)/2))}.dish .pic::before{top:0}.dish .pic{border-bottom:1px solid var(--field)}
.dish.has .pic{min-height:500px}.dish .panel{position:absolute;inset-inline:0;top:110px;margin-inline:auto;width:min(600px,100% - 40px)}`,
    small: `.dish{min-height:0}.dish .copy{padding-top:30px}.dish .sub{margin-top:clamp(22px,4.4vw,38px)}.dish .pic{flex:none;min-height:300px}`,
  },
  // A front page: the headline runs the full measure, with picture and story below it.
  front: {
    box: [1313, 340, 230], html: (p) => `<div class="hero front${p.panel ? ' has' : ''}">${p.nav}${p.h1}<div class="pic">${p.art}${p.panel}</div>${p.sub}</div>`,
    css: `.front{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);grid-template-rows:auto auto minmax(320px,1fr);min-height:min(100svh,1080px)}.front .nav,.front h1{grid-column:1/-1}.front h1{padding:clamp(20px,2.4vw,36px) var(--g) clamp(22px,2.4vw,36px);line-height:.88}
.front .pic{position:relative}.front .pic .art{position:absolute;inset:0}.front .panel{position:absolute;inset-block-end:clamp(20px,2.4vw,36px);inset-inline-end:clamp(20px,2.4vw,36px);width:min(440px,100% - 40px)}.front.has .pic{min-height:440px}
.front .sub{display:flex;flex-direction:column;justify-content:space-between;gap:28px;margin-inline:clamp(24px,2.6vw,40px) max(20px,(100vw - 1320px)/2,4.4vw);padding-top:16px;border-top:8px solid var(--ink)}.front .acts{margin:0}.front .sub p{font-size:clamp(21px,2vw,29px);line-height:1.34}`,
    small: `.front{display:flex;flex-direction:column;min-height:0}.front h1{line-height:.92;padding-block:24px}.front .pic{height:clamp(300px,44vw,420px);margin-inline-end:var(--g)}.front.has .pic{height:460px}.front .sub{margin:24px var(--g) 0;padding-bottom:8px}`,
  },
  // A poster: type as large as the sheet allows, then a band of artwork to the edges.
  poster: {
    box: [1313, 430, 330], lh: 0.9, html: (p) => `<div class="hero poster${p.panel ? ' has' : ''}">${p.nav}<div class="copy">${p.h1}${p.sub}</div><div class="pic">${p.art}${p.panel}</div></div>`,
    css: `.poster{display:flex;flex-direction:column;min-height:min(100svh,1120px)}.poster .copy{padding:clamp(10px,1.4vw,20px) var(--g) clamp(26px,2.8vw,42px)}.poster h1{line-height:.9}.poster .sub{display:flex;flex-wrap:wrap;gap:20px 5vw;align-items:center;justify-content:space-between;margin-top:clamp(22px,2.4vw,36px)}.poster .sub p{font-size:clamp(20px,1.9vw,27px);line-height:1.35;font-weight:500;max-width:25em}
.poster .acts{margin:0}.poster .acts .btn{min-height:68px;padding-inline:36px;font-size:20px}.poster .pic{position:relative;flex:1;min-height:clamp(220px,26vh,340px)}.poster .pic .art{position:absolute;inset:0}
.poster .panel{position:absolute;inset-inline-end:var(--g);top:clamp(20px,3vw,40px);width:min(470px,100% - 40px)}.poster.has .pic{min-height:460px}`,
    small: `.poster{min-height:0}.poster .sub{display:block}.poster .acts{margin-top:26px}.poster .acts .btn{min-height:60px}.poster .pic{flex:none;height:260px}.poster.has .pic{height:480px}`,
  },
  // Clean artwork in a frame. The page itself steps into its corner to hold the headline.
  inset: {
    box: [770, 250, 112], html: (p) => `<div class="hero inset${p.panel ? ' has' : ''}">${p.nav}<div class="pic">${p.art}${p.panel}<div class="notch">${p.h1}</div></div><div class="copy">${p.sub}</div></div>`,
    css: `.inset{display:flex;flex-direction:column;min-height:min(100svh,1080px);background:var(--bg);color:var(--ink)}.inset .pic{flex:1;min-height:clamp(420px,58vh,640px)}.inset.has .pic{min-height:620px}
.inset .copy{padding:clamp(20px,2vw,30px) var(--g) clamp(28px,3vw,44px)}.inset .sub{display:flex;flex-wrap:wrap;gap:20px 5vw;justify-content:space-between;align-items:center}.inset .acts{margin:0}.inset .panel{position:absolute;inset-inline-end:clamp(18px,2.6vw,36px);top:clamp(18px,2.6vw,36px);width:min(450px,100% - 36px)}`,
    small: `.inset{min-height:0}.inset .pic,.inset.has .pic{min-height:0}.inset.has .pic .art{height:500px}.inset .sub{display:block}.inset .acts{margin-top:24px}`,
  },
  // A market stall: the artwork hangs from the header as a scalloped cloth, with the words centred under it.
  awning: {
    box: [1190, 245, 122], html: (p) => `<div class="hero awning${p.panel ? ' has' : ''}">${p.nav}<div class="cloth"><div>${p.art}</div></div><div class="copy">${p.h1}${p.sub}</div>${p.panel}</div>`,
    css: `.awning .cloth{height:clamp(230px,46svh,470px)}.awning.has .cloth{height:clamp(200px,32svh,340px)}.awning .copy{display:grid;justify-items:center;text-align:center;padding:clamp(24px,3.2vw,46px) var(--g) clamp(40px,4.6vw,68px)}.awning h1{max-width:var(--w)}.awning .sub{margin-top:clamp(16px,1.6vw,24px)}.awning .acts{justify-content:center}
.awning .panel{width:min(760px,100% - 40px);margin:0 auto clamp(40px,5vw,72px)}`,
    small: `.awning .cloth,.awning.has .cloth{height:clamp(220px,52vw,380px)}`,
  },
  // One picture hung on a coloured wall: its label at the lower left, its title across the wall below.
  plate: {
    box: [1313, 285, 148], html: (p) => `<div class="hero plate${p.panel ? ' has' : ''}">${p.nav}<div class="wall">${p.sub}<div class="pic">${p.art}${p.panel}</div>${p.h1}</div></div>`,
    css: `.plate{display:flex;flex-direction:column;min-height:min(100svh,1080px)}.wall{flex:1;display:grid;grid-template:"sub pic" minmax(clamp(300px,46svh,520px),1fr) "h1 h1" auto/minmax(0,1fr) minmax(0,2.35fr);gap:clamp(22px,2.6vw,40px) clamp(24px,5vw,84px);padding:clamp(10px,1.4vw,22px) var(--g) clamp(36px,4vw,60px)}.wall .pic{grid-area:pic;position:relative;box-shadow:0 40px 60px -24px rgb(0 0 0/.6)}.wall .pic .art{position:absolute;inset:0}.wall .sub{grid-area:sub;align-self:end;border-top:1px solid var(--field);padding-top:18px}.wall .sub p{font-size:18px}.wall h1{grid-area:h1;margin-inline-start:-.04em}
.plate.has .pic{min-height:460px}.wall .panel{position:absolute;inset-inline-end:clamp(18px,2.4vw,34px);inset-block-end:clamp(18px,2.4vw,34px);width:min(460px,100% - 36px)}`,
    small: `.plate{min-height:0}.wall{grid-template:"pic" clamp(250px,58vw,430px) "h1" auto "sub" auto/minmax(0,1fr)}.plate.has .wall{grid-template-rows:470px auto auto}`,
  },
  // Second compositions. Each look has two heroes; the brand's name decides which one it gets, and the next art number the other.
  // solo: there is no place for a product screen, so a page with one keeps the first hero.
  // across: the words run right across the artwork, where a photo would have to be hidden, so a page with a photo does the same.
  // The object stands low in the middle, words across the top.
  bench: {
    across: true, box: [830, 235, 104], html: (p) => HEROES.stage.html(p).replace('"hero stage', '"hero stage bench'),
    get css() { return HEROES.stage.css + `
@media(min-width:861px){.bench>.art{top:12%;mask-image:linear-gradient(transparent,#000 26%)}.bench .copy{margin-block:0 auto;padding-top:clamp(24px,3.4vw,54px);display:grid;grid-template-columns:minmax(0,1.85fr) minmax(0,1fr);gap:24px 5vw;align-items:start}.bench .copy>*{max-width:none}.bench .sub{margin-top:.6em}.bench.has .copy{padding-bottom:clamp(330px,34vw,470px)}}`; },
    get small() { return HEROES.stage.small; },
  },
  // Words at the head and the foot, with the cloth open between them.
  valance: {
    solo: true, across: true, box: [1313, 300, 200], html: (p) => HEROES.curtain.html(p).replace('"hero curtain', '"hero curtain valance'),
    get css() { return HEROES.curtain.css + `
.valance .copy{flex:1;margin:0;display:flex;flex-direction:column;justify-content:space-between;padding-top:clamp(16px,2vw,30px)}.valance::before{background:linear-gradient(to bottom,color-mix(in srgb,var(--hero) 94%,transparent) 0,color-mix(in srgb,var(--hero) 74%,transparent) 42%,transparent 66%),linear-gradient(to top,color-mix(in srgb,var(--hero) 95%,transparent) 0,color-mix(in srgb,var(--hero) 80%,transparent) 17%,transparent 40%)}`; },
    small: `.valance{min-height:92svh}.valance .sub{display:block}.valance .acts{margin-top:26px}.valance::before{background:linear-gradient(to bottom,color-mix(in srgb,var(--hero) 94%,transparent) 0,color-mix(in srgb,var(--hero) 74%,transparent) 44%,transparent 60%),linear-gradient(to top,color-mix(in srgb,var(--hero) 95%,transparent) 0,color-mix(in srgb,var(--hero) 84%,transparent) 34%,transparent 58%)}`,
  },
  // The great disc comes in from the side.
  moon: {
    solo: true, box: [690, 440, 132], html: (p) => HEROES.dish.html(p).replace('"hero dish', '"hero dish moon'),
    get css() { return HEROES.dish.css + `
@media(min-width:861px){.moon{display:grid;grid-template:auto minmax(560px,1fr)/minmax(0,1.12fr) minmax(0,1fr);overflow:clip;border-bottom:1px solid var(--field)}.moon .nav{grid-column:1/-1}.moon .copy{align-self:center;justify-items:start;text-align:start;padding-inline-end:0;padding-bottom:clamp(60px,7vw,110px)}.moon .copy h1{max-width:var(--w)}.moon .pic{--d:min(60vw,84svh,900px);--rim:16px;overflow:visible;border:0;min-height:0}.moon .pic .art{inset-inline-start:7vw;margin:calc(var(--d)/-2) 0 0;top:50%;height:var(--d);clip-path:circle(50%)}.moon .acts{justify-content:start}.moon .pic::before{inset-inline-start:calc(7vw - var(--rim));margin:calc(var(--d)/-2 - var(--rim)) 0 0;top:50%}}`; },
    get small() { return HEROES.dish.small; },
  },
  // Story and picture first, then the headline along the fold.
  splash: {
    box: [1313, 330, 220], html: (p) => HEROES.front.html(p).replace('"hero front', '"hero front splash'),
    get css() { return HEROES.front.css + `
.splash h1{order:3}.splash .pic{order:2}.splash .sub{order:1}@media(min-width:861px){.splash{grid-template:auto minmax(330px,38svh) auto/minmax(0,1fr) minmax(0,1.9fr);padding-top:0;min-height:0}.splash .pic,.splash .sub{margin-top:clamp(20px,2vw,30px)}.splash .sub{margin-inline:var(--g) clamp(24px,2.6vw,40px)}.splash h1{padding-bottom:clamp(8px,1vw,16px)}}`; },
    get small() { return HEROES.front.small + '.splash .pic{order:1;margin-inline:var(--g) 0;margin-top:20px}.splash h1{order:2;padding-block:22px 0}'; },
  },
  // The band of artwork first, the poster under it.
  handbill: {
    get box() { return HEROES.poster.box; }, lh: 0.9, solo: true, html: (p) => HEROES.poster.html(p).replace('"hero poster', '"hero poster handbill'),
    get css() { return HEROES.poster.css + '\n.handbill .nav{order:-2}.handbill .pic{order:-1;min-height:clamp(180px,24vh,300px)}.handbill .copy{padding-block:clamp(26px,2.8vw,42px) clamp(30px,3.4vw,50px)}'; },
    get small() { return HEROES.poster.small + '.handbill .pic{height:200px}'; },
  },
  // A tall framed picture at the side, the words beside it.
  tower: {
    solo: true, box: [610, 440, 116], html: (p) => `<div class="hero tower">${p.nav}<div class="copy">${p.h1}${p.sub}</div><div class="pic">${p.art}</div></div>`,
    css: `.tower{display:grid;grid-template:auto minmax(480px,1fr)/minmax(0,1fr) minmax(0,1fr);gap:0 clamp(24px,3.4vw,56px);min-height:min(100svh,1040px);padding-bottom:var(--in);background:var(--bg);color:var(--ink)}.tower .nav{grid-column:1/-1}.tower .copy{align-self:end;padding:0 0 clamp(20px,2.6vw,40px);padding-inline-start:var(--g)}.tower h1{max-width:var(--w)}.tower .sub{margin-top:clamp(20px,2vw,30px)}.tower .pic{position:relative;margin-inline-end:var(--in)}.tower .art{position:absolute;inset:0;border-radius:var(--br)}`,
    small: `.tower{display:flex;flex-direction:column;min-height:0}.tower .copy{order:3;align-self:auto;padding:24px var(--g) 28px}.tower .pic{margin-inline:var(--in);height:min(78vw,430px)}`,
  },
  // The stall seen from the other side: words to the left of the counter, the order to the right.
  counter: {
    box: [820, 250, 116], html: (p) => HEROES.awning.html(p).replace('"hero awning', '"hero awning counter'),
    get css() { return HEROES.awning.css + `
@media(min-width:861px){.counter .copy{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:20px 5vw;justify-items:start;align-items:end;text-align:start}.counter .acts{justify-content:start}.counter .cloth{height:clamp(240px,50svh,500px)}}`; },
    get small() { return HEROES.awning.small; },
  },
  // The title above the picture, the label at its right foot.
  ledge: {
    box: [1313, 285, 148], html: (p) => HEROES.plate.html(p).replace('"hero plate', '"hero plate ledge'),
    get css() { return HEROES.plate.css + `
@media(min-width:861px){.ledge .wall{grid-template:"h1 h1" auto "pic sub" minmax(clamp(300px,46svh,520px),1fr)/minmax(0,2.35fr) minmax(0,1fr)}.ledge.has .pic{min-height:460px}}`; },
    get small() { return HEROES.plate.small; },
  },
};

const hung = (n) => (n === 4 ? 4 : Math.min(n, 3));
// holds: given which items have a picture, the ones whose picture this layout has a place for.
const FEATURES = {
  // One solid block for the item that leads, the rest as ruled lines beside it.
  // The picture is out of the flow: a canvas has a size of its own, and in a row that grows it would push the card taller each time it is measured.
  lead: {
    holds: (has) => (has[0] ? [0] : []), html: ({ t, li, n, pic }) => `<section class="lead band">${t}<ul style="--n:${Math.max(1, n - 1)}">${li.replace('<li>', () => `<li>${pic(0)}`)}</ul></section>`,
    css: `.lead h2{max-width:13em}.lead ul{margin-top:clamp(32px,4vw,60px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:clamp(32px,4.4vw,68px)}.lead li{display:grid;align-content:center;gap:10px;padding:clamp(20px,2.2vw,32px) 0;border-top:1.5px solid var(--ink)}.lead li:last-child{border-bottom:1.5px solid var(--ink)}.lead li h3{font-size:clamp(25px,2.3vw,34px)}.lead li p{max-width:32em}
.lead li:first-child{grid-row:1/span var(--n);align-content:end;gap:18px;min-height:clamp(380px,34vw,520px);padding:clamp(24px,2.8vw,42px);border:0;border-radius:var(--r);background:var(--block);color:var(--on-block);overflow:hidden}.lead li:first-child{position:relative;grid-template-rows:minmax(clamp(150px,13vw,200px),1fr) auto auto;align-content:stretch}.lead li:first-child h3{grid-row:2}.lead li:first-child p{grid-row:3}.lead li .art{--at:0 0 1.1 1;position:absolute;grid-area:1/1/2/2;inset-block-start:calc(-1*clamp(24px,2.8vw,42px));inset-inline-start:calc(-1*clamp(24px,2.8vw,42px));width:calc(100% + 2*clamp(24px,2.8vw,42px));height:calc(100% + clamp(24px,2.8vw,42px))}.lead li:first-child h3{font-size:clamp(42px,5.2vw,78px);line-height:.98}.lead li:first-child p{font-size:clamp(19px,1.6vw,23px);line-height:1.42;color:inherit;max-width:25em}.lead li:only-child{grid-column:1/-1}`,
    phone: `.lead ul{grid-template-columns:minmax(0,1fr)}.lead li:first-child{min-height:300px;margin-bottom:20px}.lead li:nth-child(2){border-top:0}`,
  },
  // Poster lines, edge to edge. The row under the pointer fills from its foot.
  ledger: {
    html: ({ t, li, l, items }) => `<section class="ledger"><div class="band">${t}</div><ul style="--f:${(Math.min(...items.map((f) => largest(l, f.title || '', 800, 210, 118, 0.92)[0])) / 14.4).toFixed(2)}vw">${li}</ul></section>`,
    css: `.ledger{padding-bottom:0}.ledger .band{padding-bottom:clamp(24px,3vw,44px)}.ledger li{position:relative;isolation:isolate;overflow:hidden;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:8px 4vw;align-items:center;padding:clamp(18px,1.9vw,28px) var(--g);border-top:3px solid var(--ink);transition:color .2s ease-out}.ledger li:last-child{border-bottom:3px solid var(--ink)}.ledger li h3{font-size:clamp(34px,var(--f),118px);line-height:.92}.ledger li p{font-size:clamp(18px,1.6vw,23px);line-height:1.38;color:inherit}
.ledger li::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--field);transform:scaleY(0);transform-origin:bottom;transition:transform .28s cubic-bezier(.2,.7,.2,1)}@media(hover:hover){.ledger li:hover{color:var(--on)}.ledger li:hover::before{transform:none}}`,
    phone: `.ledger li{grid-template-columns:minmax(0,1fr)}.ledger li h3{font-size:clamp(34px,calc(var(--f)*1.9),70px)}`,
  },
  // Newspaper columns. The first item leads.
  columns: {
    html: ({ t, li, n }) => `<section class="columns band">${t}<ul style="--n:${Math.min(n, 3)};--rows:${Math.max(1, Math.ceil((n - 1) / 2))}">${li}</ul></section>`,
    css: `.columns h2{border-top:8px solid;padding-top:14px}.columns ul{margin-top:clamp(24px,2.8vw,40px);display:grid;grid-template-columns:minmax(0,1.7fr) repeat(calc(var(--n) - 1),minmax(0,1fr));row-gap:clamp(28px,3vw,44px)}.columns li+li{border-inline-start:1px solid var(--ink);padding-inline-start:clamp(18px,1.8vw,28px)}.columns li{padding-inline-end:clamp(18px,1.8vw,28px)}.columns li:first-child{grid-row:1/span var(--rows)}.columns li:only-child{grid-column:1/-1}.columns li p{margin-top:12px;color:inherit;line-height:1.5}.columns li:first-child h3{font-size:clamp(44px,5.6vw,84px);line-height:.92}.columns li:first-child p{font-size:clamp(20px,1.8vw,26px);line-height:1.4;max-width:25em;margin-top:20px}`,
    small: `.columns ul{grid-template-columns:repeat(2,minmax(0,1fr))}.columns li:first-child{grid-column:1/-1;grid-row:auto}.columns li:nth-child(2n){border-inline-start:0;padding-inline-start:0}`, phone: `.columns ul{grid-template-columns:minmax(0,1fr);row-gap:0}.columns li,.columns li+li{border-inline-start:0;padding-inline:0}.columns li+li{border-top:1px solid var(--ink);padding-top:18px;margin-top:22px}`,
  },
  // Plates on a wall: each hangs lower than the last.
  stair: {
    html: ({ t, li }) => `<section class="stair band">${t}<ul>${li}</ul></section>`,
    css: `.stair h2{max-width:9em}.stair ul{margin-top:clamp(36px,4vw,60px);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(40px,5vw,76px) clamp(28px,4.4vw,72px)}.stair li{border-top:1px solid var(--field);padding-top:20px}.stair li h3{font-size:clamp(30px,3.1vw,46px)}.stair li p{margin-top:16px;max-width:22em}
@media(min-width:641px){.stair li:nth-child(3n+2){margin-top:clamp(50px,7vw,108px)}.stair li:nth-child(3n){margin-top:clamp(100px,14vw,216px)}}`,
    phone: `.stair ul{grid-template-columns:minmax(0,1fr)}`,
  },
  // Said aloud: title and text run on as one large sentence.
  prose: {
    stop: true, html: ({ t, li }) => `<section class="prose band">${t}<ul>${li}</ul></section>`,
    css: `.prose{display:grid;grid-template-columns:minmax(0,.62fr) minmax(0,1.38fr);gap:36px 5vw}.prose li{font:var(--dw) clamp(25px,2.8vw,40px)/1.22 var(--display);letter-spacing:var(--dt)}.prose li+li{margin-top:clamp(26px,2.8vw,40px)}.prose li h3,.prose li p{display:inline;font:inherit;letter-spacing:inherit}.prose li h3::after{content:" "}.prose li h3{color:var(--field)}`,
    phone: `.prose{grid-template-columns:minmax(0,1fr)}`,
  },
  // A route that winds down the page and stops at each item. Each stretch lights up as it is reached.
  trail: {
    html: ({ t, li }) => `<section class="trail band">${t}<ul>${li}</ul></section>`,
    css: `.trail{overflow-x:clip}.trail ul{margin-top:clamp(40px,5vw,72px);--w:3px;--t:clamp(56px,6.4vw,92px);--pad:calc(var(--t) + 1.4vw)}.trail li{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 5vw;align-items:center;min-height:calc(var(--t)*2);padding:26px var(--pad);margin-top:calc(var(--w)*-1)}.trail li h3{font-size:clamp(28px,3.1vw,46px)}.trail li p{font-size:19px;max-width:28em}
.trail li::before{content:"";position:absolute;inset-block:0;inset-inline:var(--t) 0;border:var(--w) solid var(--field);border-inline-start:0;border-start-end-radius:var(--t);border-end-end-radius:var(--t);pointer-events:none}.trail li:nth-child(even)::before{inset-inline:0 var(--t);border:var(--w) solid var(--field);border-inline-end:0;border-radius:0;border-start-start-radius:var(--t);border-end-start-radius:var(--t)}
.trail ul{position:relative}.trail ul::before,.trail ul::after{content:"";position:absolute;height:var(--w);width:calc(50vw + var(--t));background:var(--field)}.trail ul::before{top:0;inset-inline-start:-50vw}.trail ul::after{bottom:0;inset-inline-end:-50vw}.trail ul:has(>li:last-child:nth-child(odd))::after{inset-inline:-50vw auto}
.trail li::after{content:"";position:absolute;top:calc(var(--w)/2 - 10px);inset-inline-start:var(--pad);width:20px;height:20px;border-radius:50%;background:var(--bg);border:5px solid var(--field)}`,
    phone: `.trail ul::before,.trail ul::after{content:none}.trail li{grid-template-columns:minmax(0,1fr);min-height:0;margin:0;padding:0;padding-inline-start:36px;padding-bottom:36px}.trail li:last-child{padding-bottom:0}.trail li:nth-child(n)::before{inset-block:10px -10px;inset-inline:8px auto;border:0;border-inline-start:3px solid var(--field);border-radius:0}.trail li:last-child::before{display:none}.trail li::after{top:6px;inset-inline-start:0}`,
    move: `@supports(animation-timeline:view()){@keyframes route{from{border-color:color-mix(in srgb,var(--field) 26%,var(--bg))}}.trail li::before{animation:route linear both;animation-timeline:view();animation-range:entry 60% cover 40%}}`,
  },
  // Solid patches sewn edge to edge, one of them cut from the artwork, or from the first photo and then sewn on after its own item.
  patchwork: {
    holds: (has) => (has.includes(true) ? [has.indexOf(true)] : []), html: ({ t, li, l, n, pic, own }) => { const c = [[l.field, l.onField], [l.artC[3], on(l.artC[3], l.ink)], [l.soft, l.ink], [l.accent, on(l.accent, l.ink)]], m = n + 1, wide = (i) => (m % 3 && (i < 2 || (m % 3 === 1 && i < 4)) ? (i % 4 === 0 || i === 3 ? 7 : 5) : 4), at = own < 0 ? Math.min(2, n) : own + 1, cut = pic(Math.max(own, 0));
      const cells = li.split(/(?=<li>)/).map((x, i) => x.replace('<li>', `<li style="background:${c[i % 4][0]};color:${c[i % 4][1]}">`)); cells.splice(at, 0, `<li class="cut"${/ alt="[^"]/.test(cut) ? '' : ' aria-hidden="true"'} style="">${cut}</li>`);
      return `<section class="patchwork"><div class="band">${t}</div><ul>${cells.map((x, i) => x.replace('style="', `style="--c:${wide(i)};`)).join('')}</ul></section>`; },
    css: `.patchwork{padding-bottom:0}.patchwork h2{max-width:13em}.patchwork ul{margin-top:clamp(28px,3.6vw,52px);display:grid;grid-template-columns:repeat(12,minmax(0,1fr))}.patchwork li{grid-column:span var(--c);display:flex;flex-direction:column;justify-content:space-between;gap:28px;min-height:clamp(210px,18vw,290px);padding:clamp(24px,3.2vw,48px)}.patchwork li h3{font-size:clamp(29px,3.4vw,52px);line-height:1.04}.patchwork li p{color:inherit;max-width:25em}.patchwork li:nth-child(1){padding-inline-start:max(clamp(24px,3.2vw,48px),var(--g))}.patchwork .cut{padding:0;position:relative}.cut .art{position:absolute;inset:0;--at:.04 0 1.25}`,
    small: `.patchwork li:nth-child(n){grid-column:span 6;min-height:180px;padding-inline:var(--g)}.patchwork .cut:nth-child(n){padding:0}.patchwork li:last-child:nth-child(odd){grid-column:1/-1}@media(max-width:600px){.patchwork li:nth-child(n){grid-column:1/-1;min-height:0}}`,
  },
  // A salon hang: pictures of three sizes, each with its label underneath.
  salon: {
    holds: (has) => has.flatMap((x, i) => (x && i < hung(has.length) ? [i] : [])), html: ({ t, li, n, pic }) => { const k = hung(n); let i = 0; return `<section class="salon band">${t}<ul class="n${Math.min(n, 5)}">${li.replace(/<li>/g, (x) => (i < k ? `<li><div class="hang">${pic(i++)}</div>` : x))}</ul></section>`; },
    css: `.salon h2{max-width:12em}.salon ul{margin-top:clamp(36px,5vw,72px);display:grid;grid-template-columns:1.25fr .85fr 1fr;gap:clamp(36px,4.4vw,64px) clamp(24px,4vw,64px)}.salon li{min-width:0}.salon .n1{grid-template-columns:minmax(0,1fr)}.salon .n2{grid-template-columns:1.6fr 1fr}.salon .n4{grid-template-columns:1.2fr .8fr 1fr .9fr}.hang{position:relative;aspect-ratio:4/3;margin-bottom:22px;box-shadow:0 26px 40px -22px rgb(0 0 0/.55)}.hang .art{position:absolute;inset:0}.salon li:nth-child(2) .hang{aspect-ratio:3/4}.salon li:nth-child(3) .hang{aspect-ratio:1}.salon li:nth-child(4) .hang{aspect-ratio:4/5}.salon .n1 .hang{aspect-ratio:3/1}.salon li h3{font-size:clamp(27px,2.6vw,39px)}.salon li p{margin-top:10px;max-width:26em}.salon li:not(:has(.hang)){border-top:1px solid var(--field);padding-top:18px}
@media(min-width:861px){.salon li:nth-child(2):has(.hang){margin-top:clamp(40px,8vw,130px)}.salon li:nth-child(3):has(.hang){margin-top:clamp(20px,3vw,48px)}.salon li:nth-child(4):has(.hang){margin-top:clamp(50px,10vw,160px)}}`,
    small: `.salon ul:nth-child(n){grid-template-columns:minmax(0,1fr)}.salon li:has(.hang){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:28px;align-content:end;grid-template-rows:1fr auto}.salon li h3{align-self:end}.salon li .hang{grid-row:1/span 2}.salon li:nth-child(n) .hang{margin:0;aspect-ratio:4/3}@media(max-width:600px){.salon li:has(.hang){display:block}.salon li:nth-child(n) .hang{aspect-ratio:3/2;margin-bottom:18px}}`,
  },
};

const LISTS = {
  split: { css: `.l-split li b{max-width:60%;text-align:end}.l-split{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:36px 7vw}`, phone: `.l-split{grid-template-columns:minmax(0,1fr)}` },
  // A pale sheet laid inside the page.
  sheet: { css: `.l-sheet li b{max-width:60%;text-align:end}.sheet{padding-inline:var(--pi);margin-inline:var(--in);border-radius:var(--br)}.l-sheet{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:36px 7vw}.l-sheet+.l-sheet{margin-top:var(--in)}.l-sheet li h3{font-size:clamp(27px,2.7vw,40px)}`, phone: `.l-sheet{grid-template-columns:minmax(0,1fr)}` },
  // A menu card: centred, with a leader from each name to its price.
  menu: {
    css: `.l-menu .lt{text-align:center;max-width:36em;margin-inline:auto}.l-menu .lt p{margin-inline:auto}.l-menu ul{max-width:820px;margin:clamp(32px,4vw,56px) auto 0}.l-menu ul:has(li:nth-child(8)){max-width:none;columns:2;column-gap:7vw}.l-menu li{display:grid;grid-template-columns:fit-content(76%) minmax(16px,1fr) auto;gap:4px 14px;border:0;padding:0 0 clamp(20px,2.1vw,30px);break-inside:avoid}.l-menu li div{display:contents}.l-menu li h3{font-size:clamp(25px,2.7vw,39px)}.l-menu li b{grid-area:1/3;align-self:end;font-size:clamp(22px,2.3vw,33px)}.l-menu li::after{content:"";grid-area:1/2;align-self:end;margin-bottom:.5em;border-bottom:2px dotted var(--mut)}.l-menu li:not(:has(b))::after{display:none}.l-menu li p{grid-area:2/1/auto/span 3}`,
    phone: `.l-menu ul:has(li:nth-child(8)){columns:1}`,
  },
  // A catalogue: full-width lines, name, note, price.
  catalog: {
    ok: (it) => it.length < 13, css: `.l-catalog ul{margin-top:clamp(28px,3.4vw,50px);border-top:1px solid var(--line)}.list.l-catalog li{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(5em,auto);gap:4px 4vw;padding-block:clamp(20px,2.1vw,32px)}.list.l-catalog li:last-child{padding-bottom:0}.l-catalog li div{display:contents}.l-catalog li h3{font-size:clamp(30px,4vw,58px)}.l-catalog li p{grid-column:2;margin:0}.l-catalog li b{grid-column:3;text-align:end;font-size:clamp(24px,2.6vw,38px)}`,
    phone: `.list.l-catalog li{grid-template-columns:minmax(0,1fr) auto}.l-catalog li h3{grid-area:1/1}.l-catalog li b{grid-area:1/2}.l-catalog li p{grid-area:2/1/auto/span 2}`,
  },
  // Ticket stubs: the price is the picture.
  stubs: {
    ok: (it) => it.length < 5 && it.every((i) => i.price), css: `.l-stubs ul{margin-top:clamp(28px,3.4vw,50px);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));row-gap:48px}.l-stubs li{display:flex;flex-direction:column;justify-content:flex-start;gap:0;border:0;padding:0 clamp(18px,2.2vw,34px)}.l-stubs li+li{border-inline-start:3px dashed currentColor}.l-stubs li:first-child{padding-inline-start:0}.l-stubs li b{order:-1;font-size:var(--s);line-height:.9;margin-bottom:.16em}.l-stubs li h3{font-size:clamp(28px,2.9vw,42px)}.l-stubs li p{margin-top:8px;font-size:18px}`,
    phone: `.l-stubs ul{grid-template-columns:minmax(0,1fr);row-gap:0}.l-stubs li,.l-stubs li:first-child{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:20px;padding:18px 0}.l-stubs li+li{border-inline-start:0;border-top:3px dashed currentColor}.l-stubs li b{order:0;font-size:clamp(34px,calc(var(--s)*2.4),68px);margin:0}`,
  },
  // Small ads: two narrow columns under one heavy rule.
  index: { css: `.l-index li b{max-width:60%;text-align:end}.l-index ul{margin-top:clamp(24px,2.8vw,40px);columns:2;column-gap:clamp(36px,5vw,80px);column-rule:1px solid var(--line)}.list.l-index li{break-inside:avoid;padding-block:16px}`, phone: `.l-index ul{columns:1}` },
  // Market tickets: every item on its own card, the price stuck over the edge.
  stickers: {
    ok: (it) => it.length < 13, css: `.l-stickers .lt{display:flex;flex-wrap:wrap;gap:12px 5vw;align-items:end;justify-content:space-between}.l-stickers .lt p{margin:0}.l-stickers ul{margin-top:clamp(44px,4.6vw,68px);display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:clamp(34px,3vw,44px) clamp(14px,1.5vw,22px)}.list.l-stickers li{position:relative;border:0;border-radius:var(--r);background:var(--soft);padding:42px clamp(20px,1.8vw,28px) 26px;flex-direction:column;justify-content:flex-start;gap:12px;align-items:start}.l-stickers li h3{font-size:clamp(25px,2.2vw,33px)}.list.l-stickers li b{order:-1;margin-top:-66px;margin-inline-start:-6px;transform:rotate(-3deg);padding:8px 18px 9px;border-radius:26px;background:var(--stick);color:var(--on-stick)}.l-stickers li:nth-child(3n+2) b{transform:rotate(2deg)}.l-stickers li:last-child:nth-child(3n+1):nth-child(n+4){grid-column:1/-1}`,
    small: `.l-stickers ul{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.list.l-stickers li:nth-child(n){padding-block:34px 22px;grid-column:auto}.list.l-stickers li b{margin-top:-58px}`,
  },
  // Framed works: the name large in its frame, the price on the lower edge.
  frames: {
    ok: (it) => it.length < 10, css: `.l-frames ul{margin-top:clamp(32px,3.8vw,56px);display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:clamp(16px,1.7vw,26px)}.list.l-frames li{flex-direction:column;align-items:start;gap:30px;border:1px solid var(--field);outline:1px solid var(--field);outline-offset:-9px;padding:clamp(28px,2.7vw,42px)}.l-frames li h3{font-size:clamp(30px,3.2vw,50px);line-height:1.02}.list.l-frames li p{margin-top:14px}.l-frames li b{margin-top:auto}.l-frames ul:not([style*="--k:2"]) li:last-child:nth-child(3n+1):nth-child(n+4){grid-column:1/-1}`,
    small: `.l-frames ul{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.list.l-frames li:nth-child(n){gap:20px;grid-column:auto}`,
  },
};

const FAQS = {
  fold: {
    html: (t, q) => `<section class="faq band">${t}<div>${q.map((f, i) => `<details${i ? '' : ' open'}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section>`,
    css: `.faq{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:36px 7vw}.faq details{border-top:1px solid var(--line)}.faq details:last-child{border-bottom:1px solid var(--line)}.faq summary{cursor:pointer;display:flex;justify-content:space-between;gap:20px;padding:21px 0;font-size:19px;font-weight:600;line-height:1.35}.faq summary::after{content:"";flex:none;width:12px;height:12px;margin:4px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .18s ease-out}.faq details[open] summary::after{transform:translateY(5px) rotate(225deg)}.faq details p{padding-block:0 26px;padding-inline-end:44px;color:var(--mut);max-width:40em}`,
    phone: `.faq{grid-template-columns:minmax(0,1fr)}`,
  },
  // Asked as loudly as the headline, one full line each.
  get loud() { return { ...this.fold, css: `.faq>div{margin-top:clamp(20px,2.4vw,36px)}.faq details{border-top:3px solid}.faq details:last-child{border-bottom:3px solid}.faq summary{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:24px;padding:clamp(16px,1.6vw,24px) 0;font:var(--dw) clamp(30px,4.5vw,68px)/1 var(--display);letter-spacing:var(--dt)}.faq summary::after{content:"";flex:none;width:.34em;height:.34em;margin:0 .14em .16em;border:solid currentColor;border-width:0 .07em .07em 0;transform:rotate(45deg);transition:transform .18s ease-out}.faq details[open] summary::after{transform:translateY(.16em) rotate(225deg)}.faq details p{padding-bottom:clamp(22px,2.4vw,34px);font-size:clamp(18px,1.6vw,23px);line-height:1.4;max-width:34em}`, phone: '' }; },
  // A card in the middle of the page: question, then answer, nothing else on the line.
  get letter() { return { ...this.print, css: `.qa{text-align:center}.qa h2{max-width:13em;margin-inline:auto}.qa>div{max-width:780px;margin:clamp(32px,4vw,60px) auto 0;display:grid;gap:clamp(30px,3.4vw,52px)}.qa>div>div+div::before{content:"";display:block;width:56px;height:1px;margin:0 auto clamp(30px,3.4vw,52px);background:var(--field)}.qa h3{font-size:clamp(26px,2.7vw,40px)}.qa p{margin:12px auto 0;max-width:33em;color:var(--mut)}`, phone: '' }; },
  // Side by side, like the columns of a wine list.
  get trio() { return { ...this.print, css: `.qa>div{margin-top:clamp(30px,3.6vw,54px);display:grid;grid-template-columns:repeat(var(--q),minmax(0,1fr));gap:0 clamp(32px,4.4vw,68px);border-top:1px solid var(--field);overflow:clip}.qa>div>div{position:relative;padding-block:28px 30px}.qa>div>div::before{content:"";position:absolute;inset-block:28px 24px;inset-inline-start:calc(clamp(32px,4.4vw,68px)/-2);width:1px;background:var(--line)}.qa h3{font-size:clamp(26px,2.4vw,35px);line-height:1.1;color:var(--field)}.qa p{margin-top:16px;max-width:30em;line-height:1.5}`, phone: `.qa>div{display:block}.qa>div>div+div{border-top:1px solid var(--line)}.qa>div>div::before{content:none}` }; },
  // Rounded tiles on the inset margin.
  get tiles() { return { ...this.print, css: `.qa>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:var(--in);margin-top:clamp(28px,3.4vw,50px);margin-inline:calc(var(--in) - var(--g))}.qa>div>div{background:var(--soft);border-radius:var(--br);padding:clamp(24px,2.6vw,40px);padding-inline:min(var(--pi),44px)}.qa h3{font-size:clamp(23px,2vw,30px);line-height:1.15}.qa p{margin-top:12px;max-width:32em}`, phone: '' }; },
  print: {
    html: (t, q) => `<section class="qa band">${t}<div style="--q:${q.length % 3 && q.length % 2 === 0 ? 2 : Math.min(q.length, 3)}">${q.map((f) => `<div><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('')}</div></section>`,
    css: `.qa h2{border-top:8px solid;padding-top:14px}.qa>div{margin-top:clamp(24px,2.8vw,40px);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(28px,3vw,44px) 5vw}.qa h3{font-size:clamp(22px,2vw,28px);line-height:1.1}.qa p{margin-top:10px;max-width:34em}`,
    phone: `.qa>div{grid-template-columns:minmax(0,1fr)}`,
  },
  // Rounded slabs you can press anywhere; the open one takes the lead colour.
  get slab() { return { ...this.fold, css: `.faq h2{text-align:center;max-width:14em;margin-inline:auto}.faq>div{display:grid;gap:10px;max-width:920px;margin:clamp(28px,3.4vw,48px) auto 0}.faq details{border-radius:min(var(--r),26px);background:var(--soft);transition:background-color .2s ease-out,color .2s ease-out}.faq details[open]{background:var(--field);color:var(--on)}.faq summary{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:20px clamp(20px,2.4vw,32px);border-radius:inherit;font:var(--dw) clamp(20px,1.8vw,25px)/1.2 var(--display);text-wrap:balance}.faq summary::after{content:"";flex:none;width:12px;height:12px;margin:0 4px 6px;border:solid currentColor;border-width:0 3px 3px 0;transform:rotate(45deg);transition:transform .18s ease-out}.faq details[open] summary::after{transform:translateY(5px) rotate(225deg)}.faq details p{padding:0 clamp(20px,2.4vw,32px) 26px;max-width:42em}`, phone: '' }; },
  // A visitor's guide: each question large on the left, its answer beside it, nothing to open.
  guide: {
    html: (t, q) => `<section class="guide band">${t}<div>${q.map((f) => `<div><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('')}</div></section>`,
    css: `.guide>div{margin-top:clamp(28px,3.6vw,56px)}.guide>div>div{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px 5vw;align-items:baseline;padding-block:clamp(20px,2.3vw,34px);border-top:1px solid var(--line)}.guide>div>div:last-child{padding-bottom:0}.guide h3{font-size:clamp(27px,3vw,46px);line-height:1.08}.guide p{color:var(--mut);max-width:34em}`,
    phone: `.guide>div>div{grid-template-columns:minmax(0,1fr)}`,
  },
};

// Closing panels. ground(l) gives [background, text]; without it the page colours carry on.
const deep = (l, c = l.artC[0], ink = l.dark ? l.ink : on(c)) => [ensure(c, ink, 7), ink];
const ENDS = {
  side: {
    box: [700, 260, 96], ground: (l) => deep(l, l.artC[0], l.heroInk), html: (p) => `${p.art}<div class="band">${p.h2}${p.text}${p.btn}</div>`,
    css: `.e-side{padding-block:clamp(110px,14vw,210px)}.e-side .art{position:absolute;inset:0;z-index:-1}.e-side .band>*{max-width:min(700px,54%)}.e-side .band p{max-width:min(30em,48%)}`,
    small: `.e-side{padding-top:min(74vw,420px);padding-bottom:64px}.e-side .art{height:min(74vw,420px);mask-image:linear-gradient(#000 60%,transparent)}.e-side .band>*,.e-side .band p{max-width:none}`,
  },
  veil: {
    box: [1180, 330, 190], ground: (l) => deep(l), html: (p) => `${p.art}<div class="band">${p.h2}${p.text}${p.btn}</div>`,
    css: `.e-veil{padding-block:clamp(120px,15vw,230px);text-align:center}.e-veil .art{position:absolute;inset:0;z-index:-2}.e-veil::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 62% 74% at 50% 50%,color-mix(in srgb,var(--bg) 90%,transparent) 0,color-mix(in srgb,var(--bg) 78%,transparent) 55%,transparent 100%)}.e-veil p{margin-inline:auto}`,
    small: `.e-veil{padding-block:110px}.e-veil::before{background:color-mix(in srgb,var(--bg) 80%,transparent)}`,
  },
  dish: {
    box: [1120, 280, 150], html: (p) => `<div class="pic">${p.art}</div><div class="band">${p.h2}${p.text}${p.btn}</div>`,
    css: `.e-dish{padding-top:clamp(40px,5vw,72px);text-align:center}.e-dish .pic{border-top:1px solid var(--field)}.e-dish .pic{height:clamp(240px,27vw,400px)}.e-dish .pic .art{bottom:var(--rim);height:calc(100% - var(--rim));clip-path:circle(calc(var(--d)/2) at 50% calc(100% - var(--d)/2))}.e-dish .pic::before{bottom:0}.e-dish .band{padding-top:clamp(36px,4.4vw,64px)}.e-dish h2{max-width:9em;margin-inline:auto}.e-dish p{margin-inline:auto}`,
    move: `@supports(animation-timeline:view()){@keyframes lower{from{transform:translateY(-34%)}}.e-dish .art,.e-dish .pic::before{animation:lower linear both;animation-timeline:view();animation-range:entry 0% cover 50%}}`,
    small: `.e-dish .btn{margin-top:clamp(28px,5.6vw,48px)}`,
  },
  strip: {
    box: [1313, 420, 360], lh: 0.9, ground: (l) => [l.ink, l.bg], html: (p) => `<div class="pic">${p.art}</div><div class="band">${p.h2}<div class="row">${p.text}${p.btn}</div></div>`,
    css: `.e-strip{padding-block:0 clamp(48px,5vw,80px)}.e-strip .pic{position:relative;height:clamp(150px,17vw,250px)}.e-strip .pic .art{position:absolute;inset:0}.e-strip h2{line-height:.9;padding-bottom:.12em;padding-top:clamp(36px,3.6vw,56px)}.e-strip .row{display:flex;flex-wrap:wrap;gap:20px 5vw;align-items:center;justify-content:space-between;margin-top:clamp(24px,2.8vw,40px)}.e-strip .row>*{margin:0}.e-strip .btn{min-height:68px;padding-inline:36px;font-size:20px}`,
    small: '',
  },
  type: {
    box: [1313, 470, 300], lh: 0.88, ground: (l) => [l.block, l.onBlock], html: (p) => `<div class="band">${p.h2}<div class="row">${p.text}${p.btn}</div></div>`,
    css: `.e-type{padding-block:clamp(40px,4vw,64px)}.e-type h2{line-height:.88}.e-type .row{display:flex;flex-wrap:wrap;gap:20px 5vw;align-items:center;justify-content:space-between;margin-top:clamp(36px,5vw,72px);border-top:8px solid;padding-top:18px}.e-type .row>*{margin:0}`,
    small: '',
  },
  inset: {
    box: [770, 260, 112], html: (p) => `<div class="pic">${p.art}<div class="notch">${p.h2}${p.text}${p.btn}</div></div>`,
    css: `.e-inset{padding-block:var(--in) 0}.e-inset h2{padding-bottom:.2em}.e-inset .pic{min-height:clamp(420px,46vw,640px)}`,
    small: `.e-inset{padding-bottom:30px}.e-inset .pic{min-height:0}`,
  },
  // The stall at closing time: the same cloth over the lead colour, last words to one side and the button to the other.
  stall: {
    box: [800, 290, 116], ground: (l) => [l.field, l.onField], html: (p) => `<div class="pic cloth"><div>${p.art}</div></div><div class="band">${p.h2}<div>${p.text}${p.btn}</div></div>`,
    css: `.e-stall{padding-block:0 clamp(56px,6vw,96px)}.e-stall .cloth{height:clamp(170px,19vw,290px)}.e-stall .band{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:24px 5vw;align-items:end;padding-top:clamp(32px,4vw,60px)}.e-stall p{margin:0;font-size:clamp(18px,1.5vw,21px)}.e-stall .btn{margin-top:24px}`,
    small: `.e-stall .band{grid-template-columns:minmax(0,1fr)}.e-stall .cloth{height:clamp(170px,40vw,300px)}`,
  },
  // Last words high on the wall and one low, wide picture along the skirting.
  low: {
    box: [1313, 300, 158], ground: (l) => [l.heroBg, l.heroInk], html: (p) => `<div class="band">${p.h2}<div class="row">${p.text}${p.btn}</div></div><div class="pic">${p.art}</div>`,
    css: `.e-low{padding-block:clamp(64px,8vw,124px) 0}.e-low .row{display:flex;flex-wrap:wrap;gap:20px 5vw;align-items:center;justify-content:space-between;margin-top:clamp(24px,2.8vw,42px)}.e-low .row>*{margin:0}.e-low .pic{position:relative;height:clamp(200px,26vw,390px);margin:clamp(40px,5vw,76px) var(--g) 0}.e-low .art{position:absolute;inset:0}.e-low.bare{padding-bottom:var(--sp)}`,
    small: '',
  },
};

// How to find the place. Every one has the same parts: heading, address and contact, opening hours.
const VISITS = {
  row: { css: `.visit{grid-template-columns:minmax(0,1.1fr) minmax(0,1.2fr) minmax(0,1fr);background:var(--soft)}`, small: `.visit{grid-template-columns:repeat(2,minmax(0,1fr))}.visit h2{grid-column:1/-1}`, phone: `.visit{grid-template-columns:minmax(0,1fr)}` },
  // Three columns, each hung from a heavy rule.
  ruled: { css: `.visit{grid-template-columns:repeat(3,minmax(0,1fr));gap:36px clamp(18px,2vw,30px)}.visit>*{border-top:8px solid;padding-top:14px}.visit>table{border-collapse:separate;border-spacing:0}`, small: `.visit{grid-template-columns:repeat(2,minmax(0,1fr))}.visit h2{grid-column:1/-1}`, phone: `.visit{grid-template-columns:minmax(0,1fr)}` },
  // Set like an invitation.
  centre: { css: `.visit{justify-items:center;text-align:center;gap:clamp(20px,2vw,30px);background:var(--soft)}.visit h2{font-size:clamp(24px,2vw,30px)}.visit>div{justify-items:center}.visit .big{font-size:clamp(36px,5.2vw,80px);max-width:12em}.visit>table{max-width:460px;margin-top:12px}`, small: '' },
  // The address as large as the headline.
  marquee: { css: `.visit{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start;gap:14px 5vw;background:var(--soft)}.visit h2{grid-column:1/-1;font-size:clamp(24px,2vw,30px)}.visit>div{display:contents}.visit>div p{grid-column:1}.visit .big{grid-column:1/-1;font-size:clamp(40px,7vw,112px);line-height:var(--dl);padding-bottom:.14em}.visit>table{grid-column:2;grid-row:3/span 6}.visit:not(:has(.big))>table{grid-row:2/span 6}`, phone: `.visit{grid-template-columns:minmax(0,1fr)}.visit>table:nth-child(n){grid-column:1;grid-row:auto;margin-top:14px}` },
  // Address and hours on tiles of their own.
  tiles: { css: `.visit{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:var(--in);padding-inline:var(--in)}.visit>div:last-child{grid-column:1/-1}.visit h2{grid-column:1/-1;padding-inline:calc(var(--g) - var(--in));margin-bottom:18px}.visit>div,.visit>table{border-radius:var(--br);padding:clamp(24px,2.8vw,44px) var(--pi)}.visit>div{background:var(--block);color:var(--on-block)}.visit>table{display:block;background:var(--soft);align-self:stretch}.visit tbody{display:table;width:100%}`, phone: `.visit{grid-template-columns:minmax(0,1fr)}` },
};

// p holds the parts: logo, links, note, contact, and name set as large as the page allows.
const FOOTS = {
  line: { html: (p) => p.logo + p.links + p.note, css: `footer{display:flex;flex-wrap:wrap;gap:20px 32px;align-items:center;padding-block:36px}footer nav{display:flex;flex-wrap:wrap;gap:10px 24px}footer>p{flex-basis:100%}`, small: '' },
  centre: { html: (p) => p.logo + p.links + p.note, css: `footer{display:grid;justify-items:center;text-align:center;gap:20px;padding-block:clamp(44px,5vw,76px) 40px}footer .logo{margin:0;font-size:clamp(34px,3.4vw,50px)}footer nav{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 28px}`, small: '' },
  columns: { html: (p) => `<div>${p.logo}${p.note}</div>${p.links}${p.contact}`, css: `footer{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr);gap:32px 5vw;padding-block:clamp(44px,5vw,76px)}footer .logo{display:inline-block;font-size:clamp(30px,2.8vw,42px)}footer p{margin-top:14px;max-width:26em}footer nav{display:grid;justify-items:start;align-content:start;gap:2px}footer:not(:has(address)) nav{grid-column:2/-1;columns:2;display:block}footer:not(:has(address)) nav a{display:table}`, small: `footer{grid-template-columns:repeat(2,minmax(0,1fr))}footer>div{grid-column:1/-1}` },
  // The name fills the last line of the page.
  giant: { box: [1313, 330, 330], lh: 0.95, html: (p) => `<div>${p.links}${p.note}</div>${p.giant}`, css: `footer{padding-block:clamp(26px,2.6vw,40px) clamp(14px,1.6vw,26px);overflow:hidden}footer>div{display:flex;flex-wrap:wrap;gap:12px 40px;align-items:baseline;justify-content:space-between;margin-bottom:clamp(20px,2.4vw,36px)}footer nav{display:flex;flex-wrap:wrap;gap:4px 28px}footer>.logo{display:block;margin:0;font-size:var(--s);line-height:.95;padding-bottom:.14em;text-wrap:balance}`, small: `footer>.logo{font-size:var(--p)}` },
  // One last inset panel.
  panel: { html: (p) => `<div><div>${p.logo}${p.note}</div>${p.links}${p.contact}${p.sound}</div>`, css: `footer.band{padding:var(--in)}footer>div{display:flex;flex-wrap:wrap;gap:28px 6vw;background:var(--soft);border-radius:var(--br);padding:clamp(26px,3vw,46px) var(--pi)}footer>div>div{flex:1 1 260px}footer .logo{display:inline-block;font-size:clamp(28px,2.6vw,38px)}footer p{margin-top:12px}footer nav{display:flex;flex-wrap:wrap;gap:2px 32px;align-content:start;max-width:46ch}footer .gm-s{align-self:flex-start}`, small: '' },
  // The nameplate again, under the links this time.
  mast: { box: [900, 100, 96], html: (p) => p.links + p.logo + p.note, css: `footer{display:grid;gap:22px;padding-block:clamp(36px,4vw,60px) 34px;text-align:center}footer nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 28px;border:solid var(--ink);border-width:4px 0 1px;padding-block:8px}footer .logo{margin:0 auto;font-size:clamp(44px,6vw,88px);line-height:1}`, small: '' },
};

// room is the width the header needs on one line; below that it folds into the menu.
const NAVS = {
  bar: { room: (logo, nav, act) => Math.min(logo, 330) + nav + act + 56, css: '', small: '' },
  centre: { room: (logo, nav, act) => logo * 1.36 + 2 * Math.max(nav, act) + 56, css: `@media(min-width:FOLDpx){.nav{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);padding-block:28px}.nav nav{grid-area:1/1}.nav .logo{grid-area:1/2;margin:0;font-size:34px;text-align:center}.nav>.btn{grid-area:1/3;justify-self:end}}`, small: '' },
  // A nameplate over a ruled line of links.
  mast: { room: (logo, nav, act) => Math.max(logo * 1.9, nav + act + 28), css: `@media(min-width:FOLDpx){.nav{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0;padding-block:18px 0}.nav .logo{grid-column:1/-1;margin:0;text-align:center;font-size:clamp(38px,3.5vw,52px);padding-bottom:16px}.nav nav,.nav>.btn{border:solid var(--ink);border-width:4px 0 1px;min-height:58px;align-items:center}.nav nav:empty{display:block}.nav>.btn{padding-inline:26px}}`, small: `.nav{border-bottom:4px solid var(--ink)}` },
};

const DISC = `.dish .pic,.e-dish .pic{--d:min(84vw,1260px);--rim:16px;position:relative;overflow:hidden}.dish .pic .art,.e-dish .pic .art{position:absolute;inset-inline-start:50%;width:var(--d);margin-inline-start:calc(var(--d)/-2)}.dish .pic::before,.e-dish .pic::before{content:"";position:absolute;inset-inline-start:50%;width:calc(var(--d) + 2*var(--rim));aspect-ratio:1;margin-inline-start:calc(var(--d)/-2 - var(--rim));border:1px solid var(--field);border-radius:50%}
@media(max-width:860px){.dish .pic,.e-dish .pic{--d:max(116vw,420px);--rim:10px}}`;
// The page colour cut into a framed picture, with the two inside corners rounded to match.
const NOTCH = `.pic:has(>.notch){position:relative;margin-inline:var(--in);display:flex;align-items:flex-end}.pic:has(>.notch) .art{position:absolute;inset:0;border-radius:var(--br)}.notch{position:relative;background:var(--bg);padding:clamp(22px,2.4vw,36px) clamp(24px,3vw,48px) 0 0;padding-inline:calc(var(--g) - var(--in)) clamp(24px,3vw,48px);border-start-end-radius:var(--br)}.notch :is(h1,h2){max-width:var(--w)}.notch::before,.notch::after{content:"";position:absolute;width:var(--br);height:var(--br);background:radial-gradient(circle at var(--cx,100%) 0,transparent calc(var(--br) - .5px),var(--bg) var(--br))}.notch::before{bottom:calc(100% - .5px);inset-inline-start:0}.notch::after{bottom:0;inset-inline-start:calc(100% - .5px)}[dir=rtl] .notch{--cx:0}
@media(max-width:860px){.pic:has(>.notch){display:block}.pic:has(>.notch) .art{position:static;height:min(78vw,430px)}.notch{padding:22px calc(var(--g) - var(--in)) 0}.notch::before,.notch::after{content:none}.notch :is(h1,h2){max-width:none}}`;
// Cloth with a scalloped lower edge. --s is the width of one scallop.
const CLOTH = `.cloth{--s:clamp(44px,6.25vw,90px);overflow:hidden}.cloth>div{position:relative;height:100%;--m:linear-gradient(#000 0 0) 0 0/100% calc(100% - var(--s)/2) no-repeat,radial-gradient(circle at 50% 0,#000 calc(var(--s)/2 - .5px),#0000 calc(var(--s)/2)) 50% 100%/var(--s) calc(var(--s)/2 + .5px) repeat-x;-webkit-mask:var(--m);mask:var(--m)}.cloth .art{position:absolute;inset:0}`;

// Closes the phone menu after a choice, a press elsewhere, focus leaving it, or Escape. Without script it is still a working menu.
export const MENU = `for(const m of document.querySelectorAll('.menu')){const s=m.firstElementChild;m.addEventListener('click',e=>{if(e.target.closest('a'))m.open=false});m.addEventListener('focusout',e=>{if(e.relatedTarget&&!m.contains(e.relatedTarget))m.open=false});addEventListener('keydown',e=>{if(e.key=='Escape'&&m.open){m.open=false;s.focus()}});addEventListener('pointerdown',e=>{if(!m.contains(e.target))m.open=false})}
`;

// Sections that sit on another colour carry their own set of the page's variables, so everything inside just works.
const KEYS = ['bg', 'ink', 'mut', 'soft', 'line', 'field', 'on', 'link', 'block', 'on-block'];
const over = (t) => (t.field === t.ink ? '--over:var(--bg);--over-on:var(--ink)' : '--over:var(--ink);--over-on:var(--bg)');
const ground = (sel, name, t) => `${sel}{${KEYS.map((k) => `--${k}:var(--${name}-${k})`).join(';')};${over(t)};background:var(--bg);color:var(--ink)}\n`;
const vars = (name, t) => Object.fromEntries(KEYS.map((k) => [`${name}-${k}`, t[k]]));

// The features a page shows, and those among them whose own picture this look has a place for.
const told = (c) => things(c.features).filter((f) => f.title || f.text);
export const framed = (l, c, pics) => { const fe = told(c); return (FEATURES[l.features]?.holds?.(fe.map((f) => !!pics?.get(f.image?.src))) || []).map((i) => fe[i]); };

export function site(l0, brand, c, pics) {
  // Where a brand colour is too pale to press or read, buttons take the text colour and the brand keeps its large areas.
  let l = l0.faint ? { ...l0, field: l0.ink, onField: on(l0.ink, l0.bg, l0.bg), link: l0.ink } : l0;
  // A backdrop named for the subject fills the first screen and the close. The hero turns to night, so it reads on every look.
  let sky = null;
  if (BACKDROPS.includes(c.backdrop)) {
    const by = [...l.artC].sort((a, b) => lum(a) - lum(b)), night = mix(by[0], '#03050a', 0.6), pale = mix(by.at(-1), '#ffffff', 0.7);
    sky = { ...l, art: c.backdrop, artC: [night, mix(night, l.artC[1], 0.6), pale, l.artC[3]] };
    l = { ...l, heroBg: night, heroInk: pale };
  }
  const seed = (seedOf(brand.name + (brand.art || '')) % 90) / 9 + 1, h = c.hero || {}, S = [], nav = [], used = [];
  // w is a word of ours as text: in a language we have no words for it carries the marks that tags() turns into lang="en".
  const V = voice('site', WORDS, l, c.words), w = V.s, lab = (k) => esc(V.p(k)), full = /^(?:ja|zh)/.test(l.lang) ? '。' : '.';
  const SHORT = { features: ['details', w('about')], steps: ['how-it-works', w('how')], plans: ['prices', w('prices')], faq: ['questions', w('questions')], visit: ['visit', w('visit')] };
  // A list's own title never takes the id of another part of the page.
  const idOf = (t) => { const id = slug(unmarked(t)); return ['top', 'contact', ...Object.values(SHORT).map((x) => x[0])].includes(id) ? id + '-2' : id; };
  const add = (key, label, html) => { let [id, t] = SHORT[key] || [idOf(label), span(unmarked(label)) < 20 ? label : w('offer')]; while (nav.some((n) => n[0] === id)) id += '-2'; if (span(unmarked(label)) <= (key === 'features' ? 20 : 15)) t = label; S.push(html.replace('<section', `<section id="${id}"`)); nav.push([id, t]); };
  const L = [].concat(c.list && (Array.isArray(c.list) && !(c.list[0] && c.list[0].items) ? { title: w('offer'), items: c.list } : c.list)).filter((x) => x && arr(x).length);
  // Where a button goes when it was given no address. Never to its own section, never to one with nothing to press:
  // a button with nowhere real to go is left out.
  const label = (b) => String((typeof b === 'string' ? b : b && b.label) || ''), url = (b) => { const u = (b && typeof b === 'object' && safeUrl(b.url)) || '', k = u.slice(1); return u[0] !== '#' ? u : k === 'list' && L.length ? '#' + idOf(L[0].title || w('offer')) : SHORT[k] && c[k] ? '#' + SHORT[k][0] : u; }; // #features means that section, whatever its id
  const btn = (b, to = '', cls = '') => { const u = url(b) || to; return label(b) && u ? `<a class="btn${cls && ' ' + cls}" href="${esc(u)}">${esc(label(b))}</a>` : ''; };
  const v = c.visit && typeof c.visit === 'object' ? c.visit : null, cl = c.close || {}, h1cta = h.cta || cl.cta, v0 = v && (v.address || v.phone || v.email || v.text || arr(v.hours).length) ? '#visit' : '';
  const tel = v && v.phone ? 'tel:' + String(v.phone).replace(/[^+\d]/g, '') : '', endTo = url(cl.cta) || url(h1cta) || (v && v.email ? 'mailto:' + v.email : tel) || v0, planTo = v0 || (endTo && label(cl.cta || h1cta) ? '#contact' : '');
  const use = (set, id) => { const v = set[id] || Object.values(set)[0]; if (!used.includes(v)) used.push(v); return v; };
  const photo = (x, more) => { const p = pics?.get(x?.image?.src); return p ? img(p, x.image.alt, `class="art" ${more}`) : ''; };
  const H2 = (t) => `<h2>${esc(t)}</h2>`;
  const flip = L.length ? 'list' : 'plans'; // one inverted section a page: the prices

  const facts = things(c.facts, 'value');
  // Figures shrink together until the widest fits its column; a long one may break between words, never inside one.
  const figs = facts.slice(0, 4).map((f) => ({ ...f, long: String(f.value).length > 6 })), room = 1313 / Math.max(figs.length, 1) - 62, tight = (long, max) => (Math.min(max, ...figs.filter((f) => f.long === long).map((f) => largest(l, long ? String(f.value).split(/\s+/).sort((a, b) => b.length - a.length)[0] : f.value, room, 999, max)[0])) / 14.4).toFixed(2);
  // A figure can also be shown as that many marks, up to 1000: the number made countable.
  let tallied = false;
  const marks = (f) => { const n = f.tally && /^\d{1,4}$/.test(String(f.value).trim()) ? +f.value : 0; if (n < 2 || n > 1000) return ''; tallied = true; return `<dd class="tally${n > 200 ? ' many' : ''}" aria-hidden="true">${'<i></i>'.repeat(n)}</dd>`; };
  if (facts.length) S.push(`<section class="facts band"><dl style="--a:${tight(false, 84 * l.scale)}vw;--b:${tight(true, 48 * l.scale)}vw">${figs.map((f) => `<div><dd${f.long ? ' class="long"' : ''}>${esc(f.value)}</dd><dt>${esc(f.label)}</dt>${marks(f)}</div>`).join('')}</dl></section>`);

  const fe = told(c);
  if (fe.length) { const t = head(c.features, w('get')), F = use(FEATURES, l.features), stop = (x) => (F.stop && !/[\p{P}]$/u.test(x) ? x + full : x); add('features', t, F.html({ l, t: H2(t), items: fe, n: fe.length, own: fe.indexOf(framed(l, c, pics)[0]), pic: (i) => photo(fe[i], 'loading="lazy"') || canvas(l, (seed + [2.4, 3.7, 6.9, 9.1][i]).toFixed(2)), li: fe.map((f) => `<li>${f.title ? `<h3>${esc(stop(String(f.title)))}</h3>` : ''}${para(f.text)}</li>`).join('') })); }
  const st = things(c.steps).filter((s) => s.title || s.text);
  if (st.length) { const t = head(c.steps, w('how')); add('steps', t, `<section class="steps band">${H2(t)}<ol style="--n:${st.length < 6 ? st.length : st.length % 3 ? 4 : 3};--t:${st.length % 3 && st.length % 2 === 0 ? 2 : Math.min(st.length, 3)}">${st.map((s, i) => `<li><b>${i + 1}</b>${s.title ? `<h3>${esc(s.title)}</h3>` : ''}${para(s.text)}</li>`).join('')}</ol></section>`); }

  // Several lists read as one, so they share a layout that suits them all.
  const li = L.map((x) => things(x, 'name').map((i) => ({ ...i, name: i.name || i.title })).filter((i) => i.name || i.text)), kind = li.every((it) => (LISTS[l.list] || {}).ok?.(it) ?? true) ? l.list : 'split';
  const stick = kind === 'stickers' ? `;--stick:${l.artC[3]};--on-stick:${on(l.artC[3], l.ink)}` : '', lists = []; L.forEach((x, n) => {
    const it = li[n]; if (!it.length) return; const t = x.title || w('offer'); use(LISTS, kind);
    add('list', t, `<section class="list l-${kind} flip ${kind === 'sheet' ? 'sheet' : 'band'}"${/stickers|frames/.test(kind) ? ` style="--k:${it.length % 3 && it.length % 2 === 0 ? (it.length % 4 || kind === 'frames' ? 2 : 4) : Math.min(it.length, 3)}${stick}"` : ''}><div class="lt">${H2(t)}${para(x.text)}</div><ul${kind === 'stubs' ? ` style="--n:${it.length};--s:${(Math.min(...it.map((i) => largest(l, whole(i.price, '-'), 1313 / it.length - 60, 190, 190, 0.9)[0])) / 14.4).toFixed(2)}vw"` : ''}>${it.map((i) => `<li><div>${i.name ? `<h3>${esc(phrases(i.name))}</h3>` : ''}${i.text && !same(i.text, i.name) ? para(i.text) : ''}</div>${i.price ? `<b>${esc(whole(i.price))}</b>` : ''}</li>`).join('')}</ul></section>`); lists[n] = nav.at(-1)[0];
  });
  const pl = things(c.plans, 'name');
  if (pl.length) {
    const t = head(c.plans, w('prices')), best = pl.findIndex((p) => p.best), n = Math.min(pl.length, 4);
    const sheet = flip === 'plans' && l.list === 'sheet'; if (sheet) use(LISTS, 'sheet');
    add('plans', t, `<section class="plans ${sheet ? 'sheet' : 'band'}${flip === 'plans' ? ' flip' : ''}">${H2(t)}<div class="pg" style="--c:${pl.length > 4 ? 'repeat(3,minmax(0,1fr))' : Array.from({ length: n }, (_, i) => `minmax(0,${i === best ? 1.15 : 1}fr)`).join(' ')};--ct:${pl.length < 4 ? 'var(--c)' : 'repeat(2,minmax(0,1fr))'}">${pl.map((p, i) => `<article${i === best ? ' class="best"' : ''}><h3>${esc(p.name)}</h3>${p.price || p.per ? `<p class="pr">${esc(p.price)}${p.per ? ` <small>${esc(p.per)}</small>` : ''}</p>` : ''}${para(p.text)}${arr(p.points).length ? `<ul>${arr(p.points).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${btn(p.cta, planTo, i === best ? 'inv' : 'line')}</article>`).join('')}</div></section>`);
  }
  if (c.quote && c.quote.text) S.push(`<section class="quote"><figure class="band"><blockquote>${esc(c.quote.text)}</blockquote>${c.quote.by ? `<figcaption>${esc(c.quote.by)}</figcaption>` : ''}</figure></section>`);
  const fq = things(c.faq, 'q').filter((f) => f.q);
  if (fq.length) { const t = head(c.faq, w('questions')); add('faq', t, use(FAQS, l.faq).html(H2(t), fq)); }
  if (v) {
    const hrs = arr(v.hours).map((x) => (Array.isArray(x) ? x : typeof x === 'string' ? [x] : [x.day || x.days, x.hours || x.time]));
    use(VISITS, l.visit); add('visit', w('visit'), `<section class="visit band"><h2>${esc(v.title || w('visit'))}</h2><div>${para(v.address, 'big')}${para(v.text)}${v.phone ? `<p><a href="${esc(tel)}">${esc(v.phone)}</a></p>` : ''}${v.email ? `<p><a href="mailto:${esc(v.email)}">${esc(v.email)}</a></p>` : ''}</div>${hrs.length ? `<table class="hrs${hrs.every((x) => String(x[1] ?? '').length < 16) ? ' tight' : ''}"><caption class="sr">${esc(w('hours'))}</caption><tbody>${hrs.map((x) => `<tr><th scope="row">${esc(x[0])}</th><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>` : ''}</section>`);
  }

  // Hero buttons: the section whose name shares a word with the label, then the one that takes an order.
  const shown = S.length || cl.title || cl.text; // a page that is only a hero does not close by repeating itself
  const stems = (t) => String(t).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3).map((w) => w.replace(/s$/, '')), jobs = [v0, pl.length && '#prices', ...L.map((_, i) => lists[i] && '#' + lists[i]), planTo === '#contact' && planTo, shown && endTo && label(cl.cta || h1cta) && '#contact', ...nav.map((n) => '#' + n[0])].filter(Boolean);
  const goes = (b, not) => { const w = stems(label(b)), hit = nav.find(([id, t]) => stems(`${id} ${t}`).some((x) => w.includes(x)) && '#' + id !== not); return url(b) || (hit ? '#' + hit[0] : jobs.find((x) => x !== not)) || ''; };
  const cta = h1cta, to = goes(cta), to2 = goes(h.cta2, to), P = c.product, rows = things(P && (P.rows || P), 'name').slice(0, 6), at = l.at || {};
  const panel = rows.length ? `<figure class="panel"><figcaption><strong>${esc(P.title || brand.name)}</strong>${P.note ? `<span>${esc(P.note)}</span>` : ''}</figcaption><ul>${rows.map((r) => `<li><div><b>${esc(r.name)}</b>${r.text ? `<span>${esc(r.text)}</span>` : ''}</div>${r.status ? `<i>${esc(r.status)}</i>` : ''}${r.value ? `<em>${esc(r.value)}</em>` : ''}</li>`).join('')}</ul></figure>` : '';
  const links = (n) => nav.slice(0, n).map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('');
  const mark = logo(brand, pics, 1.7), shot = photo(h, 'fetchpriority="high"');
  const header = `<header class="nav"><a class="logo" href="#top">${mark?.html || esc(brand.name)}</a><nav aria-label="${lab('main')}">${links(4)}</nav>${btn(cta, to, 'small')}${nav.length ? `<details class="menu"><summary>${esc(w('menu'))}</summary><nav aria-label="${lab('menu')}">${links()}${btn(cta, to)}</nav></details>` : ''}</header>`;
  const bare = !S.length; // straight after the hero, a second picture would collide with the first
  // Behind a backdrop the words sit at the foot of a full screen, and the close is the same sky.
  const second = HEROES[l.hero2], H = use(HEROES, sky ? 'curtain' : second && (seedOf(brand.name) + (+brand.art || 1)) % 2 && !(rows.length && second.solo) && !(shot && second.across) ? l.hero2 : l.hero), endName = sky ? 'veil' : ENDS[l.end] ? l.end : Object.keys(ENDS)[0], E = sky ? { ...use(ENDS, 'veil'), ground: () => [sky.artC[0], sky.artC[2]] } : use(ENDS, l.end), title = h.title || brand.name, last = cl.title || brand.name, acts = btn(cta, to) + btn(h.cta2, to2, 'line');
  const two = H === second, spot = (two && at.second) || at.hero || '0 0 1';
  const arts = runtime(sky ? [l.art, sky.art] : [l.art]);
  const S3 = shot ? { html: shot, js: arts, css: H.photo ? `.hero{--veil:color-mix(in srgb,var(--hero) ${Math.round(veil(l.heroBg, l.heroInk) * 100)}%,transparent)}.hero .nav{background:linear-gradient(var(--veil) calc(100% - 22px),transparent)}${H.photo}` : '' } : sky ? { html: canvas(sky, seed.toFixed(2)), js: arts, css: '' } : scene(l, seed.toFixed(2), canvas(l, seed.toFixed(2)));
  const top = H.html({ nav: header, art: S3.html, panel, h1: `<h1${fit(l, title, H.box, undefined, H.lh)}>${esc(title)}</h1>`, sub: `<div class="sub">${para(h.text)}${acts ? `<div class="acts">${acts}</div>` : ''}</div>` });
  const end = shown && `<section class="end e-${endName}${bare ? ' bare' : ''}" id="contact">${E.html({ art: bare ? '' : canvas(sky || l, (seed + 7.3).toFixed(2)), h2: `<h2${fit(l, phrases(last, true), E.box, undefined, E.lh)}>${esc(phrases(last, true))}</h2>`, text: para(cl.text), btn: btn(cl.cta || cta, endTo || goes(cl.cta || cta)) })}</section>`;
  const M = motion(l, seed, { kind: 'site', label: w('sound') }), Z = use(FOOTS, l.foot), home = (x = '') => `<a class="logo" href="#top"${x}>${esc(brand.name)}</a>`, contact = v && [para(v.address), v.phone && `<a href="${esc(tel)}">${esc(v.phone)}</a>`, v.email && `<a href="mailto:${esc(v.email)}">${esc(v.email)}</a>`].filter(Boolean).join('');
  const foot = `<footer class="band">${Z.html({ logo: home(), links: nav.length ? `<nav aria-label="${lab('footer')}">${links()}</nav>` : '', note: para(c.footer), contact: contact ? `<address>${contact}</address>` : '', giant: Z.box ? home(fit(l, brand.name, Z.box, [350, 200, 150], Z.lh)) : '', sound: M.html })}${l.foot === 'panel' ? '' : M.html}</footer>`;

  const ds = l.scale, px = (n) => Math.round(n), radius = l.radius > 10 ? 99 : l.radius, T = l.title || 66, gap = l.pace || 1;
  const paper = l.dark ? mix(l.soft, l.ink, 0.04) : '#ffffff', paperInk = l.dark ? l.ink : '#101114', flipped = turn(l), closing = E.ground && turn(l, ...E.ground(l));
  const N = NAVS[l.nav] || NAVS.bar, set = (t, pad) => (t ? [...String(t)].reduce((n, x) => n + (WIDE.test(x) ? 16 : 9), pad) : 0);
  const need = N.room((mark?.width ?? wide(l, brand.name)) * 25 * ds ** 0.5, nav.slice(0, 4).reduce((n, x) => n + set(unmarked(x[1]), 28), -28), btn(cta, to) ? set(label(cta), 40) : 0), fold = !nav.length ? 860 : need > 1320 ? 9999 : Math.max(860, Math.ceil(need / 0.912));
  const moves = used.map((v) => v.move).filter(Boolean).join('\n');
  const css = `
body{--g:max(20px,4.4vw,(100% - 1320px)/2);--sp:clamp(${px(56 * gap ** 0.5)}px,${(6.6 * gap).toFixed(2)}vw,${px(104 * gap)}px);--in:clamp(10px,1.1vw,18px);--pi:max(20px,var(--g) - var(--in));--br:clamp(20px,2.4vw,36px);${over({ field: l.field, ink: contrast(l.field, l.ink) < 1.8 ? l.field : l.ink })}}
.band{padding-inline:var(--g)}
section{padding-block:var(--sp)}
section h2{font-size:clamp(${px(34 + (T - 46) * 0.16)}px,${(T / 13.6).toFixed(2)}vw,${T}px)}
h1,.end h2{font-size:var(--s)}
.nav{position:relative;z-index:3;display:flex;align-items:center;gap:28px;padding:22px var(--g)}
.logo{font-family:var(--display);font-weight:var(--dw);letter-spacing:var(--dt);font-size:${px(25 * ds ** 0.5)}px;line-height:1.05;text-decoration:none;margin-inline-end:auto}
.nav nav{display:flex;gap:28px}.nav nav a,footer :is(nav,address) a{padding:8px 0;font-size:16px;white-space:nowrap}
.nav>nav a,footer nav a,footer address a,.visit a{text-decoration:underline;text-decoration-color:transparent;text-decoration-thickness:2px;text-underline-offset:9px;transition:text-decoration-color .18s ease-out,text-underline-offset .18s ease-out}.visit a{text-decoration-color:currentColor;text-underline-offset:5px}.nav>nav a:hover,footer :is(nav,address) a:hover{text-decoration-color:currentColor;text-underline-offset:5px}.visit a:hover{text-underline-offset:9px}
.btn{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:8px 26px;border-radius:${radius}px;background:var(--field);color:var(--on);text-decoration:none;font-weight:600;line-height:1.2;text-align:center;border:1.5px solid transparent;transition:transform .16s ease-out,color .22s ease-out,border-color .22s ease-out}
.btn::before{content:"";position:absolute;inset:-2px;z-index:-1;background:var(--over);transform:translateY(102%);transition:transform .3s cubic-bezier(.2,.7,.2,1)}@media(hover:hover){.btn:hover{color:var(--over-on);border-color:currentColor}.btn:hover::before{transform:none}}.btn:active{transform:scale(.97)}
.btn.line{background:none;color:inherit;border-color:currentColor}.btn.inv{background:var(--on-block);color:var(--block);--over:var(--block);--over-on:var(--on-block)}.btn.small{min-height:44px;padding-inline:18px;font-size:16px}@media(hover:hover){.btn.line:hover{color:var(--over-on)}}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px;box-shadow:0 0 0 3px var(--bg)}
.menu{display:none}
.hero{position:relative;z-index:1;color:var(--hero-ink);background:var(--hero)}.hero:has(.menu[open]){z-index:9}
.sub p{font-size:clamp(18px,1.5vw,21px);line-height:1.5;max-width:32em}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.panel{background:${paper};color:${paperInk};border-radius:${l.radius}px;box-shadow:0 0 0 1px color-mix(in srgb,${paperInk} 10%,transparent),0 18px 40px -24px rgb(0 0 0 / .45);overflow:hidden;font-size:16px;line-height:1.35;text-align:start}
.panel figcaption{display:flex;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid color-mix(in srgb,${paperInk} 14%,transparent)}.panel span{color:${l.dark ? l.mut : '#5b5d66'}}
.panel li{display:flex;align-items:center;gap:16px;padding:13px 22px}.panel li+li{border-top:1px solid color-mix(in srgb,${paperInk} 9%,transparent)}.panel li div{flex:1}.panel b{display:block;font-weight:600}.panel i,.panel em{font-style:normal;white-space:nowrap}.panel em{font-weight:600;min-width:4.5em;text-align:end;font-variant-numeric:tabular-nums}
.facts dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:36px 4vw}.facts div{display:flex;flex-direction:column}.facts dd{font:var(--dw) clamp(${px(38 * ds ** 0.5)}px,var(--a),${px(84 * ds)}px)/1 var(--display);letter-spacing:var(--dt);white-space:nowrap;font-variant-numeric:lining-nums}.facts .long{font-size:clamp(${px(26 * ds ** 0.5)}px,var(--b),${px(48 * ds)}px);line-height:1.08;padding-top:.3em;white-space:normal}.facts dt{color:var(--mut);margin-top:10px;max-width:22em}.facts+section{padding-top:0}
li h3{font-size:clamp(${px(23 * ds ** 0.6)}px,${(2 * ds).toFixed(2)}vw,${px(29 * ds ** 0.8)}px);line-height:1.12}li p{color:var(--mut);font-size:18px}
.steps{background:var(--soft)}.steps ol{margin-top:clamp(36px,4.6vw,64px);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:36px 3.4vw}.steps b{display:block;font:var(--dw) clamp(60px,7.4vw,116px)/.86 var(--display);letter-spacing:var(--dt);color:var(--link);margin-bottom:26px}.steps p{margin-top:10px}
.lt p{margin-top:18px;color:var(--mut);max-width:28em}.list li{display:flex;justify-content:space-between;gap:24px;align-items:baseline;padding:20px 0;border-bottom:1px solid var(--line)}.list li:first-child{padding-top:0}.list li:last-child{border-bottom:0;padding-bottom:0}.list li p{margin-top:4px}.list li b{flex:none;font:var(--dw) clamp(22px,2.1vw,31px)/1.1 var(--display);font-variant-numeric:lining-nums}.flip+.flip:not(.l-sheet){padding-top:0}
.pg{margin-top:clamp(36px,4.6vw,64px);display:grid;grid-template-columns:var(--c)}.pg article{display:flex;flex-direction:column;gap:14px;padding:26px clamp(18px,2.2vw,34px) 34px;border-top:1.5px solid var(--ink);border-inline-start:1px solid var(--line)}.pg article:first-child,.pg .best,.pg .best+article{border-inline-start:0}.pg article:first-child:not(.best){padding-inline-start:0}.pg article:last-child:not(.best){padding-inline-end:0}.pg h3{font-size:clamp(22px,2vw,28px)}.pr{font:var(--dw) clamp(44px,4.6vw,66px)/1 var(--display);letter-spacing:var(--dt)}.pr small{display:inline-block;font:400 16px var(--body);letter-spacing:0}.pg ul{display:grid;gap:9px;padding:14px 0 10px}.pg ul li{padding-inline-start:26px;position:relative}.pg ul li::before{content:"";position:absolute;inset-inline-start:2px;top:.42em;width:12px;height:6px;border:solid currentColor;border-width:0 0 2px 2px;transform:rotate(-45deg)}.pg .btn{margin-top:auto}
.best{background:var(--block);color:var(--on-block);border-color:var(--block)!important;border-radius:var(--r)}@media(min-width:641px){.pg .best{margin-block:-26px -18px;padding-block:52px 52px}.best .pr{font-size:clamp(48px,7vw,104px)}}
.quote{background:var(--block);color:var(--on-block)}blockquote{margin:0;font:var(--dw) clamp(30px,${(4.4 * ds ** 0.7).toFixed(2)}vw,${px(64 * ds ** 0.7)}px)/1.1 var(--display);letter-spacing:var(--dt);max-width:20em;text-wrap:balance}figcaption{font-size:17px}.quote figcaption{margin-top:28px}
.visit{display:grid;gap:36px 5vw}.visit div{display:grid;gap:10px;align-content:start}.visit a{display:inline-block;padding:6px 0}.big{font:var(--dw) clamp(26px,${(2.7 * ds ** 0.6).toFixed(2)}vw,${px(40 * ds ** 0.6)}px)/1.12 var(--display);letter-spacing:var(--dt);text-wrap:balance}.visit table{border-collapse:collapse;align-self:start;width:100%}.visit th,.visit td{text-align:start;font-weight:400;padding:9px 0;border-bottom:1px solid var(--line);vertical-align:top}.tight td{white-space:nowrap;padding-inline-start:14px}.visit tr:first-child>*{padding-top:4px}.visit td{text-align:end;font-variant-numeric:tabular-nums}
.end{position:relative;isolation:isolate;overflow:hidden}.end h2{line-height:var(--dl);padding-bottom:.12em}.end p{font-size:19px;max-width:32em;margin-top:22px}.end .btn{margin-top:32px}.end.bare{padding-top:var(--sp)}.bare .pic{min-height:0}.bare .pic:not(:has(.notch)){display:none}
footer p{color:var(--mut);font-size:15px}footer address{font-style:normal;display:grid;gap:4px;align-content:start;justify-items:start;font-size:16px}
${ground('.flip,.menu nav', 'flip', flipped)}${contrast(l.block, flipped.bg) < 1.6 ? '.flip+.quote{background:var(--bg);color:var(--ink)}' : ''}${closing ? ground('.end', 'end', closing) : ''}${/dish/.test(l.hero + l.end) ? DISC : ''}${/inset/.test(l.hero + l.end) ? NOTCH : ''}${/awning|stall/.test(l.hero + l.end) ? CLOTH : ''}${l.list === 'sheet' ? '.steps{margin-inline:var(--in);padding-inline:var(--pi);border-radius:var(--br)}.steps+.sheet{margin-top:var(--in)}' : ''}${l.visit === 'tiles' && l.list !== 'sheet' ? 'section.visit{padding-inline:var(--g)}section.visit h2{padding-inline:0}section.visit>div,section.visit>table{padding-inline:clamp(24px,2.8vw,44px)}' : ''}${N.css.replace('FOLD', fold + 1)}
${used.map((v) => v.css).filter(Boolean).join('\n')}
${sky ? '.hero{--ink:var(--hero-ink);--bg:var(--hero);--field:var(--hero-ink);--on:var(--hero);--over:var(--hero);--over-on:var(--hero-ink)}\n' : ''}${tallied ? '.facts dd.tally{display:flex;flex-wrap:wrap;gap:6px 5px;margin-top:18px;max-width:340px;font:16px/1 var(--body);white-space:normal}.tally i{width:2px;height:20px;background:var(--field);transform:skewX(-12deg)}.facts dd.tally.many{gap:4px 3px}.many i{height:9px;width:1px}\n' : ''}@media(max-width:${fold}px){.nav{gap:14px}.nav>nav,.nav>.btn{display:none}
.menu{display:block;flex:none}.menu:not([open]) nav{display:none}.menu summary{cursor:pointer;display:flex;align-items:center;gap:12px;min-height:44px;font-weight:600}.menu summary::after{content:"";flex:none;width:22px;height:9px;border:solid currentColor;border-width:2px 0;transition:height .18s ease-out}.menu[open] summary::after{height:2px;border-width:2px 0 0}
.menu nav{position:absolute;inset-inline:0;top:100%;display:grid;gap:0;padding:10px var(--g) 28px}.menu nav a:not(.btn){padding:15px 0;border-bottom:1px solid var(--line);font:var(--dw) ${px(27 * ds ** 0.5)}px/1.15 var(--display);letter-spacing:var(--dt);text-decoration:none;white-space:normal}.menu nav .btn{margin-top:22px}${N.small}}
@media(max-width:860px){h1,.end h2{font-size:var(--p)}li p{font-size:17px}
.steps ol{grid-template-columns:repeat(var(--t),minmax(0,1fr))}.pg{grid-template-columns:var(--ct)}.facts dl{--a:7vw!important;--b:5vw!important}.facts dl:has(>:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr))}
${used.map((v) => v.small).filter(Boolean).join('\n')}}
@media(min-width:641px) and (max-width:860px){.facts dl:has(>:nth-child(3):last-child){grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:640px){.steps ol,.pg{grid-template-columns:minmax(0,1fr)}.steps li{display:grid;grid-template-columns:64px 1fr;column-gap:12px}.steps b{grid-row:span 2;margin:0}.pg{gap:0}.pg article,.pg article:not(.best){border-inline-start:0;padding-inline:0;padding-bottom:40px}.pg .best{padding-inline:20px;margin-bottom:40px}.pg article:last-child{margin-bottom:0;padding-bottom:0}.pg .best:last-child{padding-bottom:34px}
${used.map((v) => v.phone).filter(Boolean).join('\n')}}
@media(max-width:480px){.facts dl:has(>:nth-child(4)){grid-template-columns:minmax(0,1fr)}.facts dl{--a:${px(50 * ds ** 0.5)}px!important;--b:${px(30 * ds ** 0.5)}px!important}body{font-size:16px}.panel figcaption{padding-inline:16px}.panel li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;padding-inline:16px}.panel li div{display:contents}.panel li b{grid-area:1/1}.panel li span{grid-area:2/1}.panel li em{grid-area:1/2;min-width:0}.panel li i{grid-area:2/2;text-align:end;font-size:15px}.panel li:not(:has(em)) i{grid-row:1}.acts .btn{flex:1 1 auto;padding-inline:18px}}
${moves ? `@media(prefers-reduced-motion:no-preference){${moves}}
` : ''}summary{list-style:none}summary::-webkit-details-marker{display:none}
.art{--at:${spot}}.end .art{--at:${at.end || '0 0 1'}}@media(max-width:860px){.hero .art{--at:${at.tall || spot}}.end .art{--at:${at.endTall || at.end || '0 0 1'}}}
${M.css}
${S3.css}
@media screen{footer .gm-s{display:flex;justify-self:${/centre|mast/.test(l.foot) ? 'center' : 'start'}}}`;
  return shell(l, { title: brand.name + (h.title && h.title !== brand.name ? ': ' + h.title : ''), description: h.text, css, body: tags(`<div id="top"></div>\n${top}\n<main>\n${S.join('\n')}\n${end || ''}\n</main>\n${foot}`), script: (nav.length ? MENU : '') + S3.js + '\n' + M.js, colors: { panel: paper, 'panel-ink': paperInk, block: l.block, 'on-block': l.onBlock, ...vars('flip', flipped), ...(closing ? vars('end', closing) : {}) } });
}
