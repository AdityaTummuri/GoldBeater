// Motion and sound, one character per look. Every function returns { html, css, js } to add to a finished page.
//
// Two rules keep the words safe. Words only ever shift, tilt or brighten: nothing here makes them transparent or
// cuts them off, so a page whose script fails, stalls or is printed still reads. And only pictures, pages and
// chart marks are uncovered. Everything that moves sits inside a screen-only, motion-allowed media query.
import { esc, json } from './page.mjs';
import { hex, mix } from './color.mjs';

// k is how far a page has been uncovered. page runs k from its first value to its second; over covers the arriving
// page and under the leaving one, with whatever shows between them painted by back.
// set is the look's one gesture, used by its headline, sections and menus: u is how far, --s flips every second item.
const LOOK = {
  // Glaze poured from the top edge, with a cobalt rim ahead of it. Plates are set down from above.
  porcelain: {
    ms: 560, ease: 'cubic-bezier(.3,.7,.2,1)', page: ['-3%', '150%'], back: 'var(--field)',
    over: 'radial-gradient(100% 78% at 50% 0,#000 var(--k),#0000 calc(var(--k) + .2%))', under: 'radial-gradient(100% 78% at 50% 0,#0000 calc(var(--k) + 1.4%),#000 calc(var(--k) + 1.6%))',
    set: 'transform:translateY(calc(var(--u)*-1))', u: ['.14em', '30px'], head: 900, btn: 'transform:translateY(-102%)', press: 'scale(.98)',
  },
  // The house curtain, drawn up from the middle. House lights rise on the words.
  oxblood: {
    ms: 620, ease: 'cubic-bezier(.45,.05,.2,1)', page: ['0%', '82%'], back: (c) => `repeating-linear-gradient(90deg,${mix(c[1], c[0], 0.25)} 0,${mix(c[1], c[0], 0.86)} 1.7vw,${mix(c[1], c[0], 0.5)} 2.6vw,${mix(c[1], c[0], 0.25)} 3.4vw)`,
    over: 'radial-gradient(var(--k) 130% at 50% 100%,#000 96%,#0000)', under: 'radial-gradient(calc(var(--k)*1.4) 146% at 50% 100%,#0000 99%,#000)',
    set: 'transform:scale(1.035);filter:brightness(.62)', u: ['0', '0'], head: 850, btn: 'transform:scaleX(0)', press: 'scale(.97)', origin: '0 100%',
    more: '.l-menu li::after{transform-origin:0 50%;animation:gm-bar linear both;animation-timeline:view();animation-range:entry 0% entry calc(100% + 90px)}[dir=rtl] .l-menu li::after{transform-origin:100% 50%}',
  },
  // Seen through ribbed glass going past. Everything arrives from the side, fast, and stops dead.
  signal: {
    ms: 380, ease: 'cubic-bezier(.15,.85,.2,1)', page: ['0vw', '6.26vw'], back: 'var(--ink)',
    over: 'repeating-linear-gradient(90deg,#000 0 var(--k),#0000 var(--k) 6.25vw)', from: 'transform:translateX(7vw)', old: 'to{transform:translateX(-9vw)}',
    set: 'transform:translateX(calc(var(--u)*-1)) skewX(-7deg)', u: ['.2em', '7vw'], head: 420, btn: 'transform:translateX(-112%) skewX(-14deg)', press: 'skewX(-4deg)',
  },
  // Contour rings running out from one spot. Things drift in from alternate sides, like boats to a mooring.
  lagoon: {
    ms: 620, ease: 'cubic-bezier(.4,.2,.3,1)', page: ['-14vmax', '142vmax'], back: 'var(--field)',
    over: 'radial-gradient(circle at var(--x) 100%,#000 var(--k),#0000 calc(var(--k) + .2vmax) calc(var(--k) + 2.4vmax),#000 calc(var(--k) + 2.5vmax) calc(var(--k) + 4vmax),#0000 calc(var(--k) + 4.1vmax) calc(var(--k) + 8vmax),#000 calc(var(--k) + 8.1vmax) calc(var(--k) + 8.9vmax),#0000 calc(var(--k) + 9vmax) calc(var(--k) + 13.4vmax),#000 calc(var(--k) + 13.5vmax) calc(var(--k) + 13.8vmax),#0000 calc(var(--k) + 13.9vmax))',
    under: 'radial-gradient(circle at var(--x) 100%,#000 calc(var(--k) + .2vmax),#0000 calc(var(--k) + .3vmax) calc(var(--k) + .8vmax),#000 calc(var(--k) + .9vmax) calc(var(--k) + 8.9vmax),#0000 calc(var(--k) + 9vmax) calc(var(--k) + 9.3vmax),#000 calc(var(--k) + 9.4vmax))',
    set: 'transform:translate(calc(var(--u)*var(--s,1)*-1),calc(var(--u)*.7)) rotate(calc(var(--s,1)*-.7deg))', u: ['.18em', '34px'], head: 900, btn: 'transform:none;clip-path:circle(0 at 50% 100%)', press: 'scale(.97)',
  },
  // A roller shutter: the old page goes up in slats. Parts swing flat on a hinge and lock.
  alloy: {
    ms: 460, ease: 'cubic-bezier(.6,.05,.15,1)', page: ['0vh', '1.1vh'], lift: 'repeating-linear-gradient(0deg,#000 0 calc(5.5vh - var(--k)),#0000 calc(5.5vh - var(--k)) 5.5vh)', old: 'to{transform:translateY(-101%)}',
    from: 'transform:translateY(3%);filter:brightness(.8)',
    set: 'transform:perspective(700px) rotateX(-32deg)', u: ['0', '0'], head: 480, btn: 'transform:translateY(102%)', press: 'translateY(2px)', origin: '50% 0', art: 'transform:scale(1.16)',
  },
  // A sheet fed into the press, its red edge first. Type advances in clicks.
  press: {
    ms: 440, ease: 'cubic-bezier(.2,.8,.2,1)', from: 'transform:translateY(100%) rotate(.8deg)', edge: 'outline:14px solid var(--field);outline-offset:-1px', old: 'to{transform:translateY(-7%);filter:brightness(.72)}', page: ['0px', '15px'],
    set: 'transform:translateY(var(--u))', u: ['.3em', '44px'], head: 320, step: 'steps(5)', btn: 'transform:translateX(-101%);transition-timing-function:steps(5)', press: 'translate(3px,3px)',
    screen: 'radial-gradient(circle,#000 var(--k),#0000 calc(var(--k) + 1px)) 0 0/20px 20px',
  },
  // A striped awning let down over the page. Everything hangs from one corner and swings to rest.
  orchard: {
    ms: 600, ease: 'cubic-bezier(.3,.6,.25,1)', page: ['-14vw', '100vh'], back: 'repeating-linear-gradient(90deg,var(--field) 0 5vw,var(--bg) 5vw 10vw)',
    over: 'linear-gradient(#000 0 0) 0 0/100% max(0px,var(--k)) no-repeat', under: 'linear-gradient(#000 0 0) 0 calc(var(--k) + 13.9vw)/100% 100vh no-repeat,radial-gradient(2.5vw 3.4vw at 50% 0,#0000 98%,#000) 0 calc(var(--k) + 10.5vw)/5vw 3.5vw repeat-x',
    set: 'transform:rotate(calc(var(--s,1)*-2.6deg))} 62%{transform:rotate(calc(var(--s,1)*.7deg))', u: ['0', '0'], head: 850, btn: 'transform:translateY(-104%) rotate(-3deg)', press: 'rotate(-1.4deg) scale(.98)', origin: '0 0',
  },
  // The picture light comes on. Pile is brushed sideways, dark and then light.
  velvet: {
    ms: 680, ease: 'cubic-bezier(.4,.1,.3,1)', page: ['-52vmax', '112vmax'], back: 'var(--hero)',
    over: 'radial-gradient(130% 100% at 50% -6%,#000 var(--k),#0000 calc(var(--k) + 50vmax))', old: '45%,to{filter:brightness(0)}',
    set: 'transform:translateX(var(--u));filter:brightness(.6)', u: ['.16em', '26px'], head: 950, btn: 'transform:none;clip-path:circle(0 at 50% 0)', press: 'scale(.98)',
  },
};

