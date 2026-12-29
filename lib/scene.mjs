// What happens in the hero picture: a real 3D scene for six looks; for press and orchard, whose prints are flat, the still
// picture hung a little behind its frame, with sunlight crossing orchard's awning. Those two never load three.js.
// scene(l, seed, art) returns { html, css, js }, plain strings for shell() in page.mjs. art is the still picture, canvas(l, seed).
//   html  is that picture with the scene or effect round it, and takes its place
//   js    stands in for runtime([l.art]), which it holds
//
// The still picture paints first. Three.js (about 155 kB compressed) is fetched only once the page has loaded, the browser is
// idle and the picture is near the screen; the scene then fades in over it. It never starts for reduced motion, Save-Data, 2G,
// under 4 GB or 4 cores, or without fast WebGL2. If the library cannot be fetched, a shader fails, the context is lost or
// frames stay slow, the still picture comes back. A page holds one WebGL context at a time: the still pictures freeze on their
// last frame while a scene runs, and pagehide frees everything. A scene is framed by the same --at value as the still picture.
import { mix, hex, lum } from './color.mjs';
import { json } from './page.mjs';
import { runtime } from './art.mjs';

// The last release that publishes minified files of its own. Later ones leave that to jsDelivr, whose generated
// files may change, so they cannot carry an integrity hash.
export const THREE = {
  version: '0.185.1', base: 'https://cdn.jsdelivr.net/npm/three@0.185.1/build/',
  files: { 'three.module.min.js': 'sha384-QHQk1LzjJlJYNdthXjKCmffpDRZL3EqJ7LfqBzyKyvGgjAYM2ZVuYtFGg42NcAJ/', 'three.core.min.js': 'sha384-rx+KIp/9ptjArhnFAcpVoOc/ynktDsRtRJKIbC7YVKylEvFu8sgmzk9RmQ+CIV48' },
};

const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float nw(float r,float a,float k){return mix(ns(vec2(r,a*k)),ns(vec2(r,(a+(a<0.?6.2831853:-6.2831853))*k)),.5*smoothstep(1.9,3.1415927,abs(a)));}
`;

// Each scene is an ordinary function whose source is written into the page, so it may use nothing but its two arguments.
// T is three.js. k holds c (four palette colours), col (makes a colour), rnd (seeded), seed, r (the renderer),
// N (noise in GLSL), patch (adds GLSL to a built-in material), lights (an environment made of studio lamps) and own (free this later).
// It returns { s: scene, cam, size(w, h), tick(t, m, y), draw() }: m is the pointer from -1 to 1, y is how far the picture
// has travelled up the screen from -1 to 1, and draw replaces the plain render when a scene needs several passes.
export const SCENES = {
  // A porcelain bowl turning on the wheel just after glazing. The glaze pools inside, breaks thin over the rim and runs down the outside.
  bowl(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, 0.1, 40), [A, B, L, D] = k.c, r = k.rnd, white = k.col('#ffffff'), n = 15, runs = Array.from({ length: n }, (_, i) => new T.Vector4((i + 0.75 * (r() - 0.5)) / n * Math.PI * 2, 0.07 + 0.07 * r(), 0.2 + 0.62 * r() ** 1.4, 0.03 + 0.05 * r())), kind = r(), wide = 1.42 + 0.22 * kind, tall = 1.02 - 0.2 * kind, mx = (a, b, t) => '#' + a.clone().lerp(b, t).getHexString();
    s.background = A.clone(); s.environment = k.lights(mx(A, B, 0.3), [['#ffffff', 7, 5, 2.4, -4.5, 4.4, 2.5], ['#ffffff', 5, 0.5, 5, 5, 1.6, 2.2], ['#ffffff', 2.6, 7, 0.7, 0, 6, -3.5], [mx(L, D, 0.5), 1.6, 3, 3, -5, 0.8, -3], ['#ffffff', 1.5, 5, 5, -2.5, 1.5, 7]]); s.environmentIntensity = 0.8;
    const pts = (q) => new T.SplineCurve(q.map(([x, y]) => new T.Vector2(x * wide, y * tall))).getPoints(70), out = pts([[0.34, 0.1], [0.42, 0.115], [0.62, 0.22], [0.82, 0.46], [0.94, 0.76], [1, 1]]), inn = pts([[0.975, 1.004], [0.9, 0.76], [0.77, 0.46], [0.56, 0.25], [0.3, 0.165], [0.001, 0.15]]), foot = [[0.001, 0.03], [0.3, 0.03], [0.31, 0], [0.36, 0], [0.365, 0.02], [0.345, 0.1]].map(([x, y]) => new T.Vector2(x * wide, y * tall));
    const u = { t: { value: 0 }, run: { value: runs }, cA: { value: A }, cB: { value: B }, cD: { value: D }, top: { value: tall }, rad: { value: wide } }, clay = { begin_vertex: 'wp=position;' }, coat = (o) => new T.MeshPhysicalMaterial({ color: L.clone().lerp(white, 0.5), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07, ...o });
    // Bumps are differences of a height taken along and across the clay, not between screen pixels, so their edges stay clean.
    const vary = 'varying vec3 wp,oN,vT,vB;', skin = { begin_vertex: 'wp=position;oN=normalize(objectNormal);{vec3 q=normalize(vec3(-position.z,1e-5,position.x));vT=normalize(normalMatrix*q);vB=normalize(normalMatrix*cross(oN,q));}' }, lip = (h) => `{vec3 q=normalize(vec3(-wp.z,1e-5,wp.x)),b=cross(normalize(oN),q);float h0=${h}(wp),e=.006;normal=normalize(normal-(vT*(${h}(wp+q*e)-h0)+vB*(${h}(wp+b*e)-h0))/e*faceDirection);}`;
    const shell = new T.Mesh(new T.LatheGeometry(out, 160), k.patch(coat(), u, vary, skin, `${vary}uniform float t,top,rad;uniform vec4 run[${n}];uniform vec3 cA,cB,cD;${k.N}float gz;
