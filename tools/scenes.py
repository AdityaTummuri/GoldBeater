"""Build real sites with their 3D scene laid over the hero, then look at them.
python3 tools/scenes.py OUT [frames|speed|manners|studio] [--looks a,b] [--colour '#hex,#hex'] [--sizes 1440x900,820x1100,390x844] [--times 1,9] [--scroll 300] [--second]
  --second shows each look's other hero layout
  frames   pictures over time, and one contact sheet for each size. Time is faked, so a slow software renderer shows the same frames.
  speed    real time: until the scene shows, frame rate, long tasks, download size. Only means something on a real graphics card.
  manners  fallbacks, lost context, scrolling, removal; counts live WebGL contexts.
  studio   six previews at once in studio/frame.html, with three.js allowed and then blocked, switched many times.
First: npm install --prefix tools ; pip install playwright pillow numpy ; playwright install chromium"""
import argparse, json, os, re, subprocess
from common import sync_playwright, browser, page, HERE
ROOT = os.path.dirname(HERE)
SCENES = 'porcelain oxblood signal lagoon alloy velvet'.split()
LOOKS = SCENES + ['press', 'orchard']
BUILD = r"""
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [root, out, looks, colour, second] = JSON.parse(process.env.JOB), lib = (f) => import(pathToFileURL(path.join(root, 'lib', f)));
const { SAMPLES } = await lib('samples.mjs'), { brand, make } = await lib('make.mjs'), { resolve } = await lib('looks.mjs'), { runtime, seedOf } = await lib('art.mjs'), F = await lib('scene.mjs');
for (const look of looks) {
  const s = SAMPLES[look], dir = path.join(out, look), b = { ...s.brand, look, ...(colour ? { color: colour } : {}), art: (seedOf(s.brand.name) + 1) % 2 === +second ? 1 : 2 }, f = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true }); brand({ dir, ...b, overwrite: true }); make({ dir, kind: 'site', content: s.site, overwrite: true }); let html = fs.readFileSync(f, 'utf8'); if (/data-s=|gb-depth/.test(html)) continue; // the site already has its scene
  const l = resolve(b), old = runtime([l.art]); if (!html.includes(old)) throw new Error('site script not found'); let S;
  html = html.replace(/<canvas class="art [^>]*data-seed="([^"]+)"[^>]*><\/canvas>/, (m, seed) => { S = F.scene(l, seed, m); return S.html; });
  fs.writeFileSync(f, html.replace(old, () => S.js).replace('</style>', () => S.css + '\n</style>'));
}"""
# Software renderers are refused by the scenes on purpose, and small machines too. Pictures need neither rule.
FORCE = """{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){return g.call(this,t,a&&{...a,failIfMajorPerformanceCaveat:false})};for(const n of ['hardwareConcurrency','deviceMemory'])Object.defineProperty(navigator,n,{value:8,configurable:true})}"""
# Every frame claims to be half a second after the last: too long to count as slow, and a scene never moves more than 60 ms a frame.
CLOCK = """{const r=requestAnimationFrame.bind(window);let t=0,last=-1;window.__frames=0;window.__until=0;performance.now=()=>t;window.requestAnimationFrame=f=>{const go=n=>{if(document.querySelector('canvas[data-on]')&&__frames>=__until)return setTimeout(()=>r(go),40);if(n!==last){last=n;t+=500;if(document.querySelector('canvas[data-on]'))__frames++}f(t)};return r(go)}}"""
COUNT = """{const g=HTMLCanvasElement.prototype.getContext,all=[];window.__live=()=>all.filter(x=>!x.isContextLost()).length;window.__peak=0;window.__all=all;HTMLCanvasElement.prototype.getContext=function(t,a){const x=g.call(this,t,a);if(x&&/webgl/.test(t)&&!all.includes(x)){all.push(x);__peak=Math.max(__peak,__live())}return x}}"""
STATE = """()=>({live:__live(),peak:__peak,scenes:[...document.querySelectorAll('canvas[data-s]')].map(c=>c.dataset.on===''),pictures:[...document.querySelectorAll('canvas[data-fx]')].map(c=>c.style.display=='none'?'under the scene':'ready'in c.dataset?'shown':'blank')})"""

def build(out, looks, colour='', second=False):
    subprocess.run(['node', '--input-type=module', '-e', BUILD], check=True, env={**os.environ, 'JOB': json.dumps([ROOT, os.path.abspath(out), looks, colour, second])})
    return [os.path.join(os.path.abspath(out), k, 'index.html') for k in looks]

