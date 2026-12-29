"""Builds the blind test page, which holds the pages themselves, live and side by side. Opens no browser.
  python3 test/evals/blind.py --alone results/haiku/alone/r1 --with results/haiku/goldbeater/r1 --out results/blind-test.html
A pair counts as ready only when both pages exist; the finished page refuses to give a result until all are ready.
Rebuild with the same command when the second arm is done."""
import base64, hashlib, json, os, re, secrets, sys
from markdown import page as readme
HERE = os.path.dirname(os.path.abspath(__file__))
opt = lambda k, d=None: sys.argv[sys.argv.index('--' + k) + 1] if '--' + k in sys.argv else d
BRIEFS = {k: v for k, v in json.load(open(os.path.join(HERE, 'facts.json'))).items() if k != 'how'}
ASKS = {'open': [['more premium', 'Which looks more premium?'], ['more original', 'Which is more original?']], 'set': [['better made', 'Which looks better made?']]}
WHAT = {'site': 'Website', 'doc': 'Printed guide', 'dashboard': 'Dashboard', 'app': 'Records app', 'readme': 'README on GitHub', 'game': 'Browser game'}
WHO = {'wine': 'a wine bar', 'boats': 'a boat trip company', 'dental': 'a dental practice', 'ledger': 'payment matching software', 'race': 'a running event', 'perfume': 'a perfume named after a storm', 'clocks': 'a museum of clocks open at night'}
# Words that would name the maker are taken out of both arms before a page goes in, and every hit is reported.
MAKER = re.compile(r'<!--(?:(?!-->).)*?(?:goldbeater|claude|anthropic)(?:(?!-->).)*?-->|<meta[^>]*name=["\']?generator[^>]*>|(?:made|built|generated|created|designed) (?:with|by) (?:goldbeater|claude|ai\b|an? ai\b)|goldbeater|claude|anthropic', re.I | re.S)
# Pages are shown in a closed-off frame, which has no storage and no other page to go to. The same few lines go into both arms.
HEAD = "<script>try{localStorage}catch{for(const k of['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,k,{value:{getItem:x=>m.has(x+'')?m.get(x+''):null,setItem:(x,v)=>{m.set(x+'',v+'')},removeItem:x=>{m.delete(x+'')},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}}addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');e.preventDefault();if(h[0]==='#'){const t=h==='#'?document.documentElement:document.getElementById(decodeURIComponent(h.slice(1)));t&&t.scrollIntoView()}})</script>"
def live(f):
    src, d = open(f, encoding='utf8').read(), os.path.dirname(f)
    if f.endswith('.md'): src = readme(src)
    def inside(m):
        p = os.path.join(d, m[2]); return m[1] + 'data:image/svg+xml;base64,' + base64.b64encode(open(p, 'rb').read()).decode() if m[2].endswith('.svg') and os.path.isfile(p) else m[0]
    src = re.sub(r'(\b(?:src|srcset|href)=["\'])(?![a-z]+:|#|//)([^"\'\s]+)', inside, src); hits = MAKER.findall(src); src = MAKER.sub('', src)
    at = re.search(r'<head[^>]*>', src, re.I) or re.search(r'<!doctype[^>]*>', src, re.I); return (src[:at.end()] + HEAD + src[at.end():] if at else HEAD + src), [h[:60] for h in hits]

pairs, answers, ready, log = [], [], 0, []
for brief, rule in BRIEFS.items():
    for kind, page in rule['outputs'].items():
        pics, both = [], True
        for arm in ('alone', 'with'):
            f = os.path.join(opt(arm, ''), brief, 'files', page); there = os.path.isfile(f); both &= there
            src, hits = live(f) if there else ('', []); pics.append((arm, src)); log += [f'{arm} {brief} {page}: {hits}'] if hits else []
        ready += both; secrets.SystemRandom().shuffle(pics); answers.append('01'[pics[0][0] == 'with'])
        pairs.append({'id': f'{brief}.{kind}', 'say': f'{WHAT[kind]} for {WHO[brief]}', 'asks': ASKS['open' if rule.get('open') else 'set'], 'ready': both, 'page': [x[1] for x in pics]})
# Which page is which is stored scrambled, and only read after the last choice. It keeps honest people honest; it is not a lock.
build = hashlib.sha256(''.join(q['page'][0] + q['page'][1] for q in pairs).encode()).hexdigest()[:8]
pad = hashlib.sha256(build.encode()).digest(); key = base64.b64encode(bytes(ord(a) + 40 * (i % 3) ^ pad[i] for i, a in enumerate(answers))).decode()
data = {'build': build, 'key': key, 'pad': base64.b64encode(pad).decode(), 'pairs': pairs}
html = open(os.path.join(HERE, 'blind.html')).read().replace('/*DATA*/null', json.dumps(data).replace('<', '\\u003c'))
open(opt('out'), 'w').write(html); print(f'{opt("out")}: {ready} of {len(pairs)} pairs ready, {len(html) / 1e6:.2f} MB, build {build}'); print('Maker names taken out:', log or 'none found in either arm')
