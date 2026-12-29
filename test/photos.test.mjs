import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { call, TOOLS } from '../lib/tools.mjs';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { contrast, mix, veil } from '../lib/color.mjs';
import { picture } from '../lib/files.mjs';
import { readBrand } from '../lib/brand.mjs';
import { site } from '../lib/site.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-photos-')); test.after(() => fs.rmSync(root, { recursive: true, force: true }));
const png = (w, h) => { const b = Buffer.alloc(33); b.write('\x89PNG\r\n\x1a\n', 'latin1'); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const jpg = (w, h) => { const b = Buffer.alloc(40); Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 8, 0, 0, 0, 0, 0, 0, 0xff, 0xc2, 0, 17, 8]).copy(b); b.writeUInt16BE(h, 17); b.writeUInt16BE(w, 19); return b; };
const webp = (kind, put) => { const b = Buffer.alloc(40); b.write('RIFF'); b.write('WEBP', 8); b.write(kind, 12); put(b); return b; };
const svg = (a) => `<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" ${a}><script>alert(1)</script></svg>`;
let n = 0; const project = (files = {}) => { const d = path.join(root, `p${n++}`); for (const [f, body] of Object.entries({ 'logo.svg': svg('viewBox="0 0 200 50"'), 'img/hero.jpg': jpg(1600, 900), 'a.png': png(800, 600), 'b.png': png(80, 60), ...files })) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), body); } return d; };
const read = (d, f = 'index.html') => fs.readFileSync(path.join(d, f), 'utf8'), body = (h) => h.slice(Math.max(0, h.indexOf('<body>'))).replace(/<script[\s\S]*?<\/script>/g, ''), hero = (h) => body(h).split('<main>')[0], imgs = (h) => body(h).match(/<img [^>]*>/g) || [];
const item = (t, image) => ({ title: t, text: `${t} text.`, ...(image && { image }) }), page = (image, features = [item('One'), item('Two'), item('Three')]) => ({ hero: { title: 'Bread by seven', text: 'We bake at four.', ...(image && { image }) }, features, visit: { address: '1 Mill Lane' } });
const make = (dir, look, content, more = {}) => call('make', { dir, brand: { name: 'Oat', what: 'bakery', look, ...more }, site: content });
// Both heroes of every look: the art number decides which one a name gets.
const everyHero = (f) => { for (const look of Object.keys(LOOKS)) for (const art of [2, 3]) f(look, art); };

test('a hero photo stands in place of the canvas and the 3D scene, in both heroes of every look', () => {
  everyHero((look, art) => {
    const dir = project(), at = `${look} ${art}`, plain = hero((make(dir, look, page(), { art }), read(dir))); assert.match(plain, /<canvas/, at);
    const said = make(dir, look, page({ src: 'img/hero.jpg', alt: 'A tray of loaves' }), { art }), h = read(dir);
    assert.doesNotMatch(hero(h), /<canvas|gb-frame/, at); assert.doesNotMatch(h, /data-s=|gb3|three@/, at); assert.doesNotMatch(said, /left out:|No alt|Not shown/, at);
    assert.deepEqual(imgs(hero(h)), ['<img src="img/hero.jpg" alt="A tray of loaves" width="1600" height="900" class="art" fetchpriority="high">'], at);
  });
});

