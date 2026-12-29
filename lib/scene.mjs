// Real 3D scenes for the eight looks, and small background effects that need no library.
//
//   scene(l, seed, { place, word })  one 3D scene, for a hero or a closing panel
//   depth / sweep / grain / unveil   light effects for any other section
//
// Every function returns { html, css, js }, plain strings for shell() in page.mjs.
//   html  goes straight after the still picture it covers: canvas(l, seed) + scene(l, seed).html
//   css   goes in the page's style once per page, however many scenes it holds
//   js    goes in the page's script once per page, after runtime([l.art])
// l is a resolved look, seed the same number the still picture was given, so both belong to one brand.
//
// What a scene promises
// - The page paints first with its still picture. Three.js (about 155 kB compressed) is fetched only when the page has loaded, the
//   browser is idle and the picture is near the screen. The scene then fades in over the picture, which is switched off.
// - It never starts for reduced motion, Save-Data, 2G, under 4 GB or 4 cores, or without fast WebGL2. If the library cannot
//   be fetched, a shader fails, the context is lost for good or frames stay slow, the still picture comes back.
// - It stops off screen and in hidden tabs, lowers its own resolution when frames are slow, and frees the GPU when
//   its canvas leaves the page.
// - It composes itself with the same --at value as the still picture ("x y scale grain", see art.mjs). Set --at3 to
//   frame the scene differently.
// Use it once or twice on a page. Colours are checked as hex and everything else that reaches the script is JSON.
import { mix, hex, contrast, lum } from './color.mjs';
import { letter, json } from './page.mjs';

// The last release that publishes minified files of its own. Later ones leave that to jsDelivr, whose generated
// files may change, so they cannot carry an integrity hash.
export const THREE = {
  version: '0.185.1', base: 'https://cdn.jsdelivr.net/npm/three@0.185.1/build/',
  files: { 'three.module.min.js': 'sha384-QHQk1LzjJlJYNdthXjKCmffpDRZL3EqJ7LfqBzyKyvGgjAYM2ZVuYtFGg42NcAJ/', 'three.core.min.js': 'sha384-rx+KIp/9ptjArhnFAcpVoOc/ynktDsRtRJKIbC7YVKylEvFu8sgmzk9RmQ+CIV48' },
};

const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
`;

// Each scene is an ordinary function whose source is written into the page, so it may use nothing but its two arguments.
// T is three.js. k holds c (four palette colours), x (named page colours), rnd (seeded), seed, grain, word, r (the renderer),
// N (noise in GLSL), patch (adds GLSL to a built-in material), lights (an environment made of studio lamps) and own (free this later).
// It returns { s: scene, cam, size(w, h), tick(t, m, y), draw() }: m is the pointer from -1 to 1, y is how far the picture
// has travelled up the screen from -1 to 1, and draw replaces the plain render when a scene needs several passes.
export const SCENES = {
  // A cast ring with machined flutes that melt back into liquid metal as they travel round it. Every reflection is traced against
  // a rig of studio lamps, and bounces off the ring itself.
  chrome(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 30), n = 7 + Math.floor(k.rnd() * 4), w = (k.rnd() < 0.5 ? -1 : 1) * (2 + Math.floor(k.rnd() * 3)), u = { A: { value: k.c[0] }, B: { value: k.c[1] }, L: { value: k.c[2] }, D: { value: k.c[3] }, t: { value: 0 }, S: { value: k.seed }, F: { value: new T.Vector2(n, w) }, M: { value: new T.Vector2() }, Q: { value: new T.Matrix3() } };
    const form = `uniform float t,S;uniform vec2 F;
