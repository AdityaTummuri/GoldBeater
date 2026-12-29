// Collects the @font-face rules of the packages the looks use, so a page can carry them itself and never waits for a style sheet.
// node tools/fonts.mjs lib/fonts.json   (needs: npm install --prefix tools)
//
// Out: { "<package>@<version>": [family, weight, files, format, { subset: unicode-range }] }, where files holds * for the subset.
import fs from 'node:fs';
const here = new URL('.', import.meta.url), out = {};
const want = Object.entries(JSON.parse(fs.readFileSync(new URL('package.json', here))).dependencies).filter(([p]) => p.startsWith('@fontsource'));
for (const [pkg, version] of want.sort()) {
  const css = fs.readFileSync(new URL(`node_modules/${pkg}/index.css`, here), 'utf8'), real = JSON.parse(fs.readFileSync(new URL(`node_modules/${pkg}/package.json`, here))).version;
  if (real !== version) throw new Error(`${pkg} is ${real} in node_modules but ${version} in package.json`);
  const slug = pkg.split('/')[1], subs = {}; let head;
  for (const [, b] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const get = (k) => new RegExp(`${k}:\\s*([^;]+);`).exec(b)?.[1].trim(), [, file, format] = /url\(\.\/([^)]+)\)\s*format\(['"]?([\w-]+)/.exec(get('src')), sub = new RegExp(`${slug}-(.+)-(?:wght|400)-normal\\.`).exec(file)[1];
    const h = [get('font-family').replace(/['"]/g, ''), get('font-weight'), file.replace(`${slug}-${sub}-`, `${slug}-*-`), format];
    if (get('font-style') !== 'normal' || (head && head.join() !== h.join())) throw new Error(`${pkg}: the rules differ in more than their subset`);
    head = h; subs[sub] = get('unicode-range').replace(/\s+/g, '');
  }
  out[`${pkg}@${version}`] = [...head, subs];
}
fs.writeFileSync(process.argv[2], JSON.stringify(out).replace(/\],"@/g, '],\n"@') + '\n');
console.log(Object.keys(out).length, 'fonts,', fs.statSync(process.argv[2]).size, 'bytes');
