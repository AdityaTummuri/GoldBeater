#!/usr/bin/env node
// Command line: the same four tools without an agent.
import fs from 'node:fs';
import { call } from './lib/tools.mjs';

const [cmd, ...rest] = process.argv.slice(2), a = { _: [] };
for (let i = 0; i < rest.length; i++) { const m = rest[i].match(/^--([\w-]+)(?:=(.*))?$/); if (!m) a._.push(rest[i]); else a[m[1]] = m[2] ?? (rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true); }
const help = `goldbeater brand --name "Name" --what "What it is" [--look press] [--color #0a5] [--dir .]
goldbeater slots site|dashboard|readme
goldbeater make site|dashboard|readme|all [content.json] [--set '{"hero.title":"New"}'] [--overwrite] [--dir .]
goldbeater check file [--fix] [--min 80]`;
try {
  const dir = a.dir || '.'; let out;
  if (cmd === 'brand') out = call('brand', { ...a, dir });
  else if (cmd === 'slots') out = call('slots', { kind: a._[0] });
  else if (cmd === 'make') out = call('make', { dir, kind: a._[0], ...(a._[1] && { content: fs.readFileSync(a._[1], 'utf8') }), ...(a.set && { set: a.set }), overwrite: !!a.overwrite });
  else if (cmd === 'check') { out = call('check', { path: a._[0], fix: !!a.fix }); if (a.min && +out.match(/: (\d+)\/100/)[1] < +a.min) process.exitCode = 2; }
  else out = help;
  console.log(out);
} catch (e) { console.error(e.message); process.exitCode = 1; }