const KINDS = ['site', 'app', 'dashboard', 'doc', 'game'];
const own = (o, k, d) => (Object.hasOwn(o, k) ? o[k] : o[d]);
const number = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
// What moves in each kind of page. brand must name one element only, or the browser gives up on the transition.
const PART = {
  site: { brand: '.nav .logo', head: '.hero h1', art: '.hero .art', rest: 'main section:not(.end)>h2,main section:not(.end)>:is(ul,ol,dl,div,figure)>*' },
  app: { brand: 'header strong' },
  dashboard: { brand: '.bn strong', head: 'header h1', art: '.ha .art' },
  doc: { brand: '.cv .bn', head: '.ti h1', art: '.ca .art', bars: '.bars i' },
  game: { brand: '#nm', head: '#start h1', art: '#art .art' },
};

// Movement: between the pages of one folder, as a page opens, as it is read, and when a control changes.
export function transitions(look, seed = 1, { kind } = {}) {
  const l = own(LOOK, look?.id, 'alloy'), id = KINDS.includes(kind) ? kind : 'site', P = PART[id], n = number(seed, 0, 1e6, 1), e = l.ease, set = l.step || e, rtl = '[dir=rtl] ';
  const mask = (v) => `mask:${v}`, shade = Array.isArray(look?.artC) ? look.artC.map(hex) : [], back = typeof l.back === 'function' ? (shade[0] && shade[1] ? l.back(shade) : 'var(--hero)') : l.back || 'var(--bg)', at = l.origin ? `transform-origin:${l.origin};` : '', art = l.art ? `@keyframes gm-art{from{${l.art}}}` : '@keyframes gm-off{to{mask:none}}';
  const css = `
@view-transition{navigation:auto}
::view-transition{pointer-events:none}::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation-duration:.18s}
@media screen and (prefers-reduced-motion:no-preference){
@property --k{syntax:"<length-percentage>";inherits:false;initial-value:99999px}
:root{--x:${Math.round(12 + (n * 37) % 76)}%;interpolate-size:allow-keywords}
${P.brand}{view-transition-name:gm-brand;justify-self:center}
::view-transition{background:${back}}::view-transition-group(gm-brand){animation-duration:${l.ms}ms;animation-timing-function:${e}}
::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal;animation:gm-new ${l.ms}ms ${e} both}
::view-transition-old(root){animation-name:gm-old${l.under || l.lift ? ',gm-k' : ''};animation-duration:${l.ms}ms${l.lift ? ';z-index:1' : ''}${l.under || l.lift ? ';' + mask(l.under || l.lift) : ''}}
::view-transition-new(root){animation-name:gm-new${l.over ? ',gm-k' : ''}${l.over ? ';' + mask(l.over) : ''}${l.edge ? ';' + l.edge : ''}}
@keyframes gm-k{from{--k:${l.page[0]}}to{--k:${l.page[1]}}}@keyframes gm-new{from{${l.from || 'opacity:1'}}}@keyframes gm-old{${l.old || 'to{opacity:1}'}}
@keyframes gm-set{from{${l.set}}}@keyframes gm-bar{from{transform:scaleX(0)}}${art}
${P.head ? `${P.head}{--u:${l.u[0]};${at}animation:gm-set ${l.head}ms ${set} backwards}` : ''}
${P.art ? `${P.art}{${l.art ? `animation:gm-art 850ms ${e} backwards` : `${mask(l.over || l.screen)};animation:gm-k 850ms ${e} backwards,gm-off 1ms 850ms forwards`}}` : ''}
${id === 'site' ? sections(l, P, at, set) : ''}${id === 'dashboard' ? `#chart{animation:gm-line 900ms ${e} backwards}@keyframes gm-line{from{clip-path:inset(-9% 100% -9% -9%)}to{clip-path:inset(-9%)}}.b i{transform-origin:0 50%;animation:gm-bar 700ms ${e} backwards}${rtl}.b i{transform-origin:100% 50%}` : ''}${id === 'doc' ? `.bars i{transform-origin:0 50%}${rtl}.bars i{transform-origin:100% 50%}[data-gm]{animation:gm-bar 700ms ${e} backwards paused}[data-gm=go]{animation-play-state:running}` : ''}
${id === 'game' ? '' : `details:not(.menu):has(>summary:is(:hover,:focus))::details-content{overflow:clip;transition:height ${Math.min(320, l.ms)}ms ${set},content-visibility ${Math.min(320, l.ms)}ms allow-discrete}details:not(.menu)::details-content{height:0}details:not(.menu)[open]::details-content{height:auto}
.menu[open] nav a,#toast:not([hidden]){--u:12px;${at}animation:gm-set 240ms ${set} backwards}.btn:active{transform:${l.press}}`}
}`;
  const watch = id === 'site' ? P.rest : P.bars;
  return { html: '', css: css.replace(/\n+/g, '\n'), js: watch ? `{const o=!matchMedia('(prefers-reduced-motion:reduce)').matches&&window.IntersectionObserver&&${id === 'site' ? `!CSS.supports('animation-timeline:view()')&&` : ''}new IntersectionObserver(r=>r.forEach(x=>{const d=x.target.dataset;if(!x.isIntersecting&&x.boundingClientRect.top>0)d.gm='';else{if(d.gm=='')d.gm='go';o.unobserve(x.target)}}));if(o)document.querySelectorAll(${json(watch)}).forEach(e=>o.observe(e))}\n` : '' };
}

// Sections follow the scroll itself where the browser can do that; elsewhere they play once as they come into view.
// Every range ends soon after an item has fully entered, so the last one on a page always finishes.
function sections(l, P, at, set) {
  const each = `${P.rest}{--u:${l.u[1]};--e:30px;${at}}:is(ul,ol,dl,.pg)>:nth-child(2n){--s:-1;--e:60px}:is(ul,ol,dl,.pg)>:nth-child(3n){--e:90px}`;
  return `${each}
