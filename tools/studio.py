"""Tries every control of the studio in a real browser, with a stand-in for window.claude: good, slow, broken, cut off,
refused, failed, very long, late and hostile answers, no Claude, no network, keyboard, touch and small screens.
node studio/build.mjs studio-dist ; python3 tools/studio.py studio-dist [folder for screenshots]"""
import functools, http.server, io, json, os, sys, tempfile, threading, zipfile
from common import sync_playwright, browser, page
DIST = os.path.abspath(sys.argv[1]); O = os.path.join(os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else tempfile.mkdtemp(), ''); os.makedirs(O, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=DIST)); threading.Thread(target=S.serve_forever, daemon=True).start(); URL = f'http://localhost:{S.server_port}/'
if os.environ.get('CI'): from playwright.sync_api import Page; wait = Page.wait_for_timeout; Page.wait_for_timeout = lambda g, ms: wait(g, ms * 3)  # no graphics card there
fails = []
def ok(c, name, info=''):
    print(('ok   ' if c else 'FAIL ') + name, '' if c else info)
    if not c: fails.append(name)
GOOD={"name":"Lantern Noodle","what":"late-night ramen counter with twelve stools","look":"oxblood","lang":"en","headline":"Ramen until the last train","text":"Twelve stools, one pot of broth and a kitchen that opens at nine in the evening.","cta":"See tonight's bowls","cta2":"Find the counter","product":None,"features":{"title":"The counter","items":[{"title":"Broth from noon","text":"The pork bones go in at noon and come out when we open."},{"title":"Twelve stools","text":"No bookings. Wait on the bench and we will call you."},{"title":"Noodles cut here","text":"Two widths, cut before service."},{"title":"Closed when it is gone","text":"When the pot is empty the light goes off."}]},"steps":None,"list":{"title":"Bowls","text":"Every bowl can be made larger.","items":[{"name":"Shoyu","text":"Chicken broth, soy, spring onion","price":"$13"},{"name":"Tonkotsu","text":"Pork broth, black garlic","price":"$15"},{"name":"Miso corn","text":"Butter, corn, chilli","price":"$14"}]},"faq":[{"q":"Can I book?","a":"No, but the wait is usually short."},{"q":"Is there a vegetable broth?","a":"Yes, every night."},{"q":"Do you take cards?","a":"Yes."}],"close":"The light is on","readme":{"tagline":"A counter with twelve stools","intro":"Lantern Noodle is a ramen counter. It opens at nine.","install":"","usage":"","features":[{"title":"Broth","text":"Made daily."},{"title":"Noodles","text":"Cut here."},{"title":"Stools","text":"Twelve."}]},"app":{"title":"Prep list","item":"job","fields":[{"name":"Job","type":"text"},{"name":"Cook","type":"text"},{"name":"State","type":"status","options":["To do","Started","Done"]},{"name":"Due","type":"date"},{"name":"Notes","type":"long"}],"rows":[["Pork bones","Aki","Done","2026-05-31","In at noon"],["Cut noodles","Mio","Started","2026-05-31",""],["Black garlic","Aki","To do","2026-06-01",""],["Eggs","Mio","To do","2026-05-31","Forty"]]},"doc":{"title":"How to eat a bowl of ramen","subtitle":"A short guide for the first visit","summary":"Start with the broth. Eat the noodles before they soften.","sections":[{"title":"First","text":"Taste the broth."},{"title":"Then","text":"Lift the noodles.\n- Slurp\n- Do not wait"},{"title":"Last","text":"Ask for more noodles."}]},"words":["Shoyu","Tonkotsu","Black garlic","Corn","Stool","Broth","Egg","Nori"],"data":{"label":"bowls sold","unit":"","group":"bowl","names":["Shoyu","Tonkotsu","Miso corn","Specials"],"level":0.4}}
STAND = """
window.calls=[];window.mode='good';window.nullUse=false;
window.claude={use:async(n)=>{ if(n==='downloads'){return window.noDl?null:{save:async(o)=>{window.saved={filename:o.filename,size:o.data.size,bytes:[...new Uint8Array(await o.data.arrayBuffer())]}}}} if(window.nullUse) return null;
 return (prompt,o)=>{const c={prompt,o,aborted:false};calls.push(c);return new Promise((ok,no)=>{const m=c.mode=window.mode;
  if(!(m==='deaf'||m==='deaffail'))o.signal?.addEventListener('abort',()=>{c.aborted=true;no({code:'cancelled',message:'x'})});
  c.finish=(t,x={})=>{o.onText?.({text:t,delta:t});ok({text:t,truncated:false,...x})};c.fail=(code,text)=>no({code,message:'dev',text});c.stream=(t)=>o.onText?.({text:t,delta:t});
 })}}};
"""
def open_page(b,w=1440,h=900,calm=True,claude=True,before='',quiet=False,**k):
    g=page(b,w,h,calm,**k); g.errs=[]
    g.on('pageerror',lambda e:g.errs.append('PAGEERR '+str(e)[:300])); g.on('console',lambda m:g.errs.append(m.type+' '+m.text[:300]) if m.type in('error','warning') else None)
    if claude: g.add_init_script("if(window.top===window||location.pathname.endsWith('/')){"+before+STAND+"}")
    elif before: g.add_init_script(before)
    g.goto(URL); g.wait_for_function('self.studioReady'); g.wait_for_timeout(300); return g