const COLORS = ['', '#ffff00', '#000000', '#ffffff', '#7a1fa2', '#8899aa', '#00a86b', '#ff0044', '#808080'];
test('hero words over a photo keep 4.5:1 on any picture, in any brand colour', () => {
  const shades = ['#ffffff', '#000000', '#808080', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff', ...Array.from({ length: 60 }, (_, i) => '#' + ((i * 2654435761) >>> 8 & 0xffffff).toString(16).padStart(6, '0'))], pics = new Map([['a.png', { url: 'a.png', size: [8, 6] }]]), seen = new Set();
  everyHero((look, art) => { for (const color of COLORS) for (const product of [undefined, [{ name: 'Row' }]]) {
    const l = resolve({ look, color }), at = `${look} ${art} ${color}`, h = site(l, { name: 'Oat', art }, { ...page({ src: 'a.png' }), product }, pics), kind = /class="hero (\w+)/.exec(h)[1], css = h.slice(h.indexOf('<style>'), h.indexOf('</style>'));
    // Only a picture that is a direct child of the hero lies behind its words; elsewhere it has a box of its own.
    if (!/<div class="hero [^"]*"><img/.test(h)) { assert.doesNotMatch(css, /--veil/, at); assert.match(hero(h), /<div class="pic"><img|<div class="cloth"><div><img/, at); continue; }
    seen.add(kind); assert.doesNotMatch(h, /class="hero [^"]*(?:bench|valance)/, at); const [, share] = /--veil:color-mix\(in srgb,var\(--hero\) (\d+)%,transparent\)/.exec(css);
    for (const p of shades) assert.ok(contrast(mix(p, l.heroBg, share / 100), l.heroInk) >= 4.5, `${at} on ${p}: ${contrast(mix(p, l.heroBg, share / 100), l.heroInk)}`);
    // The veil is solid wherever words can stand: the whole header down to its padding, and the words' own box.
    assert.ok(css.includes('.nav{position:relative;z-index:3;display:flex;align-items:center;gap:28px;padding:22px var(--g)}') && css.includes('.hero .nav{background:linear-gradient(var(--veil) calc(100% - 22px),transparent)}'), at);
    if (kind === 'stage') assert.ok(css.includes('.stage .copy>*{max-width:min(730px,54vw)}') && css.includes('--e:calc(var(--g) + min(730px,54vw) + 12px)') && css.includes('var(--veil) var(--e)') && css.includes('.stage>.art{z-index:-2}'), at);
    else assert.ok(css.includes('padding-top:var(--pt);background:linear-gradient(transparent,var(--veil) calc(var(--pt) - 12px))'), at);
  } });
  assert.deepEqual([...seen].sort(), ['curtain', 'stage']);
});
test('the veil is never thinner than the words need', () => {
  for (const [bg, fg] of [['#22040a', '#fbe3e2'], ['#c9ced2', '#0b0c10'], ['#6b6b6b', '#ffffff'], ['#777777', '#ffffff']]) { const t = veil(bg, fg); for (const p of ['#ffffff', '#000000']) assert.ok(t === 1 || contrast(mix(p, bg, t), fg) >= 4.5, `${bg} ${t}`); }
  assert.ok(veil('#6b6b6b', '#ffffff') > veil('#22040a', '#fbe3e2'));
});

test('feature photos hang where a look has a place, and the reply names the rest', () => {
  const F = [item('One', 'a.png'), item('Two', { src: 'b.png', alt: 'Two loaves' }), item('Three', 'a.png'), item('Four'), item('Five', 'b.png')], places = { alloy: [0], velvet: [0, 1, 2], orchard: [0] };
  for (const look of Object.keys(LOOKS)) {
    const dir = project(), said = make(dir, look, page('img/hero.jpg', F)), h = body(read(dir)).split('<main>')[1], on = places[look] || [], off = [0, 1, 2, 4].filter((i) => !on.includes(i));
    assert.equal(imgs(h).length, on.length, look); for (const x of imgs(h)) assert.match(x, /loading="lazy"/); assert.ok(said.includes(`Not shown, because no slot takes them: ${off.map((i) => `features.${i}.image`).join(', ')}.`), said);
    assert.doesNotMatch(call('make', { dir, set: { 'site.hero.text': 'Other words.' } }), /Not shown/); assert.equal(imgs(body(read(dir)).split('<main>')[1]).length, on.length);
  }
  // The one patch cut from a picture follows the item it belongs to, and is only announced when it says something.
  const dir = project(); make(dir, 'orchard', page(null, [item('One'), item('Two'), item('Three', { src: 'b.png', alt: '$& Loaves' })])); assert.match(read(dir), /Three text\.<\/p><\/li><li class="cut" style="[^"]*"><img src="b\.png" alt="\$&amp; Loaves"/);
  make(dir, 'orchard', page(null, [item('One', 'b.png')])); assert.match(read(dir), /class="cut" aria-hidden="true"/);
  make(dir, 'alloy', page(null, [item('One', { src: 'b.png', alt: '$& $1 $`' })])); assert.match(read(dir), /alt="\$&amp; \$1 \$`"/);
});

