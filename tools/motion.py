"""Films and measures lib/motion.mjs in a real browser: page transitions, openings, sections, buttons, the calm, print,
script-off and narrow versions, load and frame times, the studio's sandbox, and every sound.
First: npm ci --prefix tools ; pip install playwright pillow numpy
python3 tools/motion.py OUT [parts, comma separated] [looks, comma separated]
parts: transitions open scroll buttons safe narrow load frames sound studio audio. Prints ok or FAIL for each check and
exits 1 if any failed. Pictures land in OUT, pages in OUT/pages. Pages whose renderer does not use motion.mjs yet get it added here."""
import base64, functools, http.server, io, json, os, subprocess, sys, threading
import numpy as np
from PIL import Image, ImageDraw
from common import sync_playwright, browser, page
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.abspath(sys.argv[1]); P = os.path.join(O, 'pages'); os.makedirs(O, exist_ok=True)
ALL = 'transitions open scroll buttons safe narrow load frames sound studio audio'.split(); parts = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else ALL
BUILD = r"""
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { gzipSync } from 'node:zlib';
const [root, out] = process.argv.slice(1), at = (f) => import(pathToFileURL(path.join(root, f)));
const { buildAll } = await at('test/samples.mjs'), { SAMPLES } = await at('lib/samples.mjs'), { resolve } = await at('lib/looks.mjs'), { seedOf } = await at('lib/art.mjs'), { motion, synth } = await at('lib/motion.mjs');
buildAll(out + '/before'); const F = { site: 'index.html', app: 'app.html', dashboard: 'dashboard.html', doc: 'document.html', game: 'game.html' }, voices = {}, gz = (s) => gzipSync(s, { level: 9 }).length;
for (const look of Object.keys(SAMPLES)) { const b = { ...SAMPLES[look].brand, look }, l = resolve(b), seed = (seedOf(b.name + (b.art || '')) % 90) / 9 + 1; fs.mkdirSync(`${out}/after/${look}`, { recursive: true }); voices[look] = synth(l, seed);
  for (const [kind, f] of Object.entries(F)) { let h = fs.readFileSync(`${out}/before/${look}/${f}`, 'utf8'); if (!h.includes('gm-set')) { const m = motion(l, seed, { kind }), bar = `<div style="padding:10px max(20px,4.4vw)">${m.html}</div>`, was = gz(h);
    h = h.replace(/@keyframes (?:lift|rise|unroll|unveil)\{.*\n?/g, (x) => (x.endsWith('}}\n') ? '}\n' : '\n')).replace('\n@media (prefers-reduced-motion:reduce){html{scroll', (x) => m.css + x);
    if (m.html) h = kind === 'app' ? h.replace('</footer>', () => '</footer>' + bar) : h.replace('</main>', () => '</main>' + bar);
    const i = h.lastIndexOf('</script>'); h = h.slice(0, i) + m.js + h.slice(i); if (kind === 'site') console.log(`size ${look}: motion and sound add ${gz(h) - was} bytes compressed to the site`); }
    fs.writeFileSync(`${out}/after/${look}/${f}`, h); } }
fs.writeFileSync(out + '/voices.json', JSON.stringify(voices)); fs.copyFileSync(root + '/studio/frame.html', out + '/frame.html');
"""
subprocess.run(['node', '--input-type=module', '-e', BUILD, ROOT, P], check=True, cwd=ROOT)
VOICES = json.load(open(os.path.join(P, 'voices.json'))); LOOKS = sys.argv[3].split(',') if len(sys.argv) > 3 else list(VOICES)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=P)); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/'; NEW = URL + 'after/'
fails = []
def ok(c, name, info=''):
    print(('ok   ' if c else 'FAIL ') + name, info, flush=True)
    if not c: fails.append(name)
