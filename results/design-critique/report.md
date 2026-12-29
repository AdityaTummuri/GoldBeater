# Critique of the generated pages

What I looked at: every site at 1440 and 390, all six looks of app, dashboard, document and game at 1440, and a sample of each at 820 and 390. All of it came from the copied folder. The scores are for those pages.

How I tested: `lib/` changed while I worked (site, looks and art at 06:41), so I patched a copy of the newer lib (`/tmp/critic/gb`, original kept in `/tmp/critic/orig`) and rebuilt all six samples into `/tmp/critic/g3`. The CSS goes at the end of each renderer's css string, media block last. Nothing in `/home/claude` was changed.

Labels:
- VERIFIED: rebuilt, and I looked at the result at 1440 and 390 in the looks that use it.
- BUILT, NOT LOOKED AT: the page builds with it, but I never viewed the result.
- NOT TESTED: a proposal only.

The CSS under each change is the desktop part. Its phone rules are in the `@media(max-width:860px)` block of the full patch at the end; apply them together.

## Scores, site, out of 10

| Look | Score | Why |
|---|---|---|
| lagoon | 7.5 | The artwork and headline work together and the page has some tonal rhythm; the feature list and prices are timid and the tile repeats the hero. |
| alloy | 7 | Best artwork of the six, but the headline runs across chrome and blue, the invoice columns do not line up, and everything after the hero is one flat grey. |
| oxblood | 7 | Rich type and colour, but the headline is boxed into three lines and the menu, the thing people came for, is quiet text on the same dark red. |
| signal | 7 | The strongest poster hero; then unbroken yellow, olive-grey small text and a muddy closing panel. |
| porcelain | 7 | Elegant and correct, but the same blue silk appears three times and there is a hole beside the feature tile. |
| press | 6.5 | Same skeleton as porcelain with a small headline for so heavy a face; it does not look like a front page. |

Average 7: a good premium template, not yet US$10,000 work. The artwork and typefaces are at that level; section rhythm and sameness of layout are not.

Other kinds, across looks: dashboard 6.5, document 6.5, app 6, game 4.5.

## The 12 changes, by effect

### 1. One inverted section per page. VERIFIED
`site.mjs`, `.list`, and `.plans` when there is no list. Hero, features, list and questions all sit on one background, so the middle of the page is flat. The change turns the menu, prices or plans into the second strongest moment. It makes no difference to press, whose sample has neither.
```css
.list{background:var(--ink);color:var(--bg)}.list li{border-color:color-mix(in srgb,currentColor 26%,transparent)}.list ul{border-top:0}.list li:first-child{padding-top:0}.list li:last-child{border-bottom:0;padding-bottom:0}.list .lt p,.list li p{color:inherit;opacity:.82}.list+.list{padding-top:0}.list h3{font-size:clamp(${Math.round(26 * ds ** 0.6)}px,${(2.7 * ds ** 0.8).toFixed(2)}vw,${Math.round(40 * ds ** 0.8)}px)}.list li b{font-size:clamp(22px,2.3vw,34px)}
.flip{background:var(--ink);color:var(--bg)}.flip .pg{border-color:var(--bg)}.flip article{border-color:color-mix(in srgb,currentColor 26%,transparent)}.flip .best{color:var(--on)}.flip .btn.line:hover{background:var(--bg);color:var(--ink);border-color:var(--bg)}
```

Markup: in `site()`, before `seed`:
```js
flip = arr(c.list).length || (Array.isArray(c.list) && c.list.length) ? 'list' : 'plans'
```

and the plans section becomes:
```html
<section class="plans band${flip === 'plans' ? ' flip' : ''}">
```

Seen for plans in alloy only. NOT TESTED: plans on the two dark looks, where the highlighted plan would be a pale colour on a pale ground.

### 2. Give press its own hero. VERIFIED
`site.mjs`, the split hero. Press and porcelain share one skeleton. Now the headline spans the page, with the picture and text below it. A press page with a product panel keeps the old hero.
```html
<div class="hero split${l.id === 'press' && !panel ? ' front' : ''}${panel ? ' has' : ''}">
```

In `copy`, the size passed to `fit` (this also covers change 3):
```js
l.id === 'press' ? 214 : l.id === 'oxblood' ? 186 : l.hero === 'poster' ? 172 : l.hero === 'full' ? 158 : 134
```