T=json.dumps(GOOD)
say=lambda g:g.inner_text('#say')
ttl=lambda g:g.inner_text('#title').replace('\n',' ')
def ask(g,t='A ramen counter',mode='good'):
    g.evaluate('m=>{window.mode=m}',mode); n=g.evaluate('calls.length'); g.fill('#idea',t); g.press('#idea','Enter'); g.wait_for_function('n=>calls.length>n',arg=n); return n
fin=lambda g,i,t,x={}:g.evaluate('([i,t,x])=>calls[i].finish(t,x)',[i,t,x])
def frame_text(g,view):
    for _ in range(8):
        try:
            h=g.query_selector_all(f'#{view} iframe')[-1]; t=h.content_frame().evaluate('document.body.innerText')
            if t.strip(): return t
        except Exception: pass
        g.wait_for_timeout(300)
    return ''
X='<img src=x onerror="top.pwn=1;parent.postMessage({frame:\'pwn\'},\'*\')">'; Y='</script><script>parent.postMessage("pwned","*");window.pwn=1</script>'; J='javascript:parent.postMessage("pwned","*")'
bad={"name":X[:40],"what":Y,"look":"alloy","headline":X+"Head","text":Y+"text","cta":{"label":X+"Go","url":J},"cta2":{"label":"Two","url":"https://evil.example/x?a=1"},
"product":{"title":X,"rows":[{"name":Y,"text":X,"status":"\"><script>pwn=1</script>","value":X}]},"features":{"title":X,"items":[{"title":X,"text":Y},{"title":"`"+Y+"`","text":"[a]("+J+")"}]},"list":{"title":Y,"items":[{"name":X,"price":Y}]},"faq":[{"q":X,"a":Y}],"close":X,
"readme":{"tagline":X,"intro":"["+X+"]("+J+") ![x](https://evil.example/i.png) &lt;script&gt; "+Y,"install":Y+"\n```\n"+X,"usage":X,"features":[{"title":X,"text":"[l](data:text/html,<script>pwn=1</script>)"}],"commands":[[X,Y]],"sections":[{"title":X,"text":"<svg/onload=pwn=1>\n\n| a |\n|---|\n| "+X+" |"}]},
"app":{"title":X,"item":Y,"fields":[{"name":X,"type":"text"},{"name":"</script>"+X,"type":"status","options":[X,Y]},{"name":"N","type":"long"}],"rows":[[X,Y,Y]]},
"doc":{"title":X,"summary":Y,"sections":[{"title":X,"text":Y,"code":Y}]},"words":[X,Y,"__proto__"],"data":{"label":X,"unit":"<b>","group":Y,"names":[X,'",x\n"a',"=cmd()"],"level":"9e99"},"__proto__":{"polluted":1},"lang":"\"><script>"}
with sync_playwright() as p:
    b=browser(p)
    # ---- answers
    g=open_page(b)
    ok(g.is_visible('#go') and g.is_visible('#zip'),'form and download show with Claude')
    g.click('#go'); ok('Type what' in say(g),'empty idea explains itself',say(g)); ok(g.evaluate("document.activeElement.id")=='idea','focus goes to the field')
    i=ask(g); ok(g.is_visible('#stop') and not g.is_visible('#go'),'stop button while writing'); ok('minute' in say(g),'first wait explained',say(g)); g.wait_for_timeout(300); g.screenshot(path=O+'s-wait.png')
    for cut,word in ((60,'name'),(330,'website'),(T.index('"readme"')+30,'README'),(T.index('"doc"')+30,'document')):
        g.evaluate('([i,t])=>calls[i].stream(t)',[i,T[:cut]]); g.wait_for_timeout(60); print('    ',cut,ttl(g),'|',say(g))
    g.wait_for_timeout(600); g.screenshot(path=O+'s-writing.png')
    fin(g,i,T); g.wait_for_timeout(1500)
    ok(ttl(g)=='Lantern Noodle' and say(g).startswith('Done. Change'),'good answer',say(g)); ok(g.is_visible('#go') and not g.is_visible('#steps'),'form back')
    ok('Ramen until the last train' in frame_text(g,'v-site'),'website shows the words'); g.screenshot(path=O+'s-done.png')
    ok('Prep list' in frame_text(g,'v-app').replace('PREP','Prep') ,'app shows records',frame_text(g,'v-app')[:80]); ok('oxblood'==g.evaluate("document.querySelector('#looks [aria-pressed=true]').dataset.l"),'look from the answer')
    # reload
    g.reload(); g.wait_for_function('self.studioReady'); g.wait_for_timeout(500); ok(ttl(g)=='Lantern Noodle' and g.input_value('#idea')=='A ramen counter','reload restores brand and sentence')
    # fence, prose, missing, rubbish
    for name,t,title,has in (('code fence','Here you go:\n```json\n'+json.dumps({**GOOD,'name':'Fence Co'},indent=1)+'\n```\nHope that {helps}!','Fence Co','Done.'),
      ('trailing commas and raw newlines',T.replace('Lantern Noodle','Comma Co').replace('"cta2"','"cta2"').replace('}]','},]').replace('nine in the evening.','nine\nin the "late" evening.'),'Comma Co','Done.'),
      ('missing parts',json.dumps({'name':'Half Co','what':'a bakery','look':'press','headline':'Bread at six'}),'Half Co','left out the website, README, app, document, game and dashboard'),
      ('wrong types',json.dumps({**GOOD,'name':12,'look':['alloy'],'features':'one, two','list':7,'faq':'no','app':[],'doc':'x','words':'a,b','data':'x','readme':4,'lang':{}}),'12','left out'),
      ('nested slots shape',json.dumps({'brand':{'name':'Slot Co','what':'bike shop','look':'signal'},'site':{'hero':{'title':'Fixed by Friday','cta':'Book a repair'},'features':[{'title':'Fast','text':'Yes'}]}}),'Slot Co','left out the README'),
      ('cut off',T.replace('Lantern Noodle','Cut Co')[:1900],'Cut Co','stopped before the end')):
        i=ask(g); fin(g,i,t); g.wait_for_timeout(500); ok(ttl(g)==title and has in say(g),name,(ttl(g),say(g)))
    for name,t in (('not JSON','I am happy to help! Tell me more about the shop.'),('empty object','{}'),('broken JSON','{"name": oops')):
        was=ttl(g); i=ask(g); fin(g,i,t); g.wait_for_timeout(300); ok(ttl(g)==was and 'cannot read' in say(g) and g.is_visible('#go'),name,(ttl(g),say(g)))
    big={**GOOD,'name':'Long '*80,'headline':'word '*4000,'text':'lorem ipsum dolor '*9000,'features':{'title':'F','items':[{'title':'t'*500,'text':'y '*3000}]*300},'words':['w'*300]*500}
    i=ask(g); s=json.dumps(big); print('     long answer',len(s)); t0=g.evaluate('performance.now()'); fin(g,i,s); print('     ms',g.evaluate('performance.now()')-t0); g.wait_for_timeout(1500); ok('shortened' in say(g) and g.evaluate('document.documentElement.scrollWidth<=innerWidth'),'very long answer',say(g)); g.screenshot(path=O+'s-long.png')
    for code,has in (('refused','declined'),('rate_limited','usage limit'),('upstream_error','connection'),('session_expired','signed you out'),('weird','connection'),('toString','connection')):
        i=ask(g); g.evaluate('([i,t])=>calls[i].stream(t)',[i,T[:400]]); g.evaluate('([i,c])=>calls[i].fail(c)',[i,code]); g.wait_for_timeout(100); ok(has in say(g) and g.is_visible('#go') and ttl(g).startswith('Long') ,'error '+code,(say(g),ttl(g)))
    # stale
    a=ask(g,'first','deaf'); c=ask(g,'second','deaf'); fin(g,c,json.dumps({**GOOD,'name':'Second'})); g.wait_for_timeout(200); fin(g,a,json.dumps({**GOOD,'name':'First'})); g.wait_for_timeout(300); ok(ttl(g)=='Second','stale answer after the newer one',ttl(g))
    a=ask(g,'first','deaf'); c=ask(g,'second','deaf'); g.evaluate('([i,t])=>calls[i].stream(t)',[a,T]); fin(g,a,json.dumps({**GOOD,'name':'First'})); g.wait_for_timeout(200); ok(g.is_visible('#stop') and ttl(g)=='Second','stale answer before the newer one',ttl(g)); g.evaluate('i=>calls[i].fail("upstream_error")',c); g.wait_for_timeout(100); ok('connection' in say(g),'newer one can still fail')
    a=ask(g,'third'); g.click('#stop'); ok('Stopped' in say(g) and g.evaluate('i=>calls[i].aborted',a) and g.is_visible('#go'),'stop'); fin(g,a,T); g.wait_for_timeout(200); ok(ttl(g)=='Second','stopped answer ignored')
    a=ask(g,'look'); g.click('[data-l=lagoon]'); g.evaluate("()=>{const c=document.getElementById('color');c.value='#7a1fa2';c.dispatchEvent(new Event('input',{bubbles:true}))}"); fin(g,a,T); g.wait_for_timeout(400); ok(g.evaluate("JSON.parse(localStorage['goldbeater.v1']).brand.look")=='lagoon' and g.input_value('#color')=='#7a1fa2','look and colour picked while writing are kept')
    g.click('#reset'); g.wait_for_timeout(200); ok(not g.is_visible('#reset'),'own colour again')
    g.click('#try button:nth-child(2)'); g.wait_for_timeout(100); ok(g.input_value('#idea').startswith('Guided') and g.is_visible('#stop'),'idea buttons ask'); g.click('#stop')
    # controls
    g.click('#back'); g.wait_for_timeout(300); ok('Farshore' in g.inner_text('#who'),'back to samples',g.inner_text('#who')); g.click('#undo'); g.wait_for_timeout(300); ok('Lantern' in g.inner_text('#who'),'undo brings the brand back'); g.click('#back')
    for k in g.evaluate("[...document.querySelectorAll('#looks button')].map(b=>b.dataset.l)"):
        g.click(f'[data-l={k}]'); g.wait_for_timeout(250); ok(g.evaluate("k=>document.querySelector(`[data-l=${k}]`).getAttribute('aria-pressed')=='true'",k),'look '+k); g.wait_for_timeout(500); ok(g.evaluate("(()=>{const t=document.getElementById('title');return t.scrollWidth<=t.clientWidth&&Math.round(t.offsetHeight/parseFloat(getComputedStyle(t).lineHeight))===2})()"),'headline keeps to two rows: '+k)
        for c in ('#ffff00','#000000','#ffffff','#7a1fa2','#8899aa','#00a86b'):
            g.evaluate("c=>{const e=document.getElementById('color');e.value=c;e.dispatchEvent(new Event('input',{bubbles:true}))}",c); g.wait_for_timeout(330)
            r=g.evaluate("""()=>{const L=c=>{const m=c.match(/[\\d.]+/g).map(Number).slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*m[0]+.7152*m[1]+.0722*m[2]},R=(a,b)=>{a=L(a);b=L(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};const bg=getComputedStyle(document.body).backgroundColor,o={};
             o.body=R(getComputedStyle(document.body).color,bg);const z=getComputedStyle(document.getElementById('zip'));o.btn=R(z.color,z.backgroundColor);o.btnbg=R(z.backgroundColor,bg);const p=getComputedStyle(document.querySelector('.proof'));o.proof=R(p.color,p.backgroundColor);const i=getComputedStyle(document.getElementById('idea'));o.input=R(i.color,i.backgroundColor);return o}""")
            if min(r['body'],r['btn'],r['proof'],r['input'])<4.5 or r['btnbg']<3: ok(False,f'contrast {k} {c}',r)
        g.click('#reset')
    n=g.evaluate("JSON.parse(localStorage['goldbeater.v1']).brand.art||1"); g.click('#art'); g.wait_for_timeout(200); ok(g.evaluate("JSON.parse(localStorage['goldbeater.v1']).brand.art")==n+1,'new artwork')
    g.click('#zip'); g.wait_for_function('window.saved'); z=zipfile.ZipFile(io.BytesIO(bytes(g.evaluate('saved.bytes')))); ok(z.testzip() is None and len(z.namelist())==10,'zip is sound',z.namelist()); print('    ',g.evaluate('saved.filename'),z.namelist())
    # csv
    g.set_input_files('#csv',{'name':'mine.csv','mimeType':'text/csv','buffer':b'date,region,sales\n2026-01-03,North,100\n2026-02-03,South,250\n2026-03-03,North,300\n'}); g.wait_for_timeout(700); ok('mine.csv' in g.inner_text('#note') and g.is_visible('#csvx'),'own CSV',g.inner_text('#note')); ok('mine.csv' in frame_text(g,'v-dashboard'),'dashboard uses it')
    for nm,buf,has in (('a.xlsx',b'PK\x03\x04','Save it as CSV'),('a.csv',b'','No table'),('b.csv',b'\x00\x01\x02','not a text'),('c.csv',b'hello','No table')):
        g.set_input_files('#csv',{'name':nm,'mimeType':'text/csv','buffer':buf}); g.wait_for_timeout(300); ok(has in g.inner_text('#note'),'bad file '+nm,g.inner_text('#note'))
    g.set_input_files('#csv',{'name':'two.csv','mimeType':'text/csv','buffer':'day;north;south\n2026-01-03;5;6\n2026-02-03;7;9\n'.encode('utf-16')}); g.wait_for_timeout(900); ok(g.is_visible('#ed select') and 'Choose which column' in g.inner_text('#ed .bad'),'unclear CSV asks for columns'); g.screenshot(path=O+'s-csv.png')
    g.select_option('#ed select >> nth=1','south'); g.wait_for_timeout(3000); ok(g.inner_text('#ed .bad')=='' and 'two.csv' in g.frames[-1].evaluate('document.body.innerText'),'choosing a column fixes it'); g.click('#dx'); g.wait_for_timeout(300); g.click('#csvx'); ok(not g.is_visible('#csvx'),'back to sample numbers')
    g.context.grant_permissions(['clipboard-read','clipboard-write']); g.click('#copy'); g.wait_for_timeout(100); ok(g.evaluate('navigator.clipboard.readText()').startswith('Use goldbeater') and g.inner_text('#copy')=='Copied','copy'); g.click('#copyall'); g.wait_for_timeout(100); ok('"hero"' in g.evaluate('navigator.clipboard.readText()'),'copy with every word')
    print(g.errs); ok(not [e for e in g.errs if 'PAGEERR' in e],'no script errors',g.errs)
    g.context.close()
    # ---- no Claude, null Claude, not granted, no downloads
    g=open_page(b,claude=False); ok(g.is_visible('#off') and not g.is_visible('#go') and 'not open inside Claude' in g.inner_text('#offwhy'),'no window.claude explains itself'); 
    with g.expect_download() as d: g.click('#zip')
    ok(d.value.suggested_filename=='night-loop.zip','plain download'); g.click('#edit0'); g.wait_for_timeout(400); ok(g.is_visible('#ed'),'edit from the message'); g.context.close()
    g=open_page(b,before="setTimeout(()=>0);"); g.evaluate('0'); g.context.close()
    g=page(b); g.add_init_script("window.claude={use:async()=>null}"); g.goto(URL); g.wait_for_timeout(700); ok(g.is_visible('#off'),'use() gives null'); g.context.close()
    g=page(b); g.add_init_script("window.claude={use:(n)=>new Promise(r=>n=='sample'&&(window.late=r))}"); g.goto(URL); g.wait_for_timeout(700); g.fill('#idea','x y'); g.click('#go'); g.wait_for_timeout(100); ok(g.is_visible('#stop'),'asked before Claude answered'); g.evaluate('late(null)'); g.wait_for_timeout(200); ok(g.is_visible('#off') and not g.is_visible('#steps'),'late null'); g.context.close()
    g=open_page(b); i=ask(g); g.evaluate('([i,c])=>calls[i].fail(c)',[i,'not_granted']); g.wait_for_timeout(100); ok(g.is_visible('#off') and 'not allowed' in g.inner_text('#offwhy'),'not granted'); g.context.close()
    g=page(b); g.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})"); g.goto(URL); g.wait_for_timeout(700); ok(g.evaluate('!!self.studioReady') and g.is_visible('#looks'),'storage blocked'); g.context.close()
    for kept in ('{"brand":{"name":"x","look":"constructor"},"site":{"hero":{}}}','null','{"brand":{"name":{"a":1},"look":"signal"},"site":[],"app":{"fields":9}}','{"brand":{"name":"Old","look":"press","what":"notes"},"site":{"hero":{"title":"Hi"}},"readme":{"tagline":"a"},"data":{},"made":true}'):
        g=open_page(b,before=f"localStorage.setItem('goldbeater.v1',{json.dumps(kept)});"); g.wait_for_timeout(200); ok(not g.errs and g.is_visible('#looks'),'saved work: '+kept[:40],g.errs); g.context.close()
    g=open_page(b); g.evaluate("addEventListener('message',e=>{if(e.data==='pwned'||e.data?.frame==='pwn')window.pwn=2})")
    g.on('dialog',lambda d:fails.append('dialog'))
    g.fill('#idea','x'); g.press('#idea','Enter'); g.wait_for_function('calls.length'); g.evaluate('t=>calls[0].stream(t.slice(0,900))',json.dumps(bad)); g.evaluate('t=>calls[0].finish(t)',json.dumps(bad)); g.wait_for_timeout(1200)
    for y in (0,900,1800,3000): g.evaluate('y=>scrollTo(0,y)',y); g.wait_for_timeout(400)
    for k in ('site','dashboard','readme','app','doc','game'):
        g.click(f'#t-{k}') if g.query_selector('#dlg[open]') else g.evaluate("document.querySelector('[data-o=site]').click()"); g.wait_for_timeout(900)
        f=g.query_selector('#df iframe:not(.new)'); c=f.content_frame()
        r=c.evaluate("""()=>{const t=(f)=>{try{return f()}catch(e){return 'blocked'}};return {pwn:window.pwn??null,imgs:[...document.images].filter(i=>!i.src.startsWith('data:')).length,js:[...document.querySelectorAll('[href],[src],[action]')].filter(a=>/^\\s*(javascript|data:text)/i.test(a.getAttribute('href')||a.getAttribute('src')||'')).length,on:[...document.querySelectorAll('*')].filter(e=>[...e.attributes].some(a=>/^on/.test(a.name))).length,origin:self.origin,parent:t(()=>parent.document.title),store:t(()=>parent.localStorage.length),nav:t(()=>{top.location='https://evil.example';return 'tried'})}}""")
        ok(r['pwn'] is None and not r['imgs'] and not r['js'] and not r['on'],'hostile words stay words: '+k,r); ok(r['origin']=='null' and r['parent']==r['store']=='blocked','frame cannot reach the studio: '+k,r)
        net=c.evaluate("fetch('https://cdn.jsdelivr.net/npm/x').then(()=>'open',()=>'blocked')"); ok(net=='blocked','frame has no network',net)
        c.evaluate("()=>{parent.postMessage({frame:'link',url:'<img src=x onerror=pwn=1>'},'*');parent.postMessage({frame:'__proto__'},'*');parent.postMessage({frame:'constructor'},'*');parent.postMessage(null,'*');parent.postMessage({frame:'y',y:'<b>'},'*')}"); g.wait_for_timeout(100); ok('<img' in g.inner_text('#tip'),'a message from the frame is text')
        if k=='site': 
            links=c.evaluate("[...document.querySelectorAll('a')].map(a=>a.getAttribute('href'))"); print('    ',links)
            c.evaluate("[...document.querySelectorAll('a')].find(a=>a.href.startsWith('https://evil')).click()"); g.wait_for_timeout(200); ok('Links are off' in g.inner_text('#tip') and len(g.context.pages)==1,'outside links stay closed',g.inner_text('#tip'))
    ok(g.url==URL and g.evaluate('window.pwn??null') is None and g.evaluate("({}).polluted===undefined"),'studio untouched',g.url)
    ok(g.evaluate("!document.querySelector('main img,main script,main [onerror],dialog img')"),'no hostile tags in the studio'); g.click('#de'); g.wait_for_timeout(300); ok(g.evaluate("!document.querySelector('#ed img,#ed script')"),'editor shows it as text')
    print(set(g.errs)); g.context.close()
    # frame.html opened by someone else's page
    c=b.new_context(); g=c.new_page(); g.route('http://other.test/',lambda r:r.fulfill(content_type='text/html',body=f'<iframe src="{URL}frame.html"></iframe><script>addEventListener("message",e=>window.got=1);setTimeout(()=>frames[0].postMessage({{html:"<script>document.title=\'owned\'<"+"/script>owned"}},"*"),800)</script>')); g.goto('http://other.test/'); g.wait_for_timeout(1500); ok('owned' not in g.frames[1].evaluate('document.body.innerText') and not g.evaluate('window.got'),'frame.html refuses other pages'); c.close()
    # keyboard only
    g=open_page(b,claude=False); g.wait_for_timeout(500); seq=[]
    for _ in range(40):
        g.keyboard.press('Tab'); e=g.evaluate("()=>{const a=document.activeElement,r=a.getBoundingClientRect(),s=getComputedStyle(a);return [a.id||a.dataset.l||a.dataset.o||a.textContent.slice(0,20),a.tagName,s.outlineStyle!=='none'||a.matches('.open,#color')]}"); 
        if e[1]=='BODY': break
        seq.append(e)
    print([s[0] for s in seq]); ok(all(s[2] for s in seq) and not any(s[1]=='IFRAME' for s in seq),'focus always visible, no preview traps',[s for s in seq if not s[2]])
    g.focus('.open[data-o=doc]'); g.keyboard.press('Enter'); g.wait_for_timeout(600); ok(g.evaluate("document.getElementById('dlg').open"),'Enter opens'); g.focus('#t-doc'); g.keyboard.press('ArrowRight'); g.wait_for_timeout(300); ok(g.evaluate("document.activeElement.id")=='t-game','arrows move between tabs'); g.keyboard.press('Home'); ok(g.evaluate("document.activeElement.id")=='t-site','Home')
    g.focus('#de'); g.keyboard.press('Enter'); g.wait_for_timeout(200); ok(g.evaluate("document.activeElement.closest('#ed')!==null"),'editing moves focus to the first field'); g.keyboard.press('Escape'); g.wait_for_timeout(200); ok(not g.evaluate("document.getElementById('dlg').open") and g.evaluate("document.activeElement.dataset.o")=='doc','Escape closes and focus returns',g.evaluate("document.activeElement.outerHTML.slice(0,80)"))
    # Escape from inside a page
    g.click('.open[data-o=site]'); g.wait_for_timeout(700); g.query_selector('#df iframe:not(.new)').content_frame().evaluate("document.querySelector('a').focus()"); g.keyboard.press('Escape'); g.wait_for_timeout(200); ok(not g.evaluate("document.getElementById('dlg').open"),'Escape works from inside a page')
    # editing
    g.click('#edit'); g.wait_for_timeout(700); g.screenshot(path=O+'e-1440.png'); t=g.locator('#ed textarea,#ed input'); g.get_by_label('Title').first.fill('Bring two lights'); g.wait_for_timeout(1300); ok('Bring two lights' in g.query_selector('#df iframe:not(.new)').content_frame().evaluate('document.body.innerText'),'typing shows on the page'); ok(g.evaluate("document.activeElement.value")=='Bring two lights','the field keeps focus')
    g.evaluate("document.querySelectorAll('#ed details').forEach(d=>d.open=true)"); n=g.locator('#ed fieldset').count(); g.click('text=Add a feature'); g.wait_for_timeout(300); ok(g.locator('#ed fieldset').count()==n+1 and g.evaluate("document.activeElement.closest('fieldset')!==null"),'add'); g.keyboard.type('Lights checked'); g.wait_for_timeout(1200); ok('Lights checked' in g.query_selector('#df iframe:not(.new)').content_frame().evaluate('document.body.innerText'),'added item shows'); g.click('[aria-label="Remove feature 1"]'); g.wait_for_timeout(1000); ok('Ride at your pace' not in g.query_selector('#df iframe:not(.new)').content_frame().evaluate('document.body.innerText'),'remove'); g.click('#ed .txt:has-text("Undo")'); g.wait_for_timeout(1000); ok('Ride at your pace' in g.query_selector('#df iframe:not(.new)').content_frame().evaluate('document.body.innerText'),'undo in the editor')
    for k in ('app','doc','readme','game','dashboard'): g.click('#t-'+k); g.wait_for_timeout(500); g.evaluate("document.querySelectorAll('#ed details').forEach(d=>d.open=true)"); print('    ',k,g.locator('#ed input,#ed textarea').count(),[x[:22] for x in g.locator('#ed .f span,#ed summary').all_inner_texts()][:26])
    g.click('#dx'); g.wait_for_timeout(500); ok('with your changes' in g.inner_text('#who'),'cards follow the edits'); g.click('[data-l=lagoon]'); g.wait_for_timeout(500); ok('Night Loop' in g.inner_text('#who'),'an edited sample keeps its words in another look'); g.reload(); g.wait_for_timeout(600); ok('Night Loop' in g.inner_text('#who') and 'Bring two lights' in g.inner_text('#json'),'edits survive a reload')
    print(g.errs); g.context.close()
    # touch and small screens
    for w,h in ((390,844),(320,568),(844,390),(820,1180)):
        g=open_page(b,w,h,claude=True,has_touch=True,is_mobile=w<800); g.wait_for_timeout(600); ok(g.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'no sideways scroll {w}')
        sm=g.evaluate("[...document.querySelectorAll('button,a,input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&e.type!='color'&&r.height<40}).map(e=>e.textContent.slice(0,20)+e.getBoundingClientRect().height)"); ok(not sm,f'touch targets {w}',sm)
        g.locator('.open[data-o=site]').tap(); g.wait_for_timeout(900); g.screenshot(path=f'{O}w-{w}.png'); g.locator('#de').tap(); g.wait_for_timeout(500); g.screenshot(path=f'{O}we-{w}.png'); ok(g.evaluate("(()=>{const d=document.getElementById('dlg');return d.scrollWidth<=innerWidth})()"),f'workbench fits {w}')
        for k in ('game','app'): g.locator('#t-'+k).tap(); g.wait_for_timeout(300)
        g.locator('#de').tap(); g.wait_for_timeout(900); ok(g.is_visible('#df iframe'),f'see the page {w}'); g.locator('#dx').tap(); print(g.errs); g.context.close()
    # offline
    c=b.new_context(viewport={'width':1440,'height':900}); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); g.goto(URL); g.wait_for_timeout(4500); g.screenshot(path=O+'offline.png'); ok(not er and g.is_visible('#looks') and g.evaluate("document.querySelectorAll('.view iframe:not(.new)').length")>=3,'works with no network',er); c.close()
    # a missing part
    c=b.new_context(); g=c.new_page(); g.route('**/glyphs.json',lambda r:r.abort()); g.goto(URL); g.wait_for_timeout(900); ok('could not load' in g.inner_text('#say') and not g.is_visible('#go'),'says when it cannot start',g.inner_text('#say')); c.close()
    g=b.new_page(); g.goto('file://'+os.path.join(DIST,'index.html')); g.wait_for_timeout(500); ok('file on disk' in g.inner_text('#say'),'opened from disk',g.inner_text('#say'))
    b.close()
print(len(fails), 'failed', fails); sys.exit(bool(fails))
