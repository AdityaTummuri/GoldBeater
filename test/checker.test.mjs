// The checker: a fix may never harm good code, a rule may never hang on a large file, and both kinds of wrong answer are pinned here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { check, RULES } from '../lib/check.mjs';

const fix = (s, ext = 'html', o = {}) => check(s, ext, { ...o, fix: true }).text;
const ids = (s, ext = 'html') => check(s, ext).found.map((f) => f.id);
const page = (body, css = '') => `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bakery</title><style>${css}</style></head><body>${body}</body></html>\n`;
const same = (s, ext = 'html') => assert.equal(fix(s, ext), s, `${ext}: ${s.slice(0, 160)}`);

// ---- Good code. --fix must leave every byte alone. ----
const GOOD = {
  html: [
    page('<h1>Bread at seven</h1><p><a href="/terms">Terms</a> and <b>times</b> \u2014 see <em>below</em>.</p><!-- \u{1F680} old: transition: all .3s; height:100vh -->', '.a{height:100vh;height:100svh}\n.b{font-size:0px}\n.c{width:100vw;margin-left:calc(50% - 50vw)}\n.max{max-height:100vh}\n@media (min-height:100vh){.a{color:#111}}'),
    page('<pre>\u{1F680} npm start\n  font-size:9px   height:100vh</pre><p>Type <code>height:100vh</code> or <kbd>\u{1F680} x</kbd>.</p><textarea>\u{1F680} draft</textarea><select><option>\u{1F389} Party</option></select>'),
    page('<script>const s = "\u{1F680} go", c = "<button>Next \u2192</button>", h = `<style>.x{font-size:9px;height:100vh}</style>`; if (a < b && c > d) el.innerHTML = "<p>\u{1F680} hi</p>";</script>'),
    page('<button aria-label="Next">\u2192</button><a href="/2"> \u2192 </a><button>\u{1F50D}</button><a rel="next" href="/2">Next \u2192</a><button><img src="a.png" alt="Go"> \u2192</button>'),
    page('<p title="1 > 0 \u{1F680} go">I \u2764\uFE0F bread. Tap \u{1F44D} to vote. Made with \u2764\uFE0F</p><span data-icon="\u{1F680}">x</span><td>\u2705</td>'),
    page('<table><tr><th>Linux</th><td>\u2705</td></tr><tr><th>Mac</th><td>\u274C no</td></tr></table>'),
    page('<svg viewBox="0 0 100 20"><style>text{font-size:8px}</style><text style="font-size:6px">\u{1F680} Label</text></svg>'),
    page('<p>{{ "\u{1F680} go" }} {% if a > b %}\u{1F680} yes{% endif %}</p>'),
    '<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content=width=device-width><title>x</title><style>a{color:#111}</style><p>One<p>Two <a href=/x>three</a> four',
    '<html lang="en"><head>\n{% include "meta.html" %}\n<title>x</title></head><body><p>Hi</p></body></html>',
    '<p>Unclosed <a href="x>\u{1F680} Fast</a> <p>\u{1F680} Fast</p>',
    '<div style="background:url(data:image/svg+xml;utf8,<svg/>);font-family:&quot;Lora&quot;">a</div>',
    page('<p>Hi</p>', '@keyframes in{to{opacity:1}}@media (prefers-reduced-motion:reduce){*{animation:none}}'),
    page('<p>Hi</p>', '@media print{body{font-size:10px;height:100vh}}'),
    '\uFEFF<!DOCTYPE html>\r\n<html lang="en">\r\n<head>\r\n<meta name="viewport" content="x">\r\n</head>\r\n<body>\r\n<p>Hi  there</p>\r\n</body>\r\n</html>\r\n',
  ],
  css: [
    ':root{--ease-in:cubic-bezier(.4,0,1,1);--app-height:100vh;--font-size:10px}\n.a{transition:opacity .2s var(--ease-in);animation:ease-in-up .3s ease-out}\n@media (prefers-reduced-motion:reduce){*{animation:none}}\n@keyframes ease-in-up{from{opacity:0}}\n',
    '.toast.leaving{transition:opacity .15s ease-in}\n.menu[data-state=closed]{animation:fade .2s ease-in}\n.x{animation:slideOut .2s ease-in forwards}\n@media (prefers-reduced-motion:reduce){.x{animation:none}}\n',
    'html{font-size:10px}\nbody{font-size:1.6rem}\n',
    '.a{min-height:100vh;min-height:-webkit-fill-available}.b{height:100vh}@supports (height:100svh){.b{height:100svh}}',
    '/* height:100vh; font-size:9px; */\n.a::before{content:"height:100vh;font-size:9px; \u2192"}\n.h-screen{height:calc(100vh - 60px)}\n',
    '.spinner{animation:spin 1s linear infinite}\n@keyframes spin{to{transform:rotate(1turn)}}\n', // could be a CSS module, where "*" breaks the build
    '.a{transition:all .3s ease}.b{transition:height .2s,all .1s}\n',
    '.svg-chart text{font-size:9px}\nsvg .tick{font-size:8px}\n',
    '.badge{font-size:10px;line-height:14px;height:14px}',
    '.broken{color:red\n.a{height:100vh;font-size:9px}\n',
    '.a{background:url(data:image/png;base64,iVBORw0KGgo=);color:#111}.b{height:100vh\\9}\n',
  ],
  scss: [
    '$font-size: 10px;\n$height: 100vh;\n// font-size: 9px; it\'s fine\n.a {\n  @include text($font-size: 10px);\n  &:hover { color: #111; }\n  #{$prop}-top: 1px;\n  height: 100vh - $nav;\n}\n@mixin b($h: 100vh) { max-height: $h; }\n',
    '@use "sass:map";\n$sizes: (small: 10px, tall: 100vh);\n.a { @each $k, $v in $sizes { &-#{$k} { height: $v; } } }\n',
  ],
  jsx: [
    'const label = "\u{1F680} Launch";\nexport default function A({ n }) {\n  // <p>\u{1F680} old</p> it\'s\n  return n < 2 && n > 0 ? <p>{label} is ready</p> : <b>\u2192</b>;\n}\n',
    'export const A = () => <div className="h-screen transition-all max-h-screen" style={{ height: "100vh", fontSize: "9px" }}>{x > 1 ? "\u{1F680} a" : `b ${`c ${d}`}`}</div>;\n',
    'const re = /["\'`<>{}]/g, help = "Use height: 100vh; or font-size: 9px;", md = `height:100vh;font-size:9px`;\nconst f = (a) => a / b / c;\nexport const B = () => <><i>it\'s</i> {/* \u{1F680} x */} fine</>;\n',
    'const s = <option value={1}>\u{1F389} Party</option>;\nconst t = <p>{name}\u{1F680} Fast</p>;\nconst u = <pre>\u{1F680} x</pre>;\n',
  ],
  tsx: ['const [a, setA] = useState<string>("\u{1F680} x");\nconst id = <T,>(x: T) => x;\nconst g = <T extends object>(x: T): Array<T> => [x];\nexport const C = () => <Foo<string> a={(x) => x > 1}>Plain words</Foo>;\n'],
  js: ['export const css2 = "a{height:100vh}";\nif (a < b) c = d / e; // \u{1F680}\nconst t = `${a}/${b}`;\nel.style.cssText = "height:100vh;font-size:9px;transition:opacity 1s ease-in";\n'],
  vue: ['<script setup>\nconst a = "<p>\u{1F680} x</p>"\n</script>\n<template>\n  <li v-for="x in xs" :key="x.id" @click="a > b">{{ x > 1 ? "\u{1F680} a" : "b" }} loaf</li>\n  <button>\u2192</button>\n</template>\n<style scoped>\n.a { transition: all .2s; max-height: 100vh; }\n</style>\n'],
  svelte: ['<script>\n  let a = `\u{1F680} x`;\n</script>\n{#if a > 1 && b < 2}\n  <p class="x {a ? \'h-screen\' : \'\'}">{a} loaves</p>\n{:else}<p>None</p>{/if}\n<div style="height:{h}px" on:click={() => (a = b > c)} />\n<style>.a{transition:opacity .1s var(--ease-in)}</style>\n'],
  astro: ['---\nimport X from "./X.astro";\nconst a = ["\u{1F680} x"]; // it\'s\n---\n<!-- \u{1F680} --><X {...Astro.props} />\n<ul>{a.map((x) => <li class="h-screen">{x} loaf</li>)}</ul>\n<style>.a{max-height:100vh}</style>\n'],
  md: [
    '---\ntitle: \u{1F680} Tool\n---\n\n# Tool\n\n```sh\n\u{1F680} npm i\n```\n\n~~~\n# \u{1F680} x\n~~~\n\n````md\n```\n- \u{1F680} x\n```\n- \u{1F680} y\n````\n\nRun `\u{1F680} go` now.\n\n    \u{1F680} indented code\n',
    '| Linux | \u2705 |\n| --- | --- |\n| Mac | \u274C |\n\n- \u2705 Works\n- \u26A0\uFE0F Careful\n',
    '- [Install](#-install)\n- [Use](#%EF%B8%8F-use)\n\n## \u{1F680} Install\n\nText\n\n## \u2699\uFE0F Use\n',
    'I \u2764\uFE0F bread and React with \u{1F44D} to vote\n\n\u{1F680} - not a list\n\n\u{1F680} # not a heading\n\n\u{1F680} [x]: https://a.b\n\n- \u{1F680} [ ] not a task\n\n\u{1F680} 1. no\n',
    '<h1 align="center">\u{1F680} Tool</h1>\n<!--\n- \u{1F680} x\n-->\n<pre>\n\u{1F680} y\n</pre>\n\nEnds with two spaces  \nnext\n',
    'Press \u2192 to go. \u00A9 2026, \u2122, \u2713 and \u2605.\n',
  ],
};
const EXT = { scss: 'css' };

