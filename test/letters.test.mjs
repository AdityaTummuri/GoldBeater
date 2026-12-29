import test from 'node:test';
import assert from 'node:assert/strict';
import { letter, icon } from '../lib/page.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';

const paths = (s) => (s.match(/<path/g) || []).length;
test('accented letters are drawn with their accents in every look', () => {
  for (const { glyph } of Object.values(LOOKS)) for (const [plain, accented] of [['E', 'É'], ['e', 'ê'], ['o', 'ó'], ['A', 'Å'], ['e', 'e\u0301']]) {
    assert.equal(paths(letter(glyph, plain, 100, 0, 0, '#000').svg), 1, `${glyph} ${plain}`);
    assert.equal(paths(letter(glyph, accented, 100, 0, 0, '#000').svg), 2, `${glyph} ${accented}`);
  }
});
test('the tab icon uses the first letter of an accented name', () => {
  const l = resolve({ look: 'alloy' });
  assert.notEqual(icon(l, 'Élodie'), icon(l, 'lodie')); assert.equal(paths(decodeURIComponent(icon(l, 'élodie'))), 2);
});
