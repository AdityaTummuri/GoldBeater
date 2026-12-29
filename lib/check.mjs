// Slop checker. Plain pattern matching: no model, no network, same answer every time.
// Rules are written for this project. NOTICE lists the open-source work that informed them.
import { hex, contrast } from './color.mjs';

const CODE = ['html', 'css', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'js', 'ts'], PAGE = ['html', 'jsx', 'tsx', 'vue', 'svelte', 'astro'], MD = ['md'], TEXT = [...PAGE, 'md', 'copy'];
const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
const isEmoji = (m) => !/[\u00a9\u00ae\u2122\u2194-\u21aa\u2600-\u2604\u2611\u2660-\u2667\u2713-\u2716\u25aa-\u25fe]/u.test(m) || /\uFE0F/.test(m);

// sev 1: broken or unreadable. 2: marks a page as generated. 3: polish.
export const RULES = [
  // Looks generated
  { id: 'purple-gradient', sev: 2, on: CODE, re: /(?:linear|radial|conic)-gradient\([^;{}]*#(?:6366f1|8b5cf6|7c3aed|a855f7|9333ea|667eea|764ba2|818cf8|a78bfa|4f46e5|c084fc|d946ef)\b[^;{}]*\)|\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-\d{3}\b/gi, say: 'Purple gradient, the most common generated look. Use your brand colour, flat.' },
  { id: 'gradient-text', sev: 2, on: CODE, re: /(?:-webkit-)?background-clip:\s*text|\bbg-clip-text\b/g, say: 'Gradient text. Use one solid colour.' },
  { id: 'default-font', sev: 2, on: CODE, re: /font-family:\s*["']?(?:Inter|Roboto|Poppins|Geist|Plus Jakarta Sans|Space Grotesk|Fraunces|Playfair Display|Instrument Serif)\b|family=(?:Inter|Roboto|Poppins|Plus\+Jakarta\+Sans|Space\+Grotesk|Fraunces|Playfair\+Display|Instrument\+Serif)\b/g, max: 1, say: 'A typeface most generated pages use. Pick one that belongs to the brand.' },
  { id: 'caps-label', sev: 2, on: CODE, re: /text-transform:\s*uppercase[^}]*letter-spacing:\s*(?:0?\.(?:0[5-9]|[1-9])\d*em|[1-9]\d*px)|letter-spacing:\s*(?:0?\.(?:0[5-9]|[1-9])\d*em|[1-9]\d*px)[^}]*text-transform:\s*uppercase|\buppercase\b[^"'`]*\btracking-(?:wide|wider|widest|\[)|\btracking-(?:wide|wider|widest)\b[^"'`]*\buppercase\b/g, say: 'Small spaced-out capitals above headings. Drop the label or write it in sentence case.' },
  { id: 'emoji-icon', sev: 2, on: [...PAGE, 'md'], fn: (t, c) => [...c.blank.matchAll(EMOJI)].filter((m) => isEmoji(m[0])).map((m) => m.index), say: 'Emoji used as decoration. Remove it.', fix: (t) => t.replace(EMOJI, (m) => (isEmoji(m) ? '' : m)).replace(/^(#+) {2,}/gm, '$1 ').replace(/(>) +(?=\S)/g, '$1') },
  { id: 'side-stripe', sev: 2, on: CODE, re: /border-left:\s*(?:[3-9]|1\d)px\s+solid[^}]*border-radius:\s*(?!0)|border-radius:\s*(?!0)[^}]*border-left:\s*(?:[3-9]|1\d)px\s+solid|\bborder-l-(?:4|8)\b[^"'`]*\brounded|\brounded[^"'`]*\bborder-l-(?:4|8)\b/g, say: 'Coloured stripe down a rounded card. Use a full border or a tint.' },
  { id: 'glass', sev: 2, on: CODE, re: /backdrop-filter:\s*blur|\bbackdrop-blur(?:-\w+)?\b/g, min: 2, say: 'Frosted glass on several things. Keep it for one layer that floats over content.' },
  { id: 'glow', sev: 2, on: CODE, re: /box-shadow:[^;}]*\b0 0 [2-9]\dpx[^;}]*(?:#|rgb|hsl|var)/g, say: 'Coloured glow. Use a plain shadow with an offset, or none.' },
  { id: 'cream-serif', sev: 2, on: ['html', 'css'], fn: creamSerif, say: 'Cream page with serif titles: the most common generated palette after purple. Take the ground colour from the subject.' },
  { id: 'near-black-neon', sev: 2, on: ['html', 'css'], fn: (t) => (/(?:background(?:-color)?|--bg|--background):\s*#(?:0[0-9a-f]0[0-9a-f]0[0-9a-f]|11111?1?|0a0a0[a-f])\b/i.test(t) && /#(?:00ff[0-9a-f]{2}|39ff14|c6ff00|ccff00|d4ff00|bfff00|0ff\b|00f0ff|22d3ee)/i.test(t) ? [t.search(/#0/)] : []), say: 'Near-black page with a neon accent. Choose a real dark colour.' },
  { id: 'same-cards', sev: 2, on: PAGE, fn: (t) => { const m = [...t.matchAll(/class(?:Name)?="([^"]*\b(?:card|rounded-(?:lg|xl|2xl|3xl))\b[^"]*)"/g)], n = {}; m.forEach((x) => (n[x[1]] = (n[x[1]] || 0) + 1)); const k = Object.keys(n).find((x) => n[x] >= 3); return k ? [m.find((x) => x[1] === k).index] : []; }, say: 'Three or more identical cards. Let the most important one look more important.' },
  { id: 'nested-cards', sev: 2, on: PAGE, re: /class(?:Name)?="[^"]*\bcard\b[^"]*"[^>]*>(?:(?!<\/(?:div|article|section|figure|li|a|aside|button)>)[\s\S]){0,600}?class(?:Name)?="[^"]*\bcard\b(?!-)[^"]*"/g, say: 'A card inside a card. Flatten it with spacing or a line.' },
  { id: 'accent-word', sev: 2, on: PAGE, re: /<h1[^>]*>(?:(?!<\/h1>)[\s\S])*<(?:(?:em|i)\b[^>]*|span\b[^>]*(?:class|style)[^>]*)>(?:(?!<\/h1>)[\s\S])*<\/h1>/g, say: 'One word of the headline styled differently. Set the headline in one voice.' },
  { id: 'numbered-labels', sev: 2, on: PAGE, re: />\s*0[1-9]\s*(?:[/.·—-]\s*)?</g, min: 3, say: '01, 02, 03 labels. Number things only when the order matters.' },
  { id: 'dot-row', sev: 3, on: TEXT, re: /[^\n<>·]{2,30} · [^\n<>·]{2,30} · [^\n<>·]{2,30}/g, copy: true, say: 'Facts strung together with middle dots. Use a sentence or separate items.' },
  { id: 'pulse-dot', sev: 3, on: CODE, re: /\banimate-(?:pulse|ping|bounce)\b/g, say: 'Pulsing decoration. Animate only what is really live.' },
  { id: 'grid-paper', sev: 3, on: CODE, re: /background-image:\s*linear-gradient\([^;]*1px,\s*transparent 1px\)[^;]*linear-gradient/g, say: 'Grid-paper background. Remove it unless the grid means something.' },
  { id: 'marquee', sev: 3, on: CODE, re: /<marquee|animation:[^;}]*\b(?:marquee|scroll-left|ticker)\b/g, say: 'Endless scrolling strip. It hides half its content; list the items.' },
  { id: 'badge-wall', sev: 2, on: MD, fn: (t) => { const m = [...t.matchAll(/!\[[^\]]*\]\(https:\/\/(?:img\.shields\.io|badge)[^)]*\)/g)]; return m.length > 4 ? [m[0].index] : []; }, say: 'A wall of badges. Keep the two or three people check.' },
  { id: 'rule-spam', sev: 3, on: MD, fn: (t, c) => { const m = [...c.blank.matchAll(/^\s*---\s*$/gm)].filter((x) => x.index > 0); return m.length > 3 ? [m[1].index] : []; }, say: 'A divider between every section. Headings already do that.' },

  // Writing
  { id: 'buzzword', sev: 2, on: TEXT, copy: true, re: /\b(?:seamless(?:ly)?|effortless(?:ly)?|unlock(?:s|ing)? (?:the|your)|unleash|supercharge[sd]?|empower(?:s|ing)?|revolutioni[sz]e[sd]?|game[- ]chang(?:er|ing)|cutting[- ]edge|next[- ]gen(?:eration)?|world[- ]class|best[- ]in[- ]class|state[- ]of[- ]the[- ]art|blazing(?:ly)?[- ]fast|elevate (?:your|the)|streamline[sd]?|delve|harness the power|take .{1,30} to the next level|in today's .{1,30} world|look no further|robust and scalable|holistic|synerg\w+|enterprise[- ]grade|one[- ]stop|leverag(?:e[sd]?|ing))\b/gi, say: 'Empty marketing phrase. Say what it does, with a detail only this product has.' },
  { id: 'not-just', sev: 2, on: TEXT, copy: true, re: /\b(?:not just|isn't just|more than just|isn’t just)\b[^.!?\n]{2,80}|\bNo [a-z]+\. No [a-z ]+\./gi, say: 'The "not just X, but Y" pattern. State the point directly.' },
  { id: 'three-beats', sev: 2, on: TEXT, copy: true, re: /(?:^|[\s>"“])([A-Z][a-z]{2,12})\. ([A-Z][a-z]{2,12})\. ([A-Z][a-z]{2,12})\.(?=\s|$|<|["”])/g, say: 'Three one-word sentences. Write one real one.' },
  { id: 'dash-heavy', sev: 3, on: TEXT, copy: true, fn: (t, c) => { const m = [...c.text.matchAll(/ — |\w—\w/g)]; return m.length > Math.max(3, c.text.length / 700) ? [m[3]?.index ?? 0] : []; }, say: 'Many em dashes. Use commas, colons or full stops.' },
  { id: 'fake-person', sev: 1, on: TEXT, copy: true, re: /\b(?:Sarah Chen|John Doe|Jane Doe|Jane Smith|John Smith|Alex Johnson|Emily Rodriguez|Marcus Johnson|Michael Chen|Sarah Johnson)\b/g, say: 'Stock invented name. Quote a real person or cut the quote.' },
  // sev 0: cannot be judged from the text. Always shown, never scored.
  { id: 'claim', sev: 0, on: TEXT, copy: true, re: /\b\d[\d,.]*\s?(?:k|m)?\+\s+[a-z]+|\btrusted by\b[^.\n]{0,40}|\bloved by\b[^.\n]{0,40}|\b(?:9\d(?:\.\d+)?|100)% (?:uptime|satisfaction|accura\w+|of (?:users|customers|teams|clients))|\b\d+x (?:faster|more|better|cheaper)|\b\d+(?:\.\d+)?\s?(?:hours?|hrs?|minutes?|%) (?:saved|faster|less|fewer|more)|\b(?:4\.\d|5)(?:\.0)?\s?(?:\/\s?5|stars?|out of 5)/gi, say: 'A claim that needs a source. Keep it only if the user gave you this fact.' },
  { id: 'testimonial', sev: 0, on: PAGE, re: /<blockquote\b|class(?:Name)?="[^"]*\b(?:testimonial|review-card|quote-card)[\w-]*/gi, say: 'A customer quote. Keep it only if a real person said it and agreed.' },
  { id: 'filler', sev: 1, on: TEXT, copy: true, re: /\blorem ipsum\b|\b(?:Acme (?:Inc|Corp|Co)|Your Company|Company Name)\b|\[(?:your|insert)[^\]]*\]/gi, say: 'Placeholder left in. Replace it with real content.' },
  { id: 'vague-button', sev: 3, on: PAGE, re: /<(?:button|a)\b[^>]*>\s*(?:Get started|Learn more|Submit|Click here|Read more|Explore)\s*(?:→|&rarr;)?\s*<\/(?:button|a)>/gi, say: 'Vague button. Name what happens, such as "Book a table".' },
  { id: 'arrow-button', sev: 3, on: PAGE, re: /(?:→|&rarr;)\s*(?=<\/(?:button|a)>)/g, say: 'Arrow on the end of a button. The label is enough.', fix: (t) => t.replace(/\s*(?:→|&rarr;)\s*(?=<\/(?:button|a)>)/g, '') },
  { id: 'title-case', sev: 3, on: MD, fn: (t, c) => { const m = [...c.blank.matchAll(/^#{2,4} (.+)$/gm)].filter((x) => { const w = x[1].split(/\s+/).filter((y) => /^[A-Za-z]{4,}/.test(y)); return w.length > 1 && w.every((y) => /^[A-Z][a-z]/.test(y)); }); return m.length > 2 ? [m[0].index] : []; }, say: 'Title Case On Every Heading. Use sentence case.' },

  // Hard to read or use
  { id: 'low-contrast', sev: 1, on: ['html', 'css'], fn: lowContrast, say: 'Text is too close to its background to read (needs 4.5 to 1).' },
  { id: 'tiny-text', sev: 1, on: CODE, re: /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px|\btext-\[(?:[0-9]|1[01])px\]|font-size:\s*0?\.(?:[0-6]\d*)rem/g, say: 'Text under 12px.', fix: (t) => t.replace(/font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/g, 'font-size:13px') },
  { id: 'no-focus', sev: 1, on: CODE, fn: (t) => (/outline:\s*(?:none|0)\b/.test(t) && !/:focus-visible/.test(t) ? [t.search(/outline:\s*(?:none|0)\b/)] : /\boutline-none\b/.test(t) && !/focus(?:-visible)?:(?:ring|outline)/.test(t) ? [t.search(/\boutline-none\b/)] : []), say: 'Focus outline removed with nothing in its place. Keyboard users get lost.' },
  { id: 'fake-button', sev: 1, on: PAGE, re: /<(?:div|span)\b[^>]*\bon[cC]lick=(?![^>]*role=)/g, say: 'A div acting as a button. Use a real button.' },
  { id: 'no-alt', sev: 1, on: PAGE, re: /<img\b(?![^>]*\balt=)[^>]*>/g, say: 'Image with no alt text.' },
  { id: 'empty-image', sev: 1, on: PAGE, re: /<img\b[^>]*\bsrc=(?:""|"#"|"[^"]*(?:placeholder|via\.placeholder|placehold\.co)[^"]*")/g, say: 'Placeholder or missing image.' },
  { id: 'no-viewport', sev: 1, on: ['html'], fn: (t) => (/<html/i.test(t) && !/name=["']viewport/.test(t) ? [0] : []), say: 'No viewport tag, so phones show a tiny desktop page.', fix: (t) => t.replace(/<head>/i, '<head>\n<meta name="viewport" content="width=device-width,initial-scale=1">') },
  { id: 'no-lang', sev: 3, on: ['html'], re: /<html(?![^>]*\blang=)[^>]*>/gi, say: 'Page language not set.' },
  { id: 'heading-skip', sev: 3, on: ['html'], fn: (t) => { let p = 0; for (const m of t.matchAll(/<h([1-6])\b/g)) { if (p && +m[1] > p + 1) return [m.index]; p = +m[1]; } return []; }, say: 'Heading level skipped.' },
  { id: 'many-h1', sev: 3, on: ['html'], fn: (t) => { const m = [...t.matchAll(/<h1\b/g)]; return m.length > 1 ? [m[1].index] : []; }, say: 'More than one h1.' },
  { id: 'motion-guard', sev: 2, on: ['html', 'css'], fn: (t) => (/@keyframes|requestAnimationFrame|gsap\./.test(t) && !/prefers-reduced-motion/.test(t) ? [t.search(/@keyframes|requestAnimationFrame|gsap\./)] : []), say: 'Movement with no reduced-motion option.', fix: (t) => (/<\/style>/.test(t) ? t.replace(/<\/style>/, '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}\n</style>') : /<html/i.test(t) ? t : t + '\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}\n') },
  { id: 'hidden-reveal', sev: 2, on: ['html', 'css'], re: /\.(?:reveal|fade-in|fade-up|animate-on-scroll|aos)[\w-]*\s*\{[^}]*opacity:\s*0/g, say: 'Content hidden until you scroll. If the script fails, the page is blank.' },
  { id: 'transition-all', sev: 3, on: CODE, re: /transition:\s*all\b|\btransition-all\b/g, say: 'Animates every property. Name the ones that change.', fix: (t) => t.replace(/transition:\s*all\b/g, 'transition:color,background-color,border-color,opacity,transform').replace(/color,background-color,border-color,opacity,transform( [^;}]+)/g, (_, r) => ['color', 'background-color', 'border-color', 'opacity', 'transform'].map((p) => p + r).join(',')).replace(/\btransition-all\b/g, 'transition') },
  { id: 'bounce', sev: 3, on: CODE, re: /cubic-bezier\(\s*[\d.]+\s*,\s*(?:-|1\.[2-9]|[2-9])/g, say: 'Bouncy easing. Use ease-out.' },
  { id: 'ease-in', sev: 3, on: CODE, re: /(?:transition|animation):[^;}]*\bease-in\b(?!-out)/g, say: 'Starts slowly, so it feels late. Use ease-out.', fix: (t) => t.replace(/((?:transition|animation):[^;}]*)\bease-in\b(?!-out)/g, '$1ease-out') },
  { id: 'full-height', sev: 3, on: CODE, re: /(?:^|[;{\s])(?:min-)?height:\s*100vh|\b(?:min-)?h-screen\b/g, say: '100vh hides content behind phone toolbars. Use 100svh.', fix: (t) => t.replace(/((?:min-)?height:\s*)100vh/g, '$1100svh').replace(/\b(min-)?h-screen\b/g, '$1h-svh') },
  { id: 'full-width', sev: 3, on: CODE, re: /(?:^|[;{\s])width:\s*100vw/g, say: '100vw causes sideways scrolling. Use 100%.', fix: (t) => t.replace(/([;{\s])width:\s*100vw/g, '$1width:100%') },
  { id: 'many-radii', sev: 3, on: ['html', 'css'], fn: (t) => { const s = new Set([...t.matchAll(/border-radius:\s*(\d+)px\s*[;}]/g)].map((m) => +m[1]).filter((x) => x > 0 && x < 50)); return s.size > 4 ? [t.search(/border-radius/)] : []; }, say: 'Five or more corner sizes. Pick one or two.' },
  { id: 'many-fonts', sev: 3, on: ['html', 'css'], fn: (t) => { const s = new Set([...t.matchAll(/font-family:\s*["']?([A-Z][\w ]+)/g)].map((m) => m[1].trim())); return s.size > 3 ? [t.search(/font-family/)] : []; }, say: 'Four or more typefaces. Two is plenty.' },
  { id: 'paste-block', sev: 1, on: PAGE, re: /onpaste=[^>]*(?:preventDefault|return false)/gi, say: 'Blocks pasting into a field.' },
];

function creamSerif(t) {
  if (!/font-family:[^;}]*(?:serif|Georgia)|--[\w-]*(?:serif|display|head)[\w-]*:[^;}]*(?:serif|Georgia)/i.test(t.replace(/sans-serif/g, ''))) return [];
  for (const m of t.matchAll(/(?:background(?:-color)?|--[\w-]*(?:bg|paper|cream|sand|ground|surface|base|canvas|shell|page)[\w-]*):\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)) { const h = hex(m[1]), [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); if (r >= 236 && r >= g && r - g <= 13 && g >= b && r - b >= 7 && r - b <= 34) return [m.index]; }
  return [];
}

function lowContrast(t) {
  const vars = {}; for (const m of t.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)) vars[m[1]] ??= m[2];
  const val = (s) => { s = (s || '').trim(); const v = s.match(/^var\((--[\w-]+)/); return hex(v ? vars[v[1]] : { white: '#ffffff', black: '#000000' }[s] || s); }, out = [];
  const css = t.replace(/<script[\s\S]*?<\/script>/g, (m) => ' '.repeat(m.length));
  for (const m of css.matchAll(/\{([^{}]*)\}/g)) { const f = m[1].match(/(?:^|[;\s])color:\s*([^;!]+)/), b = m[1].match(/background(?:-color)?:\s*([^;!]+)/), x = f && val(f[1]), y = b && val(b[1]); if (x && y && contrast(x, y) < (/font-size:\s*(?:2[4-9]|[3-9]\d|\d{3})px/.test(m[1]) ? 3 : 4.5)) out.push(m.index); }
  return out;
}

const pad = (t, re) => t.replace(re, (m) => m.replace(/[^\n]/g, ' '));
export function visible(t, ext) {
  if (ext === 'copy') return t;
  if (ext === 'md') return pad(pad(t, /```[\s\S]*?```/g), /`[^`\n]*`|<[^>]+>|\]\([^)]*\)/g);
  let s = ext === 'html' ? pad(t, /<(script|style|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g) : t;
  if (ext !== 'html' && !PAGE.includes(ext)) return '';
  if (ext !== 'html') return t.replace(/>([^<>{}]*)</g, (m) => m).split('').map((c, i, a) => c).join('').replace(/[\s\S]*/, (x) => { let o = x.replace(/[^\n]/g, ' ').split(''); for (const m of x.matchAll(/>([^<>{}=;]+)</g)) for (let i = 0; i < m[1].length; i++) o[m.index + 1 + i] = m[1][i]; return o.join(''); });
  return pad(s, /<[^>]+>/g);
}

export function check(text, ext, { allow = [], fix = false } = {}) {
  let t = text; const fixed = [];
  const run = () => {
    const c = { text: visible(t, ext), blank: ext === 'md' ? pad(t, /```[\s\S]*?```/g) : ext === 'html' ? pad(t, /<(script|style)\b[\s\S]*?<\/\1>/g) : t }, out = [];
    for (const r of RULES) {
      if (!r.on.includes(ext) || allow.includes(r.id)) continue;
      const src = r.copy ? c.text : t; let hits = r.fn ? r.fn(t, c) : [...src.matchAll(r.re)].map((m) => m.index);
      if (hits.length < (r.min || 1)) continue; if (r.max) hits = hits.slice(0, r.max);
      out.push({ id: r.id, sev: r.sev, say: r.say, n: hits.length, lines: [...new Set(hits.map((i) => t.slice(0, i).split('\n').length))].slice(0, 3), fixable: !!r.fix, near: src.slice(Math.max(0, hits[0]), hits[0] + 48).replace(/\s+/g, ' ').trim() });
    }
    return out.sort((a, b) => (a.sev || 1.5) - (b.sev || 1.5) || b.n - a.n);
  };
  let found = run(); const before = score(found);
  if (fix) { for (const f of found.filter((x) => x.fixable)) { const n = RULES.find((r) => r.id === f.id).fix(t); if (n !== t) { t = n; fixed.push(f.id); } } if (fixed.length) found = run(); }
  return { score: score(found), before, found, fixed, text: t };
}
// Falls quickly at first, then flattens, so every fix still moves the number.
const score = (f) => Math.round(100 * Math.exp(-f.reduce((s, x) => s + { 0: 0, 1: 14, 2: 9, 3: 3 }[x.sev] * (1 + Math.min(2, Math.log2(x.n)) * 0.35), 0) / 80));