snap = lambda g, **k: Image.open(io.BytesIO(g.screenshot(**k))).convert('RGB')
def sheet(name, shots, cols=3, w=620):
    ims = [(t, i.resize((w, max(1, i.height * w // i.width)))) for t, i in shots]; h = max(i.height for _, i in ims) + 6; s = Image.new('RGB', (cols * (w + 6), -(-len(ims) // cols) * h), '#888'); d = ImageDraw.Draw(s)
    for k, (t, i) in enumerate(ims): x, y = k % cols * (w + 6), k // cols * h; s.paste(i, (x, y)); d.rectangle((x, y, x + 8 + 6 * len(t), y + 13), fill='black'); d.text((x + 3, y + 1), t, fill='white')
    s.save(os.path.join(O, name + '.png'))
def fresh(b, w=1440, h=900, calm=False, init='', slow=1, **k):
    g = page(b, w, h, calm, **k); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.set_default_timeout(20000)
    if init: g.context.add_init_script(init)
    if slow > 1: g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': slow})
    return g
def leave(g, to): g.evaluate(f"setTimeout(()=>{{location.href='{to}'}},0)"); g.wait_for_url('**/' + to)

# Time is held still and stepped by hand, so a slow machine films the same frames as a fast one.
HOLD = "addEventListener('pagereveal',e=>{window.vt=!!e.viewTransition;e.viewTransition?.ready.then(()=>{window.held=document.getAnimations();held.forEach(a=>a.pause());window.go=1},x=>{window.bad=String(x);window.go=1})});"
WATCH = """window.L={cls:0,lcp:0,el:'',long:0,ev:0};const ob=(type,f,o)=>{try{new PerformanceObserver(l=>l.getEntries().forEach(f)).observe({type,buffered:true,...o})}catch{}};ob('layout-shift',e=>{if(!e.hadRecentInput)L.cls+=e.value});ob('largest-contentful-paint',e=>{L.lcp=Math.round(e.startTime);L.el=e.element?.tagName});ob('longtask',e=>{L.long+=Math.round(e.duration)});ob('event',e=>{if(e.interactionId)L.ev=Math.max(L.ev,Math.round(e.duration))},{durationThreshold:16});
const X=window.AudioContext;window.made=0;window.AudioContext=class extends X{constructor(...a){super(...a);window.made++;window.ac=this}};"""

def transitions(b, l):
    for w, h in ((1440, 900), (390, 844)):
        g = fresh(b, w, h, init=HOLD); shots = []; g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1500)
        for to in ('dashboard.html', 'app.html'):
            for again in range(3): # the browser drops a transition when a slow machine takes over four seconds to draw the next page
                g.evaluate('window.vt=window.go=undefined'); leave(g, to); g.wait_for_function('window.go||window.vt===false')
                if g.evaluate('vt&&!window.bad'): break
                g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1500)
            ok(g.evaluate('vt&&!window.bad'), f'{l} {w} to {to}: the browser runs the transition', g.evaluate("window.bad||''"))
            if not g.evaluate('window.held?1:0'): continue
            ms = g.evaluate("Math.max(...held.filter(a=>(a.effect.pseudoElement||'').includes('(root)')).map(a=>a.effect.getComputedTiming().duration))"); ok(ms <= 700, f'{l} {w} to {to}: at most 700 ms', f'{ms} ms')
            for f in (.05, .2, .35, .5, .7, .9): g.evaluate(f'held.forEach(a=>a.currentTime={ms * f})'); g.wait_for_timeout(80); shots.append((f'{l} {to[:4]} {ms * f:.0f}ms', snap(g)))
        if shots: sheet(f'transition-{l}-{w}', shots, 3, 620 if w > 900 else 300)
        g.context.close()
def opening(b, l):
    for w, h in ((1440, 900), (390, 844)):
        g = fresh(b, w, h); shots = []; g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1300)
        g.evaluate("document.querySelectorAll('.hero h1,.hero .art').forEach(e=>{e.style.animation='none';e.offsetWidth;e.style.animation=''});window.A=document.getAnimations().filter(a=>/^gm-/.test(a.animationName)&&a.timeline===document.timeline);A.forEach(a=>a.pause())")
        ok(g.evaluate('A.length') > 1, f'{l} {w}: headline and artwork open')
        ok(g.evaluate("Math.max(...A.map(a=>a.effect.getComputedTiming().endTime))") <= 950, f'{l} {w}: open within 950 ms')
        for t in (0, 120, 260, 420, 650, 1000): g.evaluate(f'A.forEach(a=>a.currentTime={t})'); g.wait_for_timeout(80); shots.append((f'{l} open {t}ms', snap(g)))
        sheet(f'open-{l}-{w}', shots, 3, 620 if w > 900 else 300); g.context.close()
def scroll(b, l):
    for w, h in ((1440, 900), (390, 844)):
        g = fresh(b, w, h); shots = []; g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1200); g.add_style_tag(content='html{scroll-behavior:auto!important}'); top, end = g.evaluate("['main section','.end'].map(s=>document.querySelector(s).getBoundingClientRect().top+scrollY)")
        for y in [top - h + k for k in (90, 200, 320, 460, 640, 820)] + [end - h + k for k in (120, 350, 650)]: g.evaluate(f'scrollTo(0,{y})'); g.wait_for_timeout(120); shots.append((f'{l} at {y:.0f}', snap(g)))
        g.evaluate('scrollTo(0,1e6)'); g.wait_for_timeout(1500); left = g.evaluate("document.getAnimations().filter(a=>a.timeline!==document.timeline&&/^gm-/.test(a.animationName)&&a.effect.getComputedTiming().progress<1).length"); ok(left == 0, f'{l} {w}: every section has settled at the end of the page', left)
        sheet(f'scroll-{l}-{w}', shots, 3, 620 if w > 900 else 300); g.context.close()
    # The same page in a browser without scroll timelines.
    g = fresh(b)
    def old(r): a = r.fetch(); r.fulfill(response=a, body=a.text().replace('@supports(animation-timeline:view())', '@supports(display:nope)').replace('@supports not (animation-timeline:view())', '@supports(display:block)').replace("!CSS.supports('animation-timeline:view()')", 'true'))
    g.route('**/index.html', old); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(900); n = g.evaluate("document.querySelectorAll('[data-gm]').length")
    for _ in range(g.evaluate('document.body.scrollHeight') // 300 + 2): g.mouse.wheel(0, 300); g.wait_for_timeout(110)
    g.wait_for_timeout(1300); ok(n > 0 and g.evaluate("[...document.querySelectorAll('[data-gm]')].every(e=>e.dataset.gm=='go')"), f'{l}: without scroll timelines each section plays once', f'{n} waiting'); g.context.close()
def buttons(b, l):
    g = fresh(b, init=WATCH); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1000); s = g.locator('details:not(.menu)>summary')
    if s.count():
        s.last.scroll_into_view_if_needed(); g.wait_for_timeout(200); s.last.hover()
        H = g.evaluate("async()=>{const d=[...document.querySelectorAll('details:not(.menu)')].at(-1),o=[d.offsetHeight];d.firstElementChild.click();for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,50));o.push(d.offsetHeight)}return o}"); ok(H[-1] > H[0] and H[-1] == H[-2], f'{l}: a question opens and comes to rest', H)
    t = g.locator('.end .btn').first
    if t.count():
        t.scroll_into_view_if_needed(); g.wait_for_timeout(400); x = t.bounding_box(); g.mouse.move(x['x'] + 20, x['y'] + 20); g.evaluate("window.T=document.getAnimations().filter(a=>a.transitionProperty);T.forEach(a=>a.pause())"); shots = []
        for ms in (30, 90, 180, 340): g.evaluate(f'T.forEach(a=>a.currentTime={ms})'); shots.append((f'{ms}', snap(g, clip=dict(x=x['x'] - 10, y=x['y'] - 10, width=x['width'] + 20, height=x['height'] + 20))))
        sheet(f'button-{l}', shots, 4, 260)
    g.context.close()
def safe(b, l):
    g = fresh(b, calm=True, init="addEventListener('pagereveal',e=>{e.viewTransition?.ready.then(()=>{window.N=document.getAnimations().map(a=>[a.animationName,a.effect.getComputedTiming().duration])})});"); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(500); ok(g.evaluate("document.getAnimations().length") == 0, f'{l} calm: nothing moves on the page')
    leave(g, 'app.html'); g.wait_for_timeout(700); N = g.evaluate('window.N||[]'); ok(not any('gm-' in x[0] for x in N) and all(x[1] <= 180 for x in N), f'{l} calm: pages only fade, for 180 ms at most', N); g.context.close()
    g = fresh(b); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(300); g.emulate_media(media='print'); g.wait_for_timeout(200)
    R = g.evaluate("({n:document.getAnimations().filter(a=>/^gm-/.test(a.animationName)).length,moved:[...document.querySelectorAll('h1,h2,h3,main p,main li,main dd')].filter(e=>{const s=getComputedStyle(e);return s.transform!='none'||s.filter!='none'||s.opacity!='1'}).length,mask:getComputedStyle(document.querySelector('.hero .art')).maskImage,sound:getComputedStyle(document.querySelector('[data-gm-sound]')).display})"); ok(R['n'] == 0 and R['moved'] == 0 and 'var' not in R['mask'] and R['sound'] == 'none', f'{l} print: at rest, from the first second', R); g.emulate_media(media='screen'); g.pdf(path=os.path.join(O, f'print-{l}.pdf')); g.context.close()
    g = fresh(b, java_script_enabled=False); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1300); shots = [(l + ' no script', snap(g))]; ok(not g.locator('[data-gm-sound]').is_visible(), f'{l} no script: no dead sound switch'); g.mouse.wheel(0, 1000); g.wait_for_timeout(500); shots.append((l + ' scrolled', snap(g))); sheet(f'noscript-{l}', shots, 2); g.context.close()
