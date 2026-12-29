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
void main(){vec2 u=U(1.);if(P==vec4(0,0,1,1)&&R.x>R.y*1.2){u.x-=.34*min(R.x/R.y-1.,1.);u.y-=.1;}vec3 o=vec3(M*.3,3.4),d=normalize(vec3(u-M*.08,-1.5));float t=1.4,k=0.,q=9.,s=t,near=9.;bool H=false;
for(int i=0;i<64;i++){k=F(o+d*t);near=min(near,k);if(k<t*q){q=k/t;s=t;}if(k<.0018){H=true;break;}t+=k*.78;if(t>6.)break;}
vec3 bg=mix(A*.92,mix(A,C,.42),smoothstep(-.6,.7,u.y));bg*=1.-.14*exp(-max(near,0.)*6.);
float V=H?1.:1.-smoothstep(.0,2.2,q*min(R.x,R.y)*P.z*1.5);if(V>0.){vec3 p=o+d*s;vec2 e=vec2(.003,0);vec3 n=normalize(vec3(F(p+e.xyy)-F(p-e.xyy),F(p+e.yxy)-F(p-e.yxy),F(p+e.yyx)-F(p-e.yyx)));n=normalize(n-d*max(0.,.24-dot(n,-d)));vec3 c=E(reflect(d,n));float f=pow(1.-max(dot(n,-d),0.),4.);bg=mix(bg,mix(c,C,f*.4),V);}
O=vec4(bg+(h1(gl_FragCoord.xy)-.5)*.014,1);}`,
  halftone: `float V(vec2 u){float t=T*.18;vec2 c=vec2(.12*sin(t+S),.08*cos(t*.8));float r=.62,d=length(u-c);vec3 l=normalize(vec3(-.5+M.x,.6+M.y,.65));float v=.10+.10*sin(u.y*5.+u.x*2.+t);
if(d<r){vec3 n=vec3((u-c)/r,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));v=1.-max(dot(n,l),0.);v=min(v*v*1.1+.02,.86)*smoothstep(r,r-.05,d)+.16*smoothstep(r-.05,r,d);}else{float s=length((u-c-vec2(.3,-.5))*vec2(.75,1.7));v+=.34*smoothstep(.7,.1,s);}return clamp(v,0.,1.);}
void main(){float m=min(R.x,R.y),z=max(m/58.*P.w,5.);mat2 r=mat2(.866,.5,-.5,.866);vec2 p=r*gl_FragCoord.xy,c=(floor(p/z)+.5)*z;vec2 w=((c*r-.5*R)/m-P.xy)/P.z;float v=V(w),k=sqrt(v)*z*.74;
float a=smoothstep(k+.8,k-.8,length(p-c));vec3 bg=A;O=vec4(mix(bg,B,a),1);}`,
  // Overprint: fruit and leaves cut from paper, three see-through inks, grain shading that follows the pointer.
  overprint: `float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec2 p,vec2 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-3);}
