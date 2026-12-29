"""Bake display lettering outlines so README banners carry real type without a font file.
python3 tools/glyphs.py lib/glyphs.json   (needs: npm install --prefix tools ; pip install fonttools brotli numpy)

Per font:  "A": [advance, path]                     outline, 1000 units to the em, y down
           "mark": [path, ...]                      accents, each starting at its own 0,0
           "made": {"É": [base, mark, x, y, advance?, shift?]}   base letter plus mark[mark] moved to x,y;
                   advance when it differs from the base, shift when the base itself moves sideways.
A base can itself be in "made". One-character keys are always letters, so the two word keys never clash."""
import json, os, sys, glob, unicodedata as U
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'node_modules') + '/'
F = {'bodoni': ('@fontsource-variable/bodoni-moda', {'wght': 600}), 'gloock': ('@fontsource/gloock', None), 'shoulders': ('@fontsource-variable/big-shoulders', {'wght': 800}), 'redhat': ('@fontsource-variable/red-hat-display', {'wght': 700}), 'schibsted': ('@fontsource-variable/schibsted-grotesk', {'wght': 700}), 'franklin': ('@fontsource-variable/libre-franklin', {'wght': 850}),
     'orchard': ('@fontsource/paytone-one', None), 'ysabeau': ('@fontsource-variable/ysabeau', {'wght': 380})}  # the Paytone name is reserved by its authors, so its outlines go by the look they serve
SETS = ('latin', 'latin-ext', 'vietnamese', 'extra', 'symbols', 'math')
PLAIN = ''.join(map(chr, range(0x20, 0x7f))) + '‘’“”‚„«»‹›€£¥·•–—°®™…¡¿×'
LETTERS = ''.join(c for r in ((0xc0, 0x180), (0x1a0, 0x1a2), (0x1af, 0x1b1), (0x218, 0x21c), (0x1ea0, 0x1efa)) for c in map(chr, range(*r)) if c not in '×÷ĸŉſĿŀĲĳẞ')  # these fall back to plain letters
SAME = {'‐': '-', '‑': '-', 'ʻ': '‘', 'ʼ': '’', 'ẞ': 'ß'}  # hyphens, the okina and capital sharp s borrow a drawing we have
BASE = {'đ': 'd', 'Đ': 'D', 'ħ': 'h', 'Ħ': 'H', 'ł': 'l', 'Ł': 'L', 'ø': 'o', 'Ø': 'O', 'ŧ': 't', 'Ŧ': 'T', 'ı': 'i'}

def outline(f, c):
    """Contours as lists of (command, points) in 1000-unit space, and the advance."""
    n, gs, s = f.getBestCmap()[ord(c)], f.getGlyphSet(), 1000 / f['head'].unitsPerEm
    pen = DecomposingRecordingPen(gs); gs[n].draw(pen); out = []
    for op, pts in pen.value:
        if op == 'moveTo': out.append([])
        if op == 'qCurveTo' and pts[-1] is None:  # a closed curve with no on-curve point: start halfway
            q = pts[:-1]; m = ((q[0][0] + q[-1][0]) / 2, (q[0][1] + q[-1][1]) / 2); out.append([('moveTo', [m])]); pts = [*q, m]
        if pts: out[-1].append((op, [(x * s, -y * s) for x, y in pts]))
    return [k for k in out if len(k) > 1], gs[n].width * s

start = lambda cs: cs[0][0][1][0]
def moved(a, b, tol=1.1):
    """The offset that carries contours a onto b, or None when they are not the same drawing."""
    if len(a) != len(b): return None
    dx, dy = start(b)[0] - start(a)[0], start(b)[1] - start(a)[1]
    for p, q in zip(a, b):
        if [(o, len(v)) for o, v in p] != [(o, len(v)) for o, v in q]: return None
        if any(abs(x[0] + dx - y[0]) > tol or abs(x[1] + dy - y[1]) > tol for (_, v), (_, w) in zip(p, q) for x, y in zip(v, w)): return None
    return dx, dy

