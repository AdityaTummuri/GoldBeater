// Type pairings from the faces Goldbeater already carries. wf is the width of an average letter in em, used to size headlines so the
// longest word fits its column. glyph names the nearest set of drawn letters, for the page icon.
import { LOOKS } from '../../looks.mjs';
import { rgb } from '../../color.mjs';

const ALL = Object.values(LOOKS).flatMap((l) => [l.display, l.body]), f = (name) => ALL.find((x) => x.stack.startsWith(`'${name}`));
// A cream page under serif titles is the palette every generator reaches for (check.mjs calls it cream-serif), so a serif never lands on one.
const cream = (h) => { const [r, g, b] = rgb(h); return r >= 230 && r >= g && r - g <= 16 && g >= b && r - b >= 5 && r - b <= 40; }, plain = (x) => !Object.values(x.d.S).some((s) => cream(s.bg));
const T = (id, cls, say, display, weight, body, o, fits, more) => ({ axis: 'type', id, cls, say, fits, ...(/Serif|Bodoni|Gloock/.test(display + body) && { ok: plain }), ...more, set: () => ({ display: f(display), body: f(body), weight, track: '-.02em', lh: 1.04, scale: 1, wf: 0.54, glyph: 'schibsted', css: '', caps: false, ...o }) });

export default [
  T('didone', 'serif-fine', 'fine high-contrast serif', 'Bodoni Moda', 500, 'Figtree', { track: '-.025em', lh: 1.02, wf: 0.5, glyph: 'bodoni' }, { lux: 0.7, tech: -0.3 }),
  T('fatface', 'serif-fat', 'fat-face serif', 'Bodoni Moda', 850, 'Hanken Grotesk', { track: '-.03em', lh: 1, wf: 0.58, glyph: 'bodoni' }, { bold: 0.4, lux: 0.3 }),
  T('gloock', 'serif-warm', 'warm heavy serif', 'Gloock', 400, 'Hanken Grotesk', { track: '-.015em', lh: 1.02, glyph: 'gloock', css: LOOKS.oxblood.css }, { warm: 0.6, tech: -0.3 }),
  T('book', 'serif-book', 'bookish serif', 'Source Serif 4', 560, 'Work Sans', { lh: 1.06, wf: 0.5, glyph: 'gloock' }, { formal: 0.6, tech: -0.2 }),
  T('poster', 'condensed', 'tall condensed capitals', 'Big Shoulders', 850, 'Work Sans', { track: '-.01em', lh: 1.02, scale: 1.45, wf: 0.44, glyph: 'shoulders', caps: true }, { bold: 0.9, formal: -0.2 }, { loud: 1 }),
  T('reed', 'condensed-light', 'slim condensed', 'Big Shoulders', 430, 'Commissioner', { track: '0em', lh: 1.02, scale: 1.4, wf: 0.36, glyph: 'shoulders' }, { tech: 0.2, bold: 0.2 }),
  T('redhat', 'geometric', 'geometric sans', 'Red Hat Display', 700, 'Red Hat Text', { track: '-.035em', lh: 1, wf: 0.56, glyph: 'redhat' }, { tech: 0.4 }),
  T('schibsted', 'grotesk', 'tight grotesk', 'Schibsted Grotesk', 640, 'Hanken Grotesk', { track: '-.045em', lh: 1 }, { tech: 0.5 }),
  T('franklin', 'grotesk-heavy', 'heavy news grotesk', 'Libre Franklin', 850, 'Source Serif 4', { track: '-.035em', lh: 1, wf: 0.6, glyph: 'franklin' }, { bold: 0.4, formal: 0.2 }),
  T('thin', 'grotesk-thin', 'light grotesk', 'Libre Franklin', 250, 'Libre Franklin', { track: '-.03em', wf: 0.5, glyph: 'franklin' }, { lux: 0.3, bold: -0.4 }),
  T('round', 'round', 'round and friendly', 'Paytone One', 400, 'Reddit Sans', { track: '-.022em', lh: 1.04, scale: 0.98, wf: 0.62, glyph: 'orchard' }, { formal: -0.9, warm: 0.4 }),
  T('flare', 'flare', 'light flared sans', 'Ysabeau', 340, 'Commissioner', { track: '-.022em', lh: 1.02, scale: 1.1, wf: 0.46, glyph: 'ysabeau' }, { lux: 0.6, bold: -0.3 }),
  T('flare-heavy', 'flare-heavy', 'heavy flared sans', 'Ysabeau', 780, 'Hanken Grotesk', { lh: 1.02, wf: 0.52, glyph: 'ysabeau' }, { lux: 0.2, warm: 0.2 }),
  T('hair', 'hairline', 'hairline sans', 'Commissioner', 220, 'Commissioner', { track: '-.035em', wf: 0.5 }, { lux: 0.4, tech: 0.3, bold: -0.5 }),
  T('work', 'grotesk-serif', 'heavy grotesk with a serif text', 'Work Sans', 780, 'Source Serif 4', { track: '-.04em', lh: 1, wf: 0.6, glyph: 'franklin' }, { formal: 0.2 }),
  T('figtree', 'friendly', 'soft geometric', 'Figtree', 800, 'Figtree', { track: '-.03em', lh: 1.02, wf: 0.56, glyph: 'redhat' }, { formal: -0.4, tech: 0.2 }),
];
