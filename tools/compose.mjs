// Builds composed websites from the sample briefs and a few awkward ones, each design kept far from those before it.
// node tools/compose.mjs out 24 [first seed]
import fs from 'node:fs';
import path from 'node:path';
import { SAMPLES } from '../lib/samples.mjs';
import { make } from '../lib/make.mjs';
import { design, fresh } from '../lib/compose/index.mjs';
import { outline } from '../lib/compose/site.mjs';

// What the samples leave out: right to left, a page that is only a hero, words that cannot break, and colours that are hard to read on.
const EDGE = {
  arabic: { brand: { name: 'مخبز القمر', what: 'مخبز حي صغير', lang: 'ar' }, site: { hero: { title: 'خبز طازج كل صباح', text: 'نخبز قبل الفجر ونفتح الباب في السادسة.', cta: 'اطلب الآن' }, list: { title: 'اليوم', items: [{ name: 'خبز عربي', price: '٢ د.أ' }, { name: 'كعك بالسمسم', price: '١ د.أ' }, { name: 'مناقيش زعتر', price: '٣ د.أ' }] }, visit: { address: 'شارع الرينبو ١٢، عمّان', phone: '+962 6 555 0100', hours: [['كل يوم', '٦ - ١٤']] } } },
  alone: { brand: { name: 'Kiln', what: 'a pottery studio' }, site: { hero: { title: 'Pots fired on Thursdays' } } },
  long: { brand: { name: 'Donaudampfschifffahrtsgesellschaft', what: 'Schifffahrt auf der Donau', lang: 'de', color: '#ffff00' }, site: { hero: { title: 'Rindfleischetikettierungsüberwachung leicht gemacht', text: 'Geschwindigkeitsbegrenzungen und Sehenswürdigkeiten entlang der Strecke.', cta: 'Fahrplanauskunft' }, facts: [{ value: '2.850 Kilometer', label: 'Streckenlänge' }, { value: '10', label: 'Länder' }, { value: '1829', label: 'gegründet' }], features: ['Donaudampfschifffahrtskapitänsmütze', 'Verkehrsinfrastrukturfinanzierung', 'Sonnenuntergangsrundfahrten'] } },
  black: { brand: { name: 'Null', what: 'night club and record label', color: '#000000' }, site: { hero: { title: 'Doors at midnight', text: 'Two rooms, one sound system, no photographs.', cta: 'Get on the list' }, steps: { title: 'Getting in', items: [{ title: 'Join the list', text: 'It opens on Monday.' }, { title: 'Bring the code', text: 'One code, one person.' }] }, quote: { text: 'The loudest quiet room in town.', by: 'A regular' }, plans: { title: 'Membership', items: [{ name: 'Night', price: '€15', points: ['One entry'] }, { name: 'Season', price: '€120', per: 'a season', points: ['Every night', 'Guest pass'], best: true, cta: 'Join' }] } } },
};
const [out = 'composed', n = 24, start = 1000] = process.argv.slice(2), briefs = [...Object.entries(SAMPLES), ...Object.entries(EDGE)], seen = [];
for (let i = 0; i < +n; i++) {
  const [k, s] = briefs[i % briefs.length], view = outline(s.brand, s.site), seed = fresh(s.brand, seen, +start + i * 31, view), dir = path.join(out, `${String(i + 1).padStart(2, '0')}-${k}`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const r = make({ dir, kind: 'site', content: s.site, brand: { ...s.brand, design: seed } }); seen.push(design(r.brand, view).fp);
  console.log(`${dir}  check ${r.score}  ${r.brand.moves}`);
}
