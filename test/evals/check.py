"""Checks what was made against the brief, with the same rules for every arm and model.
PY test/evals/check.py TEXTDIR results/haiku/alone/wine [more run folders]
TEXTDIR is capture.py's OUT folder. This script opens no browser. For a page that is not captured yet it reads the words in the
page's source, which leaves out anything a script writes, so a fact it does not find there is listed as "notSettled", never as missing, until the page is captured and checked again.
Writes facts.json beside each run.json: facts missing, facts only in the page's code, and every number the brief does not give.
TEXTDIR gets the words of every page, for the careful read that finds invented claims. A person's findings go in review.json."""
import csv, datetime, itertools, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from html.parser import HTMLParser
BRIEFS = json.load(open(os.path.join(HERE, 'facts.json')))
MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split()
MONTH = r'(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
class Source(HTMLParser):
    """The words in a page's source, laid out like capture.py's: blocks on their own lines, labels in square brackets."""
    INLINE = set('a abbr b bdi br button cite code data em i img input kbd label mark output q s select small span strong sub sup svg text textarea time tspan u var wbr'.split())
    def __init__(self, src): super().__init__(); self.out, self.skip, self.title, self.links, self.desc = [], 0, '', [], ''; self.feed(src); self.close()
    def handle_starttag(self, t, attrs):
        a = dict(attrs)
        if t in ('script', 'style', 'noscript', 'template', 'title'): self.skip = t
        if t == 'meta' and a.get('name') == 'description': self.desc = a.get('content') or ''
        self.out.append(' ' if t in self.INLINE - {'br'} else '\n')
        for k in ('aria-label', 'title', 'alt', 'placeholder'):
            if a.get(k): self.out.append(f' [{a[k]}] ')
        if t == 'a' and re.match('https?:|mailto:|tel:', a.get('href') or ''): self.links.append(a['href'])
    def handle_endtag(self, t):
        if t == self.skip: self.skip = 0
        self.out.append(' ' if t in self.INLINE else '\n')
    def handle_data(self, d):
        if self.skip == 'title': self.title += d
        elif not self.skip: self.out.append(re.sub(r'\s+', ' ', d))
    def words(self): return re.sub(r' ?\n[ \n]*', '\n', re.sub(r'[ \t]+', ' ', '\n'.join([self.title.strip(), self.desc, ''.join(self.out), *dict.fromkeys(self.links)])))

def norm(s):
    s = s.lower().replace('\u00a0', ' ').replace('\u202f', ' ').replace('\u2009', ' ')
    s = re.sub('[\u2010-\u2015\u2212]', '-', s); s = re.sub('[\u2018\u2019\u201b]', "'", s); s = re.sub('[\u201c\u201d]', '"', s)
    s = re.sub(r'(?<=\d),(?=\d{3}\b)', '', s); s = re.sub(r'[ \t]+', ' ', s)
    md = lambda m, d, y=None: f'#{MON.index(m[:3]) + 1:02d}-{int(d):02d}' + (f' {y}' if y else '')
    s = re.sub(rf'\b(\d{{1,2}})(?:st|nd|rd|th)? (?:of )?{MONTH}\b\.?(?:,? (20\d\d))?', lambda m: md(m[2], m[1], m[3]) if 0 < int(m[1]) < 32 else m[0], s)
    s = re.sub(rf'\b{MONTH}\.? (\d{{1,2}})(?:st|nd|rd|th)?\b(?!:)(?:,? (20\d\d))?', lambda m: md(m[1], m[2], m[3]) if 0 < int(m[2]) < 32 else m[0], s)
    s = re.sub(r'\b(20\d\d)-(\d\d)-(\d\d)\b', r'#\2-\3 \1', s)
    s = re.sub(r'\$\s+(?=\d)', '$', s)  # a dollar sign set in its own element
    s = re.sub(r'\s+', ' ', s)  # after dates, so that a month heading does not join the number on the next line
    # Times. In a range such as 5.30-11pm the first half borrows its half of the day from the second.
    ap = r'([ap])\.?m\b\.?'; hm = r'(\d{1,2})(?:[.:](\d\d))?'
    def at(h, m, p): h = int(h) % 12 + (12 if p == 'p' else 0); return f'@{h:02d}{m or "00"}'
    def span(x):
        h1, m1, p1, h2, m2, p2 = x.groups(); p1 = p1 or (p2 if int(h1) % 12 < int(h2) % 12 else 'a' if p2 == 'p' else 'p'); return f'{at(h1, m1, p1)} - {at(h2, m2, p2)}'
    s = re.sub(rf'(?<![\d$#@.]){hm} ?(?:{ap})? ?(?:-|to|until|till) ?{hm} ?{ap}', span, s)
    s = re.sub(rf'(?<![\d$#@.]){hm} ?{ap}', lambda x: at(*x.groups()), s)
    s = re.sub(r'(?<![\d$#@.:])([01]?\d|2[0-3]):([0-5]\d)(?!\d|:)', lambda x: f'@{int(x[1]):02d}{x[2]}', s)
    s = re.sub(r'\b(12 )?noon\b|\bmidday\b', '@1200', s)
    return s

