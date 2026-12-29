// The added motion moves, headings, seams, closing calls and footers, each forced onto many pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES } from '../lib/samples.mjs';
import { MOVES, faults } from '../lib/compose/index.mjs';
import { composed } from '../lib/compose/site.mjs';
import motion from '../lib/compose/moves/motion-more.mjs';
import more from '../lib/compose/moves/seam-ends-more.mjs';

const BRIEFS = Object.values(SAMPLES), seeds = Array.from({ length: 12 }, (_, i) => 3 + i * 41), MOVING = '@media screen and (prefers-reduced-motion:no-preference){';
const words = (html) => html.replace(/<script>[\s\S]*?<\/script>/g, ''), styles = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)[1];
const forced = (m, brand, content, seed, lang) => composed({ ...brand, design: seed, moves: `${m.axis}=${m.id}` }, content, undefined, lang);
const bad = '<img src=x onerror=1>"\'><script>alert(1)</script>', soil = (v) => (typeof v === 'string' ? v + bad : Array.isArray(v) ? v.map(soil) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'best' ? x : soil(x)])) : v);

test('every added move is loaded and lands on a page that is whole and measured', () => {
  for (const m of [...motion, ...more]) {
    assert.ok(MOVES[m.axis].includes(m), `${m.axis}/${m.id} is not loaded`);
    let used = 0;
    for (const s of BRIEFS) for (const seed of seeds) {
      const { html, design: D } = forced(m, s.brand, s.site, seed), css = styles(html), at = `${m.axis}/${m.id} ${s.brand.name} ${seed}`;
      if (D.picks[m.axis]?.id !== m.id) { assert.ok(m.ok, at); continue; }
      used++;
      assert.deepEqual(faults(D), [], at); assert.doesNotMatch(words(html), /NaN|undefined|Infinity|\[object|\bnull\b/, at); assert.equal((html.match(/<h1/g) || []).length, 1, at);
      assert.doesNotMatch(css, /100vw|opacity:0[;}]|visibility:hidden|transition:all/, at); assert.match(css, /@media print/);
      for (const [, v] of css.matchAll(/grid-template-columns:([^;}]+)/g)) assert.doesNotMatch(v.replace(/minmax\(0,[^()]*(?:\([^()]*\))?[^()]*\)/g, ''), /\dfr/, at);
      const own = [m.css, m.small, m.phone].filter(Boolean); for (const rule of own) assert.ok(css.includes(rule), at);
    }
    assert.ok(used > 20, `${m.axis}/${m.id} was used ${used} times`);
  }
});

test('added motion lives only where motion is allowed, hides nothing and never moves sideways', () => {
  for (const m of motion) for (const s of BRIEFS) for (const seed of seeds) {
    const { html } = forced(m, s.brand, s.site, seed), css = styles(html), [still, moving] = css.split(MOVING), own = m.set().motionCss;
    assert.ok(moving.startsWith(own), m.id); assert.doesNotMatch(still, /cm-|[;{]color:transparent|view-timeline|background-clip:text/, m.id);
    assert.doesNotMatch(own, /opacity|visibility|translateX|translate\(|scale\(0|\n/, m.id);
    assert.ok(!own.includes('animation-timeline') || own.includes('@supports(animation-timeline:view())'), m.id);
  }
});

test('added moves treat content as data and keep their sides right to left', () => {
  for (const m of [...motion, ...more]) for (const seed of seeds.slice(0, 4)) {
    const s = SAMPLES.orchard, html = words(forced(m, { ...s.brand, name: s.brand.name + bad }, soil(s.site), seed).html);
    assert.ok(!html.includes('<img src=x') && !html.includes('<script>alert'), `${m.id} ${seed}`);
    const rtl = forced(m, SAMPLES.oxblood.brand, SAMPLES.oxblood.site, seed, 'ar').html;
    assert.match(rtl, /dir="rtl"/); assert.doesNotMatch(styles(rtl), /(?:margin|padding|border)-(?:left|right)|[^-]left:|[^-]right:|text-align:(?:left|right)/, m.id);
  }
});

test('a heading or edge drawn in colour still prints', () => {
  for (const id of ['bar', 'chip']) assert.match(more.find((m) => m.axis === 'head' && m.id === id).css, /print-color-adjust:exact/);
  assert.match(more.find((m) => m.id === 'slant').css, /@media print\{[^}]*\{clip-path:none\}/);
});
