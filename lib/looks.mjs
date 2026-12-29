// Eight complete looks. Each fixes colour, type, shape, artwork and page structure,
// so two brands on different looks do not share a skeleton.
//
// Page structure is data. board names the page plan of a dashboard (see dashboard.mjs). nav, hero, features, list, faq and end each name a variant in site.mjs;
// pace scales the space between sections and title is the size of a section heading in px.
// at composes the artwork, "x y scale grain" (see art.mjs): hero and end on wide
// screens, tall and endTall on phones.
import { mix, ensure, on, hex, rgb, contrast, lum } from './color.mjs';

const F = (pkg, v, family, fallback) => ({ css: `https://cdn.jsdelivr.net/npm/${pkg}@${v}/index.css`, stack: `'${family}',${fallback}` });
const SANS = 'system-ui,sans-serif', SERIF = 'Georgia,serif';
// Gloock's dollar sign reads as an S at price size, so currency signs come from the body face. A family of its own, set on --display only,
// leaves the look's stack as it was for every code path that reads it.
const SIGNS = "@font-face{font-family:'gb-signs';font-weight:700;font-display:swap;src:url(https://cdn.jsdelivr.net/npm/@fontsource-variable/hanken-grotesk@6.0.1/files/hanken-grotesk-latin-wght-normal.woff2) format('woff2');unicode-range:U+24,U+A2-A5,U+20AC}:root{--display:'gb-signs','Gloock',Georgia,serif}";

