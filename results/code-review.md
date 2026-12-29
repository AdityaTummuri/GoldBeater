# Goldbeater review

Stopped early at the coordinator's request. 20 findings, worst first.

- PROVED: I ran the input against the code and saw the result. Scripts: `/tmp/review-work/a.mjs`, `/tmp/review-work/b.mjs`.
- NOT PROVED: found by reading the code; the input was never run. Confirm before acting.
- Fix snippets have not been applied to the code or tested, except `num` in finding 2, which I ran alone against 17 strings (`num.mjs`).

## 1. A user's DESIGN.md and design.tokens.json are overwritten with no warning and no backup. PROVED
`lib/brand.mjs` `saveBrand`

Input: a folder with `DESIGN.md` = `# Our architecture\nmonths of notes` and `design.tokens.json` = `{"mine":1}`, then `make {kind:"site", content:{hero:{title:"Hi there"}}}`.

Result: both files are replaced. `.goldbeater/backup` does not exist. The same happens if the file has front matter without `name` or `look` (tested: `title: Spec`), and notes added by hand to a Goldbeater DESIGN.md disappear on the next `brand` call. `readBrand` returns null for these files, so `prev.foreign` is never set. This contradicts the README section "Safe by default".

Fix: treat any DESIGN.md we cannot read as someone else's, and back up both files before a changed write.
```js
const keep = (dir, n, text) => { const f = path.join(dir, n); if (fs.existsSync(f)) { const old = fs.readFileSync(f); if (old.equals(Buffer.from(text))) return; const h = crypto.createHash('sha256').update(old).digest('hex').slice(0, 16), b = path.join(dir, '.goldbeater/backup', `${h}-${n}`); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(f, b); } fs.writeFileSync(f, text); };
const design = path.join(dir, 'DESIGN.md');
const foreign = prev.foreign || (fs.existsSync(design) && !/^look:\s*\S/m.test((fs.readFileSync(design, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || ''));
if (foreign) { fs.writeFileSync(priv(dir), JSON.stringify(b, null, 1)); return { ...b, foreign: true }; }
keep(dir, 'DESIGN.md', designMd(b)); keep(dir, 'design.tokens.json', JSON.stringify(tokens(resolve(b)), null, 2) + '\n');
```
(needs `import crypto from 'node:crypto'`)

## 2. European decimals, currency codes and the real minus sign give wrong sums. PROVED
`lib/dashboard.mjs` `num`; the same pattern is in `lib/doc.mjs` `num` and `lib/app.mjs` `normalFields`

| Cell | Read as |
|---|---|
| `1.234,56` | 1.23456 |
| `2.500,00` | 2.5 |
| `12,50` | 1250 |
| `1 234,56` | 123456 |
| `EUR 100` (with `value:"v"`) | 0 |
| `−50` (U+2212) | +50 |
| `(50)` in an app money field | +50 |

A three-row semicolon CSV with the first three produced the headline "Betrag rose 49900.0% on 5 Mar". Semicolon files are supported on purpose, so this is a main path.

Fix (use this one function in all three places):
```js
export const num = (v) => {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').trim(); if (/^[+-]?[\d.]+e[+-]?\d+$/i.test(s)) return Number(s);
  const neg = /^\(.*\)$/.test(s) || /^\D*[-−]/.test(s), mul = { k: 1e3, K: 1e3, M: 1e6, B: 1e9 }[(s.match(/\d([kKMB])\b/) || [])[1]] || 1;
  s = s.replace(/[^\d.,]/g, ''); const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if ((c > d && !/^\d{1,3}(,\d{3})+$/.test(s)) || /\..*\./.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
  const n = parseFloat(s) * mul; return Number.isFinite(n) ? (neg ? -n : n) : 0;
};
```
Limit: `1.234` alone is ambiguous and is still read as 1.234. Decide that per column if it matters.

## 3. Other date formats, blank dates and a Total row are charted as real periods. PROVED
`lib/dashboard.mjs` `fromCsv`

- `{date:"date"}` with `05/01/2026`, `12/02/2026`, `03/03/2026`: "V rose 100.0% in undefined 12/0", months in the wrong order.
- `2026-1-5`, `2026-2-5`, `2026-10-5`: "V fell 33.3% in undefined 2026".
- A last row `Total,330`: total 660 instead of 330, headline "V rose 175.0% on 0 undefined". With 20 or more good rows above it, this happens with no `date` given at all.
- A row with a blank date: label "0 undefined".