test('missing alt text is asked for in one line, and set supplies it', () => {
  const dir = project(), said = make(dir, 'velvet', page('img/hero.jpg', [item('One', 'a.png'), item('Two', { src: 'b.png', alt: 'Known' })]));
  assert.equal(said.split('\n').filter((x) => /alt text/.test(x)).join(), 'No alt text yet for site.hero.image, site.features.0.image. Say in a few words what each shows and send it with set, as "site.hero.image.alt".'); assert.match(read(dir), /<img src="img\/hero\.jpg" alt=""/);
  const r = call('make', { dir, set: { 'site.hero.image.alt': 'A tray', 'site.features.0.image.alt': 'A loaf' } }); assert.doesNotMatch(r, /alt text/); assert.match(read(dir), /hero\.jpg" alt="A tray"/); assert.match(read(dir), /a\.png" alt="A loaf"/);
  assert.match(call('make', { dir, kind: 'site', set: { 'hero.image': 'a.png' } }), /No alt text yet for hero\.image\. .* as "hero\.image\.alt"\./);
});

test('a path that cannot be used leaves the artwork and one line, and never stops the page', () => {
  const dir = project({ 'notes.txt': 'x', 'fake.png': '<html>', 'empty.jpg': '', 'photo.svg': jpg(1, 1), 'dir.png/x': '' }), out = path.join(root, 'secret.png'); fs.writeFileSync(out, png(5, 5)); fs.symlinkSync(out, path.join(dir, 'link.png')); fs.symlinkSync(root, path.join(dir, 'up')); fs.symlinkSync('a.png', path.join(dir, 'in.png'));
  for (const [src, why] of [['../secret.png', /outside the project folder/], [out, /outside/], ['link.png', /link to a place outside/], ['up/secret.png', /link to a place outside/], ['none.png', /does not exist/], ['notes.txt', /not an svg, png, jpg or webp/], ['notes.txt/a.png', /does not exist/], ['a.gif', /not an svg/], ['.', /not an svg/], ['dir.png', /not a file/], ['fake.png', /does not hold a picture/], ['empty.jpg', /does not hold a picture/], ['photo.svg', /does not hold a picture/], ['https://x.example/a.png', /web address/], ['//x.example/a.png', /web address/], ['data:image/png;base64,' + 'A'.repeat(9000) + '.png', /web address/], ['file:///etc/a.png', /web address/], ['javascript:a.png', /web address/]]) {
    const r = make(dir, 'velvet', page(src, [item('One', { src, alt: 'x' })]), { logo: src }), h = read(dir), at = src.slice(0, 40), line = r.split('\n').filter((x) => /left out/.test(x) && !/^To correct/.test(x));
    assert.equal(line.length, 2, r); assert.match(line[0], /^The logo was left out: /, at); assert.match(line[1], /^Pictures left out: hero\.image \(.*\), features\.0\.image \(.*\)\.$/, at); for (const x of line) { assert.match(x, why, at); assert.ok(x.length < 400, at); }
    assert.equal(imgs(h).length, 0, at); assert.match(hero(h), /<canvas/, at); assert.match(h, /<a class="logo" href="#top">Oat</, at); assert.doesNotMatch(read(dir, 'DESIGN.md'), /^logo:/m, at); assert.doesNotMatch(h, /secret|data:image\/png|x\.example/, at);
  }
  make(dir, 'velvet', page('in.png')); assert.equal(imgs(read(dir)).length, 1, 'a link that stays inside the folder is fine');
  // One bad picture does not take the good ones with it, and it appears once the file is there.
  assert.match(make(dir, 'velvet', page('late.png', [item('One', 'a.png')])), /Pictures left out: hero\.image \(late\.png does not exist in the project folder\)\./); assert.deepEqual(imgs(read(dir)).map((x) => /src="([^"]*)/.exec(x)[1]), ['a.png']);
  fs.writeFileSync(path.join(dir, 'late.png'), png(4, 3)); call('brand', { dir }); assert.match(hero(read(dir)), /<img src="late\.png"/);
});

