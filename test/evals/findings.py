"""Adds a reader's findings to results/haiku/review.json, and refuses any quote that is not on the page.
Lines on standard input:  run | page | kind | quote | why      and:  run | read   once every page of that run has been read.
Kinds, the same for every arm: wrong contradicts the brief; invented is a checkable claim or contact the brief does not give;
assumed is a small step beyond the brief that is probably true; sample is made-up data inside a picture of the product.
Taste, slogans, restating the brief, and mood on the open briefs are not listed; a stated detail about the product or place is."""
import json, os, re, sys
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../results'); F = os.path.join(BASE, 'haiku/review.json'); d = json.load(open(F)) if os.path.exists(F) else {'standard': __doc__.split('\n', 2)[2].split('Kinds, ')[1].strip().replace('\n', ' '), 'read': [], 'findings': []}
flat = lambda s: re.sub(r'\W+', ' ', re.sub(r'<[^>]+>', ' ', s.replace('&nbsp;', ' ').replace('&amp;', '&').replace('&rsquo;', "'"))).lower(); bad = 0
for l in sys.stdin:
    p = [x.strip() for x in l.strip().split('|')]
    if len(p) == 2 and p[1] == 'read':
        if p[0] not in d['read']: d['read'].append(p[0])
    elif len(p) == 5:
        run, page, kind, quote, why = p; src = open(os.path.join(BASE, run, 'files', page), encoding='utf8').read()
        if kind not in ('wrong', 'invented', 'assumed', 'sample') or quote not in src and flat(quote) not in flat(src) and '--rendered' not in sys.argv: print('NOT ON THE PAGE:', l.strip()); bad += 1; continue
        x = {'run': run, 'page': page, 'kind': kind, 'quote': quote, 'why': why}
        if x not in d['findings']: d['findings'].append(x)
    elif l.strip(): print('NOT UNDERSTOOD:', l.strip()); bad += 1
d['read'].sort(); d['findings'].sort(key=lambda x: (x['run'], x['page'])); json.dump(d, open(F, 'w'), indent=1, ensure_ascii=False); print(len(d['read']), 'runs read,', len(d['findings']), 'findings'); sys.exit(bad > 0)
