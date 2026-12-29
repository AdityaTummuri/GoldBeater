// Artwork, written for this project. Live versions run on one shared WebGL2 context and
// draw into plain canvases; still versions are SVG for places that cannot run script.
import { mix } from './color.mjs';

const COMMON = `#version 300 es
precision highp float;uniform vec2 R,M;uniform vec4 P;uniform float T,S;uniform vec3 A,B,C,D;out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec2 U(float k){return ((gl_FragCoord.xy-.5*R)/min(R.x,R.y)-P.xy)/P.z*k;}
`;

const FRAG = {
  silk: `float H(vec2 p){float t=T*.045;p=mat2(.82,.57,-.57,.82)*p;vec2 w=vec2(ns(p*.8+S+t),ns(p*.8+S+9.-t))-.5;vec2 q=p+w*1.5;
float a=sin(q.x*3.1+2.2*ns(q*.9+S*2.)+t*2.),b=sin(q.x*6.3-q.y*1.3+3.*ns(q*1.1+4.+S));return a*.34+b*.13+.05*sin(q.x*13.+q.y*4.+w.x*9.);}
void main(){vec2 u=U(1.25);u+=M*.06;float e=.004,h=H(u);vec3 n=normalize(vec3(h-H(u+vec2(e,0)),h-H(u+vec2(0,e)),e*2.6));
vec3 l=normalize(vec3(-.55+M.x*.5,.6+M.y*.4,.62));float d=max(dot(n,l),0.),s=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),14.),r=pow(1.-n.z,2.);
vec3 c=mix(A,B,smoothstep(.08,.72,d));c=mix(c,C,smoothstep(.62,1.02,d)*.42+s*.5);c=mix(c,D,r*.16*d);c*=.8+.3*smoothstep(-.5,.5,h);O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.018,1);}`,
  reeded: `vec3 g(vec2 p){float t=T*.12;p+=.25*vec2(ns(p*1.2+S+t),ns(p*1.2-S-t));vec3 c=A;
float a=length(p-vec2(.55*sin(t+S),.28*cos(t*1.3))),b=length(p-vec2(-.7+.3*cos(t*.8),.2*sin(t+S*2.))),d=length(p-vec2(.95,-.45+.2*sin(t*.7)));
c=mix(c,B,smoothstep(.95,.1,a));c=mix(c,C,smoothstep(.62,.05,b));c=mix(c,D,smoothstep(.55,.08,d)*.92);return c;}
void main(){vec2 u=U(1.);float n=max(14.,floor(R.x/R.y*15.))*P.w,x=gl_FragCoord.x/R.x*n,f=fract(x)-.5;
float k=f*(1.+2.6*f*f);u.x+=k*.34+M.x*.1;u.y+=M.y*.06;vec3 c=g(u);float e=abs(f)*2.;c*=1.-.34*pow(e,5.);c+=vec3(.2)*smoothstep(.16,.0,abs(f+.27));c+=(h1(gl_FragCoord.xy)-.5)*.02;O=vec4(c,1);}`,
  contour: `float H(vec2 p){float t=T*.02;vec2 w=vec2(ns(p*.7+S+t),ns(p*.7+S+5.));return fb(p*.85+w*.9+S);}
void main(){vec2 u=U(1.7),k=u-(M*vec2(R.x/R.y,1.)*.5-P.xy)/P.z*1.7;float m=.09*exp(-6.*dot(k,k));float e=.012,h=H(u)+m;
vec2 g=vec2(H(u+vec2(e,0))+m-h,H(u+vec2(0,e))+m-h)/e;float s=clamp(.62+dot(g,vec2(-.55,.5))*.75,0.,1.25);vec3 c=mix(A,B,smoothstep(.22,.62,h));c=mix(c,C,smoothstep(.6,.88,h)*.7);c*=.5+.62*s;
float v=h*26.,w=fwidth(v),L=1.-smoothstep(.0,1.5,abs(fract(v-.5)-.5)/w),v5=v/5.,L5=1.-smoothstep(.3,1.7,abs(fract(v5-.5)-.5)/fwidth(v5));
c=mix(c,C,L*.3);c=mix(c,C,L5*.5);float z=.56,Z=1.-smoothstep(.6,2.2,abs(h-z)/fwidth(h));c=mix(c,D,Z);O=vec4(c,1);}`,
  liquid: `float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float F(vec3 p){float t=T*.2+S*3.;vec3 q=p;float a=.45*sin(t*.4+S)+p.x*.55;q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz;q.y+=.22*sin(p.x*1.9+t);
float rb=length(vec2(length(q.xy-vec2(.1,0))-.92-.1*sin(atan(q.y,q.x)*floor(2.+mod(S*3.7,4.))+t),q.z*1.0))-(.2+.13*fract(S*2.3)+.1*sin(atan(q.y,q.x)*floor(1.+mod(S*5.3,3.))-t*.7+S));
float d1=length(p-vec3(-1.45*P.w+.1*sin(t),.78+.08*cos(t*1.2),.2))-.17,d2=length(p-vec3(-1.12*P.w,-.86+.1*sin(t*.8),.1))-.1;return sm(sm(rb,d1,.25),d2,.2);}
vec3 E(vec3 r){float y=r.y+.28*r.x+.1*sin(r.x*4.+r.z*2.);vec3 c=mix(B*.34,A*.98,smoothstep(-.35,.35,y));c=mix(c,B*.14,smoothstep(.26,.0,abs(y+.02)));c=mix(c,C*1.15,smoothstep(.22,.05,abs(y-.52)));
c=mix(c,C,smoothstep(.09,.02,abs(r.x+.55-.2*r.y))*.8);c=mix(c,D,smoothstep(-.42,-.78,y)*.95);c=mix(c,C*.95,smoothstep(-.86,-1.05,y));return c;}
void main(){vec2 u=U(1.);if(P==vec4(0,0,1,1)&&R.x>R.y*1.2){u.x-=.34*min(R.x/R.y-1.,1.);u.y-=.1;}vec3 o=vec3(M*.3,3.4),d=normalize(vec3(u-M*.08,-1.5));float t=1.4,k=0.;bool H=false;float near=9.;
for(int i=0;i<64;i++){k=F(o+d*t);near=min(near,k);if(k<.0018){H=true;break;}t+=k*.78;if(t>6.)break;}
vec3 bg=mix(A*.92,mix(A,C,.42),smoothstep(-.6,.7,u.y));bg*=1.-.14*exp(-max(near,0.)*6.);
if(H){vec3 p=o+d*t;vec2 e=vec2(.003,0);vec3 n=normalize(vec3(F(p+e.xyy)-F(p-e.xyy),F(p+e.yxy)-F(p-e.yxy),F(p+e.yyx)-F(p-e.yyx)));vec3 c=E(reflect(d,n));float f=pow(1.-max(dot(n,-d),0.),4.);bg=mix(c,C,f*.4);}
O=vec4(bg+(h1(gl_FragCoord.xy)-.5)*.014,1);}`,
  halftone: `float V(vec2 u){float t=T*.18;vec2 c=vec2(.12*sin(t+S),.08*cos(t*.8));float r=.62,d=length(u-c);vec3 l=normalize(vec3(-.5+M.x,.6+M.y,.65));float v=.10+.10*sin(u.y*5.+u.x*2.+t);
if(d<r){vec3 n=vec3((u-c)/r,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));v=1.-max(dot(n,l),0.);v=min(v*v*1.1+.02,.86)*smoothstep(r,r-.05,d)+.16*smoothstep(r-.05,r,d);}else{float s=length((u-c-vec2(.3,-.5))*vec2(.75,1.7));v+=.34*smoothstep(.7,.1,s);}return clamp(v,0.,1.);}
void main(){float m=min(R.x,R.y),z=max(m/58.*P.w,5.);mat2 r=mat2(.866,.5,-.5,.866);vec2 p=r*gl_FragCoord.xy,c=(floor(p/z)+.5)*z;vec2 w=((c*r-.5*R)/m-P.xy)/P.z;float v=V(w),k=sqrt(v)*z*.74;
float a=smoothstep(k+.8,k-.8,length(p-c));vec3 bg=A;O=vec4(mix(bg,B,a),1);}`,
};