float glaze(vec3 p){float a=atan(p.z,p.x),R=length(p.xz),dn=(top-p.y)*1.12,m=dn-.10-.035*sin(a*3.+1.)-.02*sin(a*7.);for(int i=0;i<${n};i++){vec4 q=run[i];float da=abs(mod(a-q.x+9.42478,6.2831853)-3.1415927)*R,l=q.z*(1.-.62*exp(-t*q.w)),w=q.y*(.62+.38*smoothstep(.35,1.,dn/l));float d=dn<l?da-w:length(vec2(da,dn-l))-w;d=max(d,-dn-1.);float h=clamp(.5+.5*(d-m)/.09,0.,1.);m=mix(d,m,h)-.09*h*(1.-h);}return m;}
float bump(vec3 p){float g=glaze(p);return .034*sqrt(clamp(-g/.1,0.,1.))+.0012*sin(p.y*62.)*step(0.,g);}`, { color_fragment: `float gd=glaze(wp),ge=fwidth(gd);gz=smoothstep(ge,-ge,gd);float thick=smoothstep(0.,-.13,gd);vec3 gc=mix(mix(cB,cD,.28),mix(cB,cA,.62),thick);gc=mix(gc,mix(cB,cA,.9),smoothstep(-.035,-.0,gd)*.55);gc*=.88+.24*nw(wp.y*3.,atan(wp.z,wp.x),26.);
float rings=smoothstep(.012,.006,abs(wp.y-top*.2))+smoothstep(.007,.003,abs(wp.y-top*.245));diffuseColor.rgb=mix(mix(diffuseColor.rgb,cB,clamp(rings,0.,1.)*.85),gc,gz);`, normal_fragment_maps: lip('bump'), roughnessmap_fragment: 'roughnessFactor=mix(.34,.12,gz);' }));
    const well = new T.Mesh(new T.LatheGeometry(inn, 160), k.patch(coat({ roughness: 0.12 }), u, 'varying vec3 wp;', clay, `varying vec3 wp;uniform float t,top,rad;uniform vec3 cA,cB,cD;${k.N}`, { color_fragment: `float dd=clamp(1.-wp.y/top,0.,1.),an=atan(wp.z,wp.x),st=nw(dd*2.4-t*.02,an,14.)*.6+nw(dd*3.,an,41.)*.4;float tk=clamp(dd*1.5-.06+(st-.5)*.75*(1.-dd*.7),0.,1.);vec3 gc=mix(mix(cD,vec3(1.),.35),cB,smoothstep(.0,.32,tk));gc=mix(gc,mix(cB,cA,.85),smoothstep(.35,1.,tk));diffuseColor.rgb=gc;` }));
    const lipG = new T.Mesh(new T.TorusGeometry(wide * 0.9875, wide * 0.0145, 14, 160), coat({ color: L.clone().lerp(white, 0.4).lerp(D, 0.12), roughness: 0.16 })); lipG.rotation.x = Math.PI / 2; lipG.position.y = tall * 1.002; const base = new T.Mesh(new T.LatheGeometry(foot, 96), coat({ side: 2, roughness: 0.6, clearcoat: 0.2 }));
    const pot = new T.Group(); pot.add(shell, well, lipG, base); pot.traverse((m) => { m.castShadow = m.receiveShadow = true; });
    const wheel = new T.Mesh(new T.LatheGeometry([[0.001, 0], [2.52, 0], [2.6, -0.02], [2.64, -0.08], [2.64, -0.24], [2.5, -0.3]].map((q) => new T.Vector2(...q)), 180), k.patch(new T.MeshPhysicalMaterial({ color: A.clone().lerp(B, 0.12), roughness: 0.42, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.16, side: 2 }), { cL: { value: L }, wd: { value: wide } }, vary, skin, `${vary}uniform vec3 cL;uniform float wd;${k.N}float turned(vec3 p){float R=length(p.xz);return .0022*sin(R*74.)+.0014*sin(R*131.);}`, { color_fragment: `float R=length(wp.xz),an=atan(wp.z,wp.x);float sl=smoothstep(.62,.7,nw(R*13.,an,1.1)*.6+nw(R*34.+9.,an,2.3)*.4)*smoothstep(2.3,1.1,R);diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.2*nw(R*30.,an,.6)),cL,sl*.5);diffuseColor.rgb*=mix(.18,1.,smoothstep(wd*.3,wd*1.02,R));`, normal_fragment_maps: lip('turned') })); wheel.receiveShadow = true;
    const turn = new T.Group(); turn.add(pot, wheel); s.add(turn); const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { cA: { value: A }, cB: { value: B }, cD: { value: D } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 cA,cB,cD;${k.N}void main(){float d=length((v-vec2(.42,.62))*vec2(1.25,1.));vec3 c=mix(mix(cB,cD,.03),mix(cB*.5,cA*.55,.9),smoothstep(.0,.66,d));gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)*.006,1.);
#include <colorspace_fragment>
}` })); wall.frustumCulled = false; wall.renderOrder = -1; s.add(wall);
    const sun = new T.SpotLight('#ffffff', 120, 0, 0.6, 0.9, 1.8); sun.position.set(-3.4, 4.6, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 2; sun.shadow.camera.far = 12; s.add(sun, sun.target); let far = 9;
    return { s, cam, size(w, h) { const q = w / h; far = q > 2.2 ? 6.4 : 6.4 + (2.2 - q) * 3.2; }, tick(t, m, y) { u.t.value = t; turn.rotation.y = t * 0.34 + k.seed; sun.position.x = -3.4 + m[0] * 1.6; const p = 0.34 - y * 0.12 + m[1] * 0.05, a = m[0] * 0.08; cam.position.set(Math.sin(a) * far, Math.sin(p) * far, Math.cos(p) * far); cam.lookAt(0, tall * 0.46, 0); } };
  },
  // A stage curtain with a swag of silk hung in front of it, in raking light. The folds are worked out as a height map each frame. The
  // camera sees that map in relief, and its shadows are walked across it toward the lamp.
  drape(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 20), [A, B, L, D] = k.c, half = 3.7320508, rt = k.own(new T.WebGLRenderTarget(1440, 900, { type: T.HalfFloatType, depthBuffer: false })), flip = k.rnd() < 0.5 ? -1 : 1; rt.texture.generateMipmaps = false;
    const u = { t: { value: 0 }, S: { value: k.seed }, W: { value: 1.6 }, X: { value: new T.Vector2(2, 1.3) }, K: { value: flip }, H: { value: rt.texture }, l: { value: new T.Vector3() }, A: { value: A }, B: { value: B }, L: { value: L }, D: { value: D }, px: { value: new T.Vector2(1 / 1440, 1 / 900) }, air: { value: 0 } }, full = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const cloth = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: full, fragmentShader: `varying vec2 v;uniform vec2 X;uniform float t,S,W,K,air;${k.N}
float fold(float a,float s){float f=fract(a)-.5,q=1.-4.*f*f;return pow(q,s);}
void main(){vec2 p=(v*2.-1.)*X;p.x*=K;float n=ns(vec2(p.x*1.4+S,p.y*.35+t*.03));
float a=p.x*(2.5+.25*sin(S))+.55*n+.05*sin(p.y*1.3+t*.23+p.x*2.)+S,c=.21*fold(a,.8)*(.72+.45*ns(vec2(floor(a)*3.7+S,p.y*.4)));c+=.04*fold(a*2.+.6*ns(vec2(p.x*2.,p.y*.8)+S),.9);
vec2 g=vec2(-W*1.22,1.42),q=vec2(W*1.12,1.18);float m=clamp((p.x-g.x)/(q.x-g.x),0.,1.),e=.16+.1*sin(S*1.7),j=pow(m,.82+e),y0=mix(g.y,q.y,m),b=4.*j*(1.-j),d=(y0-p.y)/(b*.94+.06);d+=.05*(ns(vec2(m*3.+S,d*1.2+t*.04))-.5)+.014*sin(m*9.+t*.4+d*3.)*(1.+air);
float hem=1.17+.05*sin(m*5.+S)+.018*sin(t*.3+m*7.),f=pow(max(d,0.)/hem,.86)*(6.+floor(mod(S,2.)))+.5*ns(vec2(m*2.2,d*2.+S)),w=b*.8+.2,z=.17*w*fold(f,.62)*smoothstep(0.,.2,d)+.03*fold(f*2.+n*.8+m,.8)*w;
z+=.27+.15*b*sin(clamp(d/hem,0.,1.)*2.6);float o=(hem-d)*(b*.94+.06),on=smoothstep(-.004,.004,o),trim=smoothstep(.052,.046,o)*on;z+=trim*.035*sqrt(max(0.,1.-pow((o-.026)/.026,2.)));z-=.035*smoothstep(.02,.0,o);
gl_FragColor=vec4(mix(c,z,on),on,trim,1.);}` })), pre = new T.Scene(), eye = new T.Camera(); cloth.frustumCulled = false; pre.add(cloth); k.own({ dispose() { cloth.geometry.dispose(); cloth.material.dispose(); } });
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 P;uniform vec2 X;void main(){P=vec3(position.xy*X,0.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', fragmentShader: `varying vec3 P;uniform vec2 X,px;uniform sampler2D H;uniform vec3 l,A,B,L,D;${k.N}
void main(){vec3 V=normalize(cameraPosition-P);vec2 v=P.xy/X*.5+.5,o=V.xy/V.z*.3/(2.*X);float d=0.;for(int i=0;i<4;i++)d=mix(d,texture2D(H,v+o*d).r,.7);v+=o*d;vec4 h=texture2D(H,v);vec2 e=px*1.5;float hx=texture2D(H,v+vec2(e.x,0)).r-texture2D(H,v-vec2(e.x,0)).r,hy=texture2D(H,v+vec2(0,e.y)).r-texture2D(H,v-vec2(0,e.y)).r;vec3 n=normalize(vec3(-hx/(4.*e.x*X.x),-hy/(4.*e.y*X.y),1.));
vec2 dir=normalize(l.xy);float up=l.z/length(l.xy),sh=0.,j=h1(gl_FragCoord.xy),ao=0.;for(int i=0;i<16;i++){float r=(float(i)+.3+j)*.034;r*=1.+r*.6;vec2 q=v+dir*r/(2.*X);if(q.y>1.||q.x<0.||q.x>1.)break;sh=max(sh,(texture2D(H,q).r-h.r-r*up-.006)/(.02+r*.13));}sh=1.-clamp(sh,0.,1.)*.93;
for(int i=0;i<6;i++){float a=float(i)*1.0472+j;ao+=max(0.,texture2D(H,v+vec2(cos(a),sin(a))*.085/(2.*X)).r-h.r);}ao=exp(-ao*2.6);
float nl=max(dot(n,l),0.),nv=max(dot(n,V),0.),silk=h.g;vec3 hv=normalize(l+V);float nh=max(dot(n,hv),0.),w=.5+.5*ns(v*X*vec2(420.,60.));
vec3 vel=mix(A*.55,B,.06+nl*.62)*(nl*.95*sh+.10)+mix(B,L,.35)*pow(1.-nv,2.6)*(.08+.55*sh*nl+.1)*(.8+.4*w);vel*=.62;
vec3 sat=mix(A,B,.82)*(nl*1.15*sh+.075)+mix(B,L,.45)*pow(nh,9.)*.55*sh+mix(L,D,.6)*pow(nh,46.)*.55*sh*(.8+.4*w)+B*pow(1.-nv,3.)*.22;vec3 tr=mix(B,D,.62)*(nl*sh*.95+.06)+D*pow(nh,24.)*.55*sh;
vec3 c=mix(vel,mix(sat,tr,h.b),silk)*ao;float fall=smoothstep(2.6,.2,length((P.xy-l.xy*.75)*vec2(.75,1.)));c*=.36+1.15*fall;gl_FragColor=vec4(c+(j-.5)*.006,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; s.add(m); s.background = A.clone().multiplyScalar(0.4);
    let py = 0; return { s, cam, wide: 0.84, size(w, h) { const q = w / h, z = Math.max(1, 0.62 / q); u.W.value = Math.max(q, 0.62); u.X.value.set(Math.max(q, 0.62) * 1.32 + 0.1, 1.36); }, tick(t, p, y, dt) {
      u.t.value = t; u.air.value = Math.min(1.5, u.air.value * 0.97 + Math.abs(y - py) * 14); py = y; const a = t * 0.11 + k.seed; u.l.value.set((-0.95 + 0.4 * Math.sin(a) + p[0] * 0.5) * flip, 0.62 + 0.14 * Math.sin(a * 1.4) + p[1] * 0.25, 0.42).normalize();
      cam.position.set(p[0] * 0.16 + 0.05 * Math.sin(t * 0.1), -y * 0.12 + p[1] * 0.06, half + 0.02); cam.lookAt(p[0] * 0.03, 0, 0.1);
    }, draw() { const c = k.r.toneMapping; k.r.setRenderTarget(rt); k.r.render(pre, eye); k.r.setRenderTarget(null); k.r.toneMapping = c; k.r.render(s, cam); } };
  },
  // A screen of solid glass rods that bends away from the viewer, with great discs of light rolling past behind it. Each rod is a lens,
  // so it turns its slice of the picture round and squeezes it at the edges.
  flutes(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, 0.1, 60), [A, B, L, D] = k.c, r = k.rnd, rt = k.own(new T.WebGLRenderTarget(4, 4, { depthBuffer: false, type: T.HalfFloatType })), n = 110, R = 0.17, bend = 0.7 + 0.5 * r(), ph = r() * 6, dir = r() < 0.5 ? -1 : 1, full = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const u = { t: { value: 0 }, S: { value: k.seed }, Q: { value: 4 }, K: { value: dir }, A: { value: A }, B: { value: B }, L: { value: L }, D: { value: D }, H: { value: rt.texture }, V: { value: new T.Vector2(1, 1) }, M: { value: new T.Vector2() }, y: { value: 0 } };
    const light = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: full, fragmentShader: `varying vec2 v;uniform float t,S,Q,K,y;uniform vec2 M;uniform vec3 A,B,L,D;float e;float disc(vec2 p,float r){return smoothstep(e,-e,length(p)-r);}
float path(float a,float w){float z=2.*max(Q,2.2)+w*2.;return (fract(a)-.5)*z;}
vec3 big(vec3 c,vec2 p){c+=B*.34*exp(-max(length(p)-1.3,0.)*1.7);return mix(c,mix(B,L,smoothstep(1.5,-1.,p.y+p.x*.4)*.95),disc(p,1.3));}vec3 night(vec3 c,vec2 p,float r){return mix(c,D*1.1,disc(p,r));}
void main(){vec2 p=(v*2.-1.)*vec2(Q,1.);p.x=p.x*K-M.x*.25;p.y+=y*.2;e=.012;vec3 c=mix(A*.62,A*1.05,smoothstep(-1.2,1.,p.y+.2*sin(p.x*.5+S)));
float o=fract(S*.37);c=mix(c,A*.42,disc(p-vec2(path(o+.88-t*.004,1.6),.55),1.35));c=big(c,p-vec2(path(o+.02+t*.006,1.4),-.55));c=night(c,p-vec2(path(o+.2-t*.007,1.),.15),.95);c=big(c,p-vec2(path(o+.55+t*.006,1.4),.75));c=night(c,p-vec2(path(o+.68-t*.007,.8),-.5),.7);
vec2 d=p-vec2(path(o+.42+t*.012,.8),-.06);c+=(B*.5+L*.2)*exp(-max(length(d)-.56,0.)*2.4);c=mix(c,L*1.06,disc(d,.56));gl_FragColor=vec4(c,1.);}` })), pre = new T.Scene(), eye = new T.Camera(); light.frustumCulled = false; pre.add(light); k.own({ dispose() { light.geometry.dispose(); light.material.dispose(); } });
    const rods = new T.InstancedMesh(new T.CylinderGeometry(R, R, 9, 40, 1, true), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 N,P;varying float i;void main(){vec4 w=instanceMatrix*vec4(position,1.);P=w.xyz;i=float(gl_InstanceID);N=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 N,P;varying float i;uniform sampler2D H;uniform vec2 V,M;uniform float t,Q;uniform vec3 A,B,L,D;${k.N}
void main(){vec3 n=normalize(N),d=normalize((viewMatrix*vec4(P,1.)).xyz);vec3 sd=normalize(cross(vec3(0,1,0),-d));float x=clamp(dot(n,sd),-1.,1.),ax=abs(x);vec2 q=gl_FragCoord.xy/V;float z=length(cameraPosition-P),b=x*(.42+.85*x*x)*1.0/z;q.y+=.004*sin(P.y*3.+i);
vec3 c;c.r=texture2D(H,q-vec2(b*.97,0)).r;c.g=texture2D(H,q-vec2(b,0)).g;c.b=texture2D(H,q-vec2(b*1.035,0)).b;c*=mix(1.05,.12,smoothstep(.55,1.,ax));c+=c*.16*smoothstep(.5,.0,abs(x-.1));
float f=pow(ax,7.);vec3 r=reflect(d,n);float l1=smoothstep(.11,.0,abs(x+.5+M.x*.18)),l2=smoothstep(.06,.0,abs(x-.67+M.x*.1)),up=smoothstep(-2.4,1.6,P.y);c+=mix(L,vec3(1.),.6)*(l1*.62*up+l2*.32);c+=mix(A,L,.35)*f*.22;c*=.96+.08*h1(vec2(i,3.));
gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)*.012,1.);
#include <colorspace_fragment>
}` }), n);
    const o = new T.Object3D(), at = (a) => [a, bend * Math.sin(a * 0.42 + ph)]; let x = -n * R * 0.93; for (let i = 0; i < n; i++) { const [px, pz] = at(x), e = 0.01, sl = (at(x + e)[1] - pz) / e; o.position.set(px, 0, pz); o.updateMatrix(); rods.setMatrixAt(i, o.matrix); x += 2 * R * 1.004 / Math.hypot(1, sl); } rods.frustumCulled = false; s.add(rods); s.background = D.clone();
    return { s, cam, size(w, h) { const q = new T.Vector2(); k.r.getDrawingBufferSize(q); rt.setSize(Math.ceil(q.x / 1.5), Math.ceil(q.y / 1.5)); u.V.value.copy(q); u.Q.value = Math.max(1, w / h); }, tick(t, m, y) { u.t.value = t; u.M.value.set(m[0], m[1]); u.y.value = y; cam.position.set((-2.6 + 0.3 * Math.sin(t * 0.08) + m[0] * 0.5) * dir, 0.2 + m[1] * 0.1, 6.4); cam.lookAt(0.5 * dir, -y * 0.1, 0); }, draw() { k.r.setRenderTarget(rt); k.r.render(pre, eye); k.r.setRenderTarget(null); k.r.render(s, cam); } };
  },
  // An island cut from sheets of card, one sheet for each contour, in a sea whose lines run ashore. The tide rises and falls over
  // the lowest sheet and the sun moves round, so the shadows of the terraces turn.
  island(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 60), [A, B, L, D] = k.c, r = k.rnd, N = 168, E = 3.6, top = 13, th = 0.078, F = new Float32Array(N * N), per = Array.from({ length: 512 }, () => r());
    const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), g = (p, q) => per[((p * 73) ^ (q * 157)) & 511]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    // A long body with a narrow neck, one or two islets, and coves worked in by noise.
    const an = -0.5 + r() * 0.9, ca = Math.cos(an), sa = Math.sin(an), hx = 0.55 + r() * 0.3, blobs = [[0, 0, 1.15, 0.78, 1], [1.05 + hx * 0.5, 0.12, 0.62, 0.5, 0.62], [-1.25, -0.1, 0.62, 0.42, 0.5], [-0.4 - r() * 0.8, 1.55, 0.36, 0.26, 0.34], [0.9 + r() * 0.5, -1.5, 0.3, 0.42, 0.3], [-2.3, 0.7 + r() * 0.5, 0.28, 0.2, 0.22]];
    const f = (x, y) => { const wx = x + 0.62 * (ns(x * 1.15 + 9, y * 1.15) - 0.5) + 0.16 * (ns(x * 3.4, y * 3.4 + 5) - 0.5), wy = y + 0.62 * (ns(x * 1.15, y * 1.15 + 31) - 0.5) + 0.16 * (ns(x * 3.4 + 77, y * 3.4) - 0.5), u = wx * ca + wy * sa, v = wy * ca - wx * sa; let h = 0; for (const [a, b, p, q, z] of blobs) h += z * Math.exp(-(((u - a) / p) ** 2 + ((v - b) / q) ** 2)); h += (ns(x * 2.1 + 3, y * 2.1 + 3) - 0.5) * 0.3 * Math.min(1, h * 2); return h - 0.13; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * E, y = (j / (N - 1) * 2 - 1) * E; F[j * N + i] = f(x, y) - 0.5 * Math.max(0, Math.hypot(x, y) / E - 0.8); } let hi = 0; for (const v of F) hi = Math.max(hi, v);
    // Marching squares. Edges are walked with the high ground on one side, so outer loops and holes wind opposite ways.
    const loops = (z) => { const next = new Map(), P = (a, b) => { const t = (z - F[a]) / (F[b] - F[a]), x = a % N + (b % N - a % N) * t, y = Math.floor(a / N) + (Math.floor(b / N) - Math.floor(a / N)) * t; return new T.Vector2((x / (N - 1) * 2 - 1) * E, (y / (N - 1) * 2 - 1) * E); }, key = (a, b) => (a < b ? a * 131072 + b : b * 131072 + a), pt = new Map(), out = [];
      for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const q = [j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i], en = [], ex = []; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4], x = F[a] > z, y = F[b] > z; if (x !== y) { const o = key(a, b); if (!pt.has(o)) pt.set(o, P(a, b)); (x ? ex : en).push(o); } } if (en.length === 1) next.set(ex[0], en[0]); else if (en.length === 2) { next.set(ex[0], en[0]); next.set(ex[1], en[1]); } }
      while (next.size) { const s0 = next.keys().next().value, l = []; let c = s0; while (next.has(c)) { const n = next.get(c); next.delete(c); l.push(pt.get(c)); c = n; } if (l.length > 8) out.push(l); } return out; };
    const inside = (p, l) => { let q = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i].y > p.y) !== (l[j].y > p.y) && p.x < (l[j].x - l[i].x) * (p.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) q = !q; return q; };
    const g = new T.Group(), ramp = (t) => (t < 0.55 ? B.clone().lerp(L, t * 0.75) : B.clone().lerp(L, 0.41 + (t - 0.55) * 1.31)), grain = 'varying vec3 wp;', ground = `varying vec3 wp;${k.N}`, card = (c) => k.patch(new T.MeshStandardMaterial({ color: c, roughness: 0.94 }), {}, grain, { begin_vertex: 'wp=position;' }, ground, { color_fragment: 'diffuseColor.rgb*=.93+.09*ns(wp.xy*vec2(46.,150.))+.06*ns(wp.yx*vec2(9.,60.));' });
    for (let i = 0; i < top; i++) { const z = i === 0 ? 0 : hi * (0.015 + 0.93 * (i / top) ** 1.12), all = loops(z), outer = all.filter((l) => T.ShapeUtils.area(l) > 0), holes = all.filter((l) => T.ShapeUtils.area(l) <= 0); if (!outer.length) continue; const sh = outer.map((l) => { const q = new T.Shape(l); q.holes = holes.filter((o) => inside(o[0], l)).map((o) => new T.Path(o)); return q; });
      const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: th - 0.016, bevelSize: 0.009, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 1 }), card(i === 1 ? D : i === 0 ? D.clone().lerp(L, 0.55) : ramp((i - 1) / (top - 2)))); m.position.z = i * th - 0.02; m.castShadow = m.receiveShadow = true; g.add(m); }
    const V = 256, G = 9.5, H = new Uint16Array(V * V); for (let i = 0; i < V * V; i++) H[i] = T.DataUtils.toHalfFloat(Math.sqrt(-Math.log(Math.min(1, Math.max(1e-30, f((i % V / (V - 1) * 2 - 1) * G, (Math.floor(i / V) / (V - 1) * 2 - 1) * G) + 0.13)))) - 1.428); const tex = k.own(new T.DataTexture(H, V, V, T.RedFormat, T.HalfFloatType)); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    const u = { t: { value: 0 }, tide: { value: 0 }, H: { value: tex }, cA: { value: A }, cB: { value: B }, cL: { value: L } }, sea = new T.Mesh(new T.PlaneGeometry(60, 40), k.patch(new T.MeshStandardMaterial({ roughness: 0.82, envMapIntensity: 0.35 }), u, 'varying vec3 wp;', { begin_vertex: 'wp=position;' }, `varying vec3 wp;uniform float t,tide;uniform sampler2D H;uniform vec3 cA,cB,cL;${k.N}