export const LOOKS = {
  porcelain: {
    say: 'white and cobalt, fine high-contrast serif, folded silk',
    fits: 'fashion beauty clinic dental skincare hotel wedding jewellery jewelry spa interior architecture perfume ceramics tea beauty salon hair barber nails cosmetics dentist doctor medical therapy massage yoga pilates bridal bride tableware pottery ceramic kiln clay studio tailor linen stationery optician physiotherapy flowers florist candle soap perfumery textile',
    bg: '#ffffff', ink: '#0f1a44', soft: '#eaf0ff', field: '#1c3fc4', accent: '#d8342a',
    hero: 'dish', hero2: 'moon', heroBg: '#ffffff', radius: 2,
    nav: 'centre', board: 'front', features: 'stair', list: 'catalog', faq: 'letter', visit: 'centre', end: 'dish', foot: 'centre', pace: 1.3, title: 88, at: { end: '0 0 1.4' },
    display: F('@fontsource-variable/bodoni-moda', '6.0.0', 'Bodoni Moda Variable', SERIF), weight: 500, track: '-.025em', lh: 1.02, scale: 1,
    body: F('@fontsource-variable/figtree', '6.0.0', 'Figtree Variable', SANS), glyph: 'bodoni',
    art: 'silk', artC: ['#0f2a9c', '#3f66e6', '#ffffff', '#c9d8ff'],
  },
  oxblood: {
    say: 'deep wine and rose, warm heavy serif, dark silk',
    fits: 'restaurant wine bar bistro theatre theater music album cocktail chocolate steakhouse opera cinema film tattoo leather bakery cafe coffee dinner ramen sushi pizza pub brewery beer whisky cellar supper kitchen chef catering tapas grill butcher deli nightclub concert band orchestra choir poetry comedy ballet dance vinyl record guitar piano spices',
    bg: '#2a060d', ink: '#fbe3e2', soft: '#3d0d18', field: '#f6a5b1', accent: '#ffcf9a', dark: true,
    hero: 'curtain', hero2: 'valance', heroBg: '#22040a', radius: 0,
    nav: 'bar', board: 'wall', features: 'prose', list: 'menu', faq: 'trio', visit: 'marquee', end: 'veil', foot: 'columns', pace: 1.15, title: 76, at: { hero: '0 0 .68', end: '0 0 .8' },
    display: F('@fontsource/gloock', '6.0.0', 'Gloock', SERIF), weight: 400, track: '-.015em', lh: 1.02, scale: 1,
    body: F('@fontsource-variable/hanken-grotesk', '6.0.1', 'Hanken Grotesk Variable', SANS), glyph: 'gloock', css: SIGNS,
    art: 'silk', artC: ['#25030a', '#8e1530', '#ff9fae', '#ffd9c2'],
  },
  signal: {
    say: 'full yellow page, huge condensed poster type, ribbed glass',
    fits: 'event festival sport sports gym cycling bike skate logistics delivery tools construction workshop repair garage racing conference meetup hardware rental moving bikes bicycle cycle rental hire run running marathon race climbing football basketball boxing martial car cars auto mechanic garage motorcycle scooter taxi courier truck freight printing print signage builder plumber electrician roofing hackathon expo fair carnival street parade tournament league club training fitness',
    bg: '#ffd400', ink: '#17130a', soft: '#ffe45c', field: '#17130a', accent: '#d92a14',
    hero: 'poster', hero2: 'handbill', heroBg: '#ffd400', radius: 0, quiet: 0,
    nav: 'bar', board: 'wide', features: 'ledger', list: 'stubs', faq: 'loud', visit: 'marquee', end: 'strip', foot: 'giant', pace: 0.95, title: 112, at: { hero: '0 0 1.2 .6', tall: '0 0 1.1 .8', end: '.5 .12 .9 1.4' },
    work: { bg: '#fffdf2', soft: '#fff3b0' },
    display: F('@fontsource-variable/big-shoulders', '6.0.2', 'Big Shoulders Variable', "Impact,'Arial Narrow',sans-serif"), weight: 850, track: '-.01em', lh: 1.03, scale: 1.48,
    body: F('@fontsource-variable/work-sans', '6.0.1', 'Work Sans Variable', SANS), glyph: 'shoulders',
    art: 'reeded', artC: ['#d92a14', '#ff8a00', '#ffe98a', '#17130a'],
  },
  lagoon: {
    say: 'deep teal and coral, rounded modern sans, living map contours',
    fits: 'travel outdoor outdoors climate ocean map maps hiking sailing surf garden plant energy water health wellness nonprofit charity nature weather pet pets trip trips tour tours guide guided boat boats ferry fishing diving swim swimming island harbor harbour coast beach river lake forest woods walk walks trail park wildlife birds camping campsite tent ski mountain volunteer community environment recycling solar wind veterinary vet dog dogs cat cats compost botanical',
    bg: '#053f43', ink: '#eafff8', soft: '#0a5358', field: '#ff8f6b', accent: '#ffd98a', dark: true,
    hero: 'inset', hero2: 'tower', heroBg: '#04363a', radius: 18,
    nav: 'bar', board: 'front', features: 'trail', list: 'sheet', faq: 'tiles', visit: 'tiles', end: 'inset', foot: 'panel', pace: 1, title: 68, at: { hero: '0 0 1', end: '0 0 1.7' },
    display: F('@fontsource-variable/red-hat-display', '6.0.0', 'Red Hat Display Variable', SANS), weight: 700, track: '-.035em', lh: 1, scale: 1,
    body: F('@fontsource-variable/red-hat-text', '6.0.0', 'Red Hat Text Variable', SANS), glyph: 'redhat',
    art: 'contour', artC: ['#032f33', '#0f7f7c', '#a9ecd4', '#ff8f6b'],
  },
  alloy: {
    say: 'brushed aluminium and ultramarine, precise grotesque, liquid metal',
    fits: 'software saas app api data ai developer platform finance fintech bank security analytics robotics hardware device electronics engineering startup cloud automation crm invoice tool tools app apps web cloud code coding devops server network iot sensor chip battery camera drone lab science payroll accounting accounts booking scheduling schedule calendar inventory erp hr payments wallet crypto insurance consulting manufacturing factory cad machine machining aerospace pdf accessibility testing monitoring dashboard',
    bg: '#dfe2e4', ink: '#0b0c10', soft: '#eef0f1', field: '#1430ee', accent: '#1430ee',
    hero: 'stage', hero2: 'bench', heroBg: '#c9ced2', heroInk: '#0b0c10', radius: 6,
    nav: 'bar', board: 'wide', features: 'lead', list: 'split', faq: 'fold', visit: 'row', end: 'side', foot: 'line', pace: 1, title: 64, at: { hero: '.52 -.06 .82 -.8', second: '.2 -.2 .84 -.8', tall: '.1 .02 .84 1.7', end: '.66 0 1 -.8', endTall: '.2 .1 1 1.7' },
    display: F('@fontsource-variable/schibsted-grotesk', '6.0.1', 'Schibsted Grotesk Variable', SANS), weight: 640, track: '-.045em', lh: 0.98, scale: 1,
    body: F('@fontsource-variable/hanken-grotesk', '6.0.1', 'Hanken Grotesk Variable', SANS), glyph: 'schibsted',
    art: 'liquid', artC: ['#c9ced2', '#59616b', '#ffffff', '#1430ee'],
  },
  press: {
    say: 'black, white and printing red, heavy grotesque with a book serif, halftone',
    fits: 'news magazine publishing podcast blog library open-source opensource cli package education school course research documentation docs law politics writing newsletter portfolio agency studio lawyer attorney legal journal journalism reporter zine essay essays book books bookshop reading writer author language languages history archive university college academy teacher tutor tutoring lessons workshop notes markdown framework typescript python rust compiler parser standard policy campaign council charity-report film-festival designer illustrator typography',
    bg: '#ffffff', ink: '#0a0a0a', soft: '#efefef', field: '#cf1020', accent: '#cf1020',
    hero: 'front', hero2: 'splash', heroBg: '#ffffff', radius: 0,
    nav: 'mast', board: 'front', features: 'columns', list: 'index', faq: 'print', visit: 'ruled', end: 'type', foot: 'mast', pace: 0.8, title: 46, at: { hero: '0 0 1.1 1.7' },
    display: F('@fontsource-variable/libre-franklin', '6.0.1', 'Libre Franklin Variable', "'Arial Black',sans-serif"), weight: 850, track: '-.035em', lh: 0.94, scale: 1,
    body: F('@fontsource-variable/source-serif-4', '6.0.2', 'Source Serif 4 Variable', SERIF), glyph: 'franklin',
    art: 'halftone', artC: ['#cf1020', '#0a0a0a', '#ffffff', '#ff5b4d'],
  },
  // The last two come after the others on purpose: when a description fits two looks equally, the earlier one wins.
  orchard: {
    say: 'strawberry pink and leaf green, big soft lettering, overprinted fruit',
    fits: 'fruit orchard apple apples pear cherry berry berries strawberry citrus lemon veg food foods vegetable vegetables greengrocer grocer grocery market markets stall farm farmer farming farmshop dairy milk cheese creamery eggs jam jams preserves marmalade pickle pickles chutney honey bees beekeeper juice juices cider smoothie icecream gelato sorbet sweets lolly snack snacks produce organic allotment seeds nursery kids kid child children childcare toddler baby babies play playground playgroup playschool preschool toy toys puzzle craft crafts handmade knitting crochet yarn wool quilting sewing embroidery picnic popup',
    bg: '#ffc9d3', ink: '#10351e', soft: '#ffdfe5', field: '#0e5c33', accent: '#a81d13',
    hero: 'awning', hero2: 'counter', heroBg: '#ffc9d3', radius: 26, quiet: 0.22,
    nav: 'bar', board: 'wall', features: 'patchwork', list: 'stickers', faq: 'slab', visit: 'tiles', end: 'stall', foot: 'giant', pace: 1, title: 72, at: { hero: '0 0 1', end: '0 0 1.05' },
    work: { bg: '#fffafb', soft: '#ffe6ea' },
    display: F('@fontsource/paytone-one', '6.0.1', 'Paytone One', "'Arial Rounded MT Bold',system-ui,sans-serif"), weight: 400, track: '-.022em', lh: 1.02, scale: 0.98,
    body: F('@fontsource-variable/reddit-sans', '6.0.1', 'Reddit Sans Variable', SANS), glyph: 'orchard',
    art: 'overprint', artC: ['#ffc9d3', '#e8372a', '#14794a', '#ffb014'],
  },
  velvet: {
    say: 'bottle green and brass, light humanist letters, brushed velvet',
    fits: 'gallery galleries museum museums exhibition exhibitions curator curated art artist artists artwork painting paintings painter sculpture sculptor collection collector antique antiques auction watch watches watchmaker watchmaking clock clocks horology property properties estate realtor realty apartment apartments penthouse residence residences villa lettings photography photographer photographers photo photos portrait portraits darkroom framing framer heritage portfolio upholstery velvet furniture joinery cabinetmaker',
    bg: '#0f3f22', ink: '#f4f3dc', soft: '#17522e', field: '#e6c968', accent: '#f2c3a7', pale: '#ecd88f', dark: true,
    hero: 'plate', hero2: 'ledge', heroBg: '#0c351c', radius: 0, quiet: 0.26,
    nav: 'bar', board: 'wide', features: 'salon', list: 'frames', faq: 'guide', visit: 'row', end: 'low', foot: 'columns', pace: 1.2, title: 86, at: { hero: '0 0 1', end: '0 0 1.2' },
    display: F('@fontsource-variable/ysabeau', '6.0.1', 'Ysabeau Variable', "Optima,Candara,'Gill Sans',sans-serif"), weight: 340, track: '-.022em', lh: 1, scale: 1.12,
    body: F('@fontsource-variable/commissioner', '6.0.1', 'Commissioner Variable', SANS), glyph: 'ysabeau',
    art: 'nap', artC: ['#08250f', '#23803d', '#f1f3b4', '#e3c267'],
  },
};

