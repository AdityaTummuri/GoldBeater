// Faults seen in cloud screenshots of composed sites, each held off across many seeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES } from '../lib/samples.mjs';
import { MOVES, design } from '../lib/compose/index.mjs';
import { composed, outline } from '../lib/compose/site.mjs';
import { toLch } from '../lib/compose/oklch.mjs';

const LONG = 'Donaudampfschifffahrtsgesellschaft', seeds = (n, from = 1) => Array.from({ length: n }, (_, i) => from + i * 37);
const hard = { brand: { name: LONG, what: 'river cruises' }, site: { hero: { title: 'Membership at midnight', cta: 'Join' }, facts: [{ value: '2.850 Kilometer', label: 'long' }, { value: '10', label: 'countries' }, { value: '1829', label: 'founded' }], features: { title: 'Membership', items: [1, 2, 3, 4].map((i) => ({ title: `Verkehrsinfrastrukturfinanzierung ${i}`, text: 'Short.' })) }, list: { title: 'Prices', items: [{ name: 'Night', price: '€1,240' }, { name: 'Box', price: '£14' }, { name: 'Free seat', price: 'Free' }] }, quote: { text: `The ${LONG} waits.`, by: 'A regular' }, close: { title: LONG, cta: 'Join' }, visit: { address: '1 Quay' } } };
const page = (b, c, seed) => composed({ ...b, design: seed }, c, undefined, '');
const css = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)[1], PAGES = [hard, ...Object.values(SAMPLES)].flatMap((s) => seeds(30).map((seed) => ({ seed, name: s.brand.name, ...page(s.brand, s.site, seed) })));
const rule = (sheet, sel) => sheet.split('}').filter((r) => r.split('{').at(-2)?.trim().endsWith(sel)).map((r) => r.split('{').at(-1)).join(';');

test('no word is cut in two: headings, titles, quotes and names are sized from their longest word and their column', () => {
  for (const { html, seed, name } of PAGES) {
    for (const [, tag, inner] of html.matchAll(/<(h1|h2|h3|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/g)) assert.match(inner, /^<span class="f( hy)?" style="--w:[\d.]+">/, `${tag} ${name} ${seed}`);
    for (const [, w, text] of html.matchAll(/<span class="f(?: hy)?" style="--w:([\d.]+)">([^<]*)/g)) assert.ok(+w >= 0.3 * Math.max(...text.replace(/&[^;]+;/g, "'").split(/\s+/).map((x) => x.length)), `${text} ${w} ${seed}`);
    assert.match(css(html), /\.f\{display:block;font-size:max\(var\(--min,13px\),min\(1em,100cqi\/var\(--w\)\)\)/);
  }
  // every first screen measures the column its headline stands in, and nothing shrinks to a long word
  for (const { html, seed, design: D } of PAGES.filter((p) => p.design.picks.hero)) {
    const id = D.picks.hero.id, col = id === 'ledge' ? '.x-ledge h1' : `.x-${id} .tx`;
    assert.match(rule(css(html), col), /container-type:inline-size/, `${id} ${seed}`);
  }
});

test('a price or figure never breaks inside', () => {
  let priced = 0;
  for (const { html, seed } of PAGES) {
    for (const [, m] of html.matchAll(/<b class="m">([\s\S]*?)<\/b>/g)) { priced++; assert.match(m, /^<span class="(nb|f)/, `${seed} ${m}`); }
    const sheet = css(html); assert.match(sheet, /\.nb\{white-space:nowrap\}/); assert.doesNotMatch(rule(sheet, '.m'), /anywhere|max-width:50%/); assert.doesNotMatch(rule(sheet, '.hrs td'), /anywhere/);
    if (sheet.includes('.c-index>li')) assert.match(rule(sheet, '.c-index .m'), /max-width:12em;justify-self:end/);
    if (sheet.includes('.fg b')) assert.match(rule(sheet, '.fg b'), /white-space:nowrap/);
  }
  assert.ok(priced > 100);
});

test('the large bento card keeps its words off its edges', () => {
  const all = PAGES.filter((p) => p.html.includes('class="it c-bento')); assert.ok(all.length);
  for (const { html } of all) assert.match(rule(css(html), '.c-bento>li:first-child'), /padding:clamp/);
});

test('an inset sheet never touches the first screen', () => {
  const all = PAGES.filter((p) => p.design.picks.seam?.id === 'sheets'); assert.ok(all.length);
  for (const { html, design: D } of all) { assert.match(css(html), /main>:is\(\.hero,[^{]*\{margin-top:var\(--in\)\}/); if (D.picks.hero.id === 'billboard') assert.match(rule(css(html), '.x-billboard .lo'), /padding:clamp\(24px,3vw,44px\) var\(--g\)$/); }
});

test('the side rail keeps its button under its links, and is not dealt to a name too long for it', () => {
  const all = PAGES.filter((p) => p.design.picks.nav?.id === 'rail'); assert.ok(all.length);
  for (const { html } of all) assert.doesNotMatch(rule(css(html), '.n-rail>.btn'), /margin-top:auto/);
  for (const seed of seeds(120)) assert.notEqual(design({ ...hard.brand, design: seed }, outline(hard.brand, hard.site)).picks.nav.id, 'rail');
});

test('no ground is saturated yellow or olive, and no darkened yellow carries a button or a link', () => {
  const sour = (hex, to = 1) => { const [L, C, H] = toLch(hex); return C > 0.055 && H > 77 && H < 126 && L < to; };
  for (const color of ['', '#ffff00', '#808000', '#ffd400', '#c8e000']) for (const seed of seeds(150, 3)) {
    const D = design({ name: 'Odd', what: 'a shop', color, design: seed }, outline({ name: 'Odd' }, SAMPLES.orchard.site));
    for (const [n, s] of Object.entries(D.look.S)) {
      if (n !== 'field' || s.bg !== color) assert.ok(!sour(s.bg), `${color} ${seed} ${n} ground ${s.bg}`);
      for (const k of ['field', 'link', 'accent']) assert.ok(!sour(s[k], 0.79), `${color} ${seed} ${n} ${k} ${s[k]}`);
    }
  }
});

test('a page that is only a first screen still fills the window', () => {
  for (const seed of seeds(20)) {
    assert.match(css(page({ name: 'Kiln', what: 'pottery' }, { hero: { title: 'Pots fired on Thursdays' } }, seed).html), /footer\{flex:1 0 auto\}/);
    assert.doesNotMatch(css(page(SAMPLES.alloy.brand, SAMPLES.alloy.site, seed).html), /footer\{flex:1 0 auto\}/);
  }
});

test('every heading style, closing call and composition measures the column its own words stand in', () => {
  for (const [axis, pre] of [['head', 'hd'], ['close', 'e'], ['comp', 'c']]) for (const m of MOVES[axis]) {
    const sheet = css(page(hard.brand, hard.site, 1).html) + '\n' + (m.css || '');
    assert.ok(sheet.split('}').some((r) => /container-type:inline-size/.test(r) && new RegExp(`\\.${pre}-${m.id}(?![\\w-])`).test(r)) || (axis === 'comp' && /^(q-|v-)/.test(m.id)), `${axis}/${m.id}`);
  }
  for (const [axis, pre, ids] of [['nav', 'n', ['band', 'ruled']], ['foot', 'z', ['halves', 'block', 'sign']]]) for (const id of ids) {
    const m = MOVES[axis].find((x) => x.id === id);
    assert.match(m.css, new RegExp(`\\.${pre}-${id} [^{}]*\\.f\\{[^}]*cqi/var\\(--w\\)`), `${axis}/${id} sizes the name to its column`);
  }
});