Fix: after `D` is known, normalise unpadded ISO dates, drop total rows, and stop with a clear message on anything else.
```js
const iso = (s) => { const m = /^(\d{4})[-\/](\d{1,2})(?:[-\/](\d{1,2}))?(?=$|[T\s])/.exec(s); return m && +m[2] >= 1 && +m[2] <= 12 ? [m[1], m[2].padStart(2, '0'), m[3] && m[3].padStart(2, '0')].filter(Boolean).join('-') : null; };
const good = rows.filter((r) => !/^(grand )?total$/i.test(r[D]) && r[D] !== '');
const bad = good.find((r) => !iso(r[D])); if (bad) throw new Error(`Cannot read the date "${bad[D]}". Use YYYY-MM-DD.`);
good.forEach((r) => { r[D] = iso(r[D]); }); rows.splice(0, rows.length, ...good);
```
Report the number of skipped rows in `source`, so nothing is dropped silently.

## 4. "1.2M" is charted as 1.2, and a missing value as 0. PROVED
`lib/dashboard.mjs` `num` in `dashboard`; `lib/doc.mjs` `chart`

Input: `breakdown.items: [{name:"EU",value:"1.2M"},{name:"US",value:"900k"}]` and `series.lines[0].values: ["1.2M","900k",null]`.

Result: EU shows `$1.2` with a 0.1% bar, US shows `$900` with a full bar. The series becomes `[1.2,900,0]`, so a month with no data plots as zero. The doc chart has the same suffix fault.

Fix: `num` from finding 2 handles the suffix. For gaps: `values: (x.values || []).map((v) => (v == null || v === '' ? null : num(v)))`, and make the page script filter nulls in `v`, break the path at a null, and show "no data" instead of `??0`.

## 5. Files that are not UTF-8 are corrupted, including the backup. PROVED
`lib/make.mjs` `write`; `lib/tools.mjs` `check`

- Latin-1 `README.md` holding `Café Müller`, then `overwrite:true`: the backup holds `ef bf bd` where the accents were, so the original is lost for good.
- `check fix:true` on a Latin-1 CSS file: the accent is destroyed in place, and `check` keeps no backup.

Fix:
```js
// write(): copy bytes, not decoded text
fs.copyFileSync(f, b);
// tools.mjs check, before fixing
const raw = fs.readFileSync(f); let src; try { src = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw); } catch { throw new Error(`${a.path} is not UTF-8. Nothing was changed.`); }
```

## 6. One stray inch mark in a CSV swallows the rows after it. PROVED
`lib/dashboard.mjs` `parseCsv`

Input: four rows; row 1 has `6" pipe`, row 4 has `4" pipe`, values 100, 200, 300, 400.

Result: one row, total 400 instead of 1000, no error.

Fix: a quote only opens a field at its start: `else if (c === '"' && v === '') q = true;`, and throw if `q` is still true at the end.

## 7. `check --fix` can duplicate page content through `transition: all` in a style attribute. NOT PROVED
`lib/check.mjs` rule `transition-all`, `fix`

Input: `<a style="transition:all .3s">Link</a> <p>text</p>`.

Expected: the second replace captures `( [^;}]+)`, which does not stop at the closing quote. Everything up to the next `;` or `}` would be repeated five times.

Fix: stop at quotes and tags: `transform( [^;}"'<>]+)`.

## 8. `check --fix` can join words when a page has one emoji. NOT PROVED
`lib/check.mjs` rule `emoji-icon`, `fix`

Input: an HTML file with one emoji and `<a>Terms</a> and <b>x</b>`.

Expected: `.replace(/(>) +(?=\S)/g, '$1')` runs on the whole file, giving `<a>Terms</a>and`. The emoji replace also runs inside scripts and Markdown code blocks, which detection skips.

Fix: remove only the space beside a removed emoji, and leave script and code alone.
```js
fix: (t) => t.split(/(<script\b[\s\S]*?<\/script>|```[\s\S]*?```)/gi).map((p, i) => (i % 2 ? p : p.replace(/(\p{Extended_Pictographic}[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\p{Extended_Pictographic}]*) ?/gu, (m, e) => (isEmoji(e) ? '' : m)))).join('')
```

## 9. README is half written, then blocks its own retry. PROVED
`lib/make.mjs` `make`, `write`

Input: a folder with the user's own `assets/banner-light.svg`, then `make readme`.