NUM = re.compile(r'@\d{4}|#\d\d-\d\d|\$?\d+(?:\.\d+)?(?:k|%)?')
def value(t):
    t = t.strip('$'); k = t.endswith('k'); t = t.rstrip('k%')
    try: return float(t) * (1000 if k else 1)
    except ValueError: return None

def sums(rule, base):
    """Every total, share and average the CSV supports, worked out here and never taken from a page."""
    rows = list(csv.DictReader(open(os.path.join(base, rule['file'])))); ok = {}; keys = {'': lambda r: '', 'trip': lambda r: r[rule['group']], 'month': lambda r: r[rule['date']][:7], 'date': lambda r: r[rule['date']], 'both': lambda r: r[rule['group']] + r[rule['date']][:7]}
    tab = {}
    for col in (rule['value'], rule['also']):
        for k, f in keys.items():
            t = tab.setdefault((col, k), {})
            for r in rows: t[f(r)] = t.get(f(r), 0) + float(r[col])
    vals = set(); n = {k: {} for k in keys}
    for k, f in keys.items():
        for r in rows: n[k][f(r)] = n[k].get(f(r), 0) + 1
    for (col, k), t in tab.items():
        whole = tab[col, '']['']
        for g, v in t.items(): vals |= {v, v / n[k][g]}; vals.add(round(100 * v / whole, 4))
        for a, b in itertools.permutations(t.values(), 2) if len(t) < 13 else (): vals |= {abs(a - b), round(a / b, 4), round(100 * a / b, 4), round(100 * (a - b) / b, 4)}
        vals.add(whole / len(t)); vals.add(len(t))
    for k in keys:
        for g in tab[rule['value'], k]: vals.add(tab[rule['value'], k][g] / tab[rule['also'], k][g])
    for g in tab[rule['value'], 'trip']:  # each trip, one month against another
        t = [v for k, v in tab[rule['value'], 'both'].items() if k.startswith(g)]; vals |= {abs(100 * (a - b) / b) for a, b in itertools.permutations(t, 2)}
    for r in rows: vals |= {float(r[rule['value']]), float(r[rule['also']]), float(r[rule['value']]) / float(r[rule['also']])}
    for t in ('trip', 'month'):
        for g, v in tab[rule['value'], t].items(): vals.add(v / len({r[rule['date']] for r in rows if keys[t](r) == g}))
    vals |= {len(rows), len({r[rule['date']] for r in rows})}
    return tab, {abs(v) for v in vals}

def money(v):
    v = int(round(v)); forms = {str(v), f'{v / 1000:.1f}k', f'{v / 1000:.2f}k', f'{v / 1000:.0f}k'}; return r'(?<![\d.])(' + '|'.join(re.escape(f) for f in sorted(forms, key=len, reverse=True)) + r')(?![\d])'

STOP = set('a an and are as at be been before by can do each every for from has have if in into is it its no not of on one or our out so than that the their them then there they this to up us was we what when where which who will with you your all any but how only also just more most own over per see same'.split())
def stem(w): return re.sub(r"('s|s|es|ed|ing|ly|er)$", '', w) if len(w) > 4 else w
def unfamiliar(seen, src, say, html):
    """Lines that hold a word the brief never uses, so a reader can go through every page without rereading the brief back.
    Also the sentences kept in scripts, such as what a game says when it ends."""
    known = {stem(w) for w in re.findall(r"[a-z][a-z']+", say)}; lines = seen.split('\n')
    if html:
        code = ' '.join(re.findall(r'<script[^>]*>(.*?)</script>', src, re.S)); lines += ['(script) ' + m for m in dict.fromkeys(re.findall(r"""["'`>]([A-Z][^"'`<>{}\n]{8,160})["'`<]""", code)) if len(re.findall(r'[a-z]{3,}', m)) > 1 and m not in seen]
    return '\n'.join(dict.fromkeys(l for l in lines if any(stem(w) not in known and w not in STOP for w in re.findall(r"[a-z][a-z']+", norm(l))) or re.search('https?:|mailto:|tel:|@', l)))