test('fix leaves good code alone, in every language', () => { for (const [k, l] of Object.entries(GOOD)) for (const s of l) same(s, EXT[k] || k); });
test('fix leaves good code alone when it is minified onto one line', () => { for (const s of [...GOOD.html, ...GOOD.css]) { const m = s.replace(/\s*\n\s*/g, ''); same(m, GOOD.css.includes(s) ? 'css' : 'html'); } });

// ---- What each fix does, exactly. ----
const FIXES = [
  ['html', '<h2>\u{1F680} Fast bread</h2>', '<h2>Fast bread</h2>'],
  ['html', '<p><b>\u{1F680}&nbsp;Fast</b> bread</p>', '<p><b>Fast</b> bread</p>'],
  ['html', '<p>We open today! \u{1F389}\u{1F680}</p><a>Terms</a> and', '<p>We open today! </p><a>Terms</a> and'],
  ['html', '<p>\u{1F469}\u{1F3FD}\u200D\u{1F4BB} Staff</p><p>\u{1F3F4}\u{E0067}\u{E0062}\u{E007F} Leeds</p>', '<p>Staff</p><p>Leeds</p>'],
  ['html', '<a href="/x">See the menu \u2192</a>', '<a href="/x">See the menu</a>'],
  ['html', '<a href="/x">See the menu &rarr; </a>or call', '<a href="/x">See the menu </a>or call'],
  ['html', '<button>\n  Book a table&nbsp;\u2192\n</button>', '<button>\n  Book a table\n</button>'],
  ['html', '<p style="font-size:9px">a</p><p style=\'color:#111;font-size: 11.5px !important\'>b</p>', '<p style="font-size:13px">a</p><p style=\'color:#111;font-size: 13px !important\'>b</p>'],
  ['html', '<html lang="en"><!-- <head> --><head class="x"><meta charset="utf-8"><title>a</title></head></html>', '<html lang="en"><!-- <head> --><head class="x"><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1"><title>a</title></head></html>'],
  ['css', '.a{height:100vh}.b{min-height: 100vh !important}.c{max-height:100vh}', '.a{height:100svh}.b{min-height: 100svh !important}.c{max-height:100vh}'],
  ['css', '.a{transition:opacity .2s ease-in,transform .2s ease-in}', '.a{transition:opacity .2s ease-out,transform .2s ease-out}'],
  ['css', '.a { color: #111; // was font-size: 9px\n  .b { font-size: 9px; } }', '.a { color: #111; // was font-size: 9px\n  .b { font-size: 13px; } }'],
  ['jsx', 'export const A = () => <h2>\u{1F680} Fast {name}</h2>;', 'export const A = () => <h2>Fast {name}</h2>;'],
  ['jsx', 'const B = styled.div`height:100vh;font-size:${n}px;.x{font-size:9px}`;', 'const B = styled.div`height:100svh;font-size:${n}px;.x{font-size:13px}`;'],
  ['vue', '<template><a>See it \u2192</a></template><style>.a{height:100vh}</style>', '<template><a>See it</a></template><style>.a{height:100svh}</style>'],
  ['svelte', '{#if a}<h2>\u{1F680} Fast</h2>{/if}', '{#if a}<h2>Fast</h2>{/if}'],
  ['astro', '---\nconst a = 1;\n---\n<ul>{x.map((y) => <li>\u{1F680} Fast {y}</li>)}</ul>', '---\nconst a = 1;\n---\n<ul>{x.map((y) => <li>Fast {y}</li>)}</ul>'],
  ['md', '## \u{1F680} Install\n\n- \u2728 **Quick** start\n- plain\n\nDone! \u{1F389}  \nNext', '## Install\n\n- **Quick** start\n- plain\n\nDone!  \nNext'],
];
test('each fix makes exactly the change it names', () => { for (const [ext, a, b] of FIXES) assert.equal(fix(a, ext), b); });

