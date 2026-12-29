"""Worst-case contrast of text over artwork: hide the text, photograph what is behind it, compare every pixel.
python3 tools/text-over-art.py page.html ..."""
import io, os, re, sys
import numpy as np
from PIL import Image
from common import sync_playwright, browser, page
FIND=r"""()=>{const o=[];const cs=[...document.querySelectorAll('canvas[data-fx]')].map(c=>c.getBoundingClientRect());const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const t=w.currentNode,e=t.parentElement;if(!t.data.trim()||/SCRIPT|STYLE/.test(e.tagName)||e.closest('.sr'))continue;let solid=false;for(let x=e;x&&x!==document.body;x=x.parentElement){const b=getComputedStyle(x).backgroundColor;if(!/, 0\)$|transparent/.test(b)&&!x.querySelector('canvas')){solid=true;break}}if(solid)continue;
const g=document.createRange();g.selectNodeContents(t);for(const r of g.getClientRects()){if(r.width>3&&cs.some(c=>c.left<r.right&&c.right>r.left&&c.top<r.bottom&&c.bottom>r.top)){const s=getComputedStyle(e);o.push({t:t.data.trim().slice(0,22),x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height,c:s.color,f:parseFloat(s.fontSize),b:+s.fontWeight})}}}return o}"""
def lum(a):
    a=a/255.0;a=np.where(a<=.03928,a/12.92,((a+.055)/1.055)**2.4);return a@np.array([.2126,.7152,.0722])
with sync_playwright() as p:
    b=browser(p)
    for f in sys.argv[1:]:
        for W in (1440,390):
            g=page(b,W);g.goto('file://'+os.path.abspath(f));g.wait_for_timeout(700);T=g.evaluate(FIND)
            g.add_style_tag(content='*{color:transparent!important;text-shadow:none!important}');g.wait_for_timeout(120);I=np.asarray(Image.open(io.BytesIO(g.screenshot(full_page=True))).convert('RGB')).astype(float);bad=[]
            for t in T:
                m=[float(x) for x in re.findall(r'[\d.]+',t['c'])[:3]];x,y=max(0,int(t['x'])),max(0,int(t['y']));R=I[y:y+int(t['h']),x:x+int(t['w'])].reshape(-1,3)
                if not len(R):continue
                a=float(lum(np.array(m)));L=lum(R);k=(np.maximum(a,L)+.05)/(np.minimum(a,L)+.05);w5=float(np.percentile(k,3));need=3 if t['f']>=24 or (t['f']>=18.66 and t['b']>=700) else 4.5
                if w5<need:bad.append(f"{t['t']} {w5:.1f}/{need}")
            print('/'.join(f.split('/')[-2:]),W,len(T),'texts','OK' if not bad else bad[:6]);g.context.close()
    b.close()
