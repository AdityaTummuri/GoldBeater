// Text of the brand files. DESIGN.md follows the open google-labs-code/design.md format (alpha);
// design.tokens.json follows the W3C Design Tokens shape (2025.10). Runs in Node and in the browser.
import { LOOKS, resolve } from './looks.mjs';
import { hex, rgb } from './color.mjs';
import { literal } from './text.mjs';

const line = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const exact = (s) => JSON.stringify(String(s)).replace(/[\x7f-\x9f\u2028\u2029\ufeff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); // a JSON string is also a YAML one
const q = (s) => exact(line(s));
const fam = (s) => s.split(',')[0].replace(/'/g, '');

export function designMd(b, look) {
  const l = look || resolve(b), size = Math.round(72 * l.scale);
  return `---
version: alpha
name: ${q(b.name)}
description: ${q(b.what)}
look: ${b.look}
${b.design ? `design: ${b.design}\nmoves: "${String(b.moves || '').replace(/[^\w=\/ :.-]/g, '')}"\n` : ''}color: "${hex(b.color) || ''}"
${b.logo ? `logo: ${exact(b.logo)}\n` : ''}${b.lang ? `lang: ${q(b.lang)}\n` : ''}art: ${b.art || 1}
allow: "${(b.allow || []).join(', ').replace(/[^\w, -]/g, '')}"
colors:
  primary: "${l.field}"
  on-primary: "${l.onField}"
  accent: "${l.accent}"
  surface: "${l.bg}"
  on-surface: "${l.ink}"
  on-surface-quiet: "${l.mut}"
  panel: "${l.soft}"
  line: "${l.line}"
typography:
  display:
    fontFamily: ${fam(l.display.stack)}
    fontSize: ${size}px
    fontWeight: ${l.weight}
    lineHeight: ${l.lh}
    letterSpacing: ${l.track.replace(/^(-?)\./, '$10.')}
  body:
    fontFamily: ${fam(l.body.stack)}
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.55
rounded:
  control: ${l.radius}px
spacing:
  gutter: 20px
  section: 128px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: 52px
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.control}"
---

## Overview

${literal(b.name)}${b.what ? ': ' + literal(b.what).replace(/\.$/, '') : ''}. ${b.design ? `This is design number ${b.design}, made for this brand alone: ${l.say}` : `The look is ${b.look}: ${l.say}`}.

Every output for ${literal(b.name)} reads this file. To change them all at once, edit one of these lines at the top and remake:

- \`look\` is one of ${Object.keys(LOOKS).join(', ')}
${b.design ? '- `design` is the number this design was dealt from and `moves` is what came out; change the number and delete `moves` for another design, or delete both lines to use the look named above\n' : ''}- \`color\` is your lead colour as a hex value, or empty to keep the look's own
${b.logo ? '- `logo` is a picture file in this folder, shown in place of the name\n' : ''}- \`art\` is a number; change it for a new piece of artwork
${b.lang ? '- `lang` is the language every output is written in, such as fr or pt-BR\n' : ''}- \`allow\` lists slop-check rules this brand breaks on purpose

## Colors

The page is \`${l.bg}\` with \`${l.ink}\` text. \`${l.field}\` leads and marks the one main action in a view. Use the accent for the single figure or line that matters most.

## Typography

Titles are ${fam(l.display.stack)}. Everything else is ${fam(l.body.stack)}. Two families, no third.

## Shapes

Controls and panels share one corner size, ${l.radius}px.

## Do's and Don'ts

- Do give one thing per screen the most weight.
- Do keep numbers in tabular figures wherever they are compared.
- Don't put small capital labels above headings.
- Don't invent customers, quotes or results.
`;
}

export function tokens(l) {
  const c = (h) => ({ $value: { colorSpace: 'srgb', components: rgb(h).map((v) => +(v / 255).toFixed(4)), hex: h } });
  return {
    color: { $type: 'color', primary: c(l.field), 'on-primary': c(l.onField), accent: c(l.accent), surface: c(l.bg), 'on-surface': c(l.ink), 'on-surface-quiet': c(l.mut), panel: c(l.soft), line: c(l.line) },
    font: { $type: 'fontFamily', display: { $value: fam(l.display.stack) }, body: { $value: fam(l.body.stack) } },
    weight: { $type: 'fontWeight', display: { $value: l.weight }, body: { $value: 400 } },
    radius: { $type: 'dimension', control: { $value: { value: l.radius, unit: 'px' } } },
  };
}

