---
version: alpha
name: "Harrow & Quince"
description: "A wine bar with a small kitchen in a former pharmacy at 41 Tallow Street"
look: oxblood
design: 93815
moves: "loud=nav ground=sand scheme=inked type=reed shape=hairline texture=columns art=flow motion=rise flow=proof nav=mast hero=index head=side seam=ruled close=band foot=index facts=giant/soft features=stack/plain list=rail/soft faq=rows/plain visit=v-card/plain"
color: ""
lang: "en"
art: 1
allow: ""
colors:
  primary: "#281910"
  on-primary: "#ffffff"
  accent: "#3e54cb"
  surface: "#f5e9dc"
  on-surface: "#281910"
  on-surface-quiet: "#66574d"
  panel: "#e7dace"
  line: "#ccbfb3"
typography:
  display:
    fontFamily: Big Shoulders Variable
    fontSize: 101px
    fontWeight: 430
    lineHeight: 1.02
    letterSpacing: 0em
  body:
    fontFamily: Commissioner Variable
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.55
rounded:
  control: 2px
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

Harrow & Quince: A wine bar with a small kitchen in a former pharmacy at 41 Tallow Street. This is design number 93815, made for this brand alone: warm sand, slim condensed, flowing lines.

Every output for Harrow & Quince reads this file. To change them all at once, edit one of these lines at the top and remake:

- `look` is one of porcelain, oxblood, signal, lagoon, alloy, press, orchard, velvet
- `design` is the number this design was dealt from and `moves` is what came out; change the number and delete `moves` for another design, or delete both lines to use the look named above
- `color` is your lead colour as a hex value, or empty to keep the look's own
- `art` is a number; change it for a new piece of artwork
- `lang` is the language every output is written in, such as fr or pt-BR
- `allow` lists slop-check rules this brand breaks on purpose

## Colors

The page is `#f5e9dc` with `#281910` text. `#281910` leads and marks the one main action in a view. Use the accent for the single figure or line that matters most.

## Typography

Titles are Big Shoulders Variable. Everything else is Commissioner Variable. Two families, no third.

## Shapes

Controls and panels share one corner size, 2px.

## Do's and Don'ts

- Do give one thing per screen the most weight.
- Do keep numbers in tabular figures wherever they are compared.
- Don't put small capital labels above headings.
- Don't invent customers, quotes or results.
