"""Measure what a browser really shows: text contrast, field labels, aligned numbers, small tap targets.
python3 tools/readable.py page.html ..."""
import os, sys
from common import sync_playwright, browser, page
JS=r"""()=>{const P=s=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.fillStyle='#000';c.fillStyle=s;c.clearRect(0,0,1,1);c.fillRect(0,0,1,1);const d=c.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
const L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},ov=(a,b)=>a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3])).concat(1);
const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!='hidden'&&!e.closest('.sr,[hidden]')};
const bad=[];let n=0,skip=0;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const t=w.currentNode,e=t.parentElement;if(!t.data.trim()||!e||/SCRIPT|STYLE|OPTION/.test(e.tagName)||!vis(e))continue;
let ch=[],op=1,art=false;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);op*=+s.opacity;const c=P(s.backgroundColor);if(s.backgroundImage!='none')art=true;if(c[3]>0){ch.push(c);if(c[3]==1)break}}
const r=e.getBoundingClientRect();for(const c of document.querySelectorAll('canvas')){const q=c.getBoundingClientRect();if(!ch.some(z=>z[3]==1&&0)&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)art=true}
if(art){skip++;continue}n++;let bg=[255,255,255,1];for(const c of ch.reverse())bg=ov(c,bg);const s=getComputedStyle(e);let fg=P(e.closest('svg')?s.fill:s.color);fg[3]*=op;fg=ov(fg,bg);const a=L(fg),b=L(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.66&&+s.fontWeight>=700);if(k<(big?3:4.5))bad.push(t.data.trim().slice(0,24)+' '+k.toFixed(2))}
const name=e=>(e.getAttribute('aria-label')||[...(e.labels||[])].map(l=>l.textContent).join('')).trim();
const F=[...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(e=>!e.hidden);
const num=[...document.querySelectorAll('td')].filter(e=>/^[-+$€]?[\d.,]+[k%M]?$/.test(e.textContent.trim()));
return{textChecked:n,overArt:skip,lowContrast:bad.length,examples:[...new Set(bad)].slice(0,6),fields:F.length,unlabelled:F.filter(e=>!name(e)).length,numCells:num.length,notTabular:num.filter(e=>!getComputedStyle(e).fontVariantNumeric.includes('tabular')).length,smallTargets:[...document.querySelectorAll('button,a,select,input')].filter(e=>vis(e)&&e.getBoundingClientRect().height<24).length,h1:getComputedStyle(document.querySelector('h1')).letterSpacing,minFont:Math.min(...[...document.querySelectorAll('body *')].filter(e=>vis(e)&&[...e.childNodes].some(t=>t.nodeType==3&&t.data.trim())).map(e=>parseFloat(getComputedStyle(e).fontSize)))}}"""
with sync_playwright() as p:
    b=browser(p)
    for f in sys.argv[1:]:
        g=page(b);g.goto('file://'+os.path.abspath(f));g.wait_for_timeout(600);print('/'.join(os.path.abspath(f).split(os.sep)[-2:]),g.evaluate(JS));g.context.close()
    b.close()