float leaf(vec2 p,float a,float b){float k=(a*a-b*b)/(2.*b);return length(vec2(abs(p.x)+k,p.y))-k-b;}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
mat2 ro(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float shape(vec2 p,float k){float x=abs(p.x);
if(k<1.){float d=sm(length(vec2(x-.115,p.y-.03))-.19,length(vec2(x-.07,p.y+.13))-.15,.12);
d=max(d,-cap(vec2(length(p-vec2(-.03,-.045))-.2,atan(p.y+.045,-p.x-.03)*.2),vec2(0,-.02),vec2(0,.15),.0095));d=max(d,-(length(p-vec2(0,.215))-.028));
vec2 q=ro(1.05)*(p-vec2(.13,.3));float l=max(leaf(q,.13,.052),-(abs(q.x)-.0035));return min(min(d,cap(p,vec2(0,.2),vec2(.03,.33),.0115)),l);}
if(k<2.){p.x+=.9*p.y*p.y-.05;x=abs(p.x);float d=leaf(p,.4,.165),v=abs(fract((p.y-x*.95)*11.)-.5)/11.-.0035-.012*max(0.,.1-x);
float rib=x-.007*smoothstep(.4,-.4,p.y)-.0025;return min(max(max(d,-rib),-max(v,d+.022)),cap(p,vec2(0,-.38),vec2(-.02,-.47),.009));}
if(k<3.){float r=length(p),n=10.,a=atan(p.y,p.x),w=6.28318/n;a=abs(mod(a,w)-w*.5);vec2 q=r*vec2(cos(a),sin(a));
float g=max(r-.222,-(sin(w*.5)*q.x-cos(w*.5)*q.y)+.0075);g=max(g,.03-r)-.004;return min(max(r-.285,.247-r),g);}
if(k<4.){p.x-=.25*max(p.y,0.)*max(p.y,0.);float d=sm(length(p-vec2(0,-.12))-.205,length(p-vec2(0,.13))-.1,.2);vec2 q=p-vec2(0,-.085);float c=leaf(q,.165,.066);
d=max(d,-(abs(c)-.0055));d=max(d,-ell(q+vec2(0,.035),vec2(.02,.043)));return min(d,cap(p,vec2(0,.2),vec2(.045,.33),.012));}
float d=min(length(p-vec2(-.14,-.13))-.135,length(p-vec2(.15,-.09))-.125);d=max(d,-(length((p-vec2(-.185,-.085))*vec2(1.,1.6))-.028));d=max(d,-(length((p-vec2(.108,-.047))*vec2(1.,1.6))-.026));
float s1=abs(length(p-vec2(.36,0))-.445)-.0065,s2=abs(length(p-vec2(-.33,.02))-.455)-.0065;
s1=max(max(s1,abs(p.y-.14)-.16),p.x-.05);s2=max(max(s2,abs(p.y-.15)-.15),-p.x);
vec2 q=ro(1.27)*(p-vec2(-.13,.26));return min(min(d,min(s1,s2)),max(leaf(q,.17,.065),.004-abs(q.x)));}
void main(){float m=min(R.x,R.y),px=1.4/m/P.z,Z=.47;vec2 u=U(1.),L=normalize(vec2(-.6,.8)+M*1.4),g=ro(-.262)*(u+S*vec2(7.13,3.71)),id=floor(g/Z);vec3 v=vec3(0);
float gr=h1(floor(gl_FragCoord.xy/max(1.,floor(m/800.+.4))));
for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=id+vec2(i,j);float a=h1(c+.5),b=h1(c+17.3),e=h1(c+41.7);int k=int(mod(c.x+2.*c.y,3.));
vec2 p=g-(c+.5+.34*(vec2(a,b)-.5))*Z;if(dot(p,p)>.36)continue;p=ro(.262)*p-M*.012*float(k+1);
float t=k==1?(e<.74?1.5:3.5):k==0?(e<.42?.5:e<.76?4.5:e<.92?1.5:3.5):(e<.5?2.5:e<.8?3.5:.5);
float r=(t==1.5?6.283*a:(a-.5)*1.3)+.07*sin(T*.32+b*6.3),z=.86+.42*b;vec2 q=ro(r)*p/z;q+=(vec2(ns(q*9.+c),ns(q*9.-c))-.5)*.012;
float d=shape(q,t)*z,s=smoothstep(-.12,.26,.04-dot(p,L));v[k]=max(v[k],smoothstep(px,-px,d)*(1.-.55*step(gr,(1.-s)*(1.-s)*.5)*smoothstep(0.,-.02,d)));}
v*=.9+.1*ns(u*46.)-.1*smoothstep(.72,.9,ns(u*210.));
vec3 c=A*mix(vec3(1),B,v.x)*mix(vec3(1),C,v.y)*mix(vec3(1),D,v.z);O=vec4(c+(gr-.5)*.022,1);}`,
  // Nap: velvet pile brushed in long arcs. Each stroke leans its own way, so it turns light or dark as the light moves.
  nap: `void main(){vec2 u=U(1.);float th=2.1+.5*sin(T*.19+S)+M.x*.9;vec2 L=vec2(cos(th),sin(th));vec3 c=A;
float pile=h1(gl_FragCoord.xy+3.);for(int i=0;i<8;i++){float k=float(i),a=h1(vec2(k,S)),b=h1(vec2(S,k+7.)),e=h1(vec2(k+3.,S+5.));
vec2 q=vec2((a-.5)*2.2,(b-.5)*1.1);float o=6.283*e,r=.75+1.1*h1(vec2(k,S+2.));vec2 z=vec2(cos(o),sin(o)),p=u-q-r*z;float l=length(p),w=i==0?9.:.17+.16*a,s=(l-r)/w;
if(i>0&&abs(s)>1.45)continue;vec2 n=p/l,t=vec2(-n.y,n.x)*(dot(vec2(z.y,-z.x),vec2(-.5,.86))*(mod(k,2.)-.5)<0.?-1.:1.);float al=atan(dot(p,vec2(-z.y,z.x)),-dot(p,z))*r;
float f=.6*ns(vec2(s*w*120.,al*2.2+k*9.))+.4*ns(vec2(s*w*300.,al*5.)),y=abs(al)/r-1.25-.75*e,E=abs(s)+(f-.5)*.09+.05*(ns(vec2(al*3.,k))-.5);
float m=i==0?1.:smoothstep(1.,.965,E)*smoothstep(0.,.3,-y*1.8-mix(ns(vec2(s*w*210.,al*.6+k*5.)),ns(vec2(s*w*60.,al*.6+k)),.35)),j=i==0?0.:smoothstep(1.4,.95,abs(s))*smoothstep(.05,-.7,y);c*=1.-.5*j*(1.-m);
vec2 d=normalize(t+n*s*abs(s)*(i==0?0.:.9));float g=.5+.5*dot(d,L),v=pow(g,2.4)*(.72+.5*f)*(.94+.12*pile),h=pow(g,12.)*(.3+f);
vec3 x=mix(A*.8,B,min(v,1.));x=mix(x,C,h*.42);x+=D*.05*(1.-g)*f;c=mix(c,x,m);}
O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.03,1);}`,
  // Backdrops a site asks for by name (site.backdrop): A is the night ground, B the mid tone, C the light, D the accent.
  storm: `void main(){vec2 p=gl_FragCoord.xy/R,q=vec2(p.x*R.x/R.y,p.y);float t=T*.05;
float k=fb(q*vec2(1.6,3.4)+vec2(t*2.+S,fb(q*2.-t)*1.5));vec3 c=mix(A,B,smoothstep(.24,.72,k)*smoothstep(.05,.8,p.y));
float f=fract(T/9.+.3),z=(f-.5)*38.;c+=C*exp(-z*z)*.36*smoothstep(.3,.85,k)*p.y;
vec2 r=vec2(q.x*85.+q.y*20.,q.y*4.5+T*6.5);float n=floor(r.x),y=fract(r.y*(.75+.6*h1(vec2(n,S+5.)))+h1(vec2(n,S))*7.);
c+=C*.17*step(.7,h1(vec2(n,S+3.)))*smoothstep(.0,.6,y)*smoothstep(1.,.6,y)*smoothstep(.3,.05,abs(fract(r.x)-.5));
float sea=.27+.035*sin(q.x*3.1+T*.5+S)+.07*(ns(vec2(q.x*2.6-T*.25,T*.12))-.5);
if(p.y<sea){float w=fb(vec2(q.x*3.5-T*.18,p.y*24.+T*.25));c=mix(A,B,smoothstep(.45,.8,w)*p.y/sea);}
c+=C*.28*smoothstep(.007,0.,abs(p.y-sea));O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.02,1);}`,
  stars: `void main(){vec2 p=gl_FragCoord.xy/R,q=(gl_FragCoord.xy-.5*R)/R.y;vec3 c=mix(B*.7,A,smoothstep(0.,.8,p.y));
c+=B*.3*smoothstep(.42,.82,fb(q*2.3+S));float a=T*.004;vec2 w=mat2(cos(a),sin(a),-sin(a),cos(a))*(q+vec2(0.,.7));
for(int i=0;i<3;i++){float d=14.+float(i)*13.;vec2 g=w*d,id=floor(g),f=fract(g)-.5,o=vec2(h1(id+3.+S),h1(id+9.))-.5;float h=h1(id+float(i)*7.+S);
c+=C*step(.82,h)*smoothstep(.11,0.,length(f-o*.7))*(.6+.4*sin(T*(.4+h)+h*40.));}
float m=length(q-vec2(R.x/R.y*.28,.17));c=mix(c,mix(C,D,.25)*(.72+.34*fb(q*38.+S)),smoothstep(.074,.07,m));c+=D*.22*exp(-m*7.);O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.015,1);}`,
  embers: `void main(){vec2 p=gl_FragCoord.xy/R,q=vec2(p.x*R.x/R.y,p.y);vec3 warm=mix(D,vec3(1.,.52,.16),.6);
vec3 c=mix(A,B*.6,smoothstep(.8,0.,p.y)*fb(q*2.2-vec2(0.,T*.07)+S));
c+=warm*.34*exp(-p.y*4.)*(.75+.25*ns(vec2(q.x*3.+S,T*.8)));
for(int i=0;i<3;i++){float d=7.+float(i)*6.;vec2 g=q*d+vec2(sin(q.y*5.+T*.4+float(i))*.4,-T*(.45+.2*float(i))),id=floor(g),f=fract(g)-.5,o=vec2(h1(id+5.),h1(id+11.))-.5;
c+=warm*step(.83,h1(id+float(i)*13.+S))*smoothstep(.085,0.,length(f-o*.6))*max(0.,1.-p.y*.85)*1.3;}
O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.018,1);}`,
  waves: `void main(){vec2 p=gl_FragCoord.xy/R,q=vec2(p.x*R.x/R.y,p.y);vec3 c=mix(B,A,smoothstep(.45,1.,p.y));
c+=D*.2*exp(-length((p-vec2(.72,.6))*vec2(2.,5.))*2.2);
for(int i=0;i<7;i++){float n=float(i),y=.56-n*.085+.022*sin(q.x*(2.+n*.6)+T*(.22+n*.06)+n*2.+S)+.04*(ns(vec2(q.x*2.+T*.1,n+S))-.5);
if(p.y<y){c=mix(mix(B,A,n/7.),A,smoothstep(0.,.09,y-p.y));c+=C*.24*exp(-(y-p.y)*110.)*(.5+.5*ns(vec2(q.x*9.-T*.4,n)));}}
O=vec4(c+(h1(gl_FragCoord.xy)-.5)*.018,1);}`,
};

// grain is. add(canvas) starts one, drop(canvas) stops it; the first makes the shared context and the last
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

// Ids carry colours and size, so two pictures on one page cannot pick up each other's gradients.
const own = (id, C, w, h) => id + ((parseInt(C[1].slice(1), 16) ^ parseInt(C[0].slice(1), 16) * 7 ^ w * 31 ^ h) >>> 0).toString(36);
// Fruit and leaves in a 1-unit = 1000 box, y down. White is "no ink": inside a multiplied plate it shows the paper.
const CUT = ' fill="none" stroke="#fff" stroke-linecap="round" stroke-width="';
const FRUIT = {
  apple: `<path d="M0-190C70-250 300-250 305-20C305 140 200 285 95 280Q0 262-95 280C-200 285-305 140-305-20C-300-250-70-250 0-190Z"/><path d="M0-195Q4-260 32-330"${CUT.replace('#fff', 'currentColor')}24"/><path d="M20-262Q90-390 235-352Q160-235 20-262Z"/><path d="M50-272L200-338"${CUT}8"/><path d="M-232 40Q-240-110-140-170"${CUT}17"/>`,
  leaf: `<path d="M0-400C150-250 205-60 165 110C140 230 70 330 0 400C-90 320-160 200-165 60C-170-90-110-260 0-400Z"/><path d="M0 390Q0 440-22 480"${CUT.replace('#fff', 'currentColor')}20"/><path d="M0-385Q18 0 0 395M8-240L82-292M8-240L-66-296M10-150L128-228M10-150L-112-240M10-50L158-138M10-50L-140-152M8 50L165-42M8 50L-150-56M6 150L152 62M6 150L-138 48M4 245L112 172M4 245L-104 160"${CUT}9"/>`,
  citrus: `<circle r="266" fill="none" stroke="currentColor" stroke-width="38"/>${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36})" d="M0-34L58-206Q0-238-58-206Z" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/>`).join('')}`,
  pear: `<path d="M40-230C120-215 115-110 150-40C185 30 215 60 212 135C205 260 110 325 0 325C-110 325-205 260-212 135C-215 60-150 30-120-40C-90-110-100-240 40-230Z"/><path d="M40-225Q50-290 78-335"${CUT.replace('#fff', 'currentColor')}24"/><path d="M0-80Q130 85 0 250Q-130 85 0-80Z"${CUT}11"/><ellipse cy="122" rx="20" ry="44" fill="#fff"/>`,
  cherry: `<circle cx="-140" cy="130" r="135"/><circle cx="150" cy="90" r="125"/><path d="M-80 20Q-50-170 30-300M125-20Q120-180 30-300"${CUT.replace('#fff', 'currentColor')}14"/><path d="M30-300Q-140-400-290-255Q-130-170 30-300Z"/><path d="M0-292L-250-262"${CUT}8"/><path d="M-205 95Q-190 65-160 60M92 55Q105 28 135 22"${CUT}18"/>`,
};
const near1 = (v) => +v.toFixed(1);
const STILL = {
  overprint(C, r, id, x, y, w, h) {
    id = own(id, C, w, h);
    const m = Math.min(w, h), Z = m * 0.5, plate = ['', '', ''], cols = Math.ceil(w / Z) + 1, rows = Math.ceil(h / Z) + 1, ox = r() * Z, oy = r() * Z, turn = Math.floor(r() * 3);
    const pick = [['apple', 'cherry', 'cherry', 'apple', 'leaf'], ['leaf', 'leaf', 'leaf', 'pear'], ['citrus', 'citrus', 'pear', 'apple']];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const k = (i + 2 * j + turn) % 3, kind = pick[k][Math.floor(r() * pick[k].length)], z = m * (0.9 + 0.36 * r()) / 1000, cx = x - ox + (i + 0.5 + 0.34 * (r() - 0.5) - 0.14 * (j - 1)) * Z, cy = y - oy + (j + 0.5 + 0.34 * (r() - 0.5) + 0.14 * (i - 1)) * Z, a = kind === 'leaf' ? r() * 360 : (r() - 0.5) * 75;
      if (cx < x - Z || cx > x + w + Z || cy < y - Z || cy > y + h + Z) { continue; }
      let dots = ''; // specks of missing ink, thicker toward the light
      for (let q = 0; q < 230; q++) { const o = r() * 6.283, l = Math.sqrt(r()) * 330 * z, dx = Math.cos(o) * l - l * 0.24, dy = Math.sin(o) * l - l * 0.34; if (dx * 0.6 + dy * 0.8 < (r() - 0.2) * 420 * z) dots += `M${near1(cx + dx)} ${near1(cy + dy)}h0`; }
      plate[k] += `<g transform="translate(${near1(cx)} ${near1(cy)}) rotate(${near1(a)}) scale(${+z.toFixed(3)})">${FRUIT[kind]}</g><path d="${dots}" stroke="#fff" stroke-opacity=".7" stroke-linecap="round" stroke-width="${near1(Math.max(0.9, m / 330))}"/>`;
    }
    return `<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id}c)" style="isolation:isolate"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C[0]}"/>${plate.map((s, k) => `<g fill="${C[k + 1]}" color="${C[k + 1]}" style="mix-blend-mode:multiply">${s}</g>`).join('')}</g>`;
  },
  nap(C, r, id, x, y, w, h) {
    id = own(id, C, w, h);
    // Light on a brushed arc depends only on its direction, so one straight gradient across the circle shades it exactly.
    const [A, B, L, D] = C, m = Math.min(w, h), th = 2.1 + (r() - 0.5) * 0.8, lx = Math.cos(th), ly = -Math.sin(th), dark = mix(A, '#000000', 0.2);
    const tone = (g) => { const v = g ** 2.4; return mix(mix(mix(dark, B, Math.min(1, v * 0.97)), L, g ** 12 * 0.34), D, 0.03 * (1 - g)); };
    let defs = '', s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${mix(dark, B, 0.16)}"/>`;
    for (let i = 0; i < 9; i++) {
      const a = r(), b = r(), o = r() * 6.283, R = (0.7 + 1.1 * r()) * m, W2 = (0.17 + 0.16 * a) * m, cx = x + w / 2 + (a - 0.5) * 2.2 * m * Math.max(1, w / h / 1.6) + R * Math.cos(o), cy = y + h / 2 + (b - 0.5) * 1.1 * m + R * Math.sin(o), sg = (ly * Math.cos(o) - lx * Math.sin(o)) * (i % 2 - 0.5) < 0 ? -1 : 1, gx = ly * sg, gy = -lx * sg, ring = (k, a) => `<circle cx="${near1(cx)}" cy="${near1(cy)}" r="${near1(R)}" stroke-width="${near1(W2 * k)}" ${a}/>`;
      const stops = Array.from({ length: 11 }, (_, q) => `<stop offset="${q / 10}" stop-color="${tone(q / 10)}"/>`).join('');
      defs += `<linearGradient id="${id}${i}" gradientUnits="userSpaceOnUse" x1="${near1(cx - gx * R)}" y1="${near1(cy - gy * R)}" x2="${near1(cx + gx * R)}" y2="${near1(cy + gy * R)}">${stops}</linearGradient>`;
      const arc = (q, e1, e2) => { const f = o + Math.PI - e1, t = o + Math.PI + e2; return `M${near1(cx + q * Math.cos(f))} ${near1(cy + q * Math.sin(f))}A${near1(q)} ${near1(q)} 0 ${e1 + e2 > Math.PI ? 1 : 0} 1 ${near1(cx + q * Math.cos(t))} ${near1(cy + q * Math.sin(t))}`; };
      for (let k = 0; k < 7; k++) s += ring(2.75 - k * 0.1, `stroke="#000" stroke-opacity="${near1(0.4 + k * 0.12) / 10}"`);
      s += ring(1.97, `stroke="url(#${id}${i})"`);
      let lo = '', hi = '', fine = '';
      for (let q = 0; q < 64; q++) { const at = R + (r() * 2 - 1) * W2 * 0.985, d = arc(at, 0.4 + 1.9 * r(), 0.4 + 1.9 * r()), z = r(); if (z < 0.45) lo += d; else if (z < 0.8) hi += d; else fine += d; }
      const lw = m / 400; s += `<path d="${lo}" stroke="${dark}" stroke-opacity=".26" stroke-width="${near1(lw * 2.4)}"/><path d="${hi}" stroke="url(#${id}${i})" stroke-width="${near1(lw * 1.7)}" style="mix-blend-mode:screen" stroke-opacity=".34"/><path d="${fine}" stroke="${dark}" stroke-opacity=".4" stroke-width="${near1(lw)}"/>`;
    }
    return `<defs>${defs}<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#${id}c)" fill="none">${s}</g>`;
  },
};

// Still SVG artwork. x,y,w,h is the area to cover.
export function svgArt(kind, C, seed, x, y, w, h) {
  const r = rng(seed), [A, B, L, D] = C, n = (v) => +v.toFixed(1);
  const id = kind[0] + kind[2] + (seed % 9973), box = (f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  if (STILL[kind]) return STILL[kind](C, r, id, x, y, w, h);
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