def opened(b, f, w=1440, h=900, calm=False, scripts=(FORCE,), route=None, **k):
    g = page(b, w, h, calm=calm, **k); g.said = []
    g.on('pageerror', lambda e: g.said.append('ERROR ' + str(e)[:300])); g.on('console', lambda m: g.said.append(m.text[:900]) if m.type in ('error', 'warning') else None)
    for s in scripts: g.add_init_script(s)
    if route: g.route(re.compile('three@'), route)
    g.goto('file://' + f); return g

def shown(g, ms=60000):
    try: g.wait_for_selector('canvas[data-on]', state='attached', timeout=ms); return True
    except Exception: return False

def sheet(files, name, cols=4, w=640):
    from PIL import Image
    ims = [Image.open(f).convert('RGB') for f in files]; ims = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in ims]; rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    s = Image.new('RGB', (cols * (w + 8), sum(max(i.height for i in r) + 8 for r in rows)), (128, 128, 128)); y = 0
    for r in rows:
        for k, i in enumerate(r): s.paste(i, (k * (w + 8), y))
        y += max(i.height for i in r) + 8
    s.save(name); print('sheet', name)

def frames(b, a):
    for colour in a.colour.split(','):
        tag = colour.strip('#') or 'own'; files = build(f'{a.out}/pages-{tag}', a.looks, colour, a.second)
        for size in a.sizes.split(','):
            w, h = map(int, size.split('x')); shots = []
            for f in files:
                look = f.split(os.sep)[-2]; g = opened(b, f, w, h, scripts=(FORCE, CLOCK))
                if a.scroll: g.evaluate(f"scrollTo({{top:{a.scroll},behavior:'instant'}})")
                ok = look not in SCENES or shown(g)
                g.add_style_tag(content='.art.gb3[data-on]{transition:none!important}.gb3{animation:none!important}')
                for i, t in enumerate(float(x) for x in a.times.split(',')):
                    if ok and look in SCENES:
                        g.evaluate(f'__until={round(t / 0.06)}')
                        try: g.wait_for_function("__frames>=__until||!document.querySelector('canvas[data-on]')", polling=200, timeout=90000)  # not on animation frames: CLOCK holds those
                        except Exception: g.said.append('TIMED OUT ' + str(g.evaluate("[__frames,__until,document.hidden,document.querySelectorAll('canvas[data-on]').length]")))
                        ok = bool(g.query_selector('canvas[data-on]')); g.wait_for_timeout(120)
                    n = f'{a.out}/{look}-{tag}-{w}-{i}.png'; g.screenshot(path=n); shots.append(n)
                print(look, tag, w, 'ok' if ok else 'NO SCENE', [x for x in g.said if 'KHR_parallel' not in x][:4], flush=True); g.context.close()
            sheet(shots, f'{a.out}/sheet-{tag}-{w}.png', cols=len(a.times.split(',')) * (2 if w > 600 else 4))

def speed(b, a):
    for f in build(f'{a.out}/pages-speed', [k for k in a.looks if k in SCENES]):
        for w, h, dpr in ((1440, 900, 2), (390, 844, 3)):
            g = opened(b, f, w, h, scripts=(FORCE, "new PerformanceObserver(l=>(window.__long=(window.__long||[]).concat(l.getEntries().map(e=>Math.round(e.duration))))).observe({type:'longtask',buffered:true})"), device_scale_factor=dpr); ok = shown(g)
            r = g.evaluate("""async()=>{const at=performance.now(),d=[];let l=at;await new Promise(done=>{const f=t=>{d.push(t-l);l=t;t-at<5000?requestAnimationFrame(f):done()};requestAnimationFrame(f)});d.shift();d.sort((a,b)=>a-b);const c=document.querySelector('canvas[data-s]'),x=document.createElement('canvas').getContext('webgl2'),e=x&&x.getExtension('WEBGL_debug_renderer_info');
return{until_scene_ms:Math.round(at),first_paint_ms:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),fps:Math.round(1000*d.length/d.reduce((a,b)=>a+b,0)),frame_ms_middle:+d[d.length>>1].toFixed(1),frame_ms_worst_20th:+d[Math.floor(d.length*.95)].toFixed(1),drawn_at:c&&c.width+'x'+c.height,long_tasks_ms:window.__long||[],card:e?x.getParameter(e.UNMASKED_RENDERER_WEBGL):'none'}}""")
            print(f.split(os.sep)[-2], w, json.dumps(r) if ok else 'NO SCENE', g.said[:2]); g.context.close()