Result: the error says "Nothing was written", but `README.md` was written. `made.json` was not saved, so the next try says README.md "was not made by Goldbeater". The `art` kind writes two files the same way.

Fix: check every target before writing any. Collect `[name, text]` in `out`, run the `made[name] !== sha(old)` test over all of them, then call `write` for each. Save `made.json` in a `finally`.

## 10. A blank first column heading is dropped, so every heading moves one place. PROVED
`lib/text.mjs` `clean`

Input: `table: {columns:["","2025","2026"], rows:[["EU",1,2]]}`.

Result: two headings over three columns; "2025" sits over the region names and the last column has none.

Fix: `.filter((x) => x !== '' || k === 'rows' || k === 'columns' || k === 'hours' || k === 'next')`.

## 11. Zero or negative totals print NaN%, Infinity% or 2000%. PROVED
`lib/dashboard.mjs` `fromCsv`

- All values 0: "Top g: a NaN%". Values 100 and -100: "Infinity%" and "-Infinity%". Values 100, -90, -5: "2000%".

Fix: a share means something only when all groups have the same sign.
```js
const share = (v, d) => (all && groups.every((g) => g.value * Math.sign(all) >= 0) ? `${(v / all * 100).toFixed(d)}%` : 'n/a');
```
Use it in both places, and leave out the "Top" tile when it returns `n/a`.

## 12. An ID column is summed as if it were money. PROVED
`lib/dashboard.mjs` `fromCsv`, picking `V`

Input: `{csv}` alone with columns `order_id,date,amount`.

Result: "Order id rose 0.1% on 6 Jan", total 2,003.

Fix: skip ID-like names and prefer the only remaining number; if several remain, ask.
```js
(k) => k !== D && isNum(k) && !/(^|[_\s])(id|no|nr|number|code|zip|postcode|year)$/i.test(k)
```

## 13. A group column with many values blocks the server. PROVED
`lib/dashboard.mjs` `fromCsv`, `groups`

Input: 20,000 rows, `group:"customer"` with 2,000 customers, 12 months.

Result: 22.3 seconds, during which the single-threaded server can answer nothing. Work grows as rows x groups x periods.

Fix: one pass.
```js
const by = new Map(); for (const r of rows) { const g = r[G] || 'Not set', s = by.get(g) || by.set(g, keys.map(() => 0)).get(g); s[keyAt.get(key(r))] += num(r[V]); } // keyAt = new Map(keys.map((k, i) => [k, i]))
```

## 14. Removing two list items in one `set` removes the wrong one. NOT PROVED
`lib/make.mjs` `make`, `put`

Input: faq a, b, c, d and `set: {"faq.0":null,"faq.1":null}`.

Expected: c is removed instead of b, because the list shifts after the first splice.

Fix: apply removals last, highest index first.
```js
const e = Object.entries(obj(args.set)); for (const [p, v] of [...e.filter(([, v]) => v !== null), ...e.filter(([, v]) => v === null).sort((a, b) => b[0].localeCompare(a[0], 'en', { numeric: true }))]) put(c, p, v);
```

## 15. Wrong types fail with raw JavaScript errors, or after the file is written. NOT PROVED
`lib/make.mjs` `notes`; `lib/dashboard.mjs`, `lib/doc.mjs`

- `hero.title: 2026`: `(h.title || '').split` should throw after `index.html` is written, so the tool reports an error for a file that exists.
- `kpis: "x"` or `sections: {items:[...]}`: "map is not a function". `features: [null]`: "Cannot read properties of null".
- `features: ["Bread"]` or `facts: ["12 staff"]`: blank entries, and the words are lost without a note.

Fix: `String(h.title ?? '')` and `String(h.text ?? '')` in `notes`; use one shared `arr` everywhere that drops null and turns `"Bread"` into `{title:"Bread",name:"Bread",text:""}`.

## 16. One bad message can stop the MCP server. NOT PROVED
`server.mjs` `handle`

Input: `{"jsonrpc":"2.0","id":1,"method":"initialize","params":null}`.

Expected: the default `params = {}` does not apply to null, so `params.protocolVersion` throws outside any try and the process exits.

Fix: `const { id, method } = m, params = m.params ?? {}, ...`

## 17. Non-English brands lose their name in the banner; pages always claim English. PARTLY PROVED
`lib/page.mjs` `letter`, `shell`; `lib/text.mjs` `tidy`