```css
.front{grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);grid-template-rows:auto auto minmax(300px,1fr)}.front .copy{display:contents}.front h1{grid-column:1/-1;padding:clamp(28px,3.4vw,52px) max(20px,calc((100vw - 1320px)/2),4.4vw) clamp(24px,2.8vw,42px);line-height:.88}.front .pic{grid-area:3/1}.front .sub{grid-area:3/2;display:flex;flex-direction:column;justify-content:space-between;gap:28px;margin:0;padding:0 max(20px,calc((100vw - 1320px)/2),4.4vw) 0 clamp(24px,3vw,44px)}.front .acts{margin:0}.front .sub p{font-size:clamp(20px,1.8vw,26px);line-height:1.42}
```


### 3. Let the oxblood headline run wide. VERIFIED
`site.mjs`, `.full .copy`. Three looks share bottom-left headline plus right-hand text. Here the headline takes two wide lines, with text and buttons on one row beneath.
```html
<div class="hero full${l.id === 'oxblood' ? ' wide' : ''}${panel ? ' has' : ''}">
```

```css
.wide .copy{grid-template-columns:minmax(0,1fr);gap:clamp(24px,2.6vw,38px)}.wide .sub{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px 5vw}.wide .sub p{max-width:31em}.wide .acts{margin:0}
```


### 4. Closing panel: clean edge instead of a wash. VERIFIED
`site.mjs`, `.end` and `.end::before`. All six pages end the same way and the wash dirties the art, worst in signal and porcelain. Porcelain and press now get solid colour beside clean art; signal gets an art strip above solid black. Alloy, oxblood and lagoon keep the wash on desktop. Phones get the art as a clean strip on top in every look.
```html
<section class="end e-${l.hero}" id="contact">
```

Keep the `e-` prefix: plain `split` picks up the hero's own `.split` rules and breaks the headline mid-word, which happened in my first try.
```css
.e-split::before,.e-poster::before{display:none}.e-split .art{inset:0 0 0 auto;width:50%}.e-split .band>*{max-width:min(10em,44%)}.e-split .band p{max-width:min(32em,42%)}.e-split .band .btn{max-width:none}
.e-poster{padding-top:calc(clamp(180px,22vw,320px) + clamp(48px,5vw,80px));padding-bottom:clamp(56px,6vw,96px)}.e-poster .art{inset:0 0 auto;height:clamp(180px,22vw,320px)}
```


### 5. Keep the alloy ring off the headline. VERIFIED
`art.mjs`, `FRAG.liquid`, first line of `main`. The ring sat behind the headline on desktop and phone.
```glsl
if(R.x>R.y*1.2){u.x-=.62*min(R.x/R.y-1.,1.);u.y-=.12;}else if(R.y>R.x*1.4)u.y-=.62;
```

Still imperfect: at 1440 the hero paragraph crosses the ring's lower edge and a small droplet touches the last headline word. This also moves the ring in alloy's dashboard and document headers, which I did not look at.

### 6. Halve the dead space between sections. VERIFIED
`site.mjs`, `section` and `.rows li`. Neighbouring sections on one background stacked to about 270px of nothing in alloy and oxblood.
```css
section{padding-block:clamp(60px,6.6vw,104px)}
@media(min-width:861px){.rows li:nth-last-child(-n+2):nth-child(odd),.rows li:last-child{padding-bottom:0}}
```


### 7. Line up the product panel and drop its pills. VERIFIED (alloy)
`site.mjs`, `.under .panel`, `.panel i`, `.panel`. The second column started at 547, 539, 531 and 546px because each row was laid out by itself. Identical lavender pills added noise without meaning, and the shadow was heavy.
```css
.under .panel ul{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto auto}.under .panel li{display:grid;grid-column:1/-1;grid-template-columns:subgrid;gap:0 32px}.under .panel li div{display:contents}.under .panel i{grid-column:3}.under .panel em{grid-column:4}
.panel i{padding:0;border-radius:0;background:none;color:inherit;font-size:16px;font-weight:400}.panel{box-shadow:0 0 0 1px ${rgba(l.dark ? l.ink : '#000000', 0.1)},0 18px 40px -24px ${rgba('#000000', 0.45)}}
```

NOT TESTED: the panel in the split and poster heroes; no sample has one.

### 8. A menu on phones. VERIFIED closed, NOT TESTED open
`site.mjs`, `header`. Below 860px the navigation vanished and the header repeated the hero's button. I never opened the menu. It has no script to close it after a link is chosen, so add one line for that.
```html
<details class="menu"><summary>Menu</summary><nav aria-label="Menu">${nav.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav></details>
```

Place it after the header button, only when `nav.length`. The CSS is `.menu{display:none}` plus the first line of the phone block at the end.