test('names, paths and alt text are escaped, and an svg is never put into the page', () => {
  const odd = `it's a "photo" & <b> #1 50%?.png`, dir = project({ [odd]: png(3, 2), 'x:y é.png': png(3, 2) }), x = '"><script>alert(1)</script><img src=x onerror=alert(1)>';
  make(dir, 'velvet', page({ src: odd, alt: x }, [item('One', { src: './img/../x:y é.png', alt: x })]), { name: x, logo: 'logo.svg' }); const h = read(dir);
  assert.match(h, /<img src="it&#39;s%20a%20%22photo%22%20%26%20%3Cb%3E%20%231%2050%25%3F\.png"/); assert.match(h, /<img src="x%3Ay%20%C3%A9\.png"/); assert.match(h, /<a class="logo" href="#top"><img src="logo\.svg"/);
  assert.doesNotMatch(h, /<script>alert|<img src=x|viewBox="0 0 200 50"/); assert.equal(imgs(h).length, 3);
  const { url } = picture(dir, odd); assert.equal(decodeURIComponent(url), odd);
  const said = call('brand', { dir, logo: odd }); assert.doesNotMatch(said, /left out/); assert.equal(readBrand(dir).logo, odd); assert.match(read(dir), /<a class="logo" href="#top"><img src="it&#39;s/);
});

test('width and height come from the first bytes', () => {
  const vp8 = (b) => { b.writeUInt16LE(320, 26); b.writeUInt16LE(200, 28); }, F = { 'p.png': [png(12, 34), [12, 34]], 'j.JPEG': [jpg(640, 480), [640, 480]], 'x.webp': [webp('VP8X', (b) => { b.writeUIntLE(1999, 24, 3); b.writeUIntLE(999, 27, 3); }), [2000, 1000]], 'l.webp': [webp('VP8L', (b) => b.writeUInt32LE((99 << 14 | 299) >>> 0, 21)), [300, 100]], 'y.webp': [webp('VP8 ', vp8), [320, 200]], 'w.svg': [svg('width="120px" height="40"'), [120, 40]], 'v.svg': [svg('width="100%" viewBox="0 0 64.4,32"'), [64, 32]], 'none.svg': [svg(''), null], 'cut.jpg': [jpg(6, 4).subarray(0, 10), null], 'loop.jpg': [Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(3e5, 0xff)]), null] }, dir = project(Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v[0]])));
  for (const [f, [, size]] of Object.entries(F)) assert.deepEqual(picture(dir, f).size, size, f);
});

test('the logo stands for the name on the site, app, dashboard and document', () => {
  const rest = { app: { title: 'Orders', fields: [{ name: 'Who' }], rows: [['Ada']] }, dashboard: { title: 'Up', kpis: [{ label: 'a', value: '1' }] }, doc: { title: 'Plan', sections: [{ title: 'S', text: 'x' }] }, readme: { tagline: 't' }, game: { words: ['a', 'b'] } };
  for (const look of Object.keys(LOOKS)) {
    const dir = project(), said = call('make', { dir, brand: { name: 'Oat & Rye', what: 'bakery', look, logo: 'logo.svg' }, site: page(), ...rest }); assert.doesNotMatch(said, /left out:/);
    for (const [f, at] of [['index.html', /<a class="logo" href="#top"><img [^>]*><\/a><nav/], ['app.html', /<header><strong><img [^>]*><\/strong>/], ['dashboard.html', /<p class="bn"><strong><img [^>]*><\/strong>/], ['document.html', /<p class="bn"><img [^>]*><\/p>/]]) { const h = read(dir, f); assert.match(h, at, `${look} ${f}`); const [x, ...more] = imgs(h); assert.equal(more.length, 0); assert.match(x, /src="logo\.svg" alt="Oat &amp; Rye" width="200" height="50" style="[^"]*height:1\.\d+em/, f); }
    for (const f of ['game.html', 'README.md']) assert.doesNotMatch(read(dir, f), /logo\.svg/); assert.match(read(dir, 'DESIGN.md'), /^logo: "logo\.svg"$/m);
  }
});

