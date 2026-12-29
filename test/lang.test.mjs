import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { LOOKS, resolve } from '../lib/looks.mjs';
import { shell } from '../lib/page.mjs';
import { call } from '../lib/tools.mjs';
import { check } from '../lib/check.mjs';
import { num } from '../lib/text.mjs';
import * as W from '../lib/words.mjs';
import * as A from '../lib/app.mjs';
import * as D from '../lib/doc.mjs';
import * as B from '../lib/dashboard.mjs';
import * as R from '../lib/readme.mjs';
import { site, WORDS as SITE } from '../lib/site.mjs';
import { game, SAY } from '../lib/game.mjs';
import { BRANDS, buildBrand } from './langs.mjs';

const page = (look, o = {}) => shell(resolve({ look }), { title: 'T', css: '', body: '', ...o });
const FONTS = JSON.parse(fs.readFileSync(new URL('../lib/fonts.json', import.meta.url)));

test('a page waits for no style sheet: it carries its own font rules', () => {
  for (const [look, l] of Object.entries(LOOKS)) {
    const h = page(look); assert.doesNotMatch(h, /<link[^>]+stylesheet/, look);
    for (const f of [l.display, l.body]) {
      const at = f.css.replace(/index\.css$/, ''), rules = h.split('@font-face').slice(1).filter((r) => r.includes(at) && !r.startsWith("{font-family:'gb-signs'")); assert.ok(rules.length > 1, `${look} ${f.stack}`);
      for (const r of rules) { assert.match(r, /font-display:swap/); assert.match(r, /unicode-range:U\+/); assert.ok(f.stack.includes(/font-family:'([^']+)'/.exec(r)[1])); }
      assert.ok(rules.some((r) => /-latin-(?:wght|400)-normal\.woff2/.test(r)), 'plain letters');
    }
  }
});

test('every font a look names is in fonts.json, at the version it asks for, and matches the package', (t) => {
  const own = new URL('../tools/node_modules/', import.meta.url);
  for (const l of Object.values(LOOKS)) for (const f of [l.display, l.body]) {
    const key = f.css.split('/npm/')[1].replace('/index.css', ''), e = FONTS[key]; assert.ok(e, key);
    const file = new URL(`${key.replace(/@[^@]+$/, '')}/index.css`, own); if (!fs.existsSync(file)) continue;
    const css = fs.readFileSync(file, 'utf8'); for (const [s, range] of Object.entries(e[4])) { assert.ok(css.includes(e[2].replace('*', s)), s); assert.ok(css.replace(/\s+/g, '').includes(range), s); }
    assert.equal(Object.keys(e[4]).length, css.split('@font-face').length - 1, key);
  }
});

test('a font that is not in the list still loads', () => {
  const l = resolve({ look: 'press' }), css = 'https://cdn.jsdelivr.net/npm/@fontsource/none@1.0.0/index.css'; assert.ok(shell({ ...l, body: { ...l.body, css } }, { title: 'T', css: '', body: '' }).includes(`href="${css}"`));
});

test('data files in lib stay small enough to publish', () => { for (const f of fs.readdirSync(new URL('../lib/', import.meta.url))) assert.ok(fs.statSync(new URL(`../lib/${f}`, import.meta.url)).size < 256 * 1024, f); });

// ---- languages ----
const own = (o = {}) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-lang-')); call('brand', { dir, name: 'Test', look: 'press', ...o }); return { dir, make: (kind, content) => call('make', { dir, kind, content }), file: (f) => fs.readFileSync(path.join(dir, f), 'utf8') }; };
const seen = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
const CSV = (head, a, b) => `${head}\n` + Array.from({ length: 6 }, (_, i) => `2026-0${i + 1}-05,${a},${1000 + i * 100}\n2026-0${i + 1}-09,${b},${500 + i * 10}\n`).join('');

test('a language is read from a code or a name, and nothing else is', () => {
  for (const [a, b] of [['fr', 'fr'], ['French', 'fr'], ['pt-BR', 'pt-BR'], ['zh-Hant', 'zh-Hant'], ['Arabic', 'ar'], ['JA', 'ja']]) assert.equal(W.langOf(a), b);
  for (const x of ['Klingon', 'xx', '"><script>', '', null, {}, 7]) assert.equal(W.langOf(x), '');
  assert.throws(() => own({ lang: '"><script>alert(1)</script>' }), /not a language I know/);
  const p = own(), r = p.make('doc', { lang: '"><script>alert(1)</script>', title: 'Plan', sections: [{ title: 'a', text: 'b' }] }); assert.match(r, /not a language/i); assert.match(p.file('document.html'), /<html lang="en">/); assert.doesNotMatch(p.file('document.html'), /alert\(1\)/);
});
test('one language covers every output of a brand, and the content can override it', () => {
  const p = own({ lang: 'French' }); assert.match(p.file('DESIGN.md'), /lang: "?fr/);
  p.make('app', { title: 'Commandes', fields: [{ name: 'Client', type: 'text' }], rows: [['A']] }); p.make('doc', { title: 'Plan', summary: 'Bonjour.', sections: [{ title: 'a', text: 'b' }] });
  assert.match(p.file('app.html'), /<html lang="fr">/); assert.match(seen(p.file('app.html')), /Ajouter/); assert.match(seen(p.file('document.html')), /En bref/);
  p.make('doc', { lang: 'de', title: 'Plan', summary: 'Guten Tag.', sections: [{ title: 'a', text: 'b' }] }); assert.match(p.file('document.html'), /<html lang="de">/); assert.doesNotMatch(seen(p.file('document.html')), /En bref|In short/);
});
test('a clear script sets the language and says so; a shared one is asked for, not guessed', () => {
  for (const [t, l] of [['مرحبا بكم في المقهى', 'ar'], ['ברוכים הבאים לבית הקפה', 'he'], ['パンを焼いています', 'ja'], ['빵을 굽습니다 매일 아침', 'ko'], ['Καλημέρα σας', 'el'], ['สวัสดีครับ', 'th']]) assert.equal(W.spot(t), l);
  assert.equal(W.spot('Свежий'), 'und-Cyrl'); assert.equal(W.spot('Pain frais tous les jours'), ''); assert.equal(W.spot('The Tokyo 東京 bakery opens at nine'), '');
  const p = own(), r = p.make('doc', { title: 'パン工房のご案内', sections: [{ title: '営業時間', text: '毎日九時に開きます。' }] }); assert.match(r, /Japanese/); assert.match(p.file('document.html'), /<html lang="ja">/);
});
test('right-to-left pages: direction, isolated numbers and names, charts left to right', () => {
  const p = own({ lang: 'ar' }); p.make('doc', { title: 'خطة', summary: 'ارتفعت +7.8% مع Yasmin Roasters على +962 6 460 7100.', sections: [{ title: 'أ', text: 'ب' }] }); const h = p.file('document.html');
  assert.match(h, /<html lang="ar" dir="rtl">/); assert.match(h, /<bdi dir="ltr">(?:\+|&#43;)7\.8%<\/bdi>/); assert.match(h, /<bdi dir="ltr">Yasmin Roasters<\/bdi>/); assert.match(h, /<bdi dir="ltr">(?:\+|&#43;)962\u00a06\u00a0460\u00a07100<\/bdi>/);
  assert.equal(W.mark('<img onerror=1>', true).includes('<img'), false); for (const l of ['he', 'fa', 'ur']) assert.equal(W.tongue(resolve({ look: 'press' }), l).rtl, true);
  fs.writeFileSync(path.join(p.dir, 's.csv'), CSV('التاريخ,الفرع,المبيعات', 'عبدون', 'العبدلي')); p.make('dashboard', { csv: 's.csv', unit: 'JOD' }); const d = p.file('dashboard.html'); assert.match(d, /<bdi dir="ltr">(?:\+|&#43;)\d[\d.]*%<\/bdi>/); assert.doesNotMatch(d, /[\u200e\u200f\u061c]/);
});
test('every built-in translation has every word, and no gap the English does not fill', () => {
  for (const [kind, en] of [['app', A.WORDS], ['doc', D.WORDS], ['dashboard', B.WORDS], ['readme', R.WORDS], ['site', SITE], ['game', SAY]]) for (const lang of W.SPOKEN) {
    const { W: w, miss } = W.voice(kind, en, W.tongue(resolve({ look: 'press' }), lang)); assert.deepEqual(miss, [], `${lang} ${kind}`);
    for (const k of Object.keys(en)) { assert.ok(w[k], `${lang} ${kind}.${k}`); const gaps = (s) => s.match(/\{[\dn]?\}/g) || []; for (const g of gaps(w[k])) assert.ok(k === 'count' || gaps(en[k]).includes(g), `${lang} ${kind}.${k} ${g}`); }
  }
});
test('a language without translations takes words from the content, and marks the rest as English', () => {
  const p = own({ lang: 'sv' }), r = p.make('app', { title: 'Order', words: { add: 'Lägg till <b>' }, fields: [{ name: 'Kund', type: 'text' }], rows: [['Åsa']] }), h = p.file('app.html');
  assert.match(h, /<html lang="sv">/); assert.match(h, /Lägg till/); assert.doesNotMatch(h, /till <b>/); assert.match(h, /lang="en"/); assert.match(r, /words/);
});
test('a CSV dashboard speaks the language of the page', () => {
  for (const [lang, head, want] of [['fr', 'Date,Boutique,Ventes', /Ventes, juin 2026 : \+[\d,]+\s%/], ['de', 'Datum,Filiale,Umsatz', /Umsatz, Juni 2026: \+[\d,]+\s%/], ['ja', '日付,店舗,売上', /2026年6月/], ['es', 'Fecha,Tienda,Ventas', /jun 2026/], ['ar', 'التاريخ,الفرع,المبيعات', /يونيو 2026/], ['hi', 'तारीख,शाखा,बिक्री', /जून 2026/]]) {
    const p = own({ lang }); fs.writeFileSync(path.join(p.dir, 's.csv'), CSV(head, 'Nord', 'Sud')); p.make('dashboard', { csv: 's.csv', unit: '€' }); const t = seen(p.file('dashboard.html')).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); assert.match(t, want, lang); assert.doesNotMatch(t, /\b(?:rose|fell|average|Showing|Source: s|Lowest|Highest)\b/, lang);
  }
});
test('a total row and refunds in another language are not counted as sales', () => {
  const l = W.tongue(resolve({ look: 'press' }), 'fr'), d = B.fromCsv({ csv: 's.csv' }, 'Date,Boutique,Ventes,Statut\n2026-01-05,A,100,Payé\n2026-01-06,B,50,Remboursé\n2026-02-05,A,120,Payé\nTotal général,,270,\n', l);
  assert.equal(d.series.lines[0].values.reduce((a, b) => a + b, 0), 270); assert.match(d.caveat, /Remboursé/);
});
test('numbers are read in the digits and short forms of other languages', () => { for (const [s, n] of [['١٢٣', 123], ['१२३', 123], ['１２３', 123], ['2万', 20000], ['3億', 3e8]]) assert.equal(num(s), n); });
test('a name the drawn letters cannot spell is set as real text, whole, in the banner and the icon', () => {
  for (const [name, lang] of [['مقهى الياسمين', 'ar'], ['月見製パン', 'ja'], ['Кофейня', 'ru'], ['बेकरी', 'hi']]) { const p = own({ name, lang }); p.make('readme', { tagline: 'x' }); const s = p.file('assets/banner-light.svg'), text = [...s.matchAll(/<text[^>]*>([^<]*)/g)].map((m) => m[1]).join(' '); assert.ok(text.includes(name), name); p.make('app', { title: 'x', fields: [{ name: 'a' }], rows: [['b']] }); assert.ok(decodeURIComponent(p.file('app.html').match(/rel="icon" href="([^"]+)"/)[1]).includes(`>${[...name][0]}`), name); }
  const p = own({ name: 'Élodie Lefèvre', lang: 'fr' }); p.make('readme', { tagline: 'x' }); assert.doesNotMatch(p.file('assets/banner-light.svg'), /<text/);
});
test('joined and tall scripts get no tight spacing, no capitals and room between lines', () => {
  for (const lang of ['ar', 'hi', 'ja', 'th']) for (const look of ['signal', 'press', 'orchard', 'velvet']) { const p = own({ lang, look }); p.make('doc', { title: 'x', sections: [{ title: 'a', text: 'b' }] }); const css = p.file('document.html').match(/<style>([\s\S]*?)<\/style>/)[1]; assert.doesNotMatch(css, /letter-spacing:-|text-transform:uppercase/, `${lang} ${look}`); }
});
test('when the words are not English and nothing chose a look, the reply asks for one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-lang-')), r = call('brand', { dir, name: '月見製パン', what: '京都の小さなパン屋' }); assert.match(r, /look/); assert.match(r, /porcelain[\s\S]*signal[\s\S]*velvet/); assert.match(r, /[Cc]hoose|[Cc]all brand/);
});
test('the checker keeps English habits to English text', () => {
  const de = '## Unsere Öffnungszeiten\n\nDie Bäckerei ist für Sie da und wir backen mit Holz.\n\n## Frische Brote\n\nDas Brot ist von heute.\n\n## Unsere Backstube\n\nDer Teig ruht nicht lange.\n', ru = 'Хлеб — это просто. Мука — наша, вода — наша, соль — морская. Печь — дровяная, пекарь — один, утро — раннее.\n';
  for (const t of [de, ru]) assert.deepEqual(check(t, 'md').found.map((f) => f.id), []);
  assert.deepEqual(check('Rouge. Blanc. Rosé fin. Rouge. Blanc. Vert.', 'copy', { lang: 'fr' }).found, []); assert.ok(check('Fast. Simple. Secure.', 'copy').found.length); assert.ok(check('<html lang="en"><p>Seamless bread.</p></html>', 'html').found.some((f) => f.id === 'buzzword'));
});
test('figures stand level in headings, and orchard covers keep their own paper', () => {
  for (const look of ['velvet', 'orchard']) { const p = own({ look }); p.make('doc', { title: 'Plan', points: [{ value: '34', label: 'a' }], sections: [{ title: 'a', text: 'b' }] }); const h = p.file('document.html'); assert.match(h, /h1,h2,h3\{[^}]*lining-nums/); assert.match(h, /\.pt dd\{[^}]*lining-nums/); if (look === 'orchard') assert.match(h, new RegExp(`--cover:${LOOKS.orchard.bg}`, 'i')); }
});
test('Japanese amounts stay short, and a figure column is never pushed off a phone by the text beside it', () => {
  assert.equal(W.local(2441900, '円', 'ja', true), '244.2万円'); assert.equal(W.local(0.034, '%', 'ar-u-nu-latn').match(/[\u200e\u200f\u061c]/), null);
  const p = own({ lang: 'ja' }); p.make('doc', { title: 'x', sections: [{ title: 'a', table: { columns: ['項目', '会社', '金額'], rows: [['電気', '株式会社ひかり電設', '1,840,000円']] } }] }); assert.match(p.file('document.html'), /<td class="w">株式会社ひかり電設/);
});
test('the built studio carries the font rules too', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-lang-')); execFileSync(process.execPath, [new URL('../studio/build.mjs', import.meta.url).pathname, dir]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'lib/fonts.json'))), FONTS); assert.ok(fs.existsSync(path.join(dir, 'lib/words.js')));
});
test('the French, Arabic and Japanese sample brands build whole and clean in every look', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-lang-')); for (const look of Object.keys(LOOKS)) for (const lang of Object.keys(BRANDS)) for (const r of buildBrand(root, lang, look).slice(1)) { assert.match(r, /Check 100\/100|game\.html.*Check 96\/100/, `${lang} ${look} ${r.slice(0, 200)}`); assert.doesNotMatch(r, /Not used|Improve/, `${lang} ${look}`); }
  for (const f of ['index', 'app', 'document', 'dashboard', 'game']) assert.match(fs.readFileSync(path.join(root, 'ar-press', f + '.html'), 'utf8'), /<html lang="ar" dir="rtl">/, f);
});

// ---- site, game and command line ----
const FULL = { hero: { title: 'T' }, features: [{ title: 'A', text: 'b' }], steps: [{ title: 'c', text: 'd' }], list: [{ name: 'e', price: '1' }], plans: [{ name: 'f', price: '2' }], faq: [{ q: 'g', a: 'h' }], visit: { address: 'i', hours: [['j', 'k']] } };
const linked = (h) => { const ids = [...h.matchAll(/ id="([^"]*)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, 'each id once: ' + ids); for (const [, to] of h.matchAll(/href="#([^"]*)"/g)) assert.ok(ids.includes(to), 'nothing at #' + to); return ids; };
test('a site says its own words in the language of the page', () => {
  for (const lang of W.SPOKEN) {
    const p = own({ lang }); p.make('site', FULL); const h = p.file('index.html'), w = W.translated('site', lang), t = seen(h).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); linked(h);
    for (const k of Object.keys(SITE)) if (!['main', 'footer'].includes(k)) assert.ok(t.includes(w[k]) || k === 'offer' || k === 'about', `${lang} ${k}`); assert.doesNotMatch(t, /What you get|How it works|Opening hours|Questions?(?=Visit)|Visit\b/, lang); assert.doesNotMatch(h, /aria-label="(?:Main|Footer)"|[\ue010\ue011]/, lang);
  }
});
test('a site in a language we have no words for marks ours as English, and takes them from the content safely', () => {
  const p = own({ lang: 'sv' }), r = p.make('site', { ...FULL, words: { questions: 'Frågor <b>', footer: '"><script>' } }), h = p.file('index.html');
  assert.match(r, /words: there is no Swedish/); assert.match(h, /<span lang="en" dir="ltr">Opening hours<\/span>/); assert.match(h, /<h2>Frågor/); assert.doesNotMatch(h, /[\ue010\ue011]|aria-label="[^"]*<span/); linked(h);
  const bad = '"><img src=x>', raw = site(W.tongue(resolve({ look: 'press' }), 'sv'), { name: 'T' }, { ...FULL, words: Object.fromEntries(Object.keys(SITE).map((k) => [k, bad])) }); assert.doesNotMatch(raw, /<img/); assert.match(raw, /&lt;img/);
});
test('titles in any script make ids of their own, and never take one that is spoken for', () => {
  for (const [lang, a, b] of [['ar', 'المشروبات', 'الحلويات'], ['ja', 'パン', '焼き菓子'], ['hi', 'मिठाई', 'चाय']]) { const p = own({ lang }); p.make('site', { hero: { title: 'x' }, list: [{ title: a, items: [{ name: 'e' }] }, { title: b, items: [{ name: 'f' }] }] }); const ids = linked(p.file('index.html')); assert.ok(ids.includes(a) && ids.includes(b), ids.join()); }
  const p = own(); p.make('site', { ...FULL, hero: { title: 'x', cta: { label: 'See', url: '#list' } }, list: [{ title: 'Contact', items: [{ name: 'e' }] }, { title: 'Questions', items: [{ name: 'f' }] }] }); const ids = linked(p.file('index.html')); assert.ok(ids.includes('contact-2') && ids.includes('questions-2')); assert.match(p.file('index.html'), /href="#contact-2">See/);
});
test('a feature title set as a sentence ends in the full stop of its language', () => {
  const look = Object.keys(LOOKS).find((x) => LOOKS[x].features === 'prose'); assert.ok(look);
  for (const [lang, title, want] of [['ja', '天然酵母', '天然酵母。'], ['zh', '天然酵母', '天然酵母。'], ['fr', 'Beurre', 'Beurre.']]) { const p = own({ lang, look }); p.make('site', { hero: { title: 'x' }, features: [{ title, text: 'y' }] }); assert.ok(p.file('index.html').includes(`<h3>${want}</h3>`), lang); }
});
const dataOf = (h) => JSON.parse(/\n?\}\)\((\{"look".*?\}),\{block/.exec(h)[1]);
test('a game speaks the language of the page, and its labels come apart from its blocks', () => {
  for (const lang of W.SPOKEN) { const p = own({ lang, name: 'Taro' }); p.make('game', { words: ['A', 'B'] }); const h = p.file('game.html'), w = W.translated('game', lang), t = seen(h).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); for (const x of [w.start, w.pause, w.soundOff, w.title.replace('{}', 'Taro')]) assert.ok(t.includes(x), `${lang} ${x}`); assert.doesNotMatch(t, /Stack|Sound off|JavaScript is|Click, tap/, lang); const d = dataOf(h); assert.equal(d.say.points, w.points); assert.ok(d.at.startsWith(lang.split('-')[0])); }
  const p = own({ lang: 'sv' }), r = p.make('game', { words: ['A', 'B'], ui: { start: 'Börja <b>', board: '"><script>' } }), h = p.file('game.html'); assert.match(r, /ui: there is no Swedish/); assert.match(h, />Börja/); assert.match(h, /<span lang="en" dir="ltr">Pause<\/span>/); assert.deepEqual(dataOf(h).words, ['A', 'B']);
  const bad = '"></script><img src=x>', raw = game(W.tongue(resolve({ look: 'press' }), 'sv'), { name: bad }, { words: ['A'], ui: Object.fromEntries(Object.keys(SAY).map((k) => [k, bad])) }); assert.doesNotMatch(raw, /<img/); assert.equal(raw.split('</script>').length, 3);
});
test('capitals and scores on a game follow the page, not the reader’s computer', () => {
  const p = own({ lang: 'tr', look: 'signal' }); p.make('game', { words: ['izmir'] }); const h = p.file('game.html'), d = dataOf(h); assert.match(h, /toLocaleUpperCase\(D\.at\)/); assert.equal('izmir'.toLocaleUpperCase(d.at), 'İZMİR'); assert.equal((1234).toLocaleString(d.at), '1.234'); const q = own(); q.make('game', { words: ['a'] }); assert.equal(dataOf(q.file('game.html')).at, 'en');
});
test('command line: help writes nothing, and --lang needs a value', () => {
  const cli = new URL('../cli.mjs', import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-lang-')), run = (...a) => { try { return execFileSync(process.execPath, [cli, ...a], { cwd: dir, encoding: 'utf8', stdio: 'pipe' }); } catch (e) { return 'failed: ' + e.stderr; } };
  for (const a of [['brand', '--help'], ['brand', '-h'], ['make', 'site', '--help'], ['--help']]) assert.match(run(...a), /^goldbeater brand --name[\s\S]*--lang/); assert.deepEqual(fs.readdirSync(dir), []);
  assert.match(run('brand', '--name', 'A', '--lang'), /failed: .*--lang needs a value/); assert.deepEqual(fs.readdirSync(dir), []); assert.doesNotMatch(run('brand', '--name', 'A', '--lang', 'fr'), /failed/); assert.match(fs.readFileSync(path.join(dir, 'DESIGN.md'), 'utf8'), /lang: "?fr/);
});
test('a short name in Japanese or Chinese and a short price stay on one line', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-')); call('make', { dir, brand: { name: '月見製パン', what: 'パン屋', look: 'press', lang: 'ja' }, site: { hero: { title: '毎朝、石窯で焼き上げるパン' }, list: { title: 'お品書き', items: [{ name: '食パン', price: '480円' }] } } });
  const size = +/<h2 style="--s:min\(([\d.]+)vw/.exec(fs.readFileSync(path.join(dir, 'index.html'), 'utf8').split('class="end')[1])[1]; assert.ok(size * 14.4 * 5 < 1330, `five characters at ${size}vw are wider than the page`);
  call('make', { dir, brand: { name: 'مقهى الياسمين', look: 'signal', lang: 'ar' }, site: { hero: { title: 'قهوة محمصة كل صباح' }, list: { title: 'القائمة', items: [{ name: 'قهوة عربية', price: '2.50 JOD' }, { name: 'فلات وايت', price: '3.25 JOD' }] } } });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'); assert.match(h, /3\.25\u00a0JOD/); fs.rmSync(dir, { recursive: true });
});