// Browser engine. add(canvas) starts one, drop(canvas) stops it; the first makes the shared context and the last
// frees it. Pauses off-screen, holds one still frame for reduced motion, lowers its own resolution on slow
// machines, and leaves the CSS background if WebGL2 is missing.
// CSS can compose a picture: --at: x y scale grain. x and y move it by a share of the short side
// (x follows the reading direction), so one material gives several crops.
// grain is the dot size of halftone, the number of ribs in reeded glass and how far out the drops of liquid sit.
const engine = (ids) => `const FX=${JSON.stringify(Object.fromEntries([...new Set(ids)].map((i) => [i, COMMON + FRAG[i]])))};
const all=new Set(),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);let g,gl,P,q=1,slow=0,n=0,run=true,raf=0,last=0;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
const boot=()=>{g=document.createElement('canvas');gl=g.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});P={};if(!gl)return;
for(const k in FX){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FX[k]));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(gl.getProgramParameter(p,gl.LINK_STATUS))P[k]={p,u:Object.fromEntries('RMTSABCDP'.split('').map(c=>[c,gl.getUniformLocation(p,c)]))}}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)};
const draw=(c,t)=>{const f=P[c.dataset.fx],o=c.o;if(!f)return;const b=c.getBoundingClientRect();if(!b.width)return;const cap=c.dataset.fx=='liquid'?6e5:1.1e6,d=Math.min(devicePixelRatio||1,1.6)*q,k=Math.min(1,Math.sqrt(cap/(b.width*b.height*d*d)))*d,w=Math.max(2,b.width*k|0),h=Math.max(2,b.height*k|0);
if(!o.p||c.width!=w||c.height!=h){c.width=w;c.height=h;const s=getComputedStyle(c),a=s.getPropertyValue('--at').trim().split(/\\s+/).map(Number);const v=s.direction=='rtl'?-1:1;o.p=[a[0]*v||0,a[1]||0,a[2]||1,(a[3]||1)*(c.dataset.fx=='liquid'?v:1)]}if(g.width!=w||g.height!=h){g.width=w;g.height=h}gl.viewport(0,0,w,h);gl.useProgram(f.p);
for(let i=0;i<2;i++)o.m[i]+=(o.w[i]-o.m[i])*.06;gl.uniform2f(f.u.R,w,h);gl.uniform2f(f.u.M,...o.m);gl.uniform1f(f.u.T,t);gl.uniform1f(f.u.S,o.s);gl.uniform4f(f.u.P,...o.p);['A','B','C','D'].forEach((n,i)=>gl.uniform3fv(f.u[n],o.c[i]));gl.drawArrays(gl.TRIANGLES,0,3);o.x.drawImage(g,0,0)};
const still=()=>all.forEach(c=>draw(c,14)),io=new IntersectionObserver(e=>e.forEach(x=>x.target.o.on=x.isIntersecting)),ro=new ResizeObserver(e=>{if(gl&&!raf)e.forEach(x=>all.has(x.target)&&draw(x.target,14))});
const loop=t=>{raf=0;if(!run||!gl)return;raf=requestAnimationFrame(loop);if(document.hidden)return;const dt=t-last;last=t;if(++n>8&&dt<400){slow=slow*.9+(dt>42?1:0)*.1;if(slow>.75){slow=0;q*=.7;if(q<.4){run=false;q=.8;cancelAnimationFrame(raf);raf=0;still();return}}}all.forEach(c=>c.o.on&&draw(c,14+t/1e3))};
const add=c=>{if(all.has(c))return;if(!gl)boot();if(!gl)return;c.o={x:c.getContext('2d'),c:c.dataset.c.split(',').map(rgb),s:+c.dataset.seed||1,m:[0,0],w:[0,0],on:true};all.add(c);draw(c,14);c.dataset.ready='';io.observe(c);ro.observe(c);if(!calm&&run&&!raf)raf=requestAnimationFrame(loop)};
const drop=c=>{if(!all.delete(c))return;io.unobserve(c);ro.unobserve(c);if(!all.size){cancelAnimationFrame(raf);raf=0;const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();g=gl=null}};
if(!calm)addEventListener('pointermove',e=>all.forEach(c=>{const b=c.getBoundingClientRect();c.o.w=[Math.max(-1,Math.min(1,(e.clientX-b.left)/b.width*2-1)),-Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1))]}),{passive:true});
`;
export const runtime = (ids) => `{${engine(ids)}document.querySelectorAll('canvas[data-fx]').forEach(add)}`;

