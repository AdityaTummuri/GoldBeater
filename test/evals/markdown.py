"""Just enough GitHub-flavoured Markdown to photograph a README the same way for every arm."""
import html, re
CSS = "body{margin:0;background:#fff;color:#1f2328;font:16px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif}main{max-width:900px;margin:0 auto;padding:40px}h1,h2{border-bottom:1px solid #d1d9e0;padding-bottom:.3em}h1{font-size:2em}h1,h2,h3,h4{line-height:1.25;margin:24px 0 16px}p,ul,ol,table,pre,blockquote{margin:0 0 16px}code{font:85% ui-monospace,Menlo,monospace;background:#818b981f;padding:.2em .4em;border-radius:6px}pre{background:#f6f8fa;padding:16px;border-radius:6px;overflow:auto}pre code{background:none;padding:0}table{border-collapse:collapse}td,th{border:1px solid #d1d9e0;padding:6px 13px}tr:nth-child(2n){background:#f6f8fa}a{color:#0969da}img{max-width:100%}blockquote{border-left:4px solid #d1d9e0;color:#59636e;padding:0 16px}hr{border:0;height:4px;background:#d1d9e0;margin:24px 0}"

def inline(s):
    keep = []
    def hold(x): keep.append(x); return f'\x00{len(keep) - 1}\x00'
    s = re.sub(r'(`+)(.+?)\1', lambda m: hold('<code>' + html.escape(m[2].strip()) + '</code>'), s)
    s = re.sub(r'</?[a-zA-Z][^>]*>', lambda m: hold(m[0]), s); s = html.escape(s, quote=False)
    s = re.sub(r'!\[([^\]]*)\]\(([^)\s]+)[^)]*\)', lambda m: f'<img alt="{m[1]}" src="{m[2]}">', s); s = re.sub(r'\[([^\]]+)\]\(([^)\s]+)[^)]*\)', r'<a href="\2">\1</a>', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s); s = re.sub(r'(?<![\w*])[*_]([^*_]+)[*_](?!\w)', r'<em>\1</em>', s)
    return re.sub('\x00(\\d+)\x00', lambda m: keep[int(m[1])], s)

def page(src):
    out, L, i = [], src.replace('\r', '').split('\n'), 0
    row = lambda l, t: '<tr>' + ''.join(f'<{t}>{inline(c.strip())}</{t}>' for c in re.split(r'(?<!\\)\|', l.strip().strip('|'))) + '</tr>'
    item = re.compile(r'\s*([-*+]|\d+[.)])\s+(.*)')
    while i < len(L):
        l = L[i]
        if re.match(r'\s*(```|~~~)', l):
            j = i + 1
            while j < len(L) and not re.match(r'\s*(```|~~~)\s*$', L[j]): j += 1
            out.append('<pre><code>' + html.escape('\n'.join(L[i + 1:j])) + '</code></pre>'); i = j + 1
        elif m := re.match(r'(#{1,6})\s+(.*?)\s*#*$', l): out.append(f'<h{len(m[1])}>{inline(m[2])}</h{len(m[1])}>'); i += 1
        elif re.match(r'\s*([-*_])(\s*\1){2,}\s*$', l): out.append('<hr>'); i += 1
        elif '|' in l and i + 1 < len(L) and re.match(r'^[\s|:-]*-[\s|:-]*$', L[i + 1]) and '|' in L[i + 1]:
            t = [row(l, 'th')]; i += 2
            while i < len(L) and '|' in L[i]: t.append(row(L[i], 'td')); i += 1
            out.append('<table>' + ''.join(t) + '</table>')
        elif m := item.match(l):
            tag = 'ol' if m[1][0].isdigit() else 'ul'; t = []
            while i < len(L) and L[i].strip():
                m = item.match(L[i])
                if m: t.append(m[2])
                else: t[-1] += ' ' + L[i].strip()
                i += 1
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in t) + f'</{tag}>')
        elif l.startswith('>'):
            t = []
            while i < len(L) and L[i].startswith('>'): t.append(L[i][1:].strip()); i += 1
            out.append('<blockquote><p>' + inline(' '.join(t)) + '</p></blockquote>')
        elif re.match(r'\s*</?[a-zA-Z!]', l):
            t = []
            while i < len(L) and L[i].strip(): t.append(L[i]); i += 1
            out.append('\n'.join(t))
        elif l.strip():
            t = []
            while i < len(L) and L[i].strip() and not re.match(r'(#{1,6}\s|\s*(```|~~~)|>)', L[i]) and not (t and item.match(L[i])): t.append(L[i].strip()); i += 1
            out.append('<p>' + inline(' '.join(t)) + '</p>')
        else: i += 1
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><main>' + '\n'.join(out) + '</main>'
