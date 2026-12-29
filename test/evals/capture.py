"""Opens every page in a folder of runs and writes what a visitor sees. This is the only script here that needs a browser, so it can
run on another machine: it needs this repository, Python with playwright and pillow, a Chromium, and the internet for web fonts.
  python test/evals/capture.py FOLDER OUT [--words-only] [--skip-done]
FOLDER is any folder that holds runs, such as results/haiku/alone/r1 or results. A run is a folder with run.json and files/.
OUT gets, for every page, MODEL-ARM-rN-BRIEF-PAGE.json (its words, script errors, hosts, hidden credits) and .webp (its picture;
a short film for the open briefs). check.py reads the words and opens no browser."""
import base64, io, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from look import browser, open_page, sync_playwright
from markdown import page as readme
RULES = {k: v for k, v in json.load(open(os.path.join(HERE, 'facts.json'))).items() if k != 'how'}
label = lambda run: '-'.join(os.path.abspath(run).split(os.sep)[-4:])
WORDS = """() => { const out = [], skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
 const walk = (n) => { if (n.nodeType === 3) { const t = n.textContent.replace(/\\s+/g, ' '); if (t.trim()) out.push(t); return; }
  if (n.nodeName === 'BR') { out.push('\\n'); return; }
  if (n.nodeType !== 1 || skip.has(n.tagName)) return; const block = !/^inline/.test(getComputedStyle(n).display); out.push(block ? '\\n' : ' ');
  for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (n.getAttribute(a)) out.push(` [${n.getAttribute(a)}] `);
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) && n.value) out.push(` [${n.value}] `);
  for (const c of n.childNodes) walk(c); out.push(block ? '\\n' : ' '); };
 walk(document.body); const d = document.querySelector('meta[name=description]'); const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => /^(https?:|mailto:|tel:)/.test(h));
 return [document.title, d ? d.content : '', out.join(''), ...new Set(links)].join('\\n').replace(/[ \\t]+/g, ' ').replace(/ ?\\n[ \\n]*/g, '\\n'); }"""

# Credits that would name the maker. Hidden in both arms before the picture is taken, and every hit is reported.
CREDIT = r'goldbeater|claude|anthropic|(made|built|generated|created|designed) (with|by) (ai\\b|an? ai\\b|goldbeater|claude)'
HIDE = """(src) => { const re = new RegExp(src, 'i'), hits = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
 while (w.nextNode()) { const n = w.currentNode; if (/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)) continue; const m = n.textContent.match(re); if (m) { hits.push(n.textContent.trim().slice(0, 120)); n.textContent = n.textContent.replace(new RegExp(src, 'gi'), ''); } } return hits; }"""
WIDE, TALL, OUT_W = 1440, 2600, 1080
FILM_W, FILM_MAX, STEP = 900, 340_000, 0.4

def shoot(b, kind, f):
    src = f
    if kind == 'readme': src = os.path.join(os.path.dirname(f), '.readme-photo.html'); open(src, 'w').write(readme(open(f, encoding='utf8').read()))
    try:
        g, _, _ = open_page(b, src, 1000 if kind == 'readme' else WIDE, 900)
        hits = g.evaluate(HIDE, CREDIT)
        if kind == 'game':  # the first screen, then the same three seconds of play for everyone
            g.wait_for_timeout(300); first = Image.open(io.BytesIO(g.screenshot())); g.mouse.click(WIDE / 2, 450)
            for key in ('Enter', 'Space'): g.keyboard.press(key); g.wait_for_timeout(500)
            for _ in range(4): g.keyboard.press('Space'); g.wait_for_timeout(500)
            second = Image.open(io.BytesIO(g.screenshot())); im = Image.new('RGB', (WIDE, 1812), '#808080'); im.paste(first, (0, 0)); im.paste(second, (0, 912))
        elif kind == 'app': im = Image.open(io.BytesIO(g.screenshot()))
        else:
            for y in range(0, 6000, 700): g.evaluate(f'scrollTo(0, {y})'); g.wait_for_timeout(60)
            g.evaluate('scrollTo(0, 0)'); g.wait_for_timeout(200); im = Image.open(io.BytesIO(g.screenshot(full_page=True))); im = im.crop((0, 0, im.width, min(im.height, TALL)))
        g.context.close()
    finally:
        if src != f: os.remove(src)
    return im.convert('RGB'), hits