float melt(float a){return smoothstep(-.55,.75,sin(a-t*.16+S)+.35*sin(a*2.+S*3.+t*.11));}
vec3 ring(vec2 q){float a=q.x,f=q.y,m=melt(a),g=abs(sin(.5*(F.x*f+F.y*a+t*.12)));
float r=.36+.05*sin(a+S*2.)+mix(.2*(sqrt(g*g+.006)-.62),.045*sin(a*3.-t*.5+S)+.03*sin(f+a*2.+t*.3),m);r+=.07*m*(.5-.5*sin(a));
float R=1.+.05*sin(a*2.+S+t*.1),x=R+r*cos(f);return vec3(x*cos(a),x*sin(a)-.06*m*(1.-sin(a))*.5,r*sin(f)+.16*sin(a*2.+S*1.7+t*.07));}
vec3 nrm(vec2 q){vec2 e=vec2(.004,0);return normalize(cross(ring(q+e)-ring(q-e),ring(q+e.yx)-ring(q-e.yx)));}
`;
    const m = new T.ShaderMaterial({
      uniforms: u, vertexShader: `varying vec2 q;varying vec3 P;${form}void main(){q=uv*6.2831853;vec3 p=ring(q);vec4 w=modelMatrix*vec4(p,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 q;varying vec3 P;uniform vec3 A,B,L,D;uniform mat3 Q;uniform vec2 M;${form}
float fw;float box(vec3 p,vec3 r,vec3 c,vec3 n,vec3 x,vec2 z,float s){float d=dot(r,n);if(d>-.02)return 0.;float h=dot(c-p,n)/d;vec3 g=p+r*h-c,y=cross(n,x);vec2 b=abs(vec2(dot(g,x),dot(g,y)))-z;float e=length(max(b,0.))+min(max(b.x,b.y),0.);s+=min(fw*h*.6,1.5);return smoothstep(s,-s,e)*min(1.,z.y/(fw*h*.35+.001));}
vec3 rig(vec3 p,vec3 r){float y=r.y*.5+.5;vec3 c=mix(B*.22,A*.95,smoothstep(.42,.72,y));c=mix(c,A*.42,smoothstep(.7,1.,y));c=mix(B*.05,c,smoothstep(.0,.3,abs(r.y+.1)));c=mix(c,B*.6,smoothstep(.3,.0,y)*.7);c*=mix(1.,.16,smoothstep(.25,.75,r.x)*smoothstep(.95,.7,r.x)*smoothstep(.6,.1,abs(r.y-.1)));
c+=L*2.3*box(p,r,vec3(-1.2+M.x,4.6,2.2),normalize(vec3(.2,-1.,-.4)),vec3(1,0,0),vec2(3.,1.1),.25);
c+=L*1.9*box(p,r,vec3(-5.,.6,2.4+M.y),normalize(vec3(1.,0.,-.35)),vec3(0,1,0),vec2(2.8,.34),.08);c+=L*1.2*box(p,r,vec3(-5.2,.6,.6),vec3(1,0,0),vec3(0,1,0),vec2(2.8,.12),.06);
c+=L*1.4*box(p,r,vec3(4.6,1.2,3.4),normalize(vec3(-1.,-.2,-.7)),vec3(0,1,0),vec2(2.2,.5),.12);
c+=D*2.1*box(p,r,vec3(1.4,-4.4,1.6),normalize(vec3(-.2,1.,-.2)),vec3(1,0,0),vec2(3.4,1.5),.7);return c;}
float tor(vec3 p){return length(vec2(length(p.xy)-1.,p.z-.16*sin(atan(p.y,p.x)*2.+S*1.7+t*.07)))-.37;}
void main(){vec3 n=Q*nrm(q),d=normalize(P-cameraPosition);if(dot(n,d)>0.)n=-n;vec3 r=reflect(d,n);fw=length(fwidth(r));vec3 c=rig(P,r);mat3 I=transpose(Q);vec3 o=I*P,g=I*r;float h=.12,b=9.,z;for(int i=0;i<14;i++){z=tor(o+g*h);b=min(b,z/h*3.);if(z<.01||h>3.)break;h+=max(z,.03);}
if(z<.01){vec3 p=o+g*h;float a=atan(p.y,p.x);vec3 e=vec3(cos(a),sin(a),.16*sin(a*2.+S*1.7+t*.07)),N=normalize(p-e);c=rig(Q*p,reflect(r,Q*N))*.62*mix(vec3(1),B*2.2,.25);}else c*=mix(.45,1.,smoothstep(0.,.8,b));
float f=pow(1.-max(dot(-d,n),0.),5.);c=mix(c*.93,L,f*.35);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const ring = new T.Mesh(new T.PlaneGeometry(1, 1, 420, 150), m); ring.frustumCulled = false; s.add(ring);
    const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...u, R: { value: 1 }, C: { value: new T.Vector3() } }, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 A,L,B,C;uniform float R;${k.N}void main(){vec2 p=(v-C.xy)*vec2(R,1.)/C.z;vec3 c=mix(A*.86,mix(A,L,.42),smoothstep(-.1,1.1,v.y));float d=length(p-vec2(.07,-.13));c*=1.-.3*smoothstep(.17,.0,abs(d-.33))*(1.-.5*smoothstep(-.2,.3,p.y));gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)*.004,1.);
#include <colorspace_fragment>
}` })); back.frustumCulled = false; back.renderOrder = -1; s.add(back); cam.position.z = 6.6;
    return { s, cam, size(w, h) { cam.fov = w < h ? 2 * Math.atan(Math.tan(13 * Math.PI / 180) * h / w) * 180 / Math.PI : 26; }, tick(t, m, y) {
      u.t.value = t + 6; u.M.value.set(m[0] * 1.4, m[1]); ring.rotation.set(-0.32 + m[1] * 0.16 + y * 0.35, 0.42 * Math.sin(t * 0.13 + 1) + m[0] * 0.24, t * 0.05); ring.updateMatrixWorld(); u.Q.value.setFromMatrix4(ring.matrixWorld);
      const v = cam.view, g = back.material.uniforms, z = Math.min(v.fullWidth, v.fullHeight) * cam.zoom; g.R.value = v.fullWidth / v.fullHeight; g.C.value.set(0.5 - v.offsetX / v.fullWidth, 0.5 + v.offsetY / v.fullHeight, z / v.fullHeight);
    } };
  },
};

// The part every scene shares.
function stage(SC, LIB, N) {
  const still = matchMedia('(prefers-reduced-motion:reduce)'), net = navigator.connection || {}, all = new Map(), D = document;
  let lib, raf = 0, last = 0;
  const able = () => !still.matches && !net.saveData && !/2g/.test(net.effectiveType || '') && (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 8) >= 4;
  const load = () => (lib ||= (() => {
    const map = {}, add = (t, p) => D.head.append(Object.assign(D.createElement(t), p));
    for (const f in LIB.files) map[LIB.base + f] = LIB.files[f];
    add('script', { type: 'importmap', textContent: JSON.stringify({ integrity: map }) });
    for (const f in LIB.files) add('link', { rel: 'modulepreload', crossOrigin: 'anonymous', integrity: LIB.files[f], href: LIB.base + f });
    return import(LIB.base + Object.keys(LIB.files)[0]);
  })());
  const patch = (m, u, vh, v, fh = '', f = {}) => {
    const put = (s, h, o) => { s = s.replace('#include <common>', '#include <common>\n' + h); for (const i in o) s = s.replace(`#include <${i}>`, `#include <${i}>\n${o[i]}`); return s; };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = put(s.vertexShader, vh, v); s.fragmentShader = put(s.fragmentShader, fh, f); };
    m.customProgramCacheKey = () => vh + fh + JSON.stringify([v, f]); return m;
  };
  const stop = (c, back = true) => {
    const o = all.get(c); if (!o) return; all.delete(c); o.dead = c.done = true; ro.unobserve(c);
    delete c.dataset.on; if (back && o.pic) o.pic.style.display = '';
    if (o.v) { o.v.s.traverse((x) => { x.geometry?.dispose(); [x.material].flat().forEach((m) => m?.dispose()); x.shadow?.dispose(); x.dispose?.(); }); o.own.forEach((x) => x.dispose()); }
    if (o.r) { o.r.dispose(); o.r.forceContextLoss(); }
  };
  const size = (c, o) => {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; o.w = w; o.h = h;
    const s = getComputedStyle(c), a = (s.getPropertyValue('--at3').trim() || s.getPropertyValue('--at')).trim().split(/\s+/).map(Number), z = Math.min(w, h), rtl = s.direction === 'rtl' ? -1 : 1, d = Math.min(devicePixelRatio || 1, 1.75);
    o.r.setPixelRatio(Math.min(d, Math.sqrt(2.6e6 / (w * h))) * o.q); o.r.setSize(w, h, false);
    const cam = o.v.cam; cam.aspect = w / h; o.v.size?.(w, h); cam.zoom = (a[2] || 1) * (o.v.zoom || 1); cam.setViewOffset(w, h, -(a[0] * rtl || 0) * z, (a[1] || 0) * z, w, h); cam.updateProjectionMatrix();
  };
  const draw = (c, o, t) => {
    const b = c.getBoundingClientRect(), y = Math.max(-1, Math.min(1, 1 - 2 * (b.top + b.height / 2) / innerHeight)), e = 1 - Math.exp(-o.dt * 3);
    for (let i = 0; i < 2; i++) o.m[i] += (o.to[i] - o.m[i]) * e; o.y += (y - o.y) * e * 1.6;
    o.v.tick(t, o.m, o.y, o.dt); if (o.v.draw) o.v.draw(); else o.r.render(o.v.s, o.v.cam);
  };
  // Lower the resolution while that helps. A steady slow rate that resolution does not change is the screen or a power saver, so put it back.
  const pace = (c, o, dt) => {
    if (dt > 400 || ++o.n < 30) return; o.sum += dt; if (++o.cnt < 40) return;
    const av = o.sum / o.cnt; o.sum = o.cnt = 0; o.ms = av;
    if (av > 52 && (o.q < 0.6 || o.lock)) return stop(c);
    if (o.was && !o.lock) { if (av > o.was * 0.88) { if (av < 40) o.q = o.q0; o.lock = true; size(c, o); return; } o.was = 0; }
    if (av > 21 && o.q > 0.5 && !o.lock) { o.was = av; o.q0 = o.q; o.q *= 0.78; o.n = 20; size(c, o); }
  };
  const loop = (t) => {
    raf = 0; const dt = t - last; last = t; let live = 0;
    all.forEach((o, c) => { if (!c.isConnected) return stop(c); if (!o.on || !o.v) return; live++; o.dt = Math.min(dt, 60) / 1e3; o.t += o.dt; draw(c, o, o.t); pace(c, o, dt); });
    if (live && !D.hidden) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf && !D.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const start = async (c, tries = 0) => {
    if (c.done || all.has(c) || !able()) return;
    const at = { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }, gl = c.getContext('webgl2', at); if (!gl) return;
    const p = c.previousElementSibling, o = { pic: p && p.matches('.art') ? p : null, own: [], m: [0, 0], to: [0, 0], y: 0, q: 1, n: 0, cnt: 0, sum: 0, t: 0, dt: 0.016, on: true }; all.set(c, o);
    try {
      const T = await load(); if (o.dead) return;
      const d = JSON.parse(c.dataset.s), r = (o.r = new T.WebGLRenderer({ canvas: c, context: gl, ...at })); let s = Math.floor(d.seed * 1e4) | 0;
      r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
      let bad = false; r.debug.onShaderError = (g, pr, a, b) => { bad = true; console.warn(g.getShaderInfoLog(a), g.getShaderInfoLog(b)); };
      const own = (x) => (o.own.push(x), x), col = (h) => new T.Color(h);
      const lights = (base, list) => { // [colour, strength, width, height, x, y, z], each lamp facing the middle
        const e = new T.Scene(), g = new T.PlaneGeometry(), ms = list.map(([h, v, w, hh, x, y, z]) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col(h).multiplyScalar(v), side: 2 })); m.scale.set(w, hh, 1); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); return m.material; });
        e.background = col(base); const pm = new T.PMREMGenerator(r), t = own(pm.fromScene(e, 0.015)); pm.dispose(); g.dispose(); ms.forEach((m) => m.dispose()); return t.texture;
      };
      o.v = SC[d.id](T, { r, N, own, patch, lights, col, c: d.c.map(col), x: Object.fromEntries(Object.entries(d.x).map(([a, b]) => [a, col(b)])), hex: d.c, seed: d.seed % 97, word: d.word, place: d.place, grain: 1, rnd: () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } });
      size(c, o); o.v.tick(0, o.m, 0, 0.016); if (!o.v.draw) await r.compileAsync(o.v.s, o.v.cam); if (o.dead) return;
      draw(c, o, 0); if (bad) return stop(c);
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (o.dead) return; stop(c); const n = c.cloneNode(); c.replaceWith(n); io.unobserve(c); if (tries < 2) setTimeout(() => { n.tries = tries + 1; io.observe(n); }, 1500); }, { once: true });
      ro.observe(c); c.dataset.on = ''; if (o.pic) setTimeout(() => { if (!o.dead && getComputedStyle(o.pic).position === 'absolute') o.pic.style.display = 'none'; }, 1700); go();
    } catch (e) { console.warn('scene', e); stop(c); }
  };
  const ro = new ResizeObserver((e) => e.forEach(({ target: c }) => { const o = all.get(c); if (o?.v && (Math.abs(c.clientWidth - o.w) > 0 || Math.abs(c.clientHeight - o.h) > 0)) { size(c, o); draw(c, o, o.t); } }));
  const io = new IntersectionObserver((e) => e.forEach(({ target: c, isIntersecting: on }) => { const o = all.get(c); if (!c.isConnected) { stop(c); io.unobserve(c); } else if (o) { o.on = on; if (on) go(); } else if (on) start(c, c.tries); }), { rootMargin: '160px' });
  still.addEventListener('change', () => { if (still.matches) [...all.keys()].forEach((c) => stop(c)); });
  D.addEventListener('visibilitychange', go);
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') all.forEach((o, c) => { const b = c.getBoundingClientRect(); o.to = [Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)), -Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1))]; }); }, { passive: true });
  const begin = () => (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => D.querySelectorAll('canvas[data-s]').forEach((c) => io.observe(c)), { timeout: 2500 });
  if (able()) { if (D.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true }); }
}