.end{view-timeline:--gm}.btn::before{${l.btn}}${/clip-path/.test(l.btn) ? `.btn::before{transition:clip-path .34s ${l.ease}}@media(hover:hover){.btn:hover::before{clip-path:circle(120% at 50% 50%)}}` : ''}
@supports(animation-timeline:view()){${P.rest}{animation:gm-set ${set} both;animation-timeline:view();animation-range:entry 0% entry calc(100% + var(--e))}
.trail li{animation:none!important}.trail li>*{--u:34px;animation:gm-set ${set} both;animation-timeline:view();animation-range:entry 0% entry calc(100% + 90px)}.end .art{${l.art ? '' : `mask:${l.over || l.screen};`}animation:${l.art ? 'gm-art' : 'gm-k'} ${l.ease} both;animation-timeline:--gm;animation-range:entry 0% entry 100%}${l.more || ''}}
@supports not (animation-timeline:view()){[data-gm]{animation:gm-set ${l.head}ms ${set} backwards paused}[data-gm=go]{animation-play-state:running}}`;
}

// ---- Sound. A voice is a:[attack, hold, fade] in seconds, p: partials [ratio, level, fade], n: noise [filter, Hz, Q, level],
// up: pitch slide, run: [strikes, gap]. A bed layer adds gap and spread in seconds, v: level, k: semitones to choose from,
// odds: how often it speaks. Nothing repeats on a fixed loop: each layer picks its own next moment and place in the noise.
const VOICE = {
  porcelain: { hz: 830, keys: [0, 2, 4, 7, 9], tap: { a: [0.003, 0, 0.3], p: [[1, 1, 1], [2.71, 0.4, 0.5], [5.15, 0.14, 0.25]], n: ['bandpass', 3600, 1, 0.5, 0.02] },
    bed: [{ gap: 4.6, v: 0.015, k: [-24, -17, -12, -20], a: [2.6, 1.4, 4], p: [[1, 1, 1], [1.004, 0.8, 1], [2.01, 0.12, 0.7]] }, { gap: 11, v: 0.012, k: [12, 7, 16, 19], a: [0.004, 0, 1.6], p: [[1, 1, 1], [2.71, 0.25, 0.5]] }] },
  oxblood: { hz: 196, keys: [0, 3, 5, 7, 10], tap: { a: [0.005, 0, 0.26], p: [[1, 1, 1], [2, 0.35, 0.6], [3.01, 0.1, 0.4]], n: ['lowpass', 420, 0.5, 0.5, 0.05] },
    bed: [{ gap: 2.9, v: 0.16, k: [0], a: [2.4, 1, 3.6], n: ['lowpass', 210, 0.4, 1] }, { gap: 13, v: 0.035, k: [12, 19, 15, 10], a: [0.012, 0, 3.4], p: [[0.5, 0.5, 1.2], [1, 1, 1], [1.19, 0.4, 0.7], [1.5, 0.25, 0.6], [2, 0.25, 0.5], [2.74, 0.08, 0.3]] }] },
  signal: { hz: 330, keys: [0, 5, 7, 12], tap: { a: [0.002, 0, 0.05], p: [[1, 0.7, 1], [2.4, 0.25, 0.6]], n: ['bandpass', 2300, 3, 0.9, 0.022], run: [4, 0.026] },
    bed: [{ gap: 2.6, v: 0.13, k: [0, -3, 2], a: [2.2, 0.8, 3.4], n: ['lowpass', 300, 0.4, 1] }, { gap: 9, v: 0.06, k: [0, 4, -5], a: [2.4, 0.2, 3], n: ['bandpass', 620, 0.8, 1] }] },
  lagoon: { hz: 480, keys: [0, 2, 5, 7, 9], tap: { a: [0.004, 0, 0.2], p: [[1, 1, 1], [2, 0.12, 0.5]], up: 1.5 },
    bed: [{ gap: 2.7, v: 0.075, k: [0, 3, -4, -7], a: [2.3, 0.4, 3.6], n: ['bandpass', 430, 0.5, 1] }, { gap: 4.3, v: 0.014, k: [0, 4, -3], a: [1.2, 0.1, 1.8], n: ['bandpass', 1500, 0.7, 1] }, { gap: 9.5, v: 0.03, k: [-12, -7, -5, -10], a: [0.02, 0, 2.6], p: [[1, 1, 1], [2.4, 0.22, 0.5], [3.9, 0.06, 0.25]] }] },
  alloy: { hz: 610, keys: [0, 2, 7, 9, 12], tap: { a: [0.002, 0, 0.42], p: [[1, 1, 1], [2.756, 0.45, 0.6], [5.404, 0.18, 0.34], [8.93, 0.06, 0.2]], n: ['bandpass', 4200, 1.4, 0.35, 0.012] },
    bed: [{ gap: 5, v: 0.016, k: [-24, -17, -29, -22], a: [2.8, 1.4, 4], p: [[1, 1, 1], [1.503, 0.35, 1], [2.004, 0.3, 0.9]] }, { gap: 12, v: 0.012, k: [-5, 0, 2, 7], a: [0.006, 0, 2.6], p: [[1, 1, 1], [2.756, 0.3, 0.6], [5.404, 0.08, 0.3]] }] },
  press: { hz: 165, keys: [0, 0, 5, 7], tap: { a: [0.002, 0, 0.09], p: [[1, 1, 1], [1.83, 0.3, 0.6]], n: ['bandpass', 950, 0.9, 1, 0.035] },
    bed: [{ gap: 1.24, spread: 0.03, odds: 0.9, v: 0.06, k: [-10, -12], a: [0.012, 0, 0.17], p: [[1, 1, 1], [2, 0.3, 0.6]], n: ['lowpass', 500, 0.6, 0.6, 0.05], up: 0.7 }, { gap: 0.62, spread: 0.05, odds: 0.45, v: 0.018, k: [0, 3, -2], a: [0.006, 0, 0.05], n: ['bandpass', 1300, 1.2, 1] }, { gap: 2.5, spread: 0.12, odds: 0.8, v: 0.02, k: [0, 2, -3], a: [0.12, 0.06, 0.4], n: ['bandpass', 2400, 0.6, 1] }] },
  orchard: { hz: 440, keys: [0, 2, 4, 7, 9], tap: { a: [0.003, 0, 0.24], p: [[1, 1, 1], [3.93, 0.22, 0.4], [9.2, 0.05, 0.2]], n: ['bandpass', 1300, 1, 0.35, 0.016] },
    bed: [{ gap: 2.5, v: 0.035, k: [0, 3, -4, 5], a: [1.7, 0.3, 2.8], n: ['bandpass', 1500, 0.8, 1] }, { gap: 6.5, v: 0.035, k: [-12, -5, -8, -3, 0], a: [0.006, 0, 0.5], p: [[1, 1, 1], [3.93, 0.16, 0.35]] }] },
  velvet: { hz: 262, keys: [0, 4, 7, 11, 14], tap: { a: [0.014, 0, 0.5], p: [[1, 1, 1], [2, 0.26, 0.6], [3, 0.06, 0.35]], n: ['lowpass', 480, 0.5, 0.4, 0.05] },
    bed: [{ gap: 3, v: 0.1, k: [0], a: [2.4, 1, 3.8], n: ['lowpass', 180, 0.4, 1] }, { gap: 1, spread: 0, v: 0.02, k: [0, -4], a: [0.002, 0, 0.03], n: ['bandpass', 1900, 2.4, 1] }, { gap: 9, v: 0.035, k: [-12, -8, -5, -1, 2], a: [0.03, 0, 2.6], p: [[1, 1, 1], [2, 0.2, 0.5], [3, 0.04, 0.3]] }] },
};

// make(context, data) builds the voices; bed(a, b) books everything due between two moments. Also run by the tests
// in an offline context, so what is measured is what plays. The last stage bends every peak under a fixed ceiling.
const SYNTH = `const make=(A,D)=>{const R=Math.random,rate=A.sampleRate,N=A.createBuffer(1,rate*5,rate),d=N.getChannelData(0),out=A.createGain(),low=A.createDynamicsCompressor(),top=A.createWaveShaper(),c=new Float32Array(2049);for(let i=0;i<d.length;i++)d[i]=R()*2-1;for(let i=0;i<2049;i++)c[i]=.3*Math.tanh((i/1024-1)/.3);
top.curve=c;low.threshold.value=-9;low.ratio.value=20;low.attack.value=.003;low.release.value=.2;out.connect(low).connect(top).connect(A.destination);
const env=(s,t,a,h,z,v)=>{const g=A.createGain(),p=g.gain;p.setValueAtTime(0,t);p.linearRampToValueAtTime(v,t+a);p.setValueAtTime(v,t+a+h);p.setTargetAtTime(0,t+a+h,z/5);s.connect(g).connect(out);s.stop(t+a+h+z*2)};
const play=(S,t,k,v)=>{const x=2**(k/12),[a,h,z]=S.a;for(let i=0;i<(S.run?S.run[0]:1);i++){const u=t+i*(S.run?S.run[1]:0);
for(const[r,g,e]of S.p||[]){const o=A.createOscillator(),f=D.hz*x*r*(1+i*.12);o.frequency.setValueAtTime(f,u);if(S.up)o.frequency.exponentialRampToValueAtTime(f*S.up,u+a+z*.4);o.start(u);env(o,u,a,h,z*e,v*g)}
if(S.n){const[y,f,q,g,e]=S.n,s=A.createBufferSource(),b=A.createBiquadFilter();s.buffer=N;s.loop=true;b.type=y;b.frequency.value=f*x*(1+i*.12);b.Q.value=q;s.connect(b);s.start(u,R()*4.9);env(Object.assign(b,{stop:w=>s.stop(w)}),u,a,h,e||z,v*g)}}};
let n=0;const pick=(L,K)=>K[L.i=((L.i||0)+1+(R()*(K.length-1)|0))%K.length];
return{out,tap:(w,t)=>{const k=pick(D.tap,D.keys),v=.11;play(D.tap,t,k,v);if(w)play(D.tap,t+.09,k+(w>1?-5:7),v*.7)},bed:(from,to)=>{for(const L of D.bed){const s=L.spread??.45;L.t=Math.max(L.t??from+R()*L.gap*.5,from);while(L.t<to){if(R()<(L.odds??1))play(L,L.t,pick(L,L.k),L.v*(.7+R()*.3));L.t+=L.gap*(1-s+R()*s*2)}}}}};
`;

// The page's part: a switch that is off until pressed. The choice is kept, but a later page still waits for a press
// or a key before it makes any sound, and hidden tabs fall silent. The first audio context can take over 100 ms to
// open, so the switch is redrawn first and the sound starts a moment later, still within the same press.
const PLAYER = `const B=[...document.querySelectorAll('[data-gm-sound]')],X=window.AudioContext||window.webkitAudioContext,K='gb-sound';let A,M,T,on=false;try{on=localStorage.getItem(K)=='on'}catch{}
const say=()=>B.forEach(b=>{b.hidden=false;b.setAttribute('aria-checked',on)}),book=()=>D.bed.length&&M.bed(A.currentTime+.05,A.currentTime+3);
const rest=()=>{clearInterval(T);if(!A)return;const g=M.out.gain,t=A.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.03);T=setTimeout(()=>A.suspend(),250)};
const wake=()=>{clearInterval(T);try{if(!A){A=new X;M=make(A,D);M.out.gain.value=0}A.resume();const g=M.out.gain,t=A.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(1,t,.02);book();T=setInterval(book,1000)}catch{on=false;say()}};
if(B.length&&X){say();B.forEach(b=>b.onclick=()=>{on=!on;try{localStorage.setItem(K,on?'on':'off')}catch{}say();on?setTimeout(()=>{if(on){wake();if(A)M.tap(1,A.currentTime+.06)}},30):rest()});
const act=e=>{if(!on||!e.isTrusted||e.target.closest('[data-gm-sound]'))return;if(!A||A.state!='running')wake();if(e.type!='click'||!A)return;const t=e.target.closest('a,button,summary');if(t)M.tap(t.tagName=='SUMMARY'?t.parentNode.open?2:1:0,A.currentTime+.01)};
addEventListener('click',act,true);addEventListener('keydown',act,true);document.addEventListener('visibilitychange',()=>document.hidden?rest():A&&on&&wake());addEventListener('pagehide',rest)}`;

const data = (look, seed, bed) => { const v = own(VOICE, look?.id, 'alloy'); return json({ ...v, hz: +(v.hz * 2 ** ((Math.floor(number(seed, 0, 1e6, 1) * 7) % 5 - 2) / 12)).toFixed(1), bed: bed === false ? [] : v.bed }); };
// For measuring: a script that leaves make and D in scope.
export const synth = (look, seed = 1, { bed = true } = {}) => `${SYNTH}const D=${data(look, seed, bed)};`;

export function sound(look, seed = 1, { bed = true, label = 'Sound' } = {}) {
  return {
    html: `<button class="gm-s" type="button" role="switch" aria-checked="false" data-gm-sound hidden>${esc(label)}</button>`,
    css: `.gm-s{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0;border:0;background:none;color:inherit;font:600 16px/1.2 var(--body);cursor:pointer}.gm-s[hidden]{display:none}.gm-s::after{content:"";box-sizing:border-box;width:38px;height:22px;border:2px solid;border-radius:22px;background:radial-gradient(circle at 9px 50%,currentColor 5px,#0000 5.6px)}.gm-s[aria-checked=true]::after{background:radial-gradient(circle at 25px 50%,var(--bg) 5px,#0000 5.6px) currentColor}@media print{.gm-s{display:none}}`,
    js: `{${synth(look, seed, { bed })}\n${PLAYER}}\n`,
  };
}

// Everything for one page. A game brings its own sounds, so it takes the movement only.
export function motion(look, seed = 1, o = {}) {
  const a = transitions(look, seed, o), b = o.sound === false || o.kind === 'game' ? { html: '', css: '', js: '' } : sound(look, seed, o);
  return { html: a.html + b.html, css: a.css + '\n' + b.css, js: a.js + b.js };
}
export const MOTION_LOOKS = Object.keys(LOOK);