### 9. Stronger feature text, true alignment. VERIFIED
`site.mjs` and `looks.mjs`. In signal and press, small grey text floated beside 58px headings; in porcelain and lagoon the list stopped short of the picture; the last plan's button missed the right margin.
```css
.sticky ul{display:grid}.sticky li{display:grid;align-content:start}.sticky li h3{font-size:clamp(${Math.round(25 * ds ** 0.6)}px,2.5vw,37px)}
.ledger li{align-items:baseline}.ledger li p{font-size:clamp(18px,1.55vw,22px);line-height:1.4;color:inherit}
.pg article:not(.best):last-child{padding-right:0}
```

In `resolve()`, signal's olive small text becomes black:
```js
l.mut = l.id === 'signal' ? l.ink : ensure(mix(l.ink, l.bg, 0.32), l.bg, 4.6);
```


### 10. Dashboard: a lead number and level headings. BUILT, NOT LOOKED AT
`dashboard.mjs`, `.k`, `.hd`, `.b`. Four equal figures have no hierarchy, the two chart headings sit 5px apart in height, and the region bars are thin strips with large gaps.
```css
.hd{min-height:40px}.b>h2{min-height:40px;display:flex;align-items:center}
.k{grid-template-columns:minmax(0,1.7fr) repeat(calc(var(--n) - 1),minmax(0,1fr))}.k div{display:flex;flex-direction:column;justify-content:flex-end}.k div:first-child dd{font-size:clamp(44px,5.4vw,82px);line-height:.95}.k p{min-height:23px}
.k div:not(:has(p))::after{content:"";height:31px}.k div:first-child:not(:has(p))::after{content:none}
.k{box-shadow:0 0 0 1px rgb(0 0 0 / .1)}
.b ul{align-content:stretch;grid-auto-rows:1fr;gap:18px;max-height:none;padding-bottom:36px}.b li{grid-template-rows:auto minmax(14px,1fr)}.b i{height:auto;max-height:44px}
@media(max-width:900px){.k{grid-template-columns:repeat(2,minmax(0,1fr))}.k div:first-child{grid-column:1/-1}.k div:nth-child(2){border-top:1px solid var(--line);border-left:0}.k div:nth-child(odd){border-left:1px solid var(--line)}.k div:nth-child(even){border-left:0}.k div:last-child:nth-child(odd){grid-column:auto}.k div:last-child:nth-child(even){grid-column:1/-1}.b i{height:16px}}
```

Check cards with 2, 3 and 5 figures. Also, not tested: axis labels read "$60.0k"; strip a trailing `.0` in `F` and `fmt`.

### 11. Document: remove doubled rules, seat the cover title. BUILT, NOT LOOKED AT
`doc.mjs`. A rule follows straight after the cover and again after each filled box, and alloy's title floats mid-cover over the ring when there is an author line.
```css
main>section:first-child{border-top:0;padding-top:0}.pt+section,.pt+nav+section,nav+section{border-top:0;padding-top:0}
.cv>div{margin-top:auto}.st{max-width:23em}
```


### 12. Game start and app status colours. NOT TESTED, no code run
- `game.mjs`, `#card` and `idle()`: the start screen is a small pop-up box in an empty field with three blocks cut off at the bottom. Set the title large and left with no box, and draw a taller tower on the right (in `idle()`, translate to `vw*.72` on wide screens and show up to 7 blocks). Keep a filled box for the end-of-game message, which sits over the tower.
- `app.mjs`, `tint` and the pill class in `list()`: colours follow option order, so Paid is the loudest and Overdue is grey. Choose by meaning: overdue, late, failed or blocked gets the strong fill; paid, done or closed gets the quiet grey; the rest get the pale tint.

## Checks
- After the site patches: no sideways page overflow at 1440, 820, 390 or 360 in any look. I looked at 1440 and 390 only; 820 and 360 were measured, not viewed.
- At 360, two lagoon prices ("$420", "$1,240") are squeezed slightly inside their own box. Suggested, NOT TESTED: `.list li b{flex:none}`.
- Not tested: custom brand colours, pages with more than one list, hover states, print, and motion (screenshots use reduced motion).

## Full site patch, exactly as tested

