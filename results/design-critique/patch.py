import re,shutil,subprocess,os
B='/tmp/critic/gb/lib/'; O='/home/claude/goldbeater/lib/'
if not os.path.exists('/tmp/critic/orig'): shutil.copytree(O,'/tmp/critic/orig')
def rd(n): return open('/tmp/critic/orig/'+n).read()
def sub(s,a,b,c=1):
    assert a in s,a[:80]; return s.replace(a,b,c)
def wr(n,s): open(B+n,'w').write(s)
# ---------- site
s=rd('site.mjs')
s=sub(s,"l.hero === 'poster' ? 172 :","l.id === 'press' ? 214 : l.id === 'oxblood' ? 186 : l.hero === 'poster' ? 172 :")
s=sub(s,'<div class="hero split${panel','<div class="hero split${l.id === \'press\' && !panel ? \' front\' : \'\'}${panel')
s=sub(s,'<div class="hero full${panel','<div class="hero full${l.id === \'oxblood\' ? \' wide\' : \'\'}${panel')
s=sub(s,'<section class="end" id="contact">','<section class="end e-${l.hero}" id="contact">')
s=sub(s,"const seed = (seedOf","const flip = arr(c.list).length || (Array.isArray(c.list) && c.list.length) ? 'list' : 'plans', seed = (seedOf")
s=sub(s,'<section class="plans band">','<section class="plans band${flip === \'plans\' ? \' flip\' : \'\'}">')
# menu
s=sub(s,"<nav aria-label=\"Main\">${menu}</nav>${btn(cta, 'small')}</header>`;","<nav aria-label=\"Main\">${menu}</nav>${btn(cta, 'small')}${nav.length ? `<details class=\"menu\"><summary>Menu</summary><nav aria-label=\"Menu\">${nav.map(([id, t]) => `<a href=\"#${id}\">${esc(t)}</a>`).join('')}</nav></details>` : ''}</header>`;")
s=sub(s,"  return shell(l, {","  const more = `"+open('/tmp/critic/site_more.css').read()+"`;\n  return shell(l, {")
s=sub(s,"description: h.text, css,","description: h.text, css: css + more,")
wr('site.mjs',s)
# ---------- looks
s=rd('looks.mjs')
s=sub(s,"l.mut = ensure(mix(l.ink, l.bg, 0.32), l.bg, 4.6);","l.mut = l.id === 'signal' ? l.ink : ensure(mix(l.ink, l.bg, 0.32), l.bg, 4.6);")
wr('looks.mjs',s)
# ---------- art
s=rd('art.mjs')
s=sub(s,"if(R.x>R.y*1.2){u.x-=.34*min(R.x/R.y-1.,1.);u.y-=.1;}","if(R.x>R.y*1.2){u.x-=.62*min(R.x/R.y-1.,1.);u.y-=.12;}else if(R.y>R.x*1.4)u.y-=.62;")
wr('art.mjs',s)
for n,f in (('dashboard.mjs','dash_more.css'),('app.mjs','app_more.css'),('doc.mjs','doc_more.css')):
    s=rd(n); p='/tmp/critic/'+f
    s=sub(s,"  return shell({","  const more = `"+open(p).read()+"`;\n  return shell({")
    s=re.sub(r"(return shell\(.*?), css, body",r"\1, css: css + more, body",s,count=1,flags=re.S)
    wr(n,s)
exec(open('/tmp/critic/patch2.py').read())
print(subprocess.run(['node','test/samples.mjs','/tmp/critic/g3'],cwd='/tmp/critic/gb',capture_output=True,text=True))
