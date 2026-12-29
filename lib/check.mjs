// Slop checker. Reads the file once into tags, text, strings and CSS declarations, then asks each rule about those parts.
// No model, no network, same answer every time. Every pass is a single walk, so time grows with file size and nothing else.
// Rules are written for this project. NOTICE lists the open-source work that informed them.
import { hex, contrast } from './color.mjs';
import { foreign, isEnglish } from './words.mjs';

const CODE = ['html', 'css', 'jsx', 'tsx', 'vue', 'svelte', 'astro', 'js', 'ts'], PAGE = ['html', 'jsx', 'tsx', 'vue', 'svelte', 'astro'], MD = ['md'], TEXT = [...PAGE, 'md', 'copy'], SHEET = ['html', 'css'];
const ALIAS = { htm: 'html', scss: 'css', less: 'css', mdx: 'md', markdown: 'md', mjs: 'js', cjs: 'js', mts: 'ts', cts: 'ts' };
const set = (s) => new Set(s.split(' '));

// Emoji. Only what shows as a coloured picture: arrows, ticks and other plain symbols are typography.
const E1 = '\\p{Extended_Pictographic}(?:\\uFE0F|\\u200D\\p{Extended_Pictographic}|[\\u{1F3FB}-\\u{1F3FF}\\u{E0020}-\\u{E007F}])*', EMOJI = new RegExp(E1, 'gu'), GAP = '(?:[ \\t\\u00a0]|&nbsp;)*';
const isEmoji = (m) => /\p{Emoji_Presentation}|\uFE0F/u.test(m) && !/[\u00a9\u00ae\u2122]/.test(m);
// These say something (yes, no, warning, up, love), so they are reported but never removed.
const MEANS = /[\u2705\u274c\u274e\u2714\u2716\u2611\u26a0\u2b55\u26d4\u2753-\u2757\u2139\u2764\u{1F534}\u{1F535}\u{1F7E0}-\u{1F7EB}\u{1F6AB}\u{1F6A7}\u{1F512}\u{1F513}\u{1F446}-\u{1F44E}\u{2B05}-\u{2B07}\u27a1\u261d]/u;
const LEAD = new RegExp(`^(\\s*)((?:${E1}${GAP})+)(?=\\S)`, 'u'), TAIL = new RegExp(`([.!?\\u2026][ \\t]+)((?:${E1}[ \\t]*)+)(\\s*)$`, 'u');
const plain = (run) => [...run.matchAll(EMOJI)].every((m) => isEmoji(m[0]) && !MEANS.test(m[0]));

const ARROW = ['\u2192', '\u2794', '\u279c', '\u27f6', '&rarr;', '&#8594;', '&#x2192;'], arrowEnd = (s) => ARROW.find((a) => s.endsWith(a)) || '';
const FONTS = 'Inter|Roboto|Poppins|Geist|Plus Jakarta Sans|Space Grotesk|Fraunces|Playfair Display|Instrument Serif', FONT = new RegExp(`(?:^|\\s)["']?(?:${FONTS})["']?$`), FONT_URL = new RegExp(`family=(?:${FONTS.replace(/ /g, '\\+')})\\b`, 'g'), FONT_NEXT = new RegExp(`import\\s*\\{[^}]{0,200}\\b(?:${FONTS.replace(/ /g, '_')})\\b[^}]{0,200}\\}\\s*from\\s*["']next/font`, 'g');
const PURPLE = /#(?:6366f1|8b5cf6|7c3aed|a855f7|9333ea|667eea|764ba2|818cf8|a78bfa|4f46e5|c084fc|d946ef)\b/i, NEON = /#(?:00ff[0-9a-f]{2}|39ff14|c6ff00|ccff00|d4ff00|bfff00|0ff|00f0ff|22d3ee)\b/i;
const LEAVES = /(?:^|[^a-z])(?:out|exit|leav(?:e|ing)|clos(?:e|ed|ing)|hid(?:e|den|ing)|dismiss\w*|fall\w*|drop\w*|collaps\w*|remov\w*)(?![a-z])|[a-z](?:Out|Exit|Leave|Close|Hide)\b/;
const STILL = '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}\n';

