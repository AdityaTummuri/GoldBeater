"""Shared browser set-up. Fonts and libraries that pages load from jsDelivr are served from ./node_modules,
so tests run offline. First: npm install --prefix tools ; pip install playwright pillow numpy
Set CHROME to your browser if it is not found."""
import mimetypes, os, re, shutil
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
NM = os.path.join(HERE, 'node_modules') + '/'
CHROME = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium') or next((p for p in ('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',) if os.path.exists(p)), None)
ARGS = ['--use-gl=angle', '--ignore-gpu-blocklist', '--disable-background-networking'] + (['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] if os.environ.get('CI') or hasattr(os, 'geteuid') and os.geteuid() == 0 else [])

def cdn(route):
    m = re.match(r'https://cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)(?:@[^/]+)?/(.*)', route.request.url)
    p = m and NM + m[1] + '/' + m[2].split('?')[0]
    if p and os.path.isfile(p): route.fulfill(path=p, content_type=mimetypes.guess_type(p)[0] or 'font/woff2', headers={'access-control-allow-origin': '*'})
    else: print('MISSING', route.request.url); route.abort()

def browser(p): return p.chromium.launch(executable_path=CHROME, args=ARGS)

def page(b, w=1440, h=900, calm=True, **k):
    c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if calm else 'no-preference', **k)
    c.route(re.compile('^https:'), cdn); return c.new_page()