export const canvas = (l, seed, cls = '') => {
  const [a, b0, c] = l.artC, b = l.art === 'liquid' ? mix(a, b0, 0.18) : b0; // chrome is mostly its pale ground
  return `<canvas class="art ${cls}" data-fx="${l.art}" data-c="${l.artC.join(',')}" data-seed="${seed}" style="background:linear-gradient(135deg,${a},${b} 60%,${mix(b, c, 0.4)})" aria-hidden="true"></canvas>`;
};

export const seedOf = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Still SVG artwork. x,y,w,h is the area to cover.
export function svgArt(kind, C, seed, x, y, w, h) {
  const r = rng(seed), [A, B, L, D] = C, n = (v) => +v.toFixed(1);
  const id = kind[0] + kind[2] + (seed % 9973), box = (f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  if (kind === 'silk') {
    const p1 = r() * 6, p2 = r() * 6, N = 120; let s = box(A);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1); let d = '';
      for (let k = 0; k <= 26; k++) { const u = k / 26 * 1.08 - 0.04; d += `${k ? 'L' : 'M'}${Math.round(x + u * w)} ${n(y + h * (-0.3 + 1.6 * t + 0.19 * Math.sin(u * 4.2 + p1 + t * 2.4) + 0.09 * Math.sin(u * 8 + p2 - t * 5)))}`; }
      const k = 0.5 + 0.5 * Math.sin(t * 15 + p2);
      s += `<path d="${d}" fill="none" stroke="${mix(k > 0.6 ? B : A, k > 0.6 ? L : B, k > 0.6 ? (k - 0.6) * 1.9 : k / 0.6)}" stroke-width="${n(h / N * 3.4)}" stroke-linejoin="round"/>`;
    }
    return s;
  }
  if (kind === 'reeded') {
    const N = Math.round(w / 26), bw = w / N; let d = '', s = '';
    const g = (u) => { const a = Math.exp(-((u - 0.3 - r() * 0.02) ** 2) * 14), b = Math.exp(-((u - 0.72) ** 2) * 18); return mix(mix(A, B, Math.min(1, a * 1.2)), L, Math.min(1, b)); };
    for (let i = 0; i < N; i++) { const u = i / N; d += `<linearGradient id="${id}${i}"><stop offset="0" stop-color="${mix(g(u), D, 0.3)}"/><stop offset=".25" stop-color="${mix(g(u + 0.12), '#ffffff', 0.25)}"/><stop offset=".6" stop-color="${g(u - 0.1)}"/><stop offset="1" stop-color="${mix(g(u - 0.2 + 1e-3), D, 0.35)}"/></linearGradient>`; s += `<rect x="${n(x + i * bw)}" y="${y}" width="${n(bw + 0.5)}" height="${h}" fill="url(#${id}${i})"/>`; }
    return `<defs>${d}</defs>${s}`;
  }
  if (kind === 'contour') {
    const G = 9, cols = Math.ceil(w / G), rows = Math.ceil(h / G), hills = Array.from({ length: 16 }, (_, i) => [r() * w, r() * h, 34 + r() * 84, (i % 3 ? 1 : -0.8) * (0.4 + r() * 0.8)]);
    const f = (px, py) => hills.reduce((v, [a, b, s, m]) => v + m * Math.exp(-((px - a) ** 2 + (py - b) ** 2 * 1.6) / (2 * s * s)), 0);
    const V = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => f(i * G, j * G))), lo = Math.min(...V.flat()), hi = Math.max(...V.flat()); let s = box(A);
    for (let k = 1; k < 17; k++) {
      const z = lo + (hi - lo) * k / 17.5; let d = '';
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const c = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]], e = [], P = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (let q = 0; q < 4; q++) { const a = c[q], b = c[(q + 1) % 4]; if ((a > z) !== (b > z)) { const t = (z - a) / (b - a), p = P[q], m = P[(q + 1) % 4]; e.push([x + (i + p[0] + (m[0] - p[0]) * t) * G, y + (j + p[1] + (m[1] - p[1]) * t) * G]); } }
        for (let q = 0; q + 1 < e.length; q += 2) d += `M${n(e[q][0])} ${n(e[q][1])}L${n(e[q + 1][0])} ${n(e[q + 1][1])}`;
      }
      s += `<path d="${d}" fill="none" stroke="${k === 11 ? D : mix(B, L, k / 16)}" stroke-width="${k === 11 ? 3 : k % 5 ? 1.2 : 2.2}" stroke-linecap="round"/>`;
    }
    return s;
  }
  if (kind === 'liquid') {
    // A chrome ring: one loose closed curve stroked many times, narrowing toward the light.
    const cx = x + w * 0.52, cy = y + h * 0.52, p1 = r() * 6, p2 = r() * 6, R0 = h * 0.33, ring = (ox, oy) => { let d = ''; for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, q = R0 * (1.16 + 0.13 * Math.sin(a * 3 + p1) + 0.07 * Math.sin(a * 2 + p2)); d += `${i ? 'L' : 'M'}${n(cx + ox + Math.cos(a) * q * 1.18)} ${n(cy + oy + Math.sin(a) * q)}`; } return d + 'Z'; };
    const T = h * 0.215, ramp = [[1, mix(B, '#000000', 0.62), D], [0.93, mix(B, '#000000', 0.2), D], [0.85, L, mix(D, L, 0.35)], [0.74, mix(B, L, 0.62), L], [0.62, mix(B, '#000000', 0.5), mix(B, L, 0.5)], [0.5, mix(B, '#000000', 0.72), mix(B, '#000000', 0.35)], [0.4, mix(B, L, 0.35), mix(B, '#000000', 0.6)], [0.31, L, mix(B, L, 0.6)], [0.16, '#ffffff', L]];
    let defs = `<filter id="${id}s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter><filter id="${id}b"><feGaussianBlur stdDeviation="1.6"/></filter>`, g = '';
    ramp.forEach(([k, a, c], i) => { defs += `<linearGradient id="${id}${i}" gradientUnits="userSpaceOnUse" x1="${n(cx - R0)}" y1="${n(cy - R0)}" x2="${n(cx + R0 * 0.8)}" y2="${n(cy + R0 * 1.2)}"><stop offset="0" stop-color="${a}"/><stop offset=".48" stop-color="${mix(a, c, 0.35)}"/><stop offset="1" stop-color="${c}"/></linearGradient>`; const o = (1 - k) * T * 0.3; g += `<path d="${ring(-o, -o)}" fill="none" stroke="url(#${id}${i})" stroke-width="${n(T * k)}"${i ? ` filter="url(#${id}b)"` : ''}/>`; });
    const drop = (dx, dy, q) => `<circle cx="${n(cx + dx)}" cy="${n(cy + dy)}" r="${q}" fill="url(#${id}d)"/>`;
    defs += `<radialGradient id="${id}d" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${mix(B, L, 0.7)}"/><stop offset=".55" stop-color="${mix(B, '#000000', 0.55)}"/><stop offset=".8" stop-color="${D}"/><stop offset="1" stop-color="${L}"/></radialGradient>`;
    return `<defs>${defs}</defs>${box(A)}<path d="${ring(8, 24)}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="${n(T * 0.9)}" filter="url(#${id}s)"/>${g}${drop(-w * 0.4, -h * 0.3, 17)}${drop(w * 0.4, h * 0.34, 11)}`;
  }
  const z = 13, cx = w * 0.55, cy = h * 0.5, R0 = h * 0.42; let s = box(A), d = '';
  for (let j = -1; j < h / z + 1; j++) for (let i = -1; i < w / z + 1; i++) {
    const px = i * z + (j % 2 ? z / 2 : 0), py = j * z, dx = (px - cx) / R0, dy = (py - cy) / R0, q = dx * dx + dy * dy; let v = 0.07 + 0.05 * Math.sin(px / 50 + py / 30);
    if (q < 1) { const nz = Math.sqrt(1 - q), l = Math.max(0, -dx * 0.5 - dy * 0.55 + nz * 0.67); v = (1 - l) ** 2 * 1.05; } else v += 0.5 * Math.max(0, 1 - Math.hypot((dx - 0.6) * 0.8, (dy - 0.8) * 1.4));
    const k = Math.sqrt(Math.min(1, v)) * z * 0.66; if (k > 1 && px > -z && px < w + z) d += `M${n(x + px - k)} ${n(y + py)}a${n(k)} ${n(k)} 0 1 0 ${n(k * 2)} 0a${n(k)} ${n(k)} 0 1 0 ${n(-k * 2)} 0`;
  }
  return s + `<path d="${d}" fill="${B}"/>`;
}

// A single script that adds the brand's living artwork to any page:
// <script src="artwork.js"></script> then <brand-art style="height:480px"></brand-art>
export const artwork = (l, seed) => `// Living artwork for any page. Give the element a size; add seed="4" for another cut of the same material.
if(!customElements.get('brand-art')){${engine([l.art])}customElements.define('brand-art',class extends HTMLElement{connectedCallback(){let c=this.c;if(!c){if(getComputedStyle(this).display==='inline')this.style.display='block';c=this.c=document.createElement('canvas');c.dataset.fx='${l.art}';c.dataset.c=this.getAttribute('colors')||'${l.artC.join(',')}';c.dataset.seed=+this.getAttribute('seed')||${seed};c.setAttribute('aria-hidden','true');c.style.cssText='display:block;width:100%;height:100%;background:linear-gradient(135deg,${l.artC[0]},${l.artC[1]})'}if(c.parentNode!==this)this.append(c);add(c)}
disconnectedCallback(){queueMicrotask(()=>{if(!this.isConnected)drop(this.c)})}})}
`;
