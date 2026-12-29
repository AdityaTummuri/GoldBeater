// What a new user gets: the command's own help and the files in the published package.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KINDS } from '../lib/make.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('help names every kind that make and slots take', () => {
  const help = execFileSync(process.execPath, ['cli.mjs', '--help'], { cwd: root, encoding: 'utf8' });
  for (const cmd of ['slots', 'make']) { const listed = new RegExp(`goldbeater ${cmd} (\\S+)`).exec(help)[1].split('|'); for (const k of KINDS) assert.ok(listed.includes(k), `${cmd} does not list ${k}`); }
});

test('the package holds what runs and leaves the listing picture behind', () => {
  const files = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' }))[0].files.map((f) => f.path);
  for (const f of ['cli.mjs', 'server.mjs', 'lib/tools.mjs', 'lib/glyphs.json', 'lib/fonts.json', '.mcp.json', '.claude-plugin/plugin.json', 'skills/goldbeater/SKILL.md', 'agents/finisher.md', 'NOTICE']) assert.ok(files.includes(f), `${f} is missing`);
  assert.deepEqual(files.filter((f) => /\.png$|^(?:test|tools|results|docs)\//.test(f)), []);
});
test('a date that could be day first or month first is refused when no language is named, whatever the computer is set to', async () => {
  const { fromCsv } = await import('../lib/dashboard.mjs'), { resolve } = await import('../lib/looks.mjs');
  assert.throws(() => fromCsv({ csv: 'a.csv' }, 'date,amount\n03/04/2026,1\n05/06/2026,2\n', resolve({ look: 'press' })), /could be day first/);
});