Added as `const more` in `site.mjs` just before `return shell(l, ...`, with `css: css + more`. It uses that function's `l`, `ds` and `rgba`.
```css
section{padding-block:clamp(60px,6.6vw,104px)}
@media(min-width:861px){.rows li:nth-last-child(-n+2):nth-child(odd),.rows li:last-child{padding-bottom:0}}
.list{background:var(--ink);color:var(--bg)}.list li{border-color:color-mix(in srgb,currentColor 26%,transparent)}.list ul{border-top:0}.list li:first-child{padding-top:0}.list li:last-child{border-bottom:0;padding-bottom:0}.list .lt p,.list li p{color:inherit;opacity:.82}.list+.list{padding-top:0}.list h3{font-size:clamp(${Math.round(26 * ds ** 0.6)}px,${(2.7 * ds ** 0.8).toFixed(2)}vw,${Math.round(40 * ds ** 0.8)}px)}.list li b{font-size:clamp(22px,2.3vw,34px)}
.under .panel ul{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto auto}.under .panel li{display:grid;grid-column:1/-1;grid-template-columns:subgrid;gap:0 32px}.under .panel li div{display:contents}.under .panel i{grid-column:3}.under .panel em{grid-column:4}
.panel i{padding:0;border-radius:0;background:none;color:inherit;font-size:16px;font-weight:400}.panel{box-shadow:0 0 0 1px ${rgba(l.dark ? l.ink : '#000000', 0.1)},0 18px 40px -24px ${rgba('#000000', 0.45)}}
.sticky ul{display:grid}.sticky li{display:grid;align-content:start}.sticky li h3{font-size:clamp(${Math.round(25 * ds ** 0.6)}px,2.5vw,37px)}
.ledger li{align-items:baseline}.ledger li p{font-size:clamp(18px,1.55vw,22px);line-height:1.4;color:inherit}
.pg article:not(.best):last-child{padding-right:0}
.wide .copy{grid-template-columns:minmax(0,1fr);gap:clamp(24px,2.6vw,38px)}.wide .sub{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px 5vw}.wide .sub p{max-width:31em}.wide .acts{margin:0}
.front{grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);grid-template-rows:auto auto minmax(300px,1fr)}.front .copy{display:contents}.front h1{grid-column:1/-1;padding:clamp(28px,3.4vw,52px) max(20px,calc((100vw - 1320px)/2),4.4vw) clamp(24px,2.8vw,42px);line-height:.88}.front .pic{grid-area:3/1}.front .sub{grid-area:3/2;display:flex;flex-direction:column;justify-content:space-between;gap:28px;margin:0;padding:0 max(20px,calc((100vw - 1320px)/2),4.4vw) 0 clamp(24px,3vw,44px)}.front .acts{margin:0}.front .sub p{font-size:clamp(20px,1.8vw,26px);line-height:1.42}
.e-split::before,.e-poster::before{display:none}.e-split .art{inset:0 0 0 auto;width:50%}.e-split .band>*{max-width:min(10em,44%)}.e-split .band p{max-width:min(32em,42%)}.e-split .band .btn{max-width:none}
.e-poster{padding-top:calc(clamp(180px,22vw,320px) + clamp(48px,5vw,80px));padding-bottom:clamp(56px,6vw,96px)}.e-poster .art{inset:0 0 auto;height:clamp(180px,22vw,320px)}
.flip{background:var(--ink);color:var(--bg)}.flip .pg{border-color:var(--bg)}.flip article{border-color:color-mix(in srgb,currentColor 26%,transparent)}.flip .best{color:var(--on)}.flip .btn.line:hover{background:var(--bg);color:var(--ink);border-color:var(--bg)}
.menu{display:none}
@media(max-width:860px){.nav>.btn{display:none}.menu{display:block;position:relative;border:0!important}.menu summary{min-height:44px;padding:0 0 0 16px;align-items:center;font-size:17px}.menu summary::after{content:none}.menu nav{display:grid;gap:0;position:absolute;right:0;top:48px;min-width:220px;padding:8px 20px;background:var(--ink);color:var(--bg);border-radius:var(--r);z-index:5}.menu nav a{padding:13px 0;font-size:18px}
.pg article:not(.best){padding-inline:0!important}
.under .panel li{grid-template-columns:minmax(0,1fr) auto;grid-column:1/-1;gap:2px 16px}.under .panel ul{display:block}.under .panel i{grid-area:2/2;text-align:right;font-size:15px}.under .panel em{grid-area:1/2}.under .panel b{grid-area:1/1}.under .panel li span{grid-area:2/1}
.wide .sub{display:block}.wide .acts{margin-top:28px}
.front{display:flex;min-height:0}.front h1{padding:32px max(20px,4.4vw) 26px;line-height:.92}.front .pic{order:2;flex:none;height:300px;min-height:0;margin-right:max(20px,4.4vw)}.front .sub{order:3;padding:28px max(20px,4.4vw) 8px}
.end,.e-split,.e-poster{padding-top:calc(230px + 44px);padding-bottom:56px}.e-full::before{display:none}.end .art,.e-split .art,.e-poster .art{inset:0 0 auto;width:100%;height:230px}.e-split .band>*,.e-split .band p{max-width:none}}
```

The script that applies every edit is `/tmp/critic/patch.py`:
```python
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
```
