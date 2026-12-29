// Builds a site over each live backdrop, on light and dark looks: node tools/backdrops.mjs OUT, then tools/shot.py and tools/text-over-art.py.
import path from 'node:path';
import fs from 'node:fs';
import { call } from '../lib/tools.mjs';
import { SAMPLES } from '../lib/samples.mjs';
import { BACKDROPS } from '../lib/shape.mjs';

const out = path.resolve(process.argv[2]), LOOKS = 'porcelain oxblood signal lagoon alloy press orchard velvet'.split(' ');
for (const [i, look] of LOOKS.entries()) {
  const backdrop = BACKDROPS[i % BACKDROPS.length], dir = path.join(out, `${look}-${backdrop}`), s = structuredClone(SAMPLES[look]);
  fs.mkdirSync(dir, { recursive: true });
  const facts = s.site.facts?.items || s.site.facts || [{ value: '900', label: 'drops of rain' }];
  (facts.find((f) => /^\d{1,3}$/.test(f.value)) || facts[0]).tally = true;
  console.log(look, backdrop, call('make', { dir, brand: { ...s.brand, look }, site: { ...s.site, facts, backdrop } }).split('\n')[0]);
}