float swell(vec2 p){return ns(p*1.3+vec2(t*.10,t*.05))*.6+ns(p*2.9-vec2(t*.13,-t*.09))*.3+ns(p*6.1+vec2(-t*.2,t*.16))*.13;}`, { color_fragment: `float h=texture2D(H,wp.xy/${(G * 2).toFixed(1)}+.5).r+tide*.03,sw=swell(wp.xy),dep=max(h,0.);vec3 wc=mix(mix(cB,cL,.34),mix(cA,cB,.62),smoothstep(0.,.42,dep));wc=mix(wc,mix(cA,cB,.2),smoothstep(.3,1.9,dep));wc=mix(wc,cA*.8,smoothstep(1.6,4.6,dep));wc*=.8+.4*sw;
float dq=dep*4.6+t*.11+sw*.5,ln=abs(fract(dq)-.5)*2.,lw=fwidth(dq)*2.,fade=exp(-dep*1.5);wc=mix(wc,cL,(1.-smoothstep(.04+.05*fade,.04+.05*fade+lw,ln))*(.1+.5*fade)*smoothstep(4.,1.,dep));
wc=mix(wc,mix(cL,vec3(1.),.4),smoothstep(.045,.0,h+.02*(sw-.5))*.8);diffuseColor.rgb=wc;`, normal_fragment_maps: 'vec2 e=vec2(.02,0);vec3 sn=vec3(swell(wp.xy)-swell(wp.xy+e),swell(wp.xy)-swell(wp.xy+e.yx),.3);normal=normalize((viewMatrix*vec4(normalize(sn),0.)).xyz);' })); sea.receiveShadow = true; sea.position.z = 0.03; s.add(sea);
    s.add(g); s.environment = k.lights('#' + A.clone().lerp(B, 0.4).getHexString(), [['#' + L.clone().lerp(k.col('#ffffff'), 0.4).getHexString(), 2.4, 14, 9, -4, 10, 9], ['#' + B.getHexString(), 1.5, 12, 10, 8, -8, 6]]); s.environmentIntensity = 0.55; s.add(new T.AmbientLight('#ffffff', 0.55));
    const sun = new T.DirectionalLight(k.col('#ffffff').lerp(D, 0.12), 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.9, right: 3.9, top: 3.9, bottom: -3.9, near: 1, far: 20 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.5; s.add(sun, sun.target); let dx = 0, dy = 0, far = 9;
    return { s, cam, size(w, h) { const q = w / h; dx = q > 1.35 ? -Math.min(1.25, (q - 1) * 0.95) : 0; dy = q > 1.35 ? -0.5 : 0; far = q > 1.35 ? 8.6 : 9.6 + Math.max(0, 1 - q) * 6; }, tick(t, m, y) {
      u.t.value = t; u.tide.value = Math.sin(t * 0.16); sea.position.z = 0.035 + 0.03 * Math.sin(t * 0.16); const a = 2.35 + 0.5 * Math.sin(t * 0.06 + k.seed) - m[0] * 0.35; sun.position.set(Math.cos(a) * 6, Math.sin(a) * 6, 4.6 + m[1] * 0.8);
      const p = 0.98 - y * 0.16 + m[1] * 0.05, z = 0.1 + m[0] * 0.09 + 0.04 * Math.sin(t * 0.07); cam.up.set(0, 0, 1); cam.position.set(dx + Math.sin(z) * Math.cos(p) * far, dy - Math.cos(z) * Math.cos(p) * far, Math.sin(p) * far); cam.lookAt(dx, dy, 0.15);
    } };
  },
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
  // A crowded gallery wall at night. One lamp is carried slowly past it, so the mouldings glint and their shadows swing. The pictures
  // are painted here: empty rooms, hills, moons, single stems.
  salon(T, k) {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, 1, 40), [A, B, L, D] = k.c, r = k.rnd, G = 0.3, white = k.col('#ffffff'), warm = D.clone().lerp(white, 0.72), paper = L.clone().lerp(white, 0.62), ink = A.clone().multiplyScalar(0.5), mx = (a, b, t) => '#' + a.clone().lerp(b, t).getHexString(), tone = (a, b, t, g = 0.45) => { const c = a.clone().lerp(b, t), v = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; return '#' + c.lerp(paper.clone().multiplyScalar(v), g).getHexString(); };
    s.environment = k.lights(mx(A, B, 0.12), [[mx(D, white, 0.8), 4, 7, 1.2, -3, 6, 5], [mx(L, white, 0.7), 3, 1, 6, 8, 1, 4], [mx(A, white, 0.4), 2, 9, 2, 0, -5, 5]]); s.environmentIntensity = 0.7;
    const paint = (w, h, i, mat) => {
      const q = 300, c = document.createElement('canvas'), W = c.width = Math.round(w * q), V = c.height = Math.round(h * q), g = c.getContext('2d'), z = Math.min(W, V), lin = (y0, y1, ...st) => { const a = g.createLinearGradient(0, y0, 0, y1); st.forEach((v, j) => a.addColorStop(j / (st.length - 1), v)); return a; }, poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x * W, y * V)); g.fill(); };
      if (mat) { g.fillStyle = tone(paper, L, 0.1, 0); g.fillRect(0, 0, W, V); g.fillStyle = tone(paper, A, 0.25); g.fillRect(W * mat - 3, W * mat - 3, W * (1 - 2 * mat) + 6, V - 2 * W * mat + 6); g.beginPath(); g.rect(W * mat, W * mat, W * (1 - 2 * mat), V - 2 * W * mat); g.clip(); g.translate(W * mat, W * mat); g.scale(1 - 2 * mat, (V - 2 * W * mat) / V); }
      const dark = tone(A, ink, 0.6), mid = tone(A, B, 0.55), hi = tone(L, D, 0.25), pale = tone(L, white, 0.35);
      if (i === 0) { // an empty room, light from one window
        const a = 0.2 + r() * 0.12, b = 1 - a + 0.08, f = 0.66, tl = 0.16; g.fillStyle = lin(0, V, mid, dark); g.fillRect(0, 0, W, V); poly(tone(A, B, 0.38), [0, 0], [a, tl], [a, f], [0, 1]); poly(dark, [1, 0], [b, tl], [b, f], [1, 1]); poly(tone(A, B, 0.7), [a, tl], [b, tl], [b, f], [a, f]); poly(tone(A, B, 0.24), [0, 1], [a, f], [b, f], [1, 1]); poly(dark, [0, 0], [a, tl], [b, tl], [1, 0]);
        const x = a + (b - a) * 0.3, y = b - (b - a) * 0.26; poly(pale, [x, 0.24], [y, 0.24], [y, 0.55], [x, 0.55]); g.fillStyle = mid; g.fillRect((x + y) / 2 * W - z * 0.006, 0.24 * V, z * 0.012, 0.31 * V); g.fillRect(x * W, 0.385 * V, (y - x) * W, z * 0.012); g.globalAlpha = 0.8; poly(hi, [x - 0.02, 0.74], [y - 0.06, 0.74], [y - 0.17, 0.96], [x - 0.2, 0.96]); g.globalAlpha = 1;
      } else if (i === 1) { // hills under a low moon
        g.fillStyle = lin(0, V * 0.8, tone(B, L, 0.5), pale); g.fillRect(0, 0, W, V); g.fillStyle = tone(D, white, 0.55); g.beginPath(); g.arc(W * (0.3 + r() * 0.4), V * 0.33, z * 0.13, 0, 7); g.fill();
        for (let j = 0; j < 5; j++) { const p = r() * 6, y = 0.46 + j * 0.115; g.fillStyle = lin(y * V - z * 0.1, V, tone(L, B, 0.35 + j * 0.16), tone(B, A, j * 0.24)); g.beginPath(); g.moveTo(0, V); for (let x = 0; x <= 40; x++) g.lineTo(x / 40 * W, V * (y + 0.05 * Math.sin(x / 40 * 5 + p) + 0.022 * Math.sin(x / 40 * 13 + p * 2))); g.lineTo(W, V); g.fill(); }
      } else if (i === 2) { // one stem
        g.fillStyle = pale; g.fillRect(0, 0, W, V); g.strokeStyle = tone(B, A, 0.5); g.lineWidth = z * 0.014; const bx = W * 0.5, sw = (r() - 0.5) * W * 0.3; g.beginPath(); g.moveTo(bx - sw * 0.4, V * 0.9); g.quadraticCurveTo(bx - sw * 0.3, V * 0.5, bx + sw, V * 0.12); g.stroke();
        for (let j = 0; j < 9; j++) { const t = 0.08 + j * 0.095, u = 1 - t, x = u * u * (bx - sw * 0.4) + 2 * u * t * (bx - sw * 0.3) + t * t * (bx + sw), y = u * u * V * 0.9 + u * t * V + t * t * V * 0.12, d = j % 2 ? 1 : -1, n = z * (0.36 - 0.2 * t); g.save(); g.translate(x, y); g.rotate(d * (0.75 - t * 0.3)); g.fillStyle = tone(B, A, 0.15 + r() * 0.6); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(n * 0.27, -n * 0.5, 0, -n); g.quadraticCurveTo(-n * 0.27, -n * 0.5, 0, 0); g.fill(); g.restore(); }
      } else if (i === 3) { // colour field
        g.fillStyle = mid; g.fillRect(0, 0, W, V); g.filter = `blur(${z * 0.014}px)`; g.fillStyle = tone(D, B, 0.12); g.fillRect(W * 0.1, V * 0.09, W * 0.8, V * 0.47); g.fillStyle = tone(A, B, 0.2); g.fillRect(W * 0.1, V * 0.62, W * 0.8, V * 0.28); g.filter = 'none';
      } else { // arcs, brushed
        g.fillStyle = dark; g.fillRect(0, 0, W, V); const cx = W * (r() < 0.5 ? 0.1 : 0.9), cy = V * 1.02, N = 90; for (let j = 0; j < N; j++) { const t = j / N, v = 0.5 + 0.5 * Math.sin(t * 34); g.strokeStyle = v > 0.62 ? tone(B, L, (v - 0.62) * 0.9) : tone(A, B, v / 0.62); g.lineWidth = z * 0.02; g.beginPath(); g.arc(cx, cy, Math.hypot(W, V) * (0.12 + 0.86 * t), 0, 7); g.stroke(); }
      }
      const d = g.getImageData(0, 0, W, V), p = d.data; for (let j = 0; j < p.length; j += 4) { const n = (r() - 0.5) * 17; p[j] += n; p[j + 1] += n; p[j + 2] += n; } g.putImageData(d, 0, 0); const t = k.own(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    // Moulding: a cross-section (distance in, height) swept round the rectangle and cut at 45 degrees in the corners.
    const mould = (w, h, f, prof) => { const P = [], I = [], cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let e = 0; e < 4; e++) for (let j = 0; j + 1 < prof.length; j++) { const o = P.length / 3; for (const c of [cs[e], cs[(e + 1) % 4]]) for (const [i, z] of [prof[j], prof[j + 1]]) P.push(c[0] * (w / 2 + f - i * f), c[1] * (h / 2 + f - i * f), z * f); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const ogee = [[0, 0], [0, 0.7], [0.05, 0.86], [0.13, 0.92], [0.21, 0.87], [0.26, 0.74], [0.34, 0.6], [0.45, 0.5], [0.56, 0.47], [0.62, 0.5], [0.67, 0.58], [0.74, 0.6], [0.8, 0.54], [0.84, 0.36], [1, 0.3], [1, 0.12]], flat = [[0, 0], [0, 0.62], [0.06, 0.68], [0.7, 0.68], [0.74, 0.6], [0.78, 0.46], [0.88, 0.5], [0.94, 0.42], [1, 0.12]];
    const brass = (t, q) => new T.MeshStandardMaterial({ color: D.clone().lerp(A, t), metalness: 0.95, roughness: q }), mats = [brass(0.06, 0.3), brass(0.32, 0.38), new T.MeshStandardMaterial({ color: A.clone().multiplyScalar(0.6), metalness: 0.1, roughness: 0.32 })], all = new T.Group();
    const wallM = k.patch(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }), { cA: { value: A }, cB: { value: B } }, 'varying vec3 wp;', { begin_vertex: 'wp=position;' }, `varying vec3 wp;uniform vec3 cA,cB;${k.N}