def narrow(b, l):
    g = fresh(b, 390, 844)
    for f in ('index', 'app', 'dashboard', 'document', 'game'): g.goto(NEW + f'{l}/{f}.html'); g.wait_for_timeout(1200); n = g.evaluate('document.documentElement.scrollWidth-innerWidth'); ok(n <= 0 and not g.errs, f'{l} {f} at 390: no sideways scroll, no script error', (n, g.errs))
    g.context.close()
def load(b, l):
    R = {}
    for name, u in (('after', NEW), ('before', URL + 'before/')):
        runs = []
        for _ in range(3):
            g = fresh(b, init=WATCH, slow=4); g.goto(u + l + '/index.html'); g.wait_for_timeout(2500); m = g.evaluate('({...L})')
            for _ in range(30): g.mouse.wheel(0, 140); g.wait_for_timeout(30)
            m['cls'] = g.evaluate('L.cls'); runs.append(m); g.context.close()
        R[name] = {k: float(np.median([r[k] for r in runs])) for k in ('lcp', 'long', 'cls')}
    a, z = R['after'], R['before']; info = ' '.join(f'{n} {k} {R[n][k]:.4g}' for n in R for k in R[n]); ok(a['cls'] <= z['cls'] + .002, f'{l}: motion adds no layout shift', info); ok(a['lcp'] <= z['lcp'] * 1.3 + 60, f'{l}: motion does not hold back the largest paint')