GATE = """() => { const re = /^\\W*(enter|begin|start|come in|step in|step inside|open|let me in|continue|skip)\\b/i; const b = [...document.querySelectorAll('button,[role=button],a[href^="#"]')].find((x) => { const r = x.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight && re.test(x.innerText || x.ariaLabel || ''); });
 return b && document.documentElement.scrollHeight <= innerHeight + 40 ? (b.click(), b.innerText) : null; }"""
def film(b, f):
    """Motion is part of an open brief, so it is judged as a silent looping film: three seconds still, then ten seconds of scrolling by mouse wheel.
    A page that cannot scroll yet gets one press on its own Enter or Start button. The steps are the same in both arms."""
    g, _, _ = open_page(b, f, WIDE, 900, calm=False); g.wait_for_timeout(1500); hits = g.evaluate(HIDE, CREDIT)
    # Recorded as it plays, so that a heavy page and a light one both move at their real speed. Then one picture every STEP seconds.
    c = g.context.new_cdp_session(g); shown = []; c.on('Page.screencastFrame', lambda e: (shown.append((e['metadata']['timestamp'], e['data'])), c.send('Page.screencastFrameAck', {'sessionId': e['sessionId']})))
    c.send('Page.startScreencast', {'format': 'jpeg', 'quality': 88, 'maxWidth': WIDE, 'maxHeight': 900}); g.wait_for_timeout(3000)
    if g.evaluate(GATE): g.wait_for_timeout(3000)
    g.mouse.move(WIDE / 2, 450); far = min(max(g.evaluate('document.documentElement.scrollHeight') - 900, 900), 12000)
    for _ in range(50): g.mouse.wheel(0, far / 50); g.wait_for_timeout(200)
    g.wait_for_timeout(600); c.send('Page.stopScreencast'); t, last, frames = shown[0][0], shown[-1][0], []
    while t <= last: frames.append(Image.open(io.BytesIO(base64.b64decode([d for w, d in shown if w <= t][-1]))).convert('RGB').resize((FILM_W, round(FILM_W * 900 / WIDE)), Image.LANCZOS)); t += STEP
    g.context.close()
    for w, q in ((FILM_W, 55), (FILM_W, 40), (720, 40), (720, 28), (560, 28), (560, 18)):
        o = io.BytesIO(); fs = [x.resize((w, round(w * x.height / x.width)), Image.LANCZOS) if w != FILM_W else x for x in frames]; fs[0].save(o, 'WEBP', save_all=True, append_images=fs[1:], duration=round(STEP * 1000), loop=0, quality=q, method=4)
        if o.tell() < FILM_MAX: break
    return o.getvalue(), hits

def pack(im):
    im = im.resize((OUT_W, round(im.height * OUT_W / im.width)), Image.LANCZOS)
    for q in (74, 66, 58, 50, 42):
        o = io.BytesIO(); im.save(o, 'WEBP', quality=q, method=6)
        if o.tell() < 125_000: break
    return o.getvalue()


def main(folder, out):
    runs = sorted(d for d, _, fs in os.walk(folder) if 'run.json' in fs and os.path.basename(d) in RULES); os.makedirs(out, exist_ok=True); n = bad = 0
    with sync_playwright() as p:
        b = browser(p)
        for run in runs:
            rule = RULES[os.path.basename(run)]
            for kind, page in rule['outputs'].items():
                f, name = os.path.join(run, 'files', page), os.path.join(out, f'{label(run)}-{page}')
                if not os.path.isfile(f) or '--skip-done' in sys.argv and os.path.isfile(name + '.json'): continue
                try:
                    if page.endswith('.html'): g, errs, hosts = open_page(b, f, WIDE, 900); seen = g.evaluate(WORDS); g.context.close()
                    else: seen, errs, hosts = open(f, encoding='utf8', errors='replace').read(), [], []
                    hits = []
                    if '--words-only' not in sys.argv:
                        if rule.get('open'): pic, hits = film(b, f)
                        else: im, hits = shoot(b, kind, f); pic = pack(im)
                        open(name + '.webp', 'wb').write(pic)
                    json.dump({'words': seen, 'scriptErrors': errs, 'loadsFrom': hosts, 'creditsHidden': hits}, open(name + '.json', 'w'), indent=1, ensure_ascii=False); n += 1
                    print(os.path.basename(name), f'{len(pic) // 1000} kB' if '--words-only' not in sys.argv else '', hits or '', flush=True)
                except Exception as e: bad += 1; print('FAILED', name, str(e)[:300], flush=True)
        b.close()
    print(f'{len(runs)} runs, {n} pages written, {bad} failed'); return bad

if __name__ == '__main__': sys.exit(1 if main(sys.argv[1], sys.argv[2]) else 0)
