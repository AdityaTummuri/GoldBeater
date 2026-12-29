"""Opens a made page the way a visitor would: fonts and scripts from the web are allowed, and noted."""
import os, sys
from urllib.parse import urlparse
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
from common import sync_playwright, browser

def open_page(b, f, w, h, calm=True, scale=1):
    c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce' if calm else 'no-preference', device_scale_factor=scale); g = c.new_page(); errs, hosts = [], []
    g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.on('request', lambda r: hosts.append(urlparse(r.url).netloc) if r.url.startswith('http') else None)
    g.goto('file://' + os.path.abspath(f)); g.wait_for_timeout(900); g.evaluate('document.fonts.ready.then(() => 0)')
    g.wait_for_timeout(200); return g, errs, sorted(set(hosts))