LOOSE = 1.3  # thousandths of the em a curve may move: about a seventh of a pixel in the largest banner lettering
B3 = lambda t: np.stack([(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3], 1)
FINE = B3(np.linspace(0, 1, 65))
def cubic(quads):
    """One cubic through a run of quadratics, keeping its ends and end directions. None when it strays too far."""
    t = np.linspace(0, 1, 9)[1:, None]
    pts = np.concatenate([quads[0][:1]] + [(1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for a, b, c in quads])
    unit = lambda *v: next((x / np.hypot(*x) for x in v if np.hypot(*x) > 1e-6), None)
    p, q = pts[0], pts[-1]; (a, b, c), (d, e, f) = quads[0], quads[-1]; u, v = unit(b - a, c - a), unit(e - f, d - f)
    if u is None or v is None: return None
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; s /= s[-1]
    for _ in range(6):
        w = B3(s); m = np.concatenate([np.outer(w[:, 1], u), np.outer(w[:, 2], v)], 1).reshape(-1, 2, 2); rest = pts - np.outer(w[:, 0] + w[:, 1], p) - np.outer(w[:, 2] + w[:, 3], q)
        k = np.linalg.lstsq(m.transpose(0, 2, 1).reshape(-1, 2), rest.reshape(-1), rcond=None)[0]
        if (k <= 0).any(): return None
        ctl = np.array([p, p + k[0] * u, q + k[1] * v, q]); line = FINE @ ctl; near = ((pts[:, None] - line[None]) ** 2).sum(2); s = np.maximum.accumulate(near.argmin(1) / 64); s[0], s[-1] = 0, 1
    seg = np.diff(line, axis=0); rel = pts[:, None] - line[None, :-1]; h = np.clip((rel * seg).sum(2) / np.maximum((seg ** 2).sum(1), 1e-9), 0, 1)
    return ctl[1:] if np.sqrt(((rel - h[..., None] * seg) ** 2).sum(2).min(1)).max() <= LOOSE else None

def lighter(at, segs):
    """TrueType stores a curve as many small quadratics. Swap each run for the cheapest mix of cubics and quadratics within LOOSE."""
    run = []
    def flush():
        best = [(0, [])]
        for j in range(1, len(run) + 1):
            new = (best[j - 1][0] + 4, best[j - 1][1] + [('qCurveTo', run[j - 1][1:])])
            for i in range(j - 2, max(-1, j - 14), -1):
                if best[i][0] + 6 >= new[0]: continue
                k = cubic(run[i:j])
                if k is not None: new = (best[i][0] + 6, best[i][1] + [('curveTo', k)])
            best.append(new)
        return best[-1][1]
    for op, p in [*segs, (None, None)]:
        if op == 'qCurveTo':
            for i in range(len(p) - 1):
                b = p[i + 1] if i == len(p) - 2 else ((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); run.append(np.array([at, p[i], b], float)); at = b
            continue
        yield from flush(); run = []
        if op: yield op, p; at = p[-1]

def path(cs, ox=0, oy=0):
    """Whole-number relative path. Steps are taken between rounded points, so rounding never adds up."""
    s, last, at = '', '', (0, 0)
    def put(op, *v):
        nonlocal s, last
        t = '' if op == last and op != 'm' else op
        for n in v: t += (' ' if t and t[-1].isdigit() and n >= 0 else '') + str(n)
        if not t[0].isalpha() and t[0] != '-': t = ' ' + t
        s += t; last = op
    r = lambda p: (round(p[0] - ox), round(p[1] - oy))
    for c in cs:
        first = r(c[0][1][0]); put('m', first[0] - at[0], first[1] - at[1]); at = first
        lines = c[1:]
        if lines and lines[-1][0] == 'lineTo' and r(lines[-1][1][0]) == first: lines = lines[:-1]
        for op, p in lighter(c[0][1][0], lines):
            if op == 'lineTo':
                q = r(p[0]); x, y = q[0] - at[0], q[1] - at[1]
                if x and y: put('l', x, y)
                elif x: put('h', x)
                elif y: put('v', y)
                at = q
            else:
                pts = [*map(r, p)]; put('qc'[len(pts) - 2], *[v for q in pts for v in (q[0] - at[0], q[1] - at[1])]); at = pts[-1]
        s += 'z'; last = 'z'; at = first
    return s

def bake(pkg, ax):
    fs = []
    for sub in SETS:
        for p in glob.glob(f'{R}{pkg}/files/{pkg.split("/")[1]}-{sub}-{"wght" if ax else "400"}-normal.woff2'):
            f = TTFont(p)
            if 'fvar' in f: f = instantiateVariableFont(f, {**{x.axisTag: x.defaultValue for x in f['fvar'].axes}, **ax})
            fs.append(f)
    if not fs: sys.exit('No font files for ' + pkg)
    raw, g, made, marks = {}, {}, {}, []
    for c in PLAIN + LETTERS:
        f = next((f for f in fs if ord(c) in f.getBestCmap()), None)
        if f: raw[c] = outline(f, c)
    def split(c):
        """c as base plus accent, trying the most complete base first."""
        d = U.normalize('NFD', c); tries = [U.normalize('NFC', d[:i]) for i in range(len(d) - 1, 0, -1)] + [U.normalize('NFC', d[0] + m) for m in d[2:]]
        if len(d) == 1: tries = [BASE[c]] if c in BASE else []
        for b in dict.fromkeys(t for x in tries for t in ({'i': 'ıi', 'j': 'ȷj'}.get(x, x) if len(x) == 1 else '')):
            if b not in raw or b == c: continue
            (cs, w), (bs, bw) = raw[c], raw[b]
            if len(cs) <= len(bs): continue
            used, at = [], None
            for k in bs:
                for i, x in enumerate(cs):
                    if i in used: continue
                    o = moved([k], [x])
                    if o and abs(o[1]) < 1 and (at is None or abs(o[0] - at) < 1.1): used.append(i); at = o[0] if at is None else at; break
                else: break
            if len(used) != len(bs): continue
            rest = [x for i, x in enumerate(cs) if i not in used]
            for m, x in enumerate(marks):
                o = moved(x, rest)
                if o: break
            else: m, o = len(marks), start(rest); marks.append([[(op, [(x - o[0], y - o[1]) for x, y in v]) for op, v in k] for k in rest])
            v = [b, m, round(o[0]), round(o[1])]; at = round(at)
            return v + ([round(w), at] if at else [round(w)] if round(w) != round(bw) else [])
    for c, (cs, w) in raw.items():
        s = split(c) if c in LETTERS else None
        if s: made[c] = s
        else: g[c] = [round(w), path(cs)]
    for c, b in SAME.items():
        if b in g: made[c] = [b]
    g['mark'], g['made'] = [path(m) for m in marks], made
    return g

out = {}
for k, (p, ax) in F.items():
    g = out[k] = bake(p, ax)
    print(k, len(g) - 2, 'drawn', len(g['made']), 'made from', len(g['mark']), 'marks', len(json.dumps(g, ensure_ascii=False, separators=(',', ':')).encode()), 'bytes; no', ''.join(c for c in PLAIN + LETTERS if c not in g and c not in g['made'] and c < 'Ạ'), file=sys.stderr)
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