export const pickLook = (text = '') => matchLook(text).look;
// score 0 means nothing matched, and the caller should let the model choose.
export const matchLook = (text = '') => {
  const words = String(text).toLowerCase().match(/[a-z-]{2,}/g) || [];
  let best = 'alloy', top = 0;
  for (const [id, l] of Object.entries(LOOKS)) {
    const set = new Set(l.fits.split(' '));
    const n = words.filter((w) => set.has(w) || (w.endsWith('s') && set.has(w.slice(0, -1)))).length;
    if (n > top) { top = n; best = id; }
  }
  return { look: best, score: top };
};

// Resolve a brand to final values. A brand colour replaces the lead colour and is
// corrected wherever it would not be readable.
export function resolve(brand) {
  const base = LOOKS[brand.look] || LOOKS.alloy;
  const l = { ...base, id: LOOKS[brand.look] ? brand.look : 'alloy', artC: [...base.artC] };
  const c = hex(brand.color);
  if (c && c !== base.field) {
    l.field = contrast(c, l.bg) >= 3 ? c : ensure(c, l.bg, 3);
    l.accent = l.field;
    if (l.id === 'alloy') l.artC[3] = c;
    else l.artC = [mix(c, '#000000', l.dark ? 0.78 : 0.45), mix(c, '#000000', 0.12), mix(c, '#ffffff', 0.8), mix(c, '#ffffff', 0.45)];
    if (l.dark) { l.bg = mix(c, '#080808', 0.82); l.heroBg = mix(c, '#050505', 0.86); l.soft = mix(c, '#080808', 0.72); l.ink = mix(c, '#ffffff', 0.92); l.field = ensure(mix(c, '#ffffff', 0.25), l.bg, 4.5); l.accent = l.field; l.pale = mix(l.ink, l.field, 0.3); }
    if (l.id === 'signal') { l.bg = l.heroBg = c; l.ink = on(c, '#14110a'); l.field = l.ink; l.soft = mix(c, on(c) === '#ffffff' ? '#000000' : '#ffffff', 0.3); l.accent = l.ink; l.work = { bg: '#ffffff', soft: mix(c, '#ffffff', 0.8) }; }
    if (l.id === 'press') { // dots show up on the colour but never share the text colour
      const dots = on(c) === '#ffffff' ? ['#0a0a0a', mix(c, '#ffffff', 0.28)] : [mix(c, '#ffffff', 0.62), mix(c, '#000000', 0.24)];
      l.artC = [c, dots.find((x) => contrast(x, c) >= 1.25) || dots[1], '#ffffff', mix(c, '#ffffff', 0.4)];
    }
    if (l.id === 'orchard') {
      // The brand colour becomes one of three inks. Leaf and marigold stay unless the brand is one of them, and a colour near white cannot be an ink.
      const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])), [, red, leaf, gold] = base.artC, ink = [far(c, '#ffffff') < 60 ? red : c, leaf, gold], twin = far(ink[0], leaf) < 110 ? 1 : far(ink[0], gold) < 120 ? 2 : 0;
      if (twin) ink[twin] = red;
      l.bg = l.heroBg = mix(c, '#ffffff', lum(c) < 0.05 ? 0.9 : 0.8); l.artC = [l.bg, ...ink]; l.soft = mix(l.bg, '#ffffff', 0.5); l.ink = ensure(mix(c, '#0b140e', 0.82), l.bg, 11);
      l.field = contrast(c, l.bg) >= 3 && lum(c) < 0.4 ? c : l.ink; l.accent = ensure(ink[0], l.bg, 4.5); l.work = { bg: mix(l.bg, '#ffffff', 0.86), soft: mix(l.bg, '#ffffff', 0.45) };
    }
    if (l.id === 'velvet') {
      // Darken only as far as the text needs, so the page stays a colour and does not turn near-black.
      const night = lum(c) < 0.03, pile = night ? mix(c, '#ffffff', 0.3) : c; let t = 0.3; while (t < 0.9 && contrast('#ffffff', mix(c, '#000000', t)) < 11) t += 0.03;
      l.bg = night ? mix(c, '#ffffff', 0.12) : mix(c, '#000000', t); l.heroBg = mix(l.bg, '#000000', 0.16); l.soft = mix(l.bg, '#ffffff', 0.09); l.field = l.accent = ensure(mix(c, '#ffffff', 0.35), l.bg, 5); l.pale = mix(l.ink, l.field, 0.45);
      l.artC = [mix(pile, '#000000', 0.78), mix(pile, '#000000', 0.12), mix(pile, '#ffffff', 0.8), mix(pile, '#ffffff', 0.45)];
    }
    if (l.id === 'porcelain') { l.ink = ensure(mix(c, '#0c0e16', 0.8), l.bg, 13); l.soft = mix(c, '#f1f3f6', 0.9); }
  }
  l.heroInk = l.heroInk || on(l.heroBg, l.ink, l.dark ? l.ink : '#ffffff');
  l.onField = on(l.field, l.dark ? l.bg : '#0c0c0c');
  l.mut = ensure(mix(l.ink, l.bg, l.quiet ?? 0.32), l.bg, 4.6);
  // A large filled area may keep a brand colour that is too pale for buttons and text, such as yellow on white.
  const light = c && !l.dark && l.id !== 'signal'; l.faint = light && contrast(c, l.bg) < 2.2;
  l.block = light && Math.max(...rgb(c)) - Math.min(...rgb(c)) > 60 ? c : l.faint ? l.ink : l.field;
  l.onBlock = l.block === l.field ? l.onField : on(l.block, l.ink, l.bg);
  l.line = mix(l.ink, l.bg, l.dark ? 0.76 : 0.8);
  l.link = ensure(l.field, l.bg, 4.5);
  return l;
}