test('restyling keeps the logo and the photos, and says what the new look cannot show', () => {
  const dir = project(); make(dir, 'velvet', page({ src: 'img/hero.jpg', alt: 'Loaves' }, [item('One', { src: 'a.png', alt: 'One' })]), { logo: 'logo.svg' });
  for (const look of ['oxblood', 'press', 'alloy']) { const r = call('brand', { dir, look }), h = read(dir); assert.match(h, /<a class="logo" href="#top"><img src="logo\.svg"/); assert.match(hero(h), /<img src="img\/hero\.jpg" alt="Loaves"/); assert.equal(/The \w+ look has no place for features\.0\.image\./.test(r), look !== 'alloy', r); assert.equal(imgs(h).length, look === 'alloy' ? 3 : 2); }
  assert.match(call('brand', { dir, logo: 'gone.svg' }), /The logo was left out: gone\.svg does not exist/); assert.equal(readBrand(dir).logo, 'logo.svg');
  fs.renameSync(path.join(dir, 'logo.svg'), path.join(dir, 'old.svg')); const r = call('brand', { dir, color: '#7a1fa2' }); assert.equal(r.match(/The logo was left out/g).length, 1); assert.match(read(dir), /<a class="logo" href="#top">Oat</);
  call('brand', { dir, logo: path.join(dir, 'old.svg') }); assert.equal(readBrand(dir).logo, 'old.svg'); call('brand', { dir, logo: '' }); assert.equal(readBrand(dir).logo, ''); assert.doesNotMatch(read(dir), /old\.svg/);
  // Someone else's DESIGN.md is not touched, so the logo is remembered beside it.
  const own = project({ 'DESIGN.md': '# Ours' }); make(own, 'press', page(), { logo: 'logo.svg' }); call('brand', { dir: own, look: 'alloy' }); assert.match(read(own), /<img src="logo\.svg"/); assert.equal(read(own, 'DESIGN.md'), '# Ours');
});

test('the command line takes --logo', () => {
  const dir = project(), cli = fileURLToPath(new URL('../cli.mjs', import.meta.url)); execFileSync(process.execPath, [cli, 'brand', '--name', 'Oat', '--look', 'press', '--logo', 'logo.svg', '--dir', dir]); assert.equal(readBrand(dir).logo, 'logo.svg');
});

test('the tool list and slots mention pictures and stay small', () => {
  const make = TOOLS.find((t) => t.name === 'make').inputSchema.properties; assert.match(make.brand.description, /logo/); assert.match(make.site.description, /hero\{[^}]*image/); assert.match(make.site.description, /features[^\]]*image/); assert.ok(TOOLS.find((t) => t.name === 'brand').inputSchema.properties.logo);
  assert.ok(JSON.stringify(TOOLS).length / 4 < 900); assert.match(call('slots', { kind: 'site' }), /"image":\{"src":"photo\.jpg","alt"/);
});

test('without a file system a page keeps its artwork, whatever the content names', () => {
  const c = page({ src: 'img/hero.jpg', alt: 'x' }, [item('One', { src: 'a.png' })]); for (const look of Object.keys(LOOKS)) { const h = site(resolve({ look }), { name: 'Oat', logo: 'logo.svg' }, c); assert.equal(imgs(h).length, 0); assert.match(hero(h), /<canvas/); }
});