float flock(vec2 p){vec2 z=vec2(.62,.98);vec2 i=floor(p/z);p.x+=mod(i.y,2.)*z.x*.5;vec2 q=(fract(p/z)-.5)*z;float x=abs(q.x),y=q.y,e=.012;float o=abs(x-.155-.13*cos(y*6.41+3.14))-.011;float b=length(vec2(x*1.45,y+.02))-.1-.05*y;b=max(b,-(abs(x-.03-.1*(y+.1))-.007));float l=length(vec2(x-.1,y-.13-(x-.1)*.8)*vec2(1.,2.6))-.075;float c=length(vec2(x-.07,(y+.2+(x-.07)*.7)*2.4))-.07;float d=min(min(o,b),min(l,c));return smoothstep(e*.5,-e*.5,d);}`, { color_fragment: 'float fk=flock(wp.xy*1.15)*(.86+.14*ns(wp.xy*9.));diffuseColor.rgb=mix(cA,cB,.16+.42*fk)*(.9+.2*ns(wp.xy*vec2(160.,40.)));', roughnessmap_fragment: 'roughnessFactor=mix(.62,1.,fk);' });
    const wall = new T.Mesh(new T.PlaneGeometry(40, 14), wallM); wall.receiveShadow = true; s.add(wall);
    let n = Math.floor(r() * 7), x = -9.2; const hang = (cx, cy, w, h) => { const f = 0.1 + 0.075 * r() + 0.03 * Math.min(w, h), iw = w - f * 2, ih = h - f * 2, g = new T.Group(), a = new T.Mesh(mould(iw, ih, f, r() < 0.68 ? ogee : flat), mats[[0, 1, 0, 2, 0][n % 5]]); a.castShadow = a.receiveShadow = true; const kind = [0, 1, 2, 0, 3, 1, 4][n++ % 7], t = paint(iw, ih, iw > ih * 1.5 && kind === 2 ? 1 : kind, kind !== 3 && r() < 0.5 ? 0.1 + 0.07 * r() : 0), p = new T.Mesh(new T.PlaneGeometry(iw + 0.01, ih + 0.01), new T.MeshPhysicalMaterial({ map: t, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 0.6 })); p.position.z = f * 0.14; p.receiveShadow = true; g.add(a, p); g.position.set(cx, cy, 0.03); g.rotation.set(0.012 + 0.01 * r(), 0, (r() - 0.5) * 0.012); all.add(g); };
    while (x < 9) { const w = 0.95 + 1.35 * r(), tall = 4.5, j = w > 1.7 ? 2 : r() < 0.45 ? 2 : 3; let y = tall / 2 + (r() - 0.5) * 0.25, left = tall; for (let i = 0; i < j; i++) { const h = i === j - 1 ? left : left / (j - i) * (0.78 + 0.44 * r()); hang(x + w / 2, y - h / 2, w * (r() < 0.25 ? 0.86 : 1), h - G); y -= h; left -= h; } x += w + G; }
    s.add(all); const lamp = new T.SpotLight(warm, 74, 0, 0.98, 1, 1.9); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 0.6; lamp.shadow.camera.far = 14; lamp.shadow.radius = 2.5; lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.02; s.add(lamp, lamp.target);
    let wide = 1; return { s, cam, size(w, h) { wide = Math.min(1.9, Math.max(0.7, w / h / 2.1)); }, tick(t, m, y) {
      const a = t * 0.17 + k.seed, lx = 2.5 * wide * Math.sin(a) + m[0] * 1.1; lamp.position.set(lx - 0.9, 1.5 + 0.35 * Math.sin(a * 1.7) + m[1] * 0.6, 2.7); lamp.target.position.set(lx + 0.5, -0.35 + m[1] * 0.3, 0);
      cam.position.set(-2.3 + m[0] * 0.35 + 0.15 * Math.sin(t * 0.09), 0.1 - y * 0.5 + m[1] * 0.12, 6.7); cam.lookAt(0.1 + m[0] * 0.1, -0.02 - y * 0.12, 0);
    } };
  },
};

// The part every scene shares. Its source goes into the page too, less the comments; it is exported for the tests.
export function stage(SC, LIB, N) {
  const still = matchMedia('(prefers-reduced-motion:reduce)'), net = navigator.connection || {}, all = new Map(), D = document;
  let lib, raf = 0, last = 0, gone = false;
  const able = () => !still.matches && !net.saveData && !/2g/.test(net.effectiveType || '') && (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 8) >= 4;
  const load = () => (lib ||= (() => {
    const map = {}, add = (t, p) => D.head.append(Object.assign(D.createElement(t), p));
    for (const f in LIB.files) map[LIB.base + f] = LIB.files[f];
    add('script', { type: 'importmap', textContent: JSON.stringify({ integrity: map }) });
    for (const f in LIB.files) add('link', { rel: 'modulepreload', crossOrigin: 'anonymous', integrity: LIB.files[f], href: LIB.base + f });
    return Promise.race([import(LIB.base + Object.keys(LIB.files)[0]), new Promise((_, no) => setTimeout(no, 20000, 'three.js took too long'))]);
  })());
  const patch = (m, u, vh, v, fh = '', f = {}) => {
    const put = (s, h, o) => { s = s.replace('#include <common>', '#include <common>\n' + h); for (const i in o) s = s.replace(`#include <${i}>`, `#include <${i}>\n${o[i]}`); return s; };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = put(s.vertexShader, vh, v); s.fragmentShader = put(s.fragmentShader, fh, f); };
    m.customProgramCacheKey = () => vh + fh + JSON.stringify([v, f]); return m;
  };
  // The shader pictures share one WebGL context. They hand it back before a scene takes its own, keeping their last frame, and
  // take it up again when the scene is over. So a page holds one context at a time.
  const arts = (on) => D.querySelectorAll('canvas[data-fx]').forEach((p) => p.dispatchEvent(new CustomEvent('gb-art', { bubbles: true, detail: on })));
  // again: a fresh canvas is left in place, so the scene can start once more. lost: the browser took the context, so nobody asks for another.
  const stop = (c, { again, lost } = {}) => {
    const o = all.get(c); if (!o) return; all.delete(c); o.dead = c.done = true; ro.unobserve(c); io.unobserve(c);
    delete c.dataset.on; delete c.dataset.solo; if (o.pic) o.pic.style.display = '';
    const free = () => { if (o.v) { o.v.s.traverse((x) => { x.geometry?.dispose(); [x.material].flat().forEach((m) => m?.dispose()); x.shadow?.dispose(); x.dispose?.(); }); o.own.forEach((x) => x.dispose()); }
    o.r?.dispose(); o.gl?.getExtension('WEBGL_lose_context')?.loseContext(); };
    if (o.wait) o.wait.then(free, free); else free(); // freeing while shaders compile makes three.js throw
    if (again && c.isConnected) { const n = c.cloneNode(); n.removeAttribute('style'); c.replaceWith(n); io.observe(n); }
    if (o.gl && !lost && !gone) arts(true);
  };
  // One scene at a time. A scene that has left the screen gives way as soon as another picture is on it.
  const settle = () => {
    const [[c, o] = []] = all, want = [...D.querySelectorAll('canvas[data-s]')].find((x) => x.seen && !x.done && x !== c);
    if (c && !c.isConnected) { stop(c); return settle(); }
    if (c && !o.on && (want || [...D.querySelectorAll('canvas[data-fx]')].some((p) => p.seen && p !== o.pic))) { stop(c, { again: true }); if (want) start(want); } else if (!c && want) start(want);
  };
  const size = (c, o) => {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; o.w = w; o.h = h;
    const s = getComputedStyle(c), a = s.getPropertyValue('--at').trim().split(/\s+/).map(Number), z = Math.min(w, h), rtl = s.direction === 'rtl' ? -1 : 1, d = Math.min(devicePixelRatio || 1, 1.75);
    o.r.setPixelRatio(Math.min(d, Math.sqrt(2.6e6 / (w * h))) * o.q); o.r.setSize(w, h, false);
    const cam = o.v.cam; cam.aspect = w / h; o.v.size?.(w, h); cam.zoom = Math.max(o.v.wide || 0, a[2] || 1); cam.setViewOffset(w, h, -(a[0] * rtl || 0) * z, (a[1] || 0) * z, w, h); cam.updateProjectionMatrix();
  };
  const draw = (c, o, t) => {
    const b = c.getBoundingClientRect(), y = Math.max(-1, Math.min(1, 1 - 2 * (b.top + b.height / 2) / innerHeight)), e = 1 - Math.exp(-o.dt * 3);
    for (let i = 0; i < 2; i++) o.m[i] += (o.to[i] - o.m[i]) * e; o.y += (y - o.y) * e * 1.6;
    o.v.tick(t, o.m, o.y, o.dt); if (o.v.draw) o.v.draw(); else o.r.render(o.v.s, o.v.cam);
  };
  // Lower the resolution while that helps. A steady slow rate that resolution does not change is the screen or a power saver, so put it back.
  const pace = (c, o, dt) => {
    if (dt > 400) return; if (++o.n < 30) { o.first = (o.first || 0) + dt; if (o.n === 14 && o.first > 1300) stop(c); return; } o.sum += dt; if (++o.cnt < 40) return;
    const av = o.sum / o.cnt; o.sum = o.cnt = 0;
    if (av > 52 && (o.q < 0.6 || o.lock)) return stop(c);
    if (o.was && !o.lock) { if (av > o.was * 0.88) { if (av < 40) o.q = o.q0; o.lock = true; size(c, o); return; } o.was = 0; }
    if (av > 21 && o.q > 0.5 && !o.lock) { o.was = av; o.q0 = o.q; o.q *= 0.78; o.n = 20; size(c, o); }
  };
  const loop = (t) => {
    raf = 0; const dt = t - last; last = t; let live = 0;
    all.forEach((o, c) => { if (!c.isConnected) { stop(c); return settle(); } if (!o.on || !o.v) return; live++; o.dt = Math.min(dt, 60) / 1e3; o.t += o.dt; draw(c, o, o.t); pace(c, o, dt); });
    if (live && !D.hidden) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf && !D.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const start = async (c) => {
    if (gone || c.done || all.size || !able()) return;
    const at = { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }, p = c.previousElementSibling, pic = p && p.matches('.art') ? p : null;
    // A still picture that never drew has no WebGL either.
    if (pic && pic.dataset.fx && pic.dataset.ready === undefined) return void (c.done = true);
    const o = { pic, own: [], m: [0, 0], to: [0, 0], y: 0, q: 1, n: 0, cnt: 0, sum: 0, t: 0, dt: 0.016, on: true }; all.set(c, o);
    try {
      const T = await load(); if (o.dead) return;
      if (p) Object.assign(c.style, { left: p.offsetLeft + 'px', top: p.offsetTop + 'px', width: p.offsetWidth + 'px', height: p.offsetHeight + 'px' });
      arts(false); const gl = (o.gl = c.getContext('webgl2', at)); if (!gl) { stop(c); return arts(true); }
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!o.dead) stop(c, { lost: true }); }, { once: true });
      const d = JSON.parse(c.dataset.s), r = (o.r = new T.WebGLRenderer({ canvas: c, context: gl, ...at })); let s = Math.floor(d.seed * 1e4) | 0;
      r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
      let bad = false; r.debug.onShaderError = (g, pr, a, b) => { bad = true; console.warn(g.getShaderInfoLog(a), g.getShaderInfoLog(b)); };
      const own = (x) => (o.own.push(x), x), col = (h) => new T.Color(h);
      const lights = (base, list) => { // [colour, strength, width, height, x, y, z], each lamp facing the middle
        const e = new T.Scene(), g = new T.PlaneGeometry(), ms = list.map(([h, v, w, hh, x, y, z]) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col(h).multiplyScalar(v), side: 2 })); m.scale.set(w, hh, 1); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); return m.material; });
        e.background = col(base); const pm = new T.PMREMGenerator(r), t = own(pm.fromScene(e, 0.015)); pm.dispose(); g.dispose(); ms.forEach((m) => m.dispose()); return t.texture;
      };
      o.v = SC[d.id](T, { r, N, own, patch, lights, col, c: d.c.map(col), seed: d.seed % 97, rnd: () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } });
      size(c, o); o.v.tick(0, o.m, 0, 0.016); if (!o.v.draw) await (o.wait = r.compileAsync(o.v.s, o.v.cam)); o.wait = null; if (o.dead) return;
      draw(c, o, 0); if (bad) return stop(c);
      ro.observe(c); c.dataset.on = ''; if (o.pic) setTimeout(() => { if (o.dead) return; o.pic.style.display = 'none'; c.dataset.solo = ''; Object.assign(c.style, { left: '', top: '', width: '', height: '' }); }, 1700); go();
    } catch (e) { console.warn('The 3D scene stays off:', e); stop(c); }
  };
  const ro = new ResizeObserver((e) => e.forEach(({ target: c }) => { const o = all.get(c); if (o?.v && (Math.abs(c.clientWidth - o.w) > 0 || Math.abs(c.clientHeight - o.h) > 0)) { size(c, o); draw(c, o, o.t); } }));
  const io = new IntersectionObserver((e) => { e.forEach(({ target: c, isIntersecting: on }) => { c.seen = on; const o = all.get(c); if (o) { o.on = on; if (on) go(); } }); settle(); }, { rootMargin: '160px' });
  still.addEventListener('change', () => { if (still.matches) [...all.keys()].forEach((c) => stop(c)); });
  D.addEventListener('visibilitychange', go);
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') all.forEach((o, c) => { const b = c.getBoundingClientRect(); o.to = [Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)), -Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1))]; }); }, { passive: true });
  const begin = () => (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => D.querySelectorAll('canvas[data-s],canvas[data-fx]').forEach((c) => io.observe(c)), { timeout: 2500 });
  addEventListener('pagehide', () => { gone = true; [...all.keys()].forEach((c) => stop(c, { again: true })); arts(false); });
  addEventListener('pageshow', (e) => { if (e.persisted) { gone = false; arts(true); settle(); } });
  if (able() && window.WebGL2RenderingContext) { if (D.readyState === 'complete') begin(); else addEventListener('load', begin, { once: true }); }
}