const PICK = { porcelain: 'bowl', oxblood: 'drape', signal: 'flutes', lagoon: 'island', alloy: 'chrome', press: 'forme', orchard: 'crate', velvet: 'salon' };
export const sceneOf = (l) => (Object.hasOwn(SCENES, PICK[l.id] || '') ? PICK[l.id] : null);

const EMPTY = { html: '', css: '', js: '' };
const attr = (v) => json(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export function scene(l, seed, { place = 'hero', word = '' } = {}) {
  const id = sceneOf(l), c = (l.artC || []).map(hex); if (!id || c.length < 4 || c.includes(null)) return { ...EMPTY };
  const x = Object.fromEntries(['bg', 'ink', 'field', 'soft', 'heroBg'].map((n) => [n, hex(l[n]) || '#888888']));
  const data = { id, c, x, seed: Number.isFinite(+seed) ? +seed : 1, place: place === 'end' ? 'end' : 'hero' };
  return {
    html: `<canvas class="art gb3" data-s="${attr(data)}" aria-hidden="true"></canvas>`,
    css: '.art.gb3{position:absolute;opacity:0;pointer-events:none;animation:none}.art.gb3[data-on]{opacity:1;transition:opacity 1.4s ease}',
    js: `(${stage})({${SCENES[id]}},${json(THREE)},${json(NOISE)});`,
  };
}