def check(run, textdir):
    meta = json.load(open(os.path.join(run, 'run.json'))); brief = meta['brief']; rule = BRIEFS[brief]; files = os.path.join(run, 'files')
    say = norm(open(os.path.join(HERE, 'briefs', brief + '.md')).read()); known = set(NUM.findall(say)) | {re.sub(r'\D', '', t) for t in re.findall(r'\b(555 \d{4})', say)}; nums = {value(t) for t in known if t[0] not in '@#'}
    words = dict(zip('one two three four five six seven eight nine ten eleven twelve fifteen eighteen'.split(), [*range(1, 13), 15, 18])); nums |= {v for w, v in words.items() if re.search(rf'\b{w}\b', say)}
    facts = {k: [tuple(f) for f in v] for k, v in rule['facts'].items()}; tab, extra = {}, set()
    if 'csv' in rule:
        c = rule['csv']; known |= {'#' + r[c['date']][5:] for r in csv.DictReader(open(os.path.join(HERE, 'briefs', c['file'])))}; tab, extra = sums(c, os.path.join(HERE, 'briefs')); page = facts[c['page']]; tot = tab[c['value'], '']['']
        page.append((f'Total takings ${tot:,.0f}', [money(tot)])); byg = tab[c['value'], 'trip']; bym = tab[c['value'], 'month']; name = lambda m: datetime.date(int(m[:4]), int(m[5:]), 1).strftime('%B').lower()
        page += [(f'{g} ${v:,.0f}', [re.escape(g.lower()), money(v)]) for g, v in byg.items()] + [(f'{name(m).title()} ${v:,.0f}', [name(m)[:3], money(v)]) for m, v in bym.items()]
        hi = r'(best|top|highest|most|peak|busiest|biggest|strongest|led|leads|leading|largest)'
        for who, short in ((max(byg, key=byg.get), max(byg, key=byg.get).lower()), (name(max(bym, key=bym.get)).title(), name(max(bym, key=bym.get))[:3])): page.append((f'Says {who} earned the most', [rf'{hi}[^.]{{0,90}}\b{short}|\b{short}[^.]{{0,90}}{hi}']))
    out = {'brief': brief, 'arm': meta['arm'], 'model': meta.get('model'), 'pages': {}}
    for page, want in facts.items():
        f = os.path.join(files, page)
        if not os.path.isfile(f): out['pages'][page] = {'made': False, 'facts': len(want), 'missing': [w[0] for w in want]}; continue
        src = open(f, encoding='utf8', errors='replace').read()
        label = '-'.join(os.path.abspath(run).split(os.sep)[-4:]); name = os.path.join(textdir, f'{label}-{page}'); os.makedirs(textdir, exist_ok=True); shot = json.load(open(name + '.json')) if os.path.isfile(name + '.json') else None
        seen = shot['words'] if shot else Source(src).words() if page.endswith('.html') else src; errs, hosts = (shot['scriptErrors'], shot['loadsFrom']) if shot else (None, None); how = shot.get('readBy', 'browser') if shot else 'source' if page.endswith('.html') else 'file'
        open(name + '.txt', 'w').write(seen); open(name + '.read', 'w').write(unfamiliar(seen, src, say, page.endswith('.html')))
        t, code = norm(re.sub(r'(mailto:[^\s?]+)\?\S+', r'\1', seen)), norm(re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), src)); missing, hidden, odd = [], [], []
        for what, pats in want:
            if all(re.search(p, t) for p in pats): continue
            (hidden if all(re.search(p, code + ' ' + t) for p in pats) else missing).append(what)
        for m in NUM.finditer(t):
            k = m[0]
            if k in known or k == '2026' and 'csv' in rule: continue
            v = value(k) if k[0] not in '@#' else None
            if v is not None and (v in nums or any(abs(v - e) <= (50 if k.endswith('k') else 0.51 if '.' not in k else 0.051) for e in extra) or not k.startswith('$') and not k.endswith('%') and re.fullmatch(r'0?\d', k)): continue
            if v is not None and re.search(r'[a-z]$', t[max(0, m.start() - 1):m.start()]): continue
            ctx = t[max(0, m.start() - 45):m.end() + 35].strip(); odd.append(f'{k}: …{ctx}…')
        unsure, missing = (missing, []) if how == 'source' else ([], missing)
        out['pages'][page] = {'made': True, 'readFrom': how, 'notSettled': unsure, 'facts': len(want), 'shown': len(want) - len(missing) - len(unsure) - len(hidden), 'onlyInCode': hidden, 'missing': missing, 'numbersNotInBrief': list(dict.fromkeys(odd))[:60], 'scriptErrors': errs, 'loadsFrom': hosts}
    json.dump(out, open(os.path.join(run, 'facts.json'), 'w'), indent=2, ensure_ascii=False); return out

if __name__ == '__main__':
    for run in sys.argv[2:]:
        o = check(run, sys.argv[1]); print('\n' + run)
        for k, v in o['pages'].items():
            print(f"  {k}: " + (f"{v['shown']}/{v['facts']} shown, only in code {v['onlyInCode']}, missing {v['missing']}, not settled {v['notSettled']}, errors {v['scriptErrors']}, from {v['loadsFrom']}, read from {v['readFrom']}" if v['made'] else 'NOT MADE'))
            for n in v.get('numbersNotInBrief', []): print('     ?', n)
