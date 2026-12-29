// Copies the renderers beside the studio page so it runs from any static host: node studio/build.mjs out
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('..', import.meta.url).pathname, out = path.resolve(process.argv[2] || 'studio-dist');
fs.mkdirSync(path.join(out, 'lib'), { recursive: true });
for (const f of ['index.html', 'frame.html', 'studio.js']) fs.copyFileSync(path.join(root, 'studio', f), path.join(out, f));
for (const f of ['color', 'looks', 'art', 'page', 'text', 'site', 'dashboard', 'readme', 'doc', 'app', 'game', 'design', 'check', 'samples', 'samples-extra']) fs.writeFileSync(path.join(out, 'lib', f + '.js'), fs.readFileSync(path.join(root, 'lib', f + '.mjs'), 'utf8').replace(/\.mjs'/g, ".js'"));
fs.copyFileSync(path.join(root, 'lib', 'glyphs.json'), path.join(out, 'lib', 'glyphs.json'));
console.log('studio built in ' + out);
