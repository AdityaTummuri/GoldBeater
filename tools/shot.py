"""Photograph pages and report sideways overflow, clipped text and script errors.
python3 tools/shot.py OUT WIDTH HEIGHT view|full page.html ..."""
import os, sys
from common import sync_playwright, browser, page
CLIP = """[...document.querySelectorAll('h1,h2,h3,a,b,dd,td,th,em,p')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('.sc')&&!e.closest('.sr')&&(r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!='inline')}).map(e=>e.tagName+':'+e.textContent.slice(0,30)).slice(0,5)"""
out, w, h, full = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4] == 'full'
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = browser(p)
    for f in sys.argv[5:]:
        g = page(b, w, h); errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
        g.goto('file://' + os.path.abspath(f)); g.wait_for_timeout(700); g.evaluate('document.fonts.ready')
        name = '-'.join(os.path.splitext(os.path.abspath(f))[0].split(os.sep)[-2:]) + f'-{w}.png'
        print(name, 'overflow', g.evaluate('document.documentElement.scrollWidth-innerWidth'), 'clipped', g.evaluate(CLIP), 'errors', errs[:3])
        g.screenshot(path=os.path.join(out, name), full_page=full); g.context.close()
    b.close()