test('fixing twice changes nothing more, and only the named words go', () => {
  const words = (s) => s.replace(/<(script|style)\b[\s\S]*?<\/\1>|<[^>]+>/g, ' ').replace(/&nbsp;|&rarr;|\u2192|\p{Extended_Pictographic}|[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]|\s/gu, '');
  for (const [ext, a] of [...FIXES, ...Object.entries(GOOD).flatMap(([k, l]) => l.map((s) => [EXT[k] || k, s]))]) { const b = fix(a, ext), r = check(b, ext, { fix: true }); assert.equal(r.text, b, a); assert.deepEqual(r.fixed, []); assert.ok(!r.found.some((f) => f.fixable), a); if (ext === 'html' || ext === 'md') assert.equal(words(b), words(a)); }
});

test('review 7: transition:all in a style attribute no longer repeats the page', () => { same('<a style="transition:all .3s">Link</a> <p>text</p>'); assert.ok(ids('<a style="transition:all .3s">Link</a>').includes('transition-all')); });
test('review 8: removing one emoji leaves the rest of the page, scripts and code alone', () => {
  assert.equal(fix('<p>\u{1F680} Bread</p><p><a>Terms</a> and <b>x</b></p><script>let a = "\u{1F680} z"</script>'), '<p>Bread</p><p><a>Terms</a> and <b>x</b></p><script>let a = "\u{1F680} z"</script>');
  assert.equal(fix('- \u{1F680} Fast\n\n```\n\u{1F680} x\n```\n', 'md'), '- Fast\n\n```\n\u{1F680} x\n```\n');
});
test('review 18: no empty buttons, no 13px where text is hidden, no shifted full-bleed layout', () => {
  same('<button aria-label="Next">\u2192</button>'); same('.a{font-size:0px}', 'css'); same('.a{width:100vw}', 'css');
  assert.deepEqual(ids('<div role="button" onclick="x()">a</div>'), []); assert.deepEqual(ids('See [your account][acc] and [your account](/x).\n', 'md'), []);
});

