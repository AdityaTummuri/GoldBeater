// The drawn artwork and the extra skin moves: the same seed gives the same art, and every new move leaves the page readable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES } from '../lib/samples.mjs';
import { check } from '../lib/check.mjs';
import { design, faults, rng } from '../lib/compose/index.mjs';
import { composed, outline } from '../lib/compose/site.mjs';
import art from '../lib/compose/moves/art-drawn.mjs';
import skin from '../lib/compose/moves/skin-more.mjs';

const C = ['#101820', '#2a4a5a', '#e8eef0', '#7a9aaa'], seeds = Array.from({ length: 150 }, (_, i) => i * 97 + 1);

test('drawn artwork: same seed same picture, different seeds differ, small, and nothing but shapes', () => {
  for (const m of art) {
    const all = seeds.map((s) => m.draw(rng(s, 'art0'), C));
    assert.equal(m.draw(rng(seeds[7], 'art0'), C), all[7], m.id); assert.equal(new Set(all).size, seeds.length, m.id);
    for (const svg of all) {
      assert.ok(svg.length < 40000, `${m.id} is ${svg.length} bytes`); assert.match(svg, /^<svg class="art" [^>]*aria-hidden="true">.*<\/svg>$/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|null|href|url\(|<script|<style|<animate| id=/, m.id);
      for (const [, v] of svg.matchAll(/(?:fill|stroke)="([^"]*)"/g)) assert.match(v, /^(#[0-9a-f]{6}|none)$/, m.id);
    }
  }
});

test('every new move, on several briefs and brand colours, gives a readable page the checker does not call stock', () => {
  const s = SAMPLES.orchard, view = outline(s.brand, s.site);
  for (const m of [...art, ...skin]) for (const color of ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b']) for (const seed of seeds.slice(0, 12)) {
    const D = design({ ...s.brand, color, design: seed, moves: `${m.axis}=${m.id}` }, view);
    assert.equal(D.picks[m.axis].id, m.id, `${m.id} was not used`); assert.deepEqual(faults(D), [], `${m.id} ${color} ${seed}`);
  }
  for (const m of [...art, ...skin]) for (const seed of seeds.slice(0, 4)) {
    const brand = { ...s.brand, design: seed, moves: `${m.axis}=${m.id}` }, { html } = composed(brand, s.site);
    assert.equal(composed(brand, s.site).html, html);
    const without = composed({ ...brand, moves: m.axis === 'art' ? 'art=silk' : `${m.axis}=${m.axis === 'ground' ? 'chalk' : m.axis === 'scheme' ? 'mono' : m.axis === 'shape' ? 'soft' : 'none'}` }, s.site).html;
    const tells = (h) => new Set(check(h, 'html').found.map((f) => f.id)), before = tells(without);
    assert.deepEqual([...tells(html)].filter((id) => !before.has(id)), [], `${m.id} ${seed}`);
  }
});

test('drawn artwork hears the brand: its letters, and the things its trade plainly names', () => {
  const draw = (id, seed, words) => art.find((m) => m.id === id).draw(rng(seed, 'art0'), C, words), used = (svg) => [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  for (const seed of seeds.slice(0, 40)) {
    const own = draw('letters', seed, { name: 'Kiln & Co' }); assert.equal(own, draw('letters', seed, { name: 'Kiln & Co' })); assert.notEqual(own, draw('letters', seed, { name: 'Mabry' }));
    assert.equal(used(own).length, 3); for (const t of used(own)) assert.ok('KilnCo'.includes(t), t);
    const bad = draw('letters', seed, { name: '<img src=x onerror=1>"\'' }); assert.doesNotMatch(bad, /<img/); for (const t of used(bad)) assert.match(t, /^[a-z0-9]$/);
    const fronds = draw('sunprint', seed, {}); assert.equal(draw('sunprint', seed, { what: 'an accountancy that keeps the books' }), fronds);
    const prints = ['a bakery', 'natural wine', 'bikes and repairs', 'boats for hire', 'a dentist', 'a second-hand bookshop', 'clocks mended', 'a florist'].map((what) => {
      const svg = draw('sunprint', seed, { what }); assert.equal(svg, draw('sunprint', seed, { what })); assert.notEqual(svg, fronds, what); assert.ok(svg.length < 40000);
      assert.doesNotMatch(svg, /NaN|undefined| id=/); for (const [, v] of svg.matchAll(/(?:fill|stroke)="([^"]*)"/g)) assert.match(v, /^(#[0-9a-f]{6}|none)$/);
      return svg.replace(/<g transform="[^"]*" fill="[^"]*"/g, '');
    });
    assert.equal(new Set(prints).size, prints.length, 'each trade has its own thing');
  }
  // the page hands the artwork those words
  const { html } = composed({ name: 'Zed', what: 'a bakery', design: 5, moves: 'art=letters hero=split' }, { hero: { title: 'Open' } });
  assert.match(html, /<text [^>]*>[Zed]<\/text>/);
});
