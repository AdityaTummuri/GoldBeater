"""Builds each look with hard photos and logos: python3 tools/photos.py OUT, then tools/shot.py and tools/text-over-art.py.
A white, a busy and a dark photo, and a square and a very wide logo, drawn here so that no picture has to be stored."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.abspath(sys.argv[1]); R = np.random.default_rng(4)
y, x = np.mgrid[0:900, 0:1400]; busy = np.stack([128 + 127 * np.sin(x / 31 + y / 47), 128 + 127 * np.sin(x / 83 - y / 19), 128 + 127 * np.cos((x + y) / 59)], -1) + R.normal(0, 30, (900, 1400, 3))
PHOTO = {'white': np.full((900, 1400, 3), 255), 'busy': busy, 'dark': np.stack([18 + y / 30, 20 + x / 50, 26 + y / 25], -1)}
LOGO = {'square': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle cx="40" cy="40" r="36" fill="#e0662b"/><path d="M22 40h36M40 22v36" stroke="#fff" stroke-width="9"/></svg>', 'wide': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 60"><path d="M0 30h640" stroke="#e0662b" stroke-width="50" stroke-dasharray="60 14"/></svg>'}
BUILD = """import(process.argv[1]+'/lib/tools.mjs').then(async({call})=>{const {SAMPLES}=await import(process.argv[1]+'/lib/samples.mjs');const j=JSON.parse(process.argv[2]),s=structuredClone(SAMPLES[j.look]);s.site.hero.image={src:'photo.png',alt:'Test photo'};(s.site.features?.items||s.site.features||[]).forEach?.(f=>{f.image={src:'photo.png',alt:'Test photo'}});console.log(j.look,call('make',{dir:j.dir,brand:{...s.brand,look:j.look,logo:'logo.svg'},site:s.site,app:s.app||{title:'Orders',item:'order',fields:[{name:'Customer',type:'text'},{name:'Due',type:'date'}],rows:[['Ada','2026-12-31'],['Ben','2027-01-04']]},dashboard:{title:'Test',kpis:[{label:'Orders',value:12}],breakdown:{title:'By day',items:[{name:'Monday',value:5},{name:'Friday',value:7}]}},doc:s.doc||{title:'Test',sections:[{title:'One',text:'Words.'}]}}).split('\\n')[0])})"""
for i, look in enumerate('porcelain oxblood signal lagoon alloy press orchard velvet'.split()):
    for photo in (('white', 'busy') if look in ('alloy', 'oxblood') else (['busy', 'dark'][i % 2],)):
        d = os.path.join(O, f'{look}-{photo}'); os.makedirs(d, exist_ok=True); Image.fromarray(PHOTO[photo].clip(0, 255).astype('uint8')).save(os.path.join(d, 'photo.png'))
        with open(os.path.join(d, 'logo.svg'), 'w') as f: f.write(LOGO[['square', 'wide'][(i + (photo == 'white')) % 2]])
        subprocess.run(['node', '-e', BUILD, ROOT, json.dumps({'look': look, 'dir': d})], check=True)
