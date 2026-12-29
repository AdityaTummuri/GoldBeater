# Bake display lettering outlines so README banners carry real type without a font file
import json,sys,glob
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'node_modules')+'/'
F={'bodoni':('@fontsource-variable/bodoni-moda','wght',{'wght':600}),'gloock':('@fontsource/gloock','400',None),'shoulders':('@fontsource-variable/big-shoulders','wght',{'wght':800}),'redhat':('@fontsource-variable/red-hat-display','wght',{'wght':700}),'schibsted':('@fontsource-variable/schibsted-grotesk','wght',{'wght':700}),'franklin':('@fontsource-variable/libre-franklin','wght',{'wght':850})}
C="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,-_/&'!?+:@#"
out={}
for k,(p,w,ax) in F.items():
    fs=[f for f in glob.glob(R+p+'/files/*latin-'+w+'-normal.woff2') if 'latin-ext' not in f]
    f=TTFont(fs[0])
    if ax and 'fvar' in f:
        a={x.axisTag:x.defaultValue for x in f['fvar'].axes}; a.update(ax)
        f=instantiateVariableFont(f,a)
    gs=f.getGlyphSet();cm=f.getBestCmap();s=1000/f['head'].unitsPerEm
    g={}
    for c in C:
        n=cm.get(ord(c))
        if not n: continue
        pen=SVGPathPen(gs,ntos=lambda v:str(int(round(v))))
        gs[n].draw(TransformPen(pen,(s,0,0,-s,0,0)))
        g[c]=[round(gs[n].width*s),pen.getCommands()]
    out[k]=g
    print(k,len(g),len(json.dumps(g)),file=sys.stderr)
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'))