const each = (t, re) => [...t.matchAll(re)].map((m) => m.index);
const decls = (c, ...p) => p.flatMap((x) => c.by.get(x) || []);
const last = (b, ...p) => { b.m ||= new Map(b.d.map((d) => [d.p, d])); let r; for (const x of p) { const d = b.m.get(x); if (d && (!r || d.s > r.s)) r = d; } return r; };
const once = (ds) => { const s = new Set(); return ds.filter((d) => !s.has(d.b) && s.add(d.b)); }, at = (ds) => ds.map((d) => d.s);
const cls = (c, f) => c.cls.filter((x) => (typeof f === 'function' ? f(x.v) : f.test(x.v))).map((x) => x.s);
const open = (c, ...n) => c.tags.filter((g) => !g.close && n.includes(g.n)), attr = (c, g, ...n) => { for (const x of n) if (g.a[x]) return c.t.slice(g.a[x][0], g.a[x][1]); return null; };
const len = (v, root = 16) => { const m = /^(-?\d*\.?\d+)(px|r?em)?(?![\w%])/.exec(v || ''); return m ? +m[1] * (m[2] === 'px' ? 1 : m[2] ? root : 1) : null; };
const small = (c, v) => { const x = len(v, c.root); return /^\d*\.?\d+(?:px|rem)/.test(v) && x > 2 && x < 12; };
const tiny = (c) => decls(c, 'font-size').filter((d) => small(c, d.v) && !d.b.print && !/^(?:html|:root)$/.test(d.b.sel));
const tall = (c) => (c.blocks.some((b) => b.sel.startsWith('@supports') && /[sdl]vh/.test(b.sel)) ? [] : decls(c, 'height', 'min-height').filter((d) => /^100vh(?:\s*!important)?$/.test(d.v) && !d.b.print && last(d.b, d.p) === d));
const slow = (c) => decls(c, 'transition', 'animation').filter((d) => /(?:^|[\s,])ease-in(?=$|[\s,!])/.test(d.v) && !LEAVES.test(d.b.sel) && !LEAVES.test(d.v.replace(/ease(?:-in)?-out/g, '')));
const safe = (d) => d.b.sh.safe && d.b.sh.ok;
const NAV = /^(?:next|older|newer|forward|continue to)\b/i, arrows = (c) => c.acts.filter((a) => arrowEnd(a.tail) && /[\p{L}\p{N}]/u.test(a.text.replace(/&#?\w+;/g, '')) && !NAV.test(a.text.trim()));

// sev 1: broken or unreadable. 2: marks a page as generated. 3: polish.
// find(c) gives the places. edit(c) gives [start, end, text] changes, and only where the change cannot harm good code.
export const RULES = [
  // Looks generated
  { id: 'purple-gradient', sev: 2, on: CODE, find: (c) => [...at(c.decls.filter((d) => d.v.includes('gradient(') && PURPLE.test(d.v.slice(d.v.indexOf('gradient(')).replace(/var\((--[\w-]+)[^()]{0,80}\)/g, (m, v) => c.vars.get(v) || m)))), ...cls(c, /(?:^|[\s:])(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-\d{3}\b/)], say: 'Purple gradient, the most common generated look. Use your brand colour, flat.' },
  { id: 'gradient-text', sev: 2, on: CODE, find: (c) => [...at(once(decls(c, 'background-clip', '-webkit-background-clip').filter((d) => /^text\b/.test(d.v)))), ...cls(c, /(?:^|[\s:])bg-clip-text(?!\S)/)], say: 'Gradient text. Use one solid colour.' },
  { id: 'default-font', sev: 2, on: CODE, max: 1, find: (c) => [...at(c.decls.filter((d) => /^(?:font|font-family|--[\w-]*font[\w-]*)$/.test(d.p) && FONT.test(d.v.split(',', 1)[0].trim()))), ...each(c.t, FONT_URL), ...(c.ext === 'html' || c.ext === 'css' ? [] : each(c.t, FONT_NEXT))], say: 'A typeface most generated pages use. Pick one that belongs to the brand.' },
  { id: 'caps-label', sev: 2, on: CODE, find: (c) => [...at(once(decls(c, 'text-transform').filter((d) => { const s = last(d.b, 'letter-spacing')?.v; return /^uppercase\b/.test(d.v) && (/px/.test(s) ? len(s) >= 1 : len(s, 1) >= 0.05); }))), ...cls(c, (v) => /(?:^|[\s:])(?:text-)?uppercase(?!\S)/.test(v) && /(?:^|[\s:])tracking-(?:wide|wider|widest|\[(?!-))/.test(v))], say: 'Small spaced-out capitals above headings. Drop the label or write it in sentence case.' },
  { id: 'emoji-icon', sev: 2, on: [...PAGE, 'md'], find: emojis, edit: (c) => (c.ext === 'md' ? mdEmoji(c) : pageEmoji(c)), say: 'Emoji used as decoration. Remove it.' },
  { id: 'side-stripe', sev: 2, on: CODE, find: (c) => [...at(once(decls(c, 'border-left', 'border-inline-start').filter((d) => { const w = len(d.v), r = last(d.b, 'border-radius')?.v; return w >= 3 && w < 20 && /\bsolid\b/.test(d.v) && !/solid\s+transparent/.test(d.v) && r && !/^0(?![.\d])/.test(r) && !/^(?:none|unset|initial)/.test(r); }))), ...cls(c, (v) => /(?:^|\s)border-l-(?:4|8)(?!\S)/.test(v) && /(?:^|\s)rounded(?!-(?:none|r|tr|br)\b)/.test(v))], say: 'Coloured stripe down a rounded card. Use a full border or a tint.' },
  { id: 'glass', sev: 2, on: CODE, min: 2, find: (c) => [...at(once(decls(c, 'backdrop-filter', '-webkit-backdrop-filter').filter((d) => /\bblur\((?!0)/.test(d.v)))), ...cls(c, /(?:^|[\s:])backdrop-blur(?!-none)(?:-\S+)?(?!\S)/)], say: 'Frosted glass on several things. Keep it for one layer that floats over content.' },
  { id: 'glow', sev: 2, on: CODE, find: (c) => [...at(decls(c, 'box-shadow', 'text-shadow').filter((d) => glows(c, d))), ...cls(c, /(?:^|[\s:])(?:drop-)?shadow-\[0_0_[2-9]\dpx/)], say: 'Coloured glow. Use a plain shadow with an offset, or none.' },
  { id: 'cream-serif', sev: 2, on: SHEET, find: creamSerif, say: 'Cream page with serif titles: the most common generated palette after purple. Take the ground colour from the subject.' },
  { id: 'near-black-neon', sev: 2, on: SHEET, find: (c) => { const d = c.decls.find((x) => /^(?:background(?:-color)?|--(?:color-)?(?:bg|background))$/.test(x.p) && (/^#(?:0[0-9a-f]0[0-9a-f]0[0-9a-f]|111|111111)\b/i.test(x.v) || (/^#000\b/.test(x.v) && (x.p[0] === '-' || /(?:^|[\s,])(?:html|body|:root)$/.test(x.b.sel))))); return d && c.decls.some((x) => NEON.test(x.v)) ? [d.s] : []; }, say: 'Near-black page with a neon accent. Choose a real dark colour.' },
  { id: 'same-cards', sev: 2, on: PAGE, find: (c) => { const n = new Map(); for (const g of c.tags) if (g.box) { const l = n.get(g.box) || []; l.push(g.s); n.set(g.box, l); } for (const l of n.values()) if (l.length >= 3) return [l[0]]; return []; }, say: 'Three or more identical cards. Let the most important one look more important.' },
  { id: 'nested-cards', sev: 2, on: PAGE, find: (c) => c.tags.filter((g) => g.inner).map((g) => g.s), say: 'A card inside a card. Flatten it with spacing or a line.' },
  { id: 'accent-word', sev: 2, on: PAGE, find: (c) => c.heads.filter((h) => h.odd && h.odd < h.all).map((h) => h.s), say: 'One word of the headline styled differently. Set the headline in one voice.' },
  { id: 'numbered-labels', sev: 2, on: PAGE, min: 3, find: (c) => c.texts.filter((x) => !x.skip && !x.table && x.e - x.s < 400 && /^0[1-9]\s*(?:[/.·—–-]?$|[/·—–]\s*[^\s\d])/.test(c.t.slice(x.s, x.e).trim())).map((x) => x.s), say: '01, 02, 03 labels. Number things only when the order matters.' },
  { id: 'dot-row', sev: 3, on: TEXT, copy: true, re: / · [^\n<>·]{2,30} · (?=[^\n<>·]{2})/g, say: 'Facts strung together with middle dots. Use a sentence or separate items.' },
  { id: 'pulse-dot', sev: 3, on: CODE, find: (c) => cls(c, (v) => /(?:^|[\s:])animate-(?:pulse|ping|bounce)(?!\S)/.test(v) && !(/\bbg-(?:gray|slate|zinc|neutral|stone|muted|skeleton)\b/.test(v) && /(?:^|\s)[hw]-/.test(v))), say: 'Pulsing decoration. Animate only what is really live.' },
  { id: 'grid-paper', sev: 3, on: CODE, find: (c) => at(decls(c, 'background-image', 'background').filter((d) => /1px,\s*transparent 1px\)/.test(d.v) && d.v.split('linear-gradient(').length > 2)), say: 'Grid-paper background. Remove it unless the grid means something.' },
  { id: 'marquee', sev: 3, on: CODE, find: (c) => [...open(c, 'marquee').map((g) => g.s), ...at(decls(c, 'animation', 'animation-name').filter((d) => /\b(?:marquee|scroll-left|ticker)\b/.test(d.v))), ...cls(c, /(?:^|[\s:])animate-(?:marquee|ticker)(?!\S)/)], say: 'Endless scrolling strip. It hides half its content; list the items.' },
  { id: 'badge-wall', sev: 2, on: MD, find: (c) => { const m = each(c.code, /!\[[^[\]\n]{0,200}\]\(https:\/\/(?:img\.shields\.io|badge)/g); return m.length > 4 ? [m[0]] : []; }, say: 'A wall of badges. Keep the two or three people check.' },
  { id: 'rule-spam', sev: 3, on: MD, find: (c) => { const m = each(c.code, /^ {0,3}---[ \t]*$/gm).filter((x) => x > 0); return m.length > 3 ? [m[1]] : []; }, say: 'A divider between every section. Headings already do that.' },

  // Writing
  { id: 'buzzword', sev: 2, on: TEXT, copy: true, re: /\b(?:seamless(?:ly)?(?! (?:knit|leggings|tights|gutters?|steel|pipes?|tubes?|patterns?|textures?|loops?)\b)|effortless(?:ly)?|unlock(?:s|ing)? (?:the|your)(?! (?:[a-z]+ )?(?:doors?|gates?|phone|screen|bikes?|bicycle|scooter|car|van|locker|account|device|file|safe|box)\b)|unleash|supercharge[sd]?|empower(?:s|ing)?|revolutioni[sz]e[sd]?|game[- ]chang(?:er|ing)|cutting[- ]edge|next-gen(?:eration)?|next gen\b|next generation (?:of )?(?:platforms?|software|tools?|tech\w*|solutions?|ai|apps?|infrastructure|experiences?)|world[- ]class|best[- ]in[- ]class|state[- ]of[- ]the[- ]art|blazing(?:ly)?[- ]fast|elevate (?:your|the)(?! (?:legs?|foot|feet|arms?|head|knees?)\b)|streamline[sd]?|delve|harness the power|take .{1,30} to the next level|in today's .{1,30} world|look no further|robust and scalable|holistic|synerg\w{0,20}|enterprise[- ]grade|one-stop|one stop (?:shop|solution|platform)|leverag(?:e[sd]?|ing)(?! (?:ratio|buyout)))\b/gi, say: 'Empty marketing phrase. Say what it does, with a detail only this product has.' },
  { id: 'not-just', sev: 2, on: TEXT, copy: true, re: /\b(?:not just|isn['’]t just|more than just)\b(?! (?:yet|now)\b)[^.!?\n]{2,80}|\bNo [a-z]{1,30}\. No [a-z ]{1,60}\./gi, say: 'The "not just X, but Y" pattern. State the point directly.' },
  { id: 'three-beats', sev: 2, on: TEXT, copy: true, re: /(?:^|[\s>"“])(?!(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.)([A-Z][a-z]{2,12})\. ([A-Z][a-z]{2,12})\. ([A-Z][a-z]{2,12})\.(?=\s|$|<|["”])/g, say: 'Three one-word sentences. Write one real one.' },
  { id: 'dash-heavy', sev: 3, on: TEXT, copy: true, find: (c) => { const m = each(c.text, / (?:—|&mdash;) |\w(?:—|&mdash;)\w/g); return m.length > Math.max(3, c.text.replace(/\s+/g, ' ').length / 700) ? [m[3]] : []; }, say: 'Many em dashes. Use commas, colons or full stops.' },
  { id: 'fake-person', sev: 1, on: TEXT, copy: true, re: /\b(?:Sarah Chen|John Doe|Jane Doe|Jane Smith|John Smith|Alex Johnson|Emily Rodriguez|Marcus Johnson|Michael Chen|Sarah Johnson)\b/g, say: 'Stock invented name. Quote a real person or cut the quote.' },
  // sev 0: cannot be judged from the text. Always shown, never scored.
  { id: 'claim', sev: 0, on: TEXT, copy: true, re: /\b\d[\d,.]{0,15}\s?(?:k|m)?\+\s{1,4}[a-z]{1,20}|\btrusted by\b[^.\n]{0,40}|\bloved by\b[^.\n]{0,40}|\b(?:9\d(?:\.\d{1,4})?|100)% (?:uptime|satisfaction|accura\w{1,5}|of (?:users|customers|teams|clients))|\b\d{1,6}x (?:faster|more|better|cheaper)|\b\d{1,9}(?:\.\d{1,4})?\s?(?:hours?|hrs?|minutes?|%) (?:saved|faster|less|fewer|more)|\b(?:4\.\d|5)(?:\.0)?\s?(?:\/\s?5|stars?|out of 5)/gi, say: 'A claim that needs a source. Keep it only if the user gave you this fact.' },
  { id: 'testimonial', sev: 0, on: PAGE, find: (c) => c.tags.filter((g) => !g.close && (g.n === 'blockquote' || /(?:^|[\s_-])(?:testimonial|review-card|quote-card)/i.test(attr(c, g, 'class', 'classname') || ''))).map((g) => g.s), say: 'A customer quote. Keep it only if a real person said it and agreed.' },
  { id: 'filler', sev: 1, on: TEXT, copy: true, re: /\blorem ipsum\b|\bAcme (?:Inc|Corp|Co)\b|\bYour Company(?: Name\b|,? (?:Inc|LLC|Ltd)\b)|(?:©|&copy;)\s{0,4}(?:\d{4}\s{1,4})?(?:Your Company|Company Name)\b|\[(?:your|insert|company name)\b[^\]\n]{0,60}\](?![([:])/gi, say: 'Placeholder left in. Replace it with real content.' },
  { id: 'vague-button', sev: 3, on: PAGE, find: (c) => c.acts.filter((a) => { const s = a.text.trim(); return /^(?:Get started(?: now| today| free| for free)?|Learn more|Submit|Click here|Read more|Explore)[.!]?$/i.test(s.slice(0, s.length - arrowEnd(s).length).trim()); }).map((a) => a.s), say: 'Vague button. Name what happens, such as "Book a table".' },
  { id: 'arrow-button', sev: 3, on: PAGE, find: (c) => arrows(c).map((a) => a.end), edit: (c) => (c.ok ? arrows(c).flatMap((a) => {
    // Only when the words sit in the same run of text, so a button is never left empty and "more </a>and" keeps its space.
    if (!a.lt || a.lt.e !== a.end || a.lt.skip) return []; const s = c.t.slice(a.lt.s, a.lt.e), full = s.trimEnd(), w = arrowEnd(full); let k = full.length - w.length; if (!w) return [];
    for (;;) { if (k && /\s/.test(s[k - 1])) k--; else if (s.endsWith('&nbsp;', k)) k -= 6; else break; }
    return /[\p{L}\p{N}]/u.test(s.slice(0, k).replace(/&#?\w+;/g, '')) ? [[a.lt.s + k, a.lt.s + full.length, '']] : [];
  }) : []), say: 'Arrow on the end of a button. The label is enough.' },
  { id: 'title-case', sev: 3, on: MD, find: (c) => { const m = [...c.code.matchAll(/^#{2,4} (.+)$/gm)].filter((x) => { const w = x[1].slice(0, 300).split(/\s+/).filter((y) => /^[A-Za-z]{4,}/.test(y)); return w.length > 1 && w.every((y) => /^[A-Z][a-z]/.test(y)); }); return m.length > 2 ? [m[0].index] : []; }, say: 'Title Case On Every Heading. Use sentence case.' },

  // Hard to read or use
  { id: 'low-contrast', sev: 1, on: SHEET, find: lowContrast, say: 'Text is too close to its background to read (needs 4.5 to 1).' },
  { id: 'tiny-text', sev: 1, on: CODE, find: (c) => [...at(tiny(c)), ...at(decls(c, 'font').filter((d) => !d.b.print && small(c, (/(?:^|\s)(\d*\.?\d+(?:px|rem))(?=[\s/])/.exec(d.v) || [])[1] || ''))), ...cls(c, (v) => [...v.matchAll(/(?:^|[\s:])text-\[([\d.]{1,8}(?:px|rem))\]/g)].some((m) => small(c, m[1])))],
    // SVG text is measured in drawing units, and a small fixed box has no room: bigger text there would break the picture.
    edit: (c) => tiny(c).filter((d) => safe(d) && !d.b.sh.svg && !/(?:^|[\s>+~,])(?:svg|text|tspan)\b/.test(d.b.sel) && /^[\d.]+px(?:\s*!important)?$/.test(d.v) && !['height', 'max-height', 'width', 'line-height'].some((p) => { const v = last(d.b, p)?.v; return /px/.test(v) && len(v) < 20; })).map((d) => [d.vs, d.vs + /^[\d.]+px/.exec(d.v)[0].length, '13px']), say: 'Text under 12px.' },
  { id: 'no-focus', sev: 1, on: CODE, find: noFocus, say: 'Focus outline removed with nothing in its place. Keyboard users get lost.' },
  { id: 'fake-button', sev: 1, on: PAGE, find: (c) => open(c, 'div', 'span').filter((g) => { const f = attr(c, g, 'onclick', '@click', 'v-on:click', 'on:click'); return f !== null && !g.a.role && !/stopPropagation|\.(?:stop|self)\b/.test(f) && !/true/.test(attr(c, g, 'aria-hidden') || '') && !/\b(?:overlay|backdrop|scrim)\b/i.test(attr(c, g, 'class', 'classname') || ''); }).map((g) => g.s), say: 'A div acting as a button. Use a real button.' },
  { id: 'no-alt', sev: 1, on: PAGE, find: (c) => open(c, 'img').filter((g) => !g.a.alt && !g.a[':alt'] && !g.a['v-bind:alt'] && !g.a['v-bind'] && !g.spread).map((g) => g.s), say: 'Image with no alt text.' },
  { id: 'empty-image', sev: 1, on: PAGE, find: (c) => open(c, 'img').filter((g) => { const s = attr(c, g, 'src'); return s !== null && !g.a['data-src'] && !(g.a.id && !s) && !g.a[':src'] && (/^(?:#|\s*)$/.test(s) || /placeholder|placehold\.co|placekitten|picsum\.photos|dummyimage|source\.unsplash/i.test(s.slice(0, 500))); }).map((g) => g.s), say: 'Placeholder or missing image.' },
  { id: 'no-viewport', sev: 1, on: ['html'], find: (c) => (open(c, 'html').length && !viewport(c) ? [open(c, 'html')[0].s] : []), edit: (c) => {
    const h = open(c, 'head')[0], z = h && c.tags.find((g) => g.close && g.n === 'head'); if (!c.ok || !z || /\{\{|\{%|<%|<\?|<!--\s?#include/.test(c.t.slice(h.e, z.s))) return []; // a template may add its own
    const m = open(c, 'meta').find((g) => g.a.charset && g.s > h.s && g.s < z.s), p = (m || h).e; return [[p, p, '\n<meta name="viewport" content="width=device-width,initial-scale=1">']];
  }, say: 'No viewport tag, so phones show a tiny desktop page.' },
  { id: 'no-lang', sev: 3, on: ['html'], find: (c) => open(c, 'html').filter((g) => !g.a.lang && !/\{[{%]|<%/.test(c.t.slice(g.s, g.e))).map((g) => g.s).slice(0, 1), say: 'Page language not set.' },
  { id: 'heading-skip', sev: 3, on: ['html'], find: (c) => { let p = 0; for (const g of open(c, 'h1', 'h2', 'h3', 'h4', 'h5', 'h6')) { const n = +g.n[1]; if (p && n > p + 1) return [g.s]; p = n; } return []; }, say: 'Heading level skipped.' },
  { id: 'many-h1', sev: 3, on: ['html'], find: (c) => open(c, 'h1').slice(1, 2).map((g) => g.s), say: 'More than one h1.' },
  { id: 'motion-guard', sev: 2, on: SHEET, find: (c) => { const m = moves(c); return m.length ? [m[0].s] : []; }, edit: (c) => {
    // The end state still shows: a fade-in cut to nothing with animation:none would hide its text for good.
    const m = moves(c), sh = m[0]?.b?.sh; if (!sh || m.some((x) => !x.b) || !c.ok || !sh.ok || !sh.safe || sh.attr || sh.svg || sh.media || /["']sha(?:256|384|512)-|'nonce-/.test(c.ext === 'html' ? open(c, 'meta').map((g) => attr(c, g, 'content') || '').join() : '')) return [];
    if (c.ext === 'html') return [[sh.e, sh.e, STILL]];
    // "*" breaks the build of a CSS module, so a style sheet must already be a global one.
    return c.blocks.some((b) => /(?:^|,\s*)(?::root|html|body|\*)$/.test(b.sel)) ? [[sh.e, sh.e, (c.t.endsWith('\n') ? '' : '\n') + STILL]] : [];
  }, say: 'Movement with no reduced-motion option.' },
  { id: 'hidden-reveal', sev: 2, on: SHEET, find: (c) => at(decls(c, 'opacity').filter((d) => /^0(?:\.0*)?(?![.\d])/.test(d.v) && /(?:^|[\s,>])\S*(?:\.(?:reveal|fade-in|fade-up|animate-on-scroll|aos)[\w-]*|\[data-(?:reveal|aos|animate)[^\]]{0,40}\])$/.test(d.b.sel.slice(-200)) && !/(?:^|[\s,])(?:html)?\.(?:js|has-js|js-\w+)\b/.test(d.b.sel) && !last(d.b, 'animation', 'animation-name'))), say: 'Content hidden until you scroll. If the script fails, the page is blank.' },
  // Report only: which properties should move is a choice, and a wrong guess silently stops a height or shadow animating.
  { id: 'transition-all', sev: 3, on: CODE, find: (c) => [...at(decls(c, 'transition', 'transition-property').filter((d) => /(?:^|,\s*)all(?=$|[\s,!])/.test(d.v))), ...cls(c, /(?:^|[\s:])transition-all(?!\S)/)], say: 'Animates every property. Name the ones that change.' },
  { id: 'bounce', sev: 3, on: CODE, find: (c) => at(c.decls.filter((d) => /cubic-bezier\(\s{0,9}[\d.]{1,9}\s{0,9},\s{0,9}(?:-|1\.[2-9]|[2-9])/.test(d.v))), say: 'Bouncy easing. Use ease-out.' },
  { id: 'ease-in', sev: 3, on: CODE, find: (c) => at(slow(c)), edit: (c) => slow(c).filter(safe).flatMap((d) => [...d.v.matchAll(/(^|[\s,])ease-in(?=$|[\s,!])/g)].map((m) => [d.vs + m.index + m[1].length, d.vs + m.index + m[0].length, 'ease-out'])), say: 'Starts slowly, so it feels late. Use ease-out.' },
  { id: 'full-height', sev: 3, on: CODE, find: (c) => [...at(tall(c)), ...cls(c, /(?:^|[\s:])(?:min-)?h-screen(?!\S)/)], edit: (c) => tall(c).filter(safe).map((d) => [d.vs, d.vs + 5, '100svh']), say: '100vh hides content behind phone toolbars. Use 100svh.' },
  // Report only: 100% is not the same width inside a padded or narrower parent.
  { id: 'full-width', sev: 3, on: CODE, find: (c) => at(decls(c, 'width').filter((d) => /^100vw(?:\s*!important)?$/.test(d.v) && !/^fixed/.test(last(d.b, 'position')?.v || '') && !['margin', 'margin-left', 'margin-inline', 'left', 'right'].some((p) => /vw|50%/.test(last(d.b, p)?.v || '')))), say: '100vw causes sideways scrolling. Use 100%.' },
  { id: 'many-radii', sev: 3, on: SHEET, find: (c) => { const d = decls(c, 'border-radius'); return new Set(d.filter((x) => /^\d+px$/.test(x.v)).map((x) => len(x.v)).filter((x) => x > 0 && x < 50)).size > 4 ? [d[0].s] : []; }, say: 'Five or more corner sizes. Pick one or two.' },
  { id: 'many-fonts', sev: 3, on: SHEET, find: (c) => { const d = decls(c, 'font-family'); return new Set(d.map((x) => (/^["']?([A-Z][\w ]{0,60})/.exec(x.v) || [])[1]?.trim()).filter(Boolean)).size > 3 ? [d[0].s] : []; }, say: 'Four or more typefaces. Two is plenty.' },
  { id: 'paste-block', sev: 1, on: PAGE, find: (c) => c.tags.filter((g) => { const f = attr(c, g, 'onpaste', '@paste', 'on:paste'); return (f !== null && /preventDefault|return false/i.test(f) && !/clipboardData|getData/.test(f)) || (g.a['@paste.prevent'] && !f); }).map((g) => g.s), say: 'Blocks pasting into a field.' },
];

const viewport = (c) => open(c, 'meta').some((g) => /^\s*viewport\s*$/i.test(attr(c, g, 'name') || ''));

// Keyframes, or a script that asks for the next frame by name (a loop). A one-off requestAnimationFrame(() => ...) is not movement.
function moves(c) {
  if (/prefers-reduced-motion/.test(c.t)) return [];
  const k = c.blocks.filter((b) => /^@(?:-webkit-)?keyframes\b/.test(b.sel)).map((b) => ({ s: b.s, b }));
  const j = c.ext === 'html' ? c.scripts.flatMap(([s, e]) => each(c.t.slice(s, e), /requestAnimationFrame\(\s{0,9}[\w.$]{1,60}\s{0,9}\)|\bgsap\./g).slice(0, 1).map((i) => ({ s: s + i }))) : [];
  return [...k, ...j];
}

function noFocus(c) {
  const RING = ['box-shadow', 'border', 'border-color', 'background', 'background-color', 'text-decoration', 'border-bottom'], off = (d) => /^(?:none|0(?:px)?)(?![.\w])/.test(d.v);
  const own = c.blocks.some((b) => /:focus/.test(b.sel) && (RING.some((p) => last(b, p) && !/^(?:none|0)$/.test(last(b, p).v)) || (last(b, 'outline') && !off(last(b, 'outline')))));
  const css = own || /:focus-visible/.test(c.t) ? [] : decls(c, 'outline').filter((d) => off(d) && !/tabindex=["']?-1/.test(d.b.sel) && !d.b.sh.el?.a.tabindex);
  if (css.length) return [css[0].s];
  const tw = /(?:^|[\s:])outline-(?:none|hidden)(?!\S)/;
  return c.cls.some((x) => /(?:^|\s)(?:\S+:)?focus(?:-visible|-within)?:(?:ring|outline(?!-(?:none|hidden))|border|shadow|bg|underline)/.test(x.v)) ? [] : cls(c, tw).slice(0, 1);
}

// A colour as #rrggbb, following one custom property: this block's own value first, then the first one in the file.
function tone(c, b, s) {
  s = (s || '').replace(/\s*!important$/, '').trim(); const v = /^var\((--[\w-]+)/.exec(s); if (v) s = last(b, v[1])?.v ?? c.vars.get(v[1]) ?? '';
  const n = { white: '#ffffff', black: '#000000', gray: '#808080', grey: '#808080', silver: '#c0c0c0', lightgray: '#d3d3d3', lightgrey: '#d3d3d3' }[s]; if (n) return n;
  const m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*(?:[,/]\s*(?:1(?:\.0+)?|100%)\s*)?\)$/.exec(s); if (m) return hex('#' + m.slice(1).map((x) => Math.min(255, +x).toString(16).padStart(2, '0')).join(''));
  return s[0] === '#' ? hex(s) : null;
}

function glows(c, d) {
  for (const m of d.v.matchAll(/(?:^|[,\s])0(?:px)? 0(?:px)? ([2-9]\d|\d{3})px(?: -?\d{1,3}(?:px)?)?\s{0,9}(var\(--[\w-]{1,60}|(?:rgb|hsl)a?\([^()]{0,60}\)|#[0-9a-f]{3,8})/gi)) {
    let s = m[2]; if (s.startsWith('var')) { s = c.vars.get(s.slice(4)); if (!s) return true; }
    if (/^hsl/i.test(s)) { if (+(/[\s,]([\d.]+)%/.exec(s) || [0, 100])[1] > 15) return true; continue; }
    const h = s[0] === '#' ? s.length < 6 ? [...s.slice(1, 4)].map((x) => parseInt(x + x, 16)) : [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : (s.match(/[\d.]+/g) || [0, 0, 255]).slice(0, 3).map(Number);
    if (Math.max(...h) - Math.min(...h) > 30) return true; // black and grey haze is a shadow
  }
  return false;
}

function creamSerif(c) {
  if (!c.decls.some((d) => (d.p === 'font-family' || /^--[\w-]*(?:serif|display|head)/i.test(d.p)) && /serif|Georgia/i.test(d.v.replace(/sans-serif/g, '')))) return [];
  for (const d of c.decls) {
    if (d.p[0] === 'b' && !/(?:^|[\s,.#])(?:html|body|:root|main|page|site|app|wrapper|hero|layout)$/.test(d.b.sel)) continue; // a cream note or code box is not a cream page
    if (!/^(?:background(?:-color)?|--[\w-]*(?:bg|paper|cream|sand|ground|surface|base|canvas|shell|page)[\w-]*)$/i.test(d.p)) continue;
    const h = hex((/^#[0-9a-f]{3,8}\b/i.exec(d.v) || [''])[0]); if (!h) continue; const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    if (r >= 236 && r >= g && r - g <= 13 && g >= b && r - b >= 7 && r - b <= 34) return [d.s];
  }
  return [];
}

function lowContrast(c) {
  return decls(c, 'color').filter((d) => {
    if (last(d.b, 'color') !== d || /disabled|::(?:placeholder|selection)/.test(d.b.sel)) return false; // disabled controls are exempt in WCAG
    const g = last(d.b, 'background', 'background-color'); if (!g || /gradient\(|url\(/.test(g.v)) return false;
    const x = tone(c, d.b, d.v), y = tone(c, d.b, g.v), z = len(last(d.b, 'font-size')?.v, c.root); return x && y && contrast(x, y) < (z >= 24 ? 3 : 4.5);
  }).map((d) => d.s);
}

function emojis(c) {
  const out = []; for (const m of c.pics.matchAll(EMOJI)) if (isEmoji(m[0])) {
    if (c.ext === 'md' || c.cells) { const a = c.pics.slice(Math.max(0, m.index - 60), m.index).trimEnd(), z = c.pics.slice(m.index + m[0].length, m.index + 60).trimStart(); if (MEANS.test(m[0]) && (c.ext === 'md' ? /\|$/.test(a) && z[0] === '|' : c.cells.has(m.index))) continue; } // yes and no in a table
    out.push(m.index);
  }
  return out;
}

function pageEmoji(c) {
  if (!c.ok) return []; const out = [];
  for (const x of c.texts) {
    if (x.skip || (!x.fresh && !x.link)) continue; const s = c.t.slice(x.s, x.e); if (/\{\{|\{%|<[%?]/.test(s)) continue;
    const m = LEAD.exec(s); if (m && x.tag && plain(m[2]) && /[\p{L}\p{N}]/u.test(s.slice(m[0].length))) out.push([x.s + m[1].length, x.s + m[0].length, '']);
  }
  for (const x of c.texts) { if (x.skip) continue; const from = Math.max(x.s, x.e - 200), m = TAIL.exec(c.t.slice(from, x.e)); if (m && plain(m[2]) && /[\p{L}\p{N}]/u.test(c.t.slice(from, from + m.index))) out.push([from + m.index + m[1].length, from + m.index + m[1].length + m[2].length, '']); }
  return out;
}

const slug = (s) => s.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
function mdEmoji(c) {
  // Removing an emoji from a heading changes its anchor, so a heading something links to is left alone.
  const links = new Set(); for (const m of c.t.matchAll(/(?:\]\(|href=["']|\]:\s{0,4})#([^)\s"']{1,300})/g)) { let f = m[1]; try { f = decodeURIComponent(f); } catch { /* as written */ } links.add(f.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')); }
  const out = []; let i = 0;
  for (const line of c.prose.split('\n')) {
    const from = i; i += line.length + 1; if (line.length > 5000) continue;
    const p = /^ {0,3}(?:(?:[-*+]|\d{1,9}[.)]|>|#{1,6})[ \t]+)*/.exec(line)[0], s = line.slice(p.length), head = /#/.test(p);
    if (!s || /^[<{|]|^(?:import|export)\b/.test(s) || (/^\s/.test(s) && !p.trim())) continue;
    const m = LEAD.exec(s), cut = Math.max(0, s.length - 200), t = TAIL.exec(s.slice(cut)); if (!m && !t) continue; if (t) t.index += cut;
    if (head && links.has(slug(s.replace(EMOJI, '')).replace(/^-+|-+$/g, ''))) continue;
    // What is left must still be ordinary text, not a new list, heading, task box or link definition.
    if (m && !m[1] && plain(m[2]) && /^(?:[\p{L}"“'(]|\d+(?![.)\d])|[*_]{1,3}[\p{L}\p{N}]|\[[^\]]{2,200}\]\()/u.test(s.slice(m[0].length)) && !/^(?:import|export)\b/.test(s.slice(m[0].length))) out.push([from + p.length, from + p.length + m[0].length, '']);
    if (t && plain(t[2]) && /[\p{L}\p{N}]/u.test(s.slice(0, t.index))) { const a = t.index + 1, z = t.index + t[1].length + t[2].trimEnd().length; if (!m || a > m[0].length) out.push([from + p.length + a, from + p.length + z, '']); }
  }
  return out;
}

// ---- Reading a file ----

const blank = (s) => s.replace(/[^\n]+/g, (m) => ' '.repeat(m.length));
// The same text with everything outside the spans turned to spaces, so every position still matches the file.
function only(t, spans) { const o = []; let i = 0; for (const [s, e] of spans.sort((a, b) => a[0] - b[0])) { const a = Math.max(s, i); if (e <= a) continue; o.push(blank(t.slice(i, a)), t.slice(a, e)); i = e; } o.push(blank(t.slice(i))); return o.join(''); }
function without(t, spans) { const o = []; let i = 0; for (const [s, e] of spans.sort((a, b) => a[0] - b[0])) { const a = Math.max(s, i); if (e <= a) continue; o.push(t.slice(i, a), blank(t.slice(a, e))); i = e; } o.push(t.slice(i)); return o.join(''); }
function pairs(t, re, end) { const out = []; let m; re.lastIndex = 0; while ((m = re.exec(t))) { const z = end(m); z.lastIndex = re.lastIndex; const e = z.exec(t); if (!e) break; out.push([m.index, z.lastIndex]); re.lastIndex = z.lastIndex; } return out; }

function readMd(t) {
  const code = []; let i = 0, fence = null, list = false, gap = true; const lines = t.split('\n');
  const front = /^\uFEFF?---[ \t]*\r?\n/.test(t) ? /\n(?:---|\.\.\.)[ \t]*\r?(?=\n|$)/g : null; if (front) { front.lastIndex = 4; const m = front.exec(t); if (m) code.push([0, m.index + m[0].length]); }
  const skip = code.length ? code[0][1] : 0;
  for (const l of lines) {
    const s = i; i += l.length + 1; if (s < skip) continue;
    const f = /^\s{0,12}(?:(?:[-*+>]|\d{1,9}[.)])[ \t]+)?(`{3,}|~{3,})(.*)$/.exec(l);
    if (fence) { code.push([s, i - 1]); if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !f[2].trim()) fence = null; continue; }
    if (f && !(f[1][0] === '`' && f[2].includes('`'))) { fence = f[1]; code.push([s, i - 1]); continue; }
    if (!l.trim()) { gap = true; continue; }
    if (/^ {0,3}(?:[-*+]|\d{1,9}[.)])\s/.test(l)) list = true; else if (/^\S/.test(l)) list = false;
    if (gap && !list && /^(?: {4}|\t)/.test(l)) code.push([s, i - 1]); else gap = false; // indented code
  }
  const noCode = without(t, code), html = [...pairs(noCode, /<(pre|code|script|style|kbd|samp)\b[^<>]{0,500}>/gi, (m) => new RegExp(`</${m[1]}\\s{0,9}>`, 'gi')), ...pairs(noCode, /<!--/g, () => /-->/g), ...pairs(noCode, /\$\$/g, () => /\$\$/g)];
  const blocks = without(noCode, html), prose = blocks.replace(/``[^\n]*?``|`[^`\n]*`/g, blank);
  return { code: blocks, prose, pics: prose, text: prose.replace(/<[a-zA-Z/!][^<>]*>|\]\([^()\n]*\)|https?:\/\/\S{1,2000}/g, blank) };
}

const VOID = set('area base br col embed hr img input link meta param source track wbr'), INLINE = set('a b i em strong span small mark u s sub sup abbr cite q time font label button');
const QUIET = set('svg math pre code kbd samp textarea option script style noframes template'), ENDS_P = set('address article aside blockquote div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul li dt dd td th tr'), ENDS = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], td: ['td', 'th'], th: ['td', 'th'], tr: ['td', 'th', 'tr'], option: ['option'] };
const STYLES = set('transition animation boxShadow textShadow textTransform letterSpacing background backgroundImage backgroundColor color fontFamily fontSize borderLeft borderRadius backdropFilter WebkitBackdropFilter WebkitBackgroundClip backgroundClip height minHeight width outline opacity');
const COPY = /^(?:title|description|desc|text|label|heading|headline|subtitle|subheading|name|quote|content|body|copy|cta|question|answer|author|summary|tagline|caption|excerpt|bio)$/;
const CARD = /(?:^|\s)(?:[a-z][\w-]*[_-])?card(?=$|\s)/i, BOX = set('div article section li figure a');
const STYLED = /(?:\bcss|\bcreateGlobalStyle|\binjectGlobal|\bkeyframes|\bstyled(?:\.\w+|\([^()]{0,80}\))(?:\.attrs\([^()]{0,200}\))?|<style[^<>]{0,60}>\s{0,20}\{\s{0,20})(?:<[^<>`]{0,80}>)?$/;

// One walk over HTML, JSX or script with a stack of places: 'kids' (inside an element), 'tag', 'js' and 'tpl' (a template string).
function scan(t, ext) {
  const N = t.length, loose = ['html', 'vue', 'svelte', 'astro'].includes(ext), jsx = ['jsx', 'tsx', 'js', 'astro'].includes(ext), brace = jsx || ext === 'svelte';
  const out = { tags: [], texts: [], css: [], strs: [], objs: [], acts: [], heads: [], scripts: [], ok: true }, stack = [], opened = new Map(), gone = new Set(), dead = {};
  let top = { k: loose ? 'kids' : 'js', n: '' }, i = 0, fresh = true, ink = false, tagEnd = null, note = [-1, -1], noRegex = -1;
  const seek = (s, from) => { if (gone.has(s)) return -1; const j = t.indexOf(s, from); if (j < 0) gone.add(s); return j; }; // a search that failed once is never repeated
  const push = (f) => { stack.push(top); top = f; }, ctx = () => (top.k === 'kids' ? top : top.ctx);
  const wrong = () => { out.ok = false; };

  const leave = (s) => { const f = top; top = stack.pop(); opened.set(f.n, opened.get(f.n) - 1); if (f.mine) { f.mine.end = s; f.mine.lt = f.mine.lt?.e === s ? f.mine.lt : null; out.acts.push(f.mine); } };
  const shut = (n, s) => { if (top.k === 'kids' && top.n === n && stack.length) return leave(s); if (!loose) return wrong(); if (opened.get(n) > 0) { while (top.k === 'kids' && stack.length && top.n !== n) leave(s); if (top.k === 'kids' && top.n === n && stack.length) leave(s); } };
  const text = (s, e) => {
    const f = ctx() || {}, raw = t.slice(s, Math.min(e, s + 400)), bare = !raw.trim() && !t.slice(s, e).trim(), x = { s, e, skip: !!f.skip, table: !!f.table, fresh, tag: tagEnd?.e === s, link: tagEnd?.e === s && !tagEnd.close && /^(?:a|button)$/.test(tagEnd.n) && !ink };
    out.texts.push(x); if (bare) { ink = false; return; } fresh = false; ink = !/\s/.test(t[e - 1]);
    if (f.act) { if (f.act.text.length < 200) f.act.text += raw.slice(0, 200); f.act.tail = t.slice(Math.max(s, e - 60), e).trimEnd(); f.act.lt = x; }
    if (f.h1) { const n = raw.trim().length; f.h1.all += n; if (f.odd) f.h1.odd += n; }
  };
  const string = (s, e, v = null) => { out.strs.push({ s, e, v, copy: false }); return out.strs[out.strs.length - 1]; };

  const finish = (g) => {
    if (loose) { const n = g.n; if (top.k === 'kids' && top.n === 'p' && ENDS_P.has(n)) leave(g.s); for (const x of ENDS[n] || []) if (top.k === 'kids' && top.n === x) leave(g.s); } // tags HTML lets you leave open
    const f = ctx() || {}, val = (n) => (g.a[n] && !g.a[n][2] ? t.slice(g.a[n][0], g.a[n][1]) : ''), k = val('class') || val('classname'), n = g.n; g.e = i; tagEnd = g; out.tags.push(g);
    if (!INLINE.has(n)) { fresh = true; ink = false; }
    if (g.a.style && !g.a.style[2]) out.css.push({ s: g.a.style[0], e: g.a.style[1], safe: !val('style').includes('{'), attr: true, el: g, svg: f.svg || n === 'svg' });
    if (!loose && /^[A-Z]/.test(g.raw)) for (const a in g.a) if (COPY.test(a) && !g.a[a][2]) string(g.a[a][0], g.a[a][1]).copy = true;
    const card = CARD.test(k); if (card && f.card) g.inner = true;
    if (BOX.has(n) && k && (card || (/(?:^|\s)rounded-(?:lg|xl|2xl|3xl)(?!\S)/.test(k) && /(?:^|\s)p-\d/.test(k) && /(?:^|\s)(?:border|shadow|bg-|ring)/.test(k)))) g.box = k;
    if (g.self && (!loose || ext !== 'html' || f.svg) || (loose && VOID.has(n))) return;
    const u = ctx() || {}, act = n === 'a' || n === 'button' ? { s: g.s, text: '', tail: '', lt: null } : null, h1 = n === 'h1' ? { s: g.s, all: 0, odd: 0 } : u.h1; if (n === 'h1') out.heads.push(h1);
    const tint = /(?:^|[\s:])(?:text-(?!(?:xs|sm|base|lg|\d?xl|left|center|right|balance|pretty|wrap|nowrap)\b)|bg-clip|from-|italic)|gradient|accent|highlight/i.test(k);
    const odd = u.odd || (u.h1 && (n === 'em' || n === 'i' || (n === 'span' && (tint || ((g.a.class || g.a.classname || g.a.style) && !/(?:^|\s)(?:sr-only|visually-hidden|nowrap|whitespace-\S+|block|inline-block|(?:[\w-]+-)?(?:line|icon|word|char|number|version|count|badge|prefix))(?!\S)/.test(k))))));
    push({ k: 'kids', n, skip: u.skip || (QUIET.has(n) && !(n === 'template' && ext === 'vue')), svg: u.svg || n === 'svg', table: u.table || /^(?:table|time|select)$/.test(n), card: u.card || card, act: act || u.act, mine: act, h1, odd }); opened.set(n, (opened.get(n) || 0) + 1);
    if (!loose || !/^(?:script|style|textarea|title)$/.test(n)) return;
    const z = new RegExp(`</${n}(?=[\\s/>])`, 'gi'); z.lastIndex = i; const m = z.exec(t), e = m ? m.index : N; if (!m) wrong();
    if (n === 'title') text(i, e); else if (n === 'style') out.css.push({ s: i, e, safe: !!m && !(ext !== 'html' && u.skip), svg: u.svg, media: g.a.media && !/^(?:all|screen)$/.test(val('media')) ? true : u.skip });
    else if (n === 'script' && (!g.a.type || /javascript|module|babel|jsx/i.test(val('type')))) { out.scripts.push([i, e]); join(scan(t.slice(i, e), /[jt]sx/.test(val('lang')) ? val('lang') : 'ts'), i); }
    i = e;
  };
  const join = (r, off) => { for (const x of r.css) out.css.push({ ...x, s: x.s + off, e: x.e + off, safe: x.safe && r.ok }); for (const x of r.strs) out.strs.push({ ...x, s: x.s + off, e: x.e + off, script: true }); for (const o of r.objs) { for (const d of o.d) { d.s += off; d.vs += off; } out.objs.push(o); } };

  const kids = () => {
    const a = i, stop = brace || ext === 'vue' || ext === 'html' ? /[<{]/g : /</g; let j = i;
    for (;;) { stop.lastIndex = j; const m = stop.exec(t); if (!m) { j = N; break; } j = m.index; const c = t[j + 1]; if (t[j] === '{' ? brace || (c === '{' && !gone.has('}}')) || (c === '%' && !gone.has('%}')) : (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '/' || c === '>' || c === '!' || c === '?') { if (t[j] === '<' && c === '>' && !jsx) { j++; continue; } if (t[j] === '{' && !brace && seek(c === '{' ? '}}' : '%}', j) < 0) { j++; continue; } break; } j++; }
    if (j > a) text(a, j); i = j; if (i >= N) return;
    if (t[i] === '{') {
      fresh = false; ink = true;
      if (!brace) { i = seek(t[i + 1] === '{' ? '}}' : '%}', i) + 2; return; }
      if (ext === 'svelte' && /[/:]/.test(t[i + 1])) { const e = seek('}', i); i = e < 0 ? N : e + 1; fresh = true; return; }
      if (ext === 'svelte' && t[i + 1] === '#') fresh = true;
      push({ k: 'js', ctx: ctx() }); i++; return;
    }
    if (t[i + 1] === '!' || t[i + 1] === '?') { const s = t.startsWith('<!--', i) ? '-->' : t.startsWith('<![CDATA[', i) ? ']]>' : t[i + 1] === '?' && seek('?>', i) > 0 ? '?>' : '>', e = seek(s, i + (s === '-->' ? 4 : 2)); if (e < 0) { i = N; return wrong(); } i = e + s.length; return; }
    if (t[i + 1] === '/') { const e = seek('>', i); if (e < 0) { i = N; return wrong(); } const n = t.slice(i + 2, Math.min(e, i + 80)).trim().toLowerCase(), g = { n, s: i, e: e + 1, close: true, a: {} }; shut(n, i); out.tags.push(g); tagEnd = g; if (!INLINE.has(n)) { fresh = true; ink = false; } i = e + 1; return; }
    begin();
  };
  const NAME = /[^\s/>{<]*/y, ATTR = /[^\s=>/{<]+/y, SP = /[\s/]*/y, EQ = /\s*=\s*/y, BARE = /[^\s>]*/y, eat = (re) => { re.lastIndex = i; const m = re.exec(t); if (!m) return ''; i = re.lastIndex; return m[0]; };
  const begin = () => { const s = i++; const raw = eat(NAME); push({ k: 'tag', ctx: ctx(), g: { n: raw.toLowerCase(), raw, s, a: Object.create(null), close: false } }); };
  const tag = () => {
    const f = top, g = f.g;
    for (;;) {
      const sp = eat(SP); if (i >= N) return wrong(); const c = t[i];
      if (c === '>') { g.self = sp.endsWith('/') || t[i - 1] === '/'; i++; top = stack.pop(); return finish(g); }
      if (c === '{') { if (!brace) { i++; continue; } const m = /^\{\s{0,9}(\.\.\.|[\w$]+\s{0,9}\})/.exec(t.slice(i, i + 80)); if (m) { if (m[1] === '...') g.spread = true; else g.a[m[1].slice(0, -1).trim().toLowerCase()] = [i + 1, i + m[0].length - 1, true]; } push({ k: 'js', ctx: f.ctx }); i++; return; }
      if (c === '<') { if (jsx) { const e = seek('>', i); i = e < 0 ? N : e + 1; } else i++; continue; }
      if (c === '=') { i++; continue; }
      const n = eat(ATTR).toLowerCase(); let v = [i, i]; const keep = !(n in g.a);
      if (eat(EQ)) {
        const q = t[i]; if (q === '"' || q === "'") { const e = seek(q, i + 1); if (e < 0) { i = N; return wrong(); } v = [i + 1, e]; i = e + 1; }
        else if (q === '{' && brace) { if (keep) g.a[n] = [i + 1, i + 1, true]; push({ k: 'js', ctx: f.ctx, val: keep && g.a[n] }); i++; return; } else { const s = i; eat(BARE); v = [s, i]; }
      }
      if (keep) g.a[n] = v;
    }
  };

  const back = (j) => { for (;;) { while (j >= 0 && t.charCodeAt(j) <= 32) j--; if (j >= 0 && j === note[1] - 1) j = note[0] - 1; else return j; } };
  // Whether a value may start here, which is what tells a regex from a division and a tag from "less than".
  const value = (s) => { const j = back(s - 1); if (j < 0) return true; const c = t[j]; if (/[\w$]/.test(c)) return /(?:^|[^\w$.])(?:return|default|case|yield|await|typeof|in|of|else|do|void|delete|throw|new)$/.test(t.slice(Math.max(0, j - 11), j + 1)); return /[(,=:?[{&|;!~+\-*%^>]/.test(c); };
  const quote = (q, s) => { if (s < (dead[q] ?? -1)) return -1; for (let j = s; j < N; j++) { const c = t[j]; if (c === q) return j; if (c === '\\') j++; else if (c === '\n') { dead[q] = j; return -1; } } dead[q] = N; return -1; };
  const regex = (s) => { if (s < noRegex) return -1; let k = false, j = s + 1; for (; j < N; j++) { const c = t[j]; if (c === '\\') j++; else if (c === '\n') break; else if (c === '[') k = true; else if (c === ']') k = false; else if (c === '/' && !k) return j + 1; } noRegex = j; return -1; };
  const JS = /["'`/<{}]/g, TPL = /[`\\]|\$\{/g;
  const js = () => {
    JS.lastIndex = i; const m = JS.exec(t); if (!m) { i = N; return; } const s = m.index, c = m[0]; i = s + 1;
    if (c === '"' || c === "'") {
      const e = quote(c, i); if (e < 0) return; const v = string(i, e), k = /(?:^|\W)([A-Za-z]\w*)["']?\s*:\s*$/.exec(t.slice(Math.max(0, s - 40), s))?.[1]; i = e + 1; if (!k && e - s > 3e4) return;
      if (k && STYLES.has(k)) { if (!top.o) out.objs.push(top.o = { sel: '', d: [], sh: { safe: false }, s }); top.o.d.push({ p: k.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase()), v: t.slice(s + 1, Math.min(e, s + 4000)).trim(), s, vs: s + 1, b: top.o }); }
      else { if (k && COPY.test(k)) v.copy = true; if (t.slice(s, e).includes(':')) out.css.push({ s: s + 1, e, safe: false, str: true }); }
    } else if (c === '`') push({ k: 'tpl', s: i, holes: [], css: STYLED.test(t.slice(Math.max(0, s - 240), s)), deep: (top.deep || 0) + 1, ctx: ctx() });
    else if (c === '/') {
      const d = t[i]; if (d === '/' || d === '*') { let e = d === '/' ? seek('\n', i) : seek('*/', i + 1); if (e < 0) { if (d === '*') wrong(); e = N; } else if (d === '*') e += 2; note = [back(s - 1) === note[0] - 1 && note[0] >= 0 && back(s - 1) >= -1 && s >= note[1] && !t.slice(note[1], Math.min(s, note[1] + 200)).trim() ? note[0] : s, e]; i = e; return; }
      if (value(s)) { const e = regex(s); if (e > 0) i = e; }
    } else if (c === '<') { if (jsx && /[A-Za-z>]/.test(t[i] || '') && value(s) && !/^<[A-Z]\w{0,2}(?:>\(|,|\s{1,4}extends\b)/.test(t.slice(s, s + 16))) { i = s; fresh = true; ink = false; begin(); } }
    else if (c === '{') push({ k: 'js', inner: true, ctx: ctx(), deep: top.deep });
    else if (stack.length) { const f = top; top = stack.pop(); if (f.val) f.val[1] = s; if (f.hole) f.hole[1] = i; }
  };
  const tpl = () => {
    TPL.lastIndex = i; const m = TPL.exec(t); if (!m) { i = N; return; } i = m.index + m[0].length;
    if (m[0] === '\\') i++; else if (m[0] === '${') { const hole = [m.index, N]; top.holes.push(hole); push({ k: 'js', hole, deep: top.deep, ctx: top.ctx }); }
    else { const f = top; top = stack.pop(); if (f.deep > 3) return; const o = []; let a = f.s; for (const [s, e] of f.holes) { o.push(t.slice(a, s), '_'.repeat(e - s)); a = e; } o.push(t.slice(a, m.index)); const v = o.join(''); string(f.s, m.index, v); if (v.includes(':')) out.css.push({ s: f.s, e: m.index, v, safe: f.css, str: !f.css }); }
  };

  if (ext === 'astro' && /^\uFEFF?---/.test(t)) { const e = t.indexOf('\n---', 3); if (e > 0) { const s = t.indexOf('\n'); join(scan(t.slice(s, e), 'ts'), s); i = e + 4; } }
  const step = { kids, tag, js, tpl }; while (i < N) step[top.k]();
  if (stack.length && (!loose || [top, ...stack].some((f) => f.k !== 'kids'))) wrong();
  return out;
}

// CSS, SCSS and Less into blocks of declarations. `v` is the text to read when it differs from the file (a template with its holes filled).
function sheet(src, sh, c) {
  const RE = /["'(){};\\]|\/[*/]|[#@]\{/g, n = src.length, off = sh.s, block = (sel, up, s) => { const b = { sel, up, s, sh, d: [], print: !!up?.print || (sel.startsWith('@media') && sel.includes('print')) }; c.blocks.push(b); return b; };
  let b = block('', null, off), p = 0, st = 0, cut = [], m; const root = b; sh.ok = true;
  const take = (e) => { const s = src.slice(st, e); if (!cut.length) return s; const r = without(s, cut.map(([x, y]) => [x - st, y - st])); cut = []; return r; };
  const decl = (e) => {
    const s = take(e), k = /^\s*(\*?[\w$@-]+)\s*:\s*/.exec(s);
    if (k) { const v = s.slice(k[0].length, k[0].length + 4000).trimEnd(); if (v) { const d = { p: k[1].startsWith('--') ? k[1] : k[1].toLowerCase(), v, s: off + st + k[0].search(/\S/), vs: off + st + k[0].length, b }; b.d.push(d); } }
    else { const a = /^\s*@apply\s+/.exec(s); if (a) c.cls.push({ v: s.slice(a[0].length), s: off + st + a[0].length }); }
  };
  while ((m = RE.exec(src))) {
    const i = m.index, x = m[0];
    if (x === '\\') RE.lastIndex = i + 2;
    else if (x === '/*') { const e = src.indexOf('*/', i + 2); cut.push([i, e < 0 ? n : e + 2]); if (e < 0) { sh.ok = false; break; } RE.lastIndex = e + 2; }
    else if (x === '//') { if (!p && (i === 0 || /[\s;{}/]/.test(src[i - 1]))) { const e = src.indexOf('\n', i); cut.push([i, e < 0 ? n : e]); if (e < 0) break; RE.lastIndex = e; } }
    else if (x === '#{' || x === '@{') { const e = src.indexOf('}', i); if (e < 0) { sh.ok = false; break; } RE.lastIndex = e + 1; }
    else if (x === '"' || x === "'") { let j = i + 1; for (; j < n && src[j] !== x && src[j] !== '\n'; j++) if (src[j] === '\\') j++; if (src[j] !== x) sh.ok = false; RE.lastIndex = Math.min(n, j + 1); }
    else if (x === '(') { p++; if (/url$/i.test(src.slice(Math.max(0, i - 3), i)) && !/^\s{0,9}["']/.test(src.slice(i + 1, i + 12))) { const e = src.indexOf(')', i); if (e < 0) { sh.ok = false; break; } RE.lastIndex = e; } }
    else if (x === ')') { if (p) p--; else sh.ok = false; }
    else if (x === ';') { if (!p) { decl(i); st = i + 1; } }
    else { if (p) { sh.ok = false; p = 0; } if (x === '{') { const sel = take(i); b = block(sel.trim(), b, off + st + Math.max(0, sel.search(/\S/))); } else { decl(i); if (b.up) b = b.up; else sh.ok = false; } st = i + 1; }
  }
  decl(n); if (b !== root || p) sh.ok = false;
}

function read(t, ext) {
  const c = { t, ext, ok: true, tags: [], texts: [], acts: [], heads: [], scripts: [], cls: [], blocks: [], decls: [], by: new Map(), vars: new Map(), text: t, root: 16 };
  if (ext === 'copy') return c; if (ext === 'md') return Object.assign(c, readMd(t));
  const r = ext === 'css' ? { css: [{ s: 0, e: t.length, safe: true }], strs: [], objs: [] } : scan(t, ext); Object.assign(c, r, { cls: c.cls });
  for (const x of r.css) sheet(x.v ?? t.slice(x.s, x.e), x, c);
  for (const o of r.objs) c.blocks.push(o);
  for (const b of c.blocks) { if (b.sh.attr) b.sel = b.sh.el.n; for (const d of b.d) { c.decls.push(d); const l = c.by.get(d.p); if (l) l.push(d); else c.by.set(d.p, [d]); if (d.p[0] === '-' && d.p[1] === '-' && !c.vars.has(d.p)) c.vars.set(d.p, d.v); if (d.p === 'font-size' && /^(?:html|:root)$/.test(b.sel)) c.root = /%$/.test(d.v) ? parseFloat(d.v) * 0.16 || 16 : /px$/.test(d.v) ? len(d.v) || 16 : 16; } }
  if (ext === 'css') return c;
  for (const g of c.tags) { if (g.close) continue; const k = g.a.class || g.a.classname || null; if (k && !k[2]) c.cls.push({ v: t.slice(k[0], k[1]), s: k[0] }); if (g.a[':class']) c.cls.push({ v: t.slice(g.a[':class'][0], g.a[':class'][1]).replace(/["'`{},:]/g, ' '), s: g.a[':class'][0] }); }
  for (const x of r.strs) if (x.e - x.s < 3000 && !x.copy) c.cls.push({ v: x.v ?? t.slice(x.s, x.e), s: x.s });
  if (PAGE.includes(ext)) {
    const prose = c.texts.filter((x) => !x.skip), said = prose.map((x) => [x.s, x.e]); c.text = only(t, [...said, ...r.strs.filter((x) => x.copy).map((x) => [x.s, x.e])]);
    const seen = c.tags.flatMap((g) => (g.close ? [] : ['alt', 'title', 'placeholder', 'aria-label', 'content', 'label', 'icon', 'href'].filter((n) => g.a[n] && !g.a[n][2]).map((n) => g.a[n])));
    c.pics = only(t, [...said, ...seen, ...r.strs.filter((x) => ext !== 'html' || !x.script).map((x) => [x.s, x.e])]);
    c.cells = new Set(); for (const x of prose) if (x.table && x.e - x.s < 40) { const s = t.slice(x.s, x.e), m = s.match(new RegExp(`^\\s*(?:${E1})\\s*$`, 'u')); if (m) c.cells.add(x.s + s.search(/\S/)); }
  }
  return c;
}

export const visible = (t, ext) => { ext = ALIAS[ext] || ext; return CODE.includes(ext) && !PAGE.includes(ext) ? '' : read(t, ext).text; };

// These know English habits only. In German every noun has a capital, in Russian the dash is grammar.
const ENGLISH = set('buzzword not-just three-beats dash-heavy title-case vague-button');
const tongueOf = (t, ext) => (PAGE.includes(ext) && /<html\b[^>]{0,400}?\slang\s*=\s*["']?([A-Za-z-]{2,20})/i.exec(t.slice(0, 5000))?.[1]) || '';

export function check(text, ext, { allow = [], fix = false, lang } = {}) {
  let t = text; ext = ALIAS[ext] || ext; const fixed = [], L = lang || tongueOf(t, ext), other = L && !isEnglish(L) ? true : !lang && [...PAGE, 'md'].includes(ext) && foreign(read(t, ext).text), use = RULES.filter((r) => r.on.includes(ext) && !allow.includes(r.id) && !(other && ENGLISH.has(r.id)));
  const run = () => {
    const c = read(t, ext), found = [], edits = []; let nl = null;
    const line = (i) => { if (!nl) { nl = []; for (let j = t.indexOf('\n'); j >= 0; j = t.indexOf('\n', j + 1)) nl.push(j); } let a = 0, z = nl.length; while (a < z) { const m = (a + z) >> 1; if (nl[m] < i) a = m + 1; else z = m; } return a + 1; };
    for (const r of use) {
      const src = r.copy ? c.text : t; let hits = (r.find ? r.find(c) : each(src, r.re)).sort((a, b) => a - b); if (hits.length < (r.min || 1)) continue; if (r.max) hits = hits.slice(0, r.max);
      const e = r.edit ? r.edit(c) : [], lines = []; for (const h of hits) { const l = line(h); if (l !== lines[lines.length - 1]) { if (lines.length === 3) break; lines.push(l); } }
      if (e.length) edits.push([r.id, e]);
      found.push({ id: r.id, sev: r.sev, say: r.say, n: hits.length, lines, fixable: e.length > 0, near: src.slice(hits[0], hits[0] + 48).replace(/\s+/g, ' ').trim() });
    }
    return [found.sort((a, b) => (a.sev || 1.5) - (b.sev || 1.5) || b.n - a.n), edits];
  };
  let [found, edits] = run(); const before = score(found);
  for (let k = 0; fix && edits.length && k < 4; k++) {
    const all = edits.flatMap(([id, e]) => e.map((x) => [...x, id])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), o = []; let i = 0;
    for (const [s, e, w, id] of all) if (s >= i) { o.push(t.slice(i, s), w); i = e; if (!fixed.includes(id)) fixed.push(id); }
    o.push(t.slice(i)); t = o.join(''); [found, edits] = run();
  }
  return { score: score(found), before, found, fixed, text: t };
}
// Falls quickly at first, then flattens, so every fix still moves the number.
const score = (f) => Math.round(100 * Math.exp(-f.reduce((s, x) => s + { 0: 0, 1: 14, 2: 9, 3: 3 }[x.sev] * (1 + Math.min(2, Math.log2(x.n)) * 0.35), 0) / 80));
