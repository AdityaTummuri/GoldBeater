#!/usr/bin/env node
// Command line: the same four tools without an agent.
import { call } from './lib/tools.mjs';
import { KINDS } from './lib/make.mjs';
import { decode, load, place, plainly } from './lib/files.mjs';

const [cmd, ...rest] = process.argv.slice(2), a = Object.create(null), files = [], FLAGS = ['fix', 'overwrite', 'help'];
for (let i = 0; i < rest.length; i++) { const m = rest[i].match(/^--([\w-]+)(?:=([\s\S]*))?$/); if (!m) files.push(rest[i]); else a[m[1]] = m[2] ?? (!FLAGS.includes(m[1]) && rest[i + 1] !== undefined && !rest[i + 1].startsWith('--') ? rest[++i] : true); }
const help = `goldbeater brand --name "Name" --what "What it is" [--look press] [--color #0a5] [--lang fr] [--logo logo.svg] [--art 2] [--dir .]
goldbeater slots ${KINDS.join('|')}
goldbeater make ${KINDS.join('|')}|all [content.json] [--set '{"hero.title":"New"}'] [--overwrite] [--dir .]
goldbeater check file... [--fix] [--min 80]`;
const words = (k) => { if (a[k] === true) throw new Error(`--${k} needs a value.`); return a[k]; };
try {
  const dir = words('dir') || '.'; let out;
  if (a.help || files.includes('-h')) out = help;
  else if (cmd === 'brand') { for (const k of ['name', 'what', 'look', 'color', 'art', 'allow', 'lang', 'logo']) words(k); out = call('brand', { ...a, dir }); }
  else if (cmd === 'slots') out = call('slots', { kind: files[0] });
  else if (cmd === 'make') {
    let content; if (files[1]) { const raw = load(place(files[1], 'The content file'), files[1]); if (!raw) throw new Error(`Cannot find ${files[1]}.`); content = decode(raw, files[1]); if (!content.trim()) throw new Error(`${files[1]} is empty.`); }
    out = call('make', { dir, kind: files[0], content, set: words('set'), overwrite: !!a.overwrite });
  } else if (cmd === 'check') {
    if (!files.length) throw new Error('Name at least one file to check.'); const min = a.min === undefined ? 0 : +words('min'); if (!Number.isFinite(min)) throw new Error('--min needs a number, such as 80.');
    const done = files.map((f) => { try { const r = call('check', { path: f, fix: !!a.fix }); if (+r.match(/: (\d+)\/100/)[1] < min) process.exitCode ||= 2; return r; } catch (e) { process.exitCode = 1; return e.message; } }); out = done.join('\n\n');
  } else { out = help; if (cmd && !['help', '--help', '-h'].includes(cmd)) { console.error(`There is no command called "${cmd}".`); process.exitCode = 1; } }
  console.log(out);
} catch (e) { console.error(plainly(e)); process.exitCode = 1; }
