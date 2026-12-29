---
version: alpha
name: "Goldbeater"
description: "design engine for AI agents"
look: press
color: ""
art: 1
allow: ""
colors:
  primary: "#cf1020"
  on-primary: "#ffffff"
  accent: "#cf1020"
  surface: "#ffffff"
  on-surface: "#0a0a0a"
  on-surface-quiet: "#585858"
  panel: "#efefef"
  line: "#cecece"
typography:
  display:
    fontFamily: Libre Franklin Variable
    fontSize: 72px
    fontWeight: 850
    lineHeight: 0.94
    letterSpacing: -0.05em
  body:
    fontFamily: Source Serif 4 Variable
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.55
rounded:
  control: 0px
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

Goldbeater: design engine for AI agents. The look is press: black, white and printing red, heavy grotesque with a book serif, halftone.

Every output for Goldbeater reads this file. To change them all at once, edit one of these lines at the top and remake:

- `look` is one of porcelain, oxblood, signal, lagoon, alloy, press
- `color` is your lead colour as a hex value, or empty to keep the look's own
- `art` is a number; change it for a new piece of artwork
- `allow` lists slop-check rules this brand breaks on purpose

## Colors

The page is `#ffffff` with `#0a0a0a` text. `#cf1020` leads and marks the one main action in a view. Use the accent for the single figure or line that matters most.

## Typography

Titles are Libre Franklin Variable. Everything else is Source Serif 4 Variable. Two families, no third.

## Shapes

Controls and panels share one corner size, 0px.

## Do's and Don'ts

- Do give one thing per screen the most weight.
- Do keep numbers in tabular figures wherever they are compared.
- Don't put small capital labels above headings.
- Don't invent customers, quotes or results.