// The same look on another ground, for an inverted section. The lead colour stays if it shows up
// there; otherwise the text colour leads, so a pale look never puts a pale panel on a pale ground.
export function turn(l, bg = l.pale || l.ink, ink = l.bg) {
  const field = contrast(l.field, bg) >= 2 ? l.field : ink, block = contrast(l.block, bg) >= 2 ? l.block : field, up = on(ink, bg, bg);
  return { bg, ink, mut: ensure(mix(ink, bg, l.quiet ?? 0.26), bg, 4.6), soft: mix(bg, ink, 0.1), line: mix(ink, bg, 0.76), field, on: field === ink ? up : l.onField, block, 'on-block': block === ink ? up : block === l.block ? l.onBlock : l.onField, link: ensure(l.field, bg, 4.5) };
}

// Surface for dense, working screens.
export function workLook(l) {
  if (!l.work) return l;
  const w = { ...l, ...l.work };
  w.ink = ensure(l.ink === '#ffffff' ? '#14110a' : l.ink, w.bg, 7);
  w.field = contrast(l.field, w.bg) >= 3 ? l.field : w.ink;
  w.onField = on(w.field); w.mut = ensure(mix(w.ink, w.bg, 0.35), w.bg, 4.6); w.line = mix(w.ink, w.bg, 0.84); w.link = ensure(w.field, w.bg, 4.5);
  return w;
}