// The still pictures' own script, taught to let go of the graphics card while a scene runs.
const pictures = (ids) => runtime(ids).replace(/\}$/, ";addEventListener('gb-art',e=>{const c=e.target;if(c.matches&&c.matches('canvas[data-fx]'))e.detail?add(c):drop(c)})}");

const PICK = new Map([['porcelain', 'bowl'], ['oxblood', 'drape'], ['signal', 'flutes'], ['lagoon', 'island'], ['alloy', 'chrome'], ['velvet', 'salon']]);
const bare = (f) => String(f).replace(/^\s*\/\/.*\n/gm, '').replace(/ \/\/ .*$/gm, '').replace(/^ +/gm, '');
const attr = (v) => json(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// The box moves, not the picture: motion.mjs already animates .hero .art. The page's own scroll drives it, because the awning clips
// its picture and would otherwise count as the scroller.
const flat = (l, art) => {
  const sun = l.id === 'orchard';
  return {
    html: `<div class="gb-frame"><div class="gb-depth">${art}</div>${sun ? '<i class="gb-sun" aria-hidden="true"></i>' : ''}</div>`,
    css: `.gb-frame{position:absolute;inset:0;overflow:clip}.gb-depth{position:absolute;inset:-9% 0 0}
@media screen and (prefers-reduced-motion:no-preference){@supports(animation-timeline:scroll()){@keyframes gb-depth{to{transform:translateY(8%)}}.gb-depth{animation:gb-depth linear both;animation-timeline:scroll(root);animation-range:0 100vh}}${sun ? `
@keyframes gb-sun{55%,to{transform:translateX(330%) rotate(14deg)}}.gb-sun{position:absolute;inset:-30% auto -30% 0;width:46%;pointer-events:none;mix-blend-mode:soft-light;opacity:.5;background:linear-gradient(90deg,#0000,#fff 45% 55%,#0000);transform:translateX(-140%) rotate(14deg);animation:gb-sun 18s cubic-bezier(.45,.05,.4,1) 2s infinite}` : ''}}`,
    js: runtime([l.art]),
  };
};
export function scene(l, seed, art) {
  const id = PICK.get(l.id), c = l.artC.map(hex); if (!id) return flat(l, art); if (c.includes(null)) return { html: art, css: '', js: runtime([l.art]) };
  // Near-black cloth, clay and walls show no shape at all, so they are lifted to a dark grey of the same hue.
  if (id !== 'chrome' && lum(c[1]) < 0.02) { c[0] = mix(c[0], '#ffffff', 0.07); c[1] = mix(c[1], '#ffffff', 0.24); }
  return {
    html: `${art}<canvas class="art gb3" data-s="${attr({ id, c, seed: Number.isFinite(+seed) ? +seed : 1 })}" aria-hidden="true"></canvas>`,
    css: '.art.gb3{opacity:0;pointer-events:none;animation:none!important}.art.gb3:not([data-solo]){position:absolute!important;right:auto;bottom:auto;margin:0!important}.art.gb3[data-on]{opacity:1;transition:opacity 1.4s ease}',
    js: `${pictures([l.art])}\n(${bare(stage)})({${bare(SCENES[id])}},${json(THREE)},${json(NOISE)});`,
  };
}