test('the motion fix ends an animation instead of hiding what it was about to show', () => {
  const s = page('<p>Hi</p>', '.a{opacity:0;animation:in 1s forwards}@keyframes in{to{opacity:1}}'), r = fix(s); assert.notEqual(r, s); assert.doesNotMatch(r, /animation:none/); assert.match(r, /animation-duration:\.01ms!important/); assert.ok(r.indexOf('reduced-motion') < r.indexOf('</style>'));
  assert.match(fix('body{margin:0}\n@keyframes x{to{left:0}}', 'css'), /\n@media \(prefers-reduced-motion/);
  for (const x of ['<script>const a="</style>"</script>' + page('', '@keyframes x{to{left:0}}'), page('<svg><style>b{}</style></svg>', '@keyframes x{to{left:0}}')]) { const y = fix(x), i = y.indexOf('@media (pref'); assert.ok(i > x.indexOf('@keyframes') && i < x.indexOf('@keyframes') + 40); }
  const j = page('<script>function f(){x++;requestAnimationFrame(f)}f()</script>'); assert.ok(ids(j).includes('motion-guard')); same(j); // CSS cannot stop a script
  assert.deepEqual(ids(page('<script>requestAnimationFrame(() => el.focus())</script>')), []);
});

// ---- Right answers on real pages. ----
test('good pages are not accused', () => {
  const none = (s, ext = 'html') => assert.deepEqual(check(s, ext).found.map((f) => `${f.id}: ${f.near}`), [], s);
  for (const b of ['<p>Grow your company with one loan officer.</p><label>Company name <input name="c"></label>', '<p>One stop from Victoria. Unlock your bike with the app. Funds for the next generation of bakers.</p>', '<p>Open Mon. Wed. Fri. from seven.</p>', '<h1>Bread <span class="sr-only">from Leeds</span></h1>', '<h1><i class="icon"></i>Bread</h1>', '<img src="a.png" alt>', '<img data-src="x.png" src="" alt="Loaf">', '<table><tr><td>01</td><td>02</td><td>03</td></tr></table>', '<div aria-hidden="true" onclick="close()"></div>', '<p>Write <code>transition: all</code> and <code>seamless</code>.</p>', '<h1><span class="section-number">2.1</span> Ovens</h1>', '<img id="big" src="" alt="">', '<p>Call 555 0100 or \u260E 555 0101.</p>', '<a class="rounded-lg">a</a><a class="rounded-lg">b</a><a class="rounded-lg">c</a>', '<div class="card-grid"><div class="card">a</div><div class="card">b</div></div>', '<ul><li class="card">a<li class="card">b</ul>']) none(page(b));
  for (const s of ['.a{backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}', '.a{border-left:3px solid #111;border-radius: 0}', '.a{box-shadow:0 0 40px rgba(0,0,0,.2)}', 'button:focus{outline:none;box-shadow:0 0 0 3px #0a5}', '[tabindex="-1"]{outline:none}', '.b:disabled{color:#999;background:#eee}', '.a{color:#999;color:#111;background:#fff}', '.fade-in{opacity:0;animation:in 1s forwards}@media (prefers-reduced-motion:reduce){.fade-in{animation:none}}', '.js .reveal{opacity:0}', 'body{font-family:Georgia,serif}.note{background:#fffef7}', 'html{font-size:62.5%}.a{font-size:1.4rem}', 'a{outline:0.5px solid #111}']) none(s, 'css');
  none('const A = () => <img src={a} {...props} />;\nconst B = () => <button className="focus:outline-none focus:ring-2">Order bread</button>;\nconst C = () => <div className="h-4 w-20 bg-gray-200 animate-pulse" />;\n', 'jsx');
  none('# Tool\n\n```\nseamless \u{1F680}\n```\n\nRead [your account][a].\n\n[a]: https://x.y\n', 'md');
});

test('generated-looking pages are caught, however they are written', () => {
  const has = (s, ext, ...w) => { const f = ids(s, ext); for (const x of w) assert.ok(f.includes(x), `${x} missed in ${s.slice(0, 120)} (${f})`); };
  has(':root{--a:#6366f1;--b:#8b5cf6}.h{background:linear-gradient(135deg,var(--a),var(--b))}', 'css', 'purple-gradient');
  has(':root{--font-sans:Inter,sans-serif}', 'css', 'default-font'); has('body{font:16px/1.5 "Inter",sans-serif}', 'css', 'default-font'); has('import { Inter } from "next/font/google";', 'tsx', 'default-font');
  has('.a{letter-spacing:.12em;color:red;text-transform:uppercase}', 'css', 'caps-label'); has('.a{box-shadow:0 0 40px #6366f1}', 'css', 'glow'); has('.a{box-shadow:0 0 40px rgba(99,102,241,.5)}', 'css', 'glow');
  has('.a{color:rgb(160,160,160);background:white}', 'css', 'low-contrast'); has('.a{font-size:.6rem}', 'css', 'tiny-text'); has('.a{font:11px/1 Arial}', 'css', 'tiny-text'); has('[data-reveal]{opacity:0}', 'css', 'hidden-reveal'); has('a:focus{outline:none}', 'css', 'no-focus');
  has('<div class="icon">\u{1F680}</div><h1>Build <span class="text-indigo-500">faster</span></h1><a><span>Learn more</span> <span>\u2192</span></a>', 'html', 'emoji-icon', 'accent-word', 'vague-button', 'arrow-button');
  has('<link rel="icon" href="data:image/svg+xml,<svg><text>\u{1F680}</text></svg>">', 'html', 'emoji-icon'); has('<div class="card"><p>a</p><div><div class="stat-card">b</div></div></div>', 'html', 'nested-cards');
  has('<footer>\u00A9 2026 Your Company</footer><p>[Your name]</p>', 'html', 'filler'); has('<img src="https://picsum.photos/200">', 'html', 'empty-image', 'no-alt');
  const jsx = 'const F = [{ icon: "\u{1F680}", title: "Seamless sync", description: "Unlock your potential" }];\nexport const P = () => <div className="min-h-screen"><h1 className="bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500">Hi</h1>{F.map((f) => <div onClick={go} className={cn("transition-all", x)}>{f.title}</div>)}<button className="focus:outline-none" style={{ transition: "all .3s", fontSize: "10px" }}>Get started</button></div>;\n';
  has(jsx, 'jsx', 'emoji-icon', 'buzzword', 'purple-gradient', 'gradient-text', 'full-height', 'transition-all', 'fake-button', 'no-focus', 'vague-button', 'tiny-text');
  has('<template><div @click="go">Order</div></template>', 'vue', 'fake-button'); has('<div on:click={go}>Order</div>', 'svelte', 'fake-button'); has('.a{@apply uppercase tracking-widest;}', 'css', 'caps-label');
  assert.deepEqual(check('a\nb\n<img src="x">\n<img src="y">\n', 'html').found.find((f) => f.id === 'no-alt').lines, [3, 4]);
});

// ---- Time. Processor time, not the clock, so a busy machine does not fail the test, and the best of three tries. ----
// Ordinary files are 2 MB. Hostile ones are 300 KB: about 0.1 s when time grows with size, and far past the limit when it grows with the square.
const rep = (s, n) => s.repeat(Math.ceil(n / s.length)), H = 3e5;
const cost = (max, f) => { let best = Infinity; for (let i = 0; i < 3 && best > max; i++) { const a = process.cpuUsage(); f(); best = Math.min(best, process.cpuUsage(a).user / 1000); } return best; };
const NORMAL = [
  ['html', rep('<section class="feature"><h2>Opening hours</h2>\n<p style="color:#222">We bake at four.</p>\n<a href="/x">See the bread</a></section>\n', 2e6)],
  ['html', `<html><head><style>${rep('.a{color:#111;background:#fff;box-shadow:0 1px 2px #000}', 4e5)}</style></head>${rep('<div class="card"><p>We bake at four.</p><button>Order</button></div>', 16e5)}`],
  ['css', rep('.a>li{color:#111;background:#fff;border-radius:4px}', 2e6)],
  ['md', rep('## Install it\n\nReads a [file](http://x.y/z) and prints `size` today.\n\n- one\n', 2e6)],
  ['jsx', rep('export function F({a}) {\n  return <section className="p-4">{a.map((x) => <li key={x.id}>We bake {x.name}</li>)}</section>;\n}\n', 2e6)],
];
const HOSTILE = {
  html: ['<h1>', '<h1><em>', '<h1>a <em>b</em></h1>', '<a ', '<a>', '<button', '<img ', '<img src="">\n', '<div onclick=', '<div class="card">', 'class="card ', 'class="card" ', '<!--', '<style>', '<script>', '<svg>', '<', '>    ', '<a b="', '<html', '<button>Learn more \u2192</button>\n', '<p>\u{1F680} Fast</p>\n', '\u{1F680} ', '{{ ', '1,', '&nbsp;', ['<a>x', ' ', '\u2192'], ['<a>x', '&nbsp;', '\u2192</a>'], ['<p class="', 'uppercase ', '">'], ['<p style="box-shadow:', '0 0 20px(', '">']],
  css: ['{', '}', 'a{', '/*', '/**/', '"', '"\\', '"\n', '(', 'url(', '//', '#{', ':', '\n', 'background:linear-gradient(', 'box-shadow:0 0 20px ', 'transition:', 'font-family:', '.reveal', '.fade-in{', '@media ', 'a:hover,', '.a{transition:all .2s;height:100vh;font-size:9px;outline:none;animation:x 1s ease-in;width:100vw}\n', ...['text-transform:uppercase;', 'letter-spacing:.1em;', 'border-left:4px solid red;', 'border-radius:4px;', 'height:100vh;', 'outline:none;', '--a:var(--b);', 'color:#999;background:#fff;'].map((x) => ['a{', x, '}']), ['', 'a,', '{opacity:0}'], ['a{background:linear-gradient(', 'var(--a', ')}'], ['a{transition:', 'ease-in ', '}'], ['a{box-shadow:', '0 0 20px ', '}']],
  md: ['\n', ' ', 'a', '[your', '![', '](', '<a', '<a b ', '[a](b ', '`', '```', '```\n', '~~~\n', 'ab \u00B7 ', '1.', '1,', 'seamless ', 'seamless\n', 'take ', 'not just ', 'No ', 'Abc. ', 'trusted by ', '- \u{1F680} Fast\n', '\u{1F680}', '## Get Things Done\n', '---\n', '<pre>', '<!--', '$$', 'a\u2014b ', ['No ', 'a', ''], ['synerg', 'a', '']],
  jsx: ['"\\', '"\'', '`', '`${', '{', '}', '(', '=/[', '=/a', ' /', '(<a', '(<a>', '(<a b={', '(<a>{', '/*', '/**/<', '/**/', 'a:"b" ', 'a', 'import {', 'styled.a`', '`a:b${c}`', ['"', 'border-l-4 ', '"']],
  svelte: ['{#', '<a {', '{/'], vue: ['{{', '<a :class="'], astro: ['{<a>', '---\n'],
};
test('a 2 MB file takes about a second', () => { for (const [ext, s] of NORMAL) { const ms = cost(4000, () => check(s, ext)); assert.ok(ms < 4000, `${ext} ${ms | 0} ms`); } });
test('no input makes a rule or a fix hang', () => {
  const slow = []; for (const [ext, l] of Object.entries(HOSTILE)) for (const x of l) { const s = Array.isArray(x) ? x[0] + rep(x[1], H) + x[2] : rep(x, H), ms = cost(2500, () => check(s, ext, { fix: true })); if (ms > 2500) slow.push(`${ext} ${JSON.stringify(x)}: ${ms | 0} ms`); }
  assert.deepEqual(slow, []);
});
test('every rule names itself once and says what to do', () => { assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length); for (const r of RULES) assert.ok(r.say && (r.find || r.re) && r.on.length, r.id); });
