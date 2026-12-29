// Builds every sample brand into a folder: node test/samples.mjs out
import { SAMPLES, EXTRA, DATA, README, csv } from '../lib/samples.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { brand, make } from '../lib/make.mjs';

export function buildAll(root) {
  for (const [look, s] of Object.entries(SAMPLES)) {
    const dir = path.join(root, look); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, DATA[look].use.csv), csv(look)); brand({ dir, ...s.brand, look });
    make({ dir, kind: 'site', content: s.site }); make({ dir, kind: 'dashboard', content: DATA[look].use });
    for (const k of ['app', 'doc', 'game']) make({ dir, kind: k, content: EXTRA[look][k] }); make({ dir, kind: 'art', content: {} });
    make({ dir, kind: 'readme', content: s.readme || README[look] || { tagline: s.brand.what, intro: s.site.hero.text, features: s.site.features.items } });
  }
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) { buildAll(process.argv[2] || 'gallery'); console.log('built'); }
