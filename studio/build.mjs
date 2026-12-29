// Copies the renderers beside the studio page so it runs from any static host: node studio/build.mjs out
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = path.resolve(process.argv[2] || 'studio-dist');
// Browser-safe modules only: files, brand, make and tools need Node and stay out. The test follows every import.
const LIB = ['color', 'looks', 'art', 'words', 'page', 'motion', 'scene', 'text', 'shape', 'site', 'dashboard', 'readme', 'doc', 'app', 'game', 'design', 'check', 'samples', 'samples-extra'];
fs.mkdirSync(path.join(out, 'lib'), { recursive: true });
for (const f of ['index.html', 'frame.html', 'studio.js', 'core.js']) fs.copyFileSync(path.join(root, 'studio', f), path.join(out, f));
for (const f of LIB) fs.writeFileSync(path.join(out, 'lib', f + '.js'), fs.readFileSync(path.join(root, 'lib', f + '.mjs'), 'utf8').replace(/\.mjs'/g, ".js'"));
for (const f of ['glyphs.json', 'fonts.json']) fs.copyFileSync(path.join(root, 'lib', f), path.join(out, 'lib', f));
console.log('studio built in ' + out);