- PROVED: every font in `glyphs.json` has the same 76 characters: A-Z, a-z, 0-9, space and `.,-_/&'!?+:@#`. No accents, no other scripts, no quotes, brackets, `%` or `$`.
- NOT PROVED, follows from `letter`: a Chinese, Arabic, Hebrew or Cyrillic name draws nothing, and `é` is drawn as `e`.
- NOT PROVED: `<html lang="en">` is fixed and `dir` is never set, so right-to-left pages lay out left to right and screen readers use an English voice.
- NOT PROVED: `tidy` strips a closing `»`, so `«Привет»` becomes `«Привет`.

Fix:
```js
// letter's caller: fall back to real text when any character is missing
const can = (font, t) => [...String(t)].every((ch) => GLYPHS[font][ch] || GLYPHS[font][ch.normalize('NFD')[0]]);
// if (!can(l.glyph, name)) use <text x="60" y="..." font-family="system-ui,sans-serif" font-size="...">${esc(name)}</text>
// shell
`<html lang="${esc(lang || 'en')}"${/^(ar|he|fa|ur)\b/.test(lang || '') ? ' dir="rtl"' : ''}>`
// tidy: remove a trailing » only when there is no opening «
```
`lang` needs adding to the slots.

## 18. Other `check` fixes and rules that look wrong on valid code. NOT PROVED
`lib/check.mjs`

- `arrow-button` fix: `<button aria-label="Next">→</button>` becomes an empty button. Require text before the arrow.
- `tiny-text` fix: `font-size:0px`, used to hide or collapse gaps, becomes 13px. Use `[1-9]` in place of `[0-9]`.
- `full-width` fix: `width:100vw;margin-left:calc(50% - 50vw)` becomes 100% and the layout shifts. Do not auto-fix it.
- `fake-button`: `<div role="button" onclick=...>` is reported because only text after `onclick` is checked. Use `<(?:div|span)\b(?![^>]*role=)[^>]*\bon[cC]lick=`.
- `filler`: a Markdown link `[your account](/x)` is reported as a placeholder. Add `(?!\()` after `\]`.

## 19. Misleading labels in the CSV dashboard. PROVED
`lib/dashboard.mjs` `fromCsv`

- A group with sales in January and none in the last two periods shows change "New". Fix: `b ? pct(...) : a && !g.series.slice(0, at).some(Boolean) ? 'New' : 'n/a'`.
- With `good:"down"`, complaints of 100 then 5 are labelled "Best day: 5 Jan, 100". Fix: use `Math.min` when `c.good === 'down'`.
- The README says an unfinished month is ignored. That applies only over 62 days: 31 Jan 1000, 28 Feb 1000, 3 Mar 20 gives "V fell 98.0% on 3 Mar".

## 20. Path and link handling. PARTLY PROVED
`lib/make.mjs`, `lib/page.mjs` `safeUrl`

- PROVED: `dir:"~/shop"` makes a folder literally named `~` under the current folder and reports success. Fix: `const dir = path.resolve(String(args.dir || '.').replace(/^~(?=$|\/)/, os.homedir()));`
- PROVED: `dir` pointing at a file gives a raw `ENOTDIR ... mkdir` message.
- OBSERVED, cause not isolated: my script stopped making progress at `dir:"/proc/foo"` and had to be killed after its 120 s limit. It is an unusual path; test a normal read-only folder before treating this as a defect.
- NOT PROVED: a button url of `book.html` or `www.example.com/x` is not accepted by `safeUrl`, so the button silently goes to `#contact`. Fix: accept relative paths with no scheme and add a note when a url is rejected.

# Not covered

- Regex timing on a 2 MB file: not run for any rule. Two places to look first are `accent-word` and `nested-cards`, and the line count in `check`, which re-splits the file for every hit.
- Generated pages were never opened in a browser: no accessibility scan, contrast, keyboard, phone layout, right-to-left or print check.
- Injection: I read the escaping but ran no attacks of my own. By reading, HTML and script output look escaped; README text is not (a newline in `name`, or three backticks inside `code`, can break out of its block).
- A normal read-only folder, a broken `.goldbeater/brand.json`, and backslashes in a brand name: scripts written in `a.mjs`, never reached because of the hang above.
- `studio/*`, `lib/art.mjs`, `lib/samples.mjs` and the end of `lib/looks.mjs`: skimmed only. The existing test suite was not run.
- README claims checked: "Safe by default" (false, findings 1, 5, 9) and the unfinished month (partly true, finding 19). The token and time table was not checked.