def manners(b, a):
    for f in build(f'{a.out}/pages-manners', [k for k in a.looks if k in SCENES]):
        look = f.split(os.sep)[-2]
        def run(name, act, scripts=(FORCE, COUNT), **k):
            hits = []; g = opened(b, f, scripts=scripts, **k); g.on('request', lambda r: hits.append(r.url) if 'three@' in r.url else None); r = act(g); bad = [x for x in g.said if x.startswith('ERROR') or 'Too many active' in x]
            print(f'{look:10}{name:24}', json.dumps(r), 'errors', bad); g.context.close()
        def rest(ms): return lambda g: (g.wait_for_timeout(ms), g.evaluate(STATE))[1]
        def then(*steps):
            def act(g):
                if not shown(g): return 'NO SCENE'
                g.wait_for_timeout(2200); out = [g.evaluate(STATE)]
                for js in steps: g.evaluate(js); g.wait_for_timeout(6000); out.append(g.evaluate(STATE))
                return out
            return act
        run('reduced motion', rest(3000), calm=True)
        run('Save-Data', rest(3000), scripts=(FORCE, COUNT, "Object.defineProperty(navigator,'connection',{value:{saveData:true}})"))
        run('no WebGL2', rest(3000), scripts=(FORCE, COUNT, "{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){return t=='webgl2'?null:g.call(this,t,a)}}"))
        run('three.js blocked', rest(4000), route=lambda r: r.abort())
        run('three.js altered', rest(4000), route=lambda r: r.fulfill(body='export default 1', content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        run('three.js never answers', rest(4000), route=lambda r: None)
        run('context lost', then("__all.at(-1).getExtension('WEBGL_lose_context').loseContext()"))
        run('to the end and back', then("scrollTo({top:document.body.scrollHeight,behavior:'instant'})", "scrollTo({top:0,behavior:'instant'})"))
        run('hero removed', then("document.querySelector('.hero').remove()"))

def studio(b, a):
    files = build(f'{a.out}/pages-studio', LOOKS); src = open(os.path.join(ROOT, 'studio', 'frame.html'), encoding='utf-8').read(); rule = 'https://cdn.jsdelivr.net/npm/matter-js@0.20.0/'; three = 'https://cdn.jsdelivr.net/npm/three@0.185.1/build/'
    for name, text in (('allowed', src if three in src else src.replace(rule, rule + ' ' + three)), ('blocked', src.replace(' ' + three, ''))):
        with open(f'{a.out}/frame-{name}.html', 'w', encoding='utf-8') as o: o.write(text)
        with open(f'{a.out}/six-{name}.html', 'w', encoding='utf-8') as o: o.write('<!DOCTYPE html><title>six</title><style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}iframe{width:100%;height:440px;border:0}</style><script>const P=' + json.dumps([open(f, encoding='utf-8').read() for f in files]).replace('</', '<\\/') + f""",show=k=>{{document.body.replaceChildren();for(let i=0;i<6;i++){{const f=document.createElement('iframe');f.sandbox='allow-scripts allow-popups';f.onload=null;f.html=P[(i+k)%8];f.src='frame-{name}.html';document.body.append(f)}}}};addEventListener('message',e=>{{if(e.data.frame=='ready')for(const f of document.querySelectorAll('iframe'))if(f.contentWindow==e.source)e.source.postMessage({{html:f.html}},'*')}})</script><body>""")
        g = opened(b, os.path.abspath(f'{a.out}/six-{name}.html'), 1440, 900, scripts=(FORCE, COUNT))
        for k in range(9): g.evaluate(f'show({k})'); g.wait_for_timeout(12000 if k in (0, 8) else 2500)
        seen = [x.evaluate("()=>[__live(),__peak,document.querySelectorAll('canvas[data-on]').length]") for x in g.frames[1:]]; g.screenshot(path=f'{a.out}/six-{name}.png')
        print('three.js', name, '[live contexts, most at once, scenes] for each preview', seen, 'too many contexts:', sum('Too many active' in x for x in g.said), 'errors', [x for x in g.said if x.startswith('ERROR')][:3]); g.context.close()

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('out'); p.add_argument('what', nargs='?', default='frames', choices=['frames', 'speed', 'manners', 'studio'])
    p.add_argument('--looks', default=','.join(LOOKS)); p.add_argument('--colour', default=''); p.add_argument('--sizes', default='1440x900,820x1100,390x844'); p.add_argument('--times', default='1,9'); p.add_argument('--scroll', type=int, default=0); p.add_argument('--second', action='store_true')
    a = p.parse_args(); a.looks = a.looks.split(','); os.makedirs(a.out, exist_ok=True)
    with sync_playwright() as play: b = browser(play); print('browser', b.version); {'frames': frames, 'speed': speed, 'manners': manners, 'studio': studio}[a.what](b, a); b.close()