def frames(b, l):
    F = "addEventListener('pagereveal',e=>{if(!e.viewTransition)return;window.F=[];let go=1;const f=()=>{F.push(performance.now());go&&requestAnimationFrame(f)};e.viewTransition.ready.then(()=>requestAnimationFrame(f));e.viewTransition.finished.then(()=>{go=0;window.done=1})});"
    for slow in (1, 4):
        # The second visit counts: the first pays for the browser compiling its drawing code. Both are printed.
        g = fresh(b, init=F, slow=slow); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(1500); r = []
        for to in ('dashboard.html', 'index.html', 'dashboard.html'): leave(g, to); g.wait_for_function('window.done'); r.append(g.evaluate("({frames:F.length,worst:Math.round(Math.max(0,...F.slice(1).map((x,i)=>x-F[i])))})")); g.wait_for_timeout(900)
        print(f'info {l} cpu/{slow}: transition frames, first visit {r[0]}, back {r[1]}, again {r[2]}'); g.context.close()
def sounds(b, l):
    g = fresh(b, init=WATCH); g.goto(NEW + l + '/index.html'); g.wait_for_timeout(700); g.mouse.wheel(0, 900); g.wait_for_timeout(300); g.mouse.click(5, 300); g.keyboard.press('Tab'); ok(g.evaluate('made') == 0, f'{l}: no audio context before the switch')
    s = g.locator('[data-gm-sound]').first; s.focus(); g.keyboard.press('Space'); g.wait_for_timeout(700); r = g.evaluate("[made,window.ac?.state,document.querySelector('[data-gm-sound]').getAttribute('aria-checked'),localStorage.getItem('gb-sound')]"); ok(r == [1, 'running', 'true', 'on'], f'{l}: the space bar turns sound on', r); print(f'info {l}: slowest press {g.evaluate("L.ev")} ms')
    snap(g).save(os.path.join(O, f'switch-{l}.png')); g.evaluate("Object.defineProperty(document,'hidden',{get:()=>window.hid,configurable:true});window.hid=true;document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(700); ok(g.evaluate('ac.state') == 'suspended', f'{l}: a hidden tab is silent')
    g.evaluate("window.hid=false;document.dispatchEvent(new Event('visibilitychange'))"); g.wait_for_timeout(700); ok(g.evaluate('ac.state') == 'running', f'{l}: and picks up again')
    g.goto(NEW + l + '/app.html'); g.wait_for_timeout(500); r = g.evaluate("[made,document.querySelector('[data-gm-sound]').getAttribute('aria-checked')]"); ok(r == [0, 'true'], f'{l}: the next page remembers, and waits for a press', r); g.mouse.click(700, 60); g.wait_for_timeout(500); ok(g.evaluate('made') == 1, f'{l}: which starts it'); g.locator('[data-gm-sound]').first.click(); g.wait_for_timeout(700); ok(g.evaluate("[ac.state,localStorage.getItem('gb-sound')].join()") == 'suspended,off' and not g.errs, f'{l}: and off is off', g.errs); g.context.close()
def studio(b, l):
    g = fresh(b, 1200, 800); g.goto(URL + 'after/'); html = open(os.path.join(P, 'after', l, 'index.html'), encoding='utf8').read()
    g.evaluate("(html)=>new Promise(done=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-forms allow-downloads');f.style='width:1100px;height:700px;border:0';addEventListener('message',e=>{if(e.data.frame=='ready')f.contentWindow.postMessage({html,y:0},'*');if(e.data.frame=='drawn')done()});f.src='/frame.html';document.body.replaceChildren(f)})", html); g.wait_for_timeout(1300)
    f = next(x for x in g.frames if x != g.main_frame); s = f.locator('[data-gm-sound]').first; s.scroll_into_view_if_needed(); s.click(); g.wait_for_timeout(500); ok(s.get_attribute('aria-checked') == 'true' and not g.errs, f'{l}: opens and sounds inside the studio sandbox', g.errs); snap(g).save(os.path.join(O, f'studio-{l}.png')); g.context.close()

# ---- Sound, rendered offline by the page's own code. Nobody can hear it here; these numbers only catch faults.
SR = 48000; db = lambda v: float(20 * np.log10(max(v, 1e-9)))
RUN = """async([code,sec,what])=>{const A=new OfflineAudioContext(1,sec*48000,48000),M=new Function('A',code+';return make(A,D)')(A);if(what=='bed')M.bed(0,sec);else if(what=='rapid')for(let i=0;i<24;i++)M.tap(i%3,.1+i*.05);else if(what=='mix'){M.bed(0,sec);for(let i=0;i<8;i++)M.tap(i%3,1+i*2.1)}else M.tap(+what,.1);
const u=new Uint8Array((await A.startRendering()).getChannelData(0).buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}"""
def loud(x): # ITU-R BS.1770: K weighting in the frequency domain, 400 ms windows
    n = len(x); z = np.exp(-2j * np.pi * np.fft.rfftfreq(n)); q = lambda b, a: (b[0] + b[1] * z + b[2] * z * z) / (1 + a[0] * z + a[1] * z * z)
    y = np.fft.irfft(np.fft.rfft(x) * q((1.53512485958697, -2.69169618940638, 1.19839281085285), (-1.69065929318241, .73248077421585)) * q((1, -2, 1), (-1.99004745483398, .99007225036621)), n); e = np.array([np.mean(y[i:i + 19200] ** 2) for i in range(0, max(1, n - 19200), 4800)]) + 1e-12; L = -.691 + 10 * np.log10(e); k = e[L > -70]
    return (-.691 + 10 * np.log10(k.mean()) if len(k) else -99.), L.max()
def spectrum(x, W=560, H=150):
    N = 2048; h = max(1, (len(x) - N) // W); a = np.array([np.abs(np.fft.rfft(x[i * h:i * h + N] * np.hanning(N))) / (N / 4) for i in range(W) if i * h + N <= len(x)]).T; k = np.clip(np.geomspace(40, 16000, H) / SR * N, 0, N // 2).astype(int); v = np.clip((20 * np.log10(a[k] + 1e-7) + 110) / 90, 0, 1)[::-1]
    return Image.fromarray((np.stack([np.clip(v * 2.2 - .5, 0, 1), np.clip(v * 1.6 - .6, 0, 1), np.sin(v * 3.1) * .7], -1).clip(0, 1) * 255).astype('uint8')).resize((W, H * 2))
def audio(b):
    g = fresh(b); g.goto('about:blank'); shots = []
    for l in LOOKS:
        get = lambda sec, what: np.frombuffer(base64.b64decode(g.evaluate(RUN, [VOICES[l], sec, what])), '<f4').astype(float); tap, opened, rapid, bed, mix = get(3, '0'), get(3, '1'), get(5, 'rapid'), get(60, 'bed'), get(20, 'mix')
        top = max(np.abs(x).max() for x in (tap, opened, rapid, bed, mix)); I, M = loud(bed); live = np.nonzero(np.abs(tap) > 1e-4)[0]; ok(db(top) <= -10.4, f'{l} sound: never above -10.4 dBFS', f'loudest {db(top):.1f}'); ok(-49 < I < -39, f'{l} sound: the bed is quiet', f'{I:.1f} LUFS, loudest 400 ms {M:.1f}'); ok(live[0] >= 4800 and np.abs(tap[-480:]).max() < 1e-5, f'{l} sound: a tap starts and ends in silence', f'{(live[-1] - live[0]) / 48:.0f} ms, peak {db(np.abs(tap).max()):.1f}, loudness {loud(tap)[1]:.1f}')
        step = np.abs(np.diff(tap)).max() / np.abs(tap).max(); S = np.abs(np.fft.rfft(tap)) ** 2; f = np.fft.rfftfreq(len(tap), 1 / SR); hi = S[f > 6000].sum() / S.sum(); ok(step < .45, f'{l} sound: no click in a tap', f'steepest step {step:.2f} of peak'); ok(hi < .06, f'{l} sound: nothing shrill', f'{hi * 100:.1f}% above 6 kHz, centre {(S * f).sum() / S.sum():.0f} Hz'); ok(abs(bed.mean()) < 1e-3, f'{l} sound: no offset')
        # Loop search. A copied stretch lines up exactly at some lag, in every part of the spectrum, so the bed is whitened first; steady notes then no longer look like loops.
        X = np.fft.rfft(bed, 2 * len(bed)); w = np.abs(X); w = np.convolve(w, np.ones(401) / 401, 'same') + 1e-9; r = np.fft.irfft(np.abs(X / w) ** 2)[:30 * SR]; k = SR + int(np.abs(r[SR:]).argmax()); ok(abs(r[k] / r[0]) < .3, f'{l} sound: no loop between 1 and 30 s', f'best match {abs(r[k] / r[0]):.2f} at {k / SR:.1f} s'); shots += [(l + ' tap', spectrum(tap[:57600])), (l + ' open', spectrum(opened[:57600])), (l + ' bed 60s', spectrum(bed))]
    sheet('sound', shots, 3, 560); g.context.close()

DO = dict(transitions=transitions, open=opening, scroll=scroll, buttons=buttons, safe=safe, narrow=narrow, load=load, frames=frames, sound=sounds, studio=studio)
with sync_playwright() as p:
    b = browser(p)
    for part in parts:
        for l in LOOKS if part in DO else [None]:
            try: DO[part](b, l) if l else audio(b)
            except Exception as e: ok(False, f'{part} {l or ""}: ran to the end', str(e).split('\n')[0][:300])
    b.close()
print(f'{len(fails)} failed' if fails else 'all passed'); sys.exit(bool(fails))
