// Runs the briefs through fresh, headless agent sessions and records what each one cost.
//   node test/evals/run.mjs --arm alone --out DIR
//   node test/evals/run.mjs --arm goldbeater --goldbeater PATH --out DIR [--load plugin|mcp]
//   [--provider claude|agy|codex|openai] [--model haiku,sonnet] [--effort medium] [--only wine,boats] [--repeat 1]
//   [--minutes 20] [--skip-done] [--smoke] [--dry]
// Working folders go in DIR, which must be outside the repository. Haiku results go in results/haiku/ARM/rN/BRIEF, other
// models in results/models/MODEL/ARM/rN/BRIEF, and smoke tests in DIR/smoke, which is never reported.
// When a provider refuses for quota, the run is recorded as "refused", kept in results/haiku/refused.json, and that model's remaining runs are left undone.
// One session runs at a time for each provider, also across runners: DIR/busy-PROVIDER holds the number of the runner at work.
// No session may open a browser: the brief says so, the ways to one are closed, and a run in which one appears is ended and marked failed.
// Both arms get the same tools and the same brief; the second also gets Goldbeater and one line.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERE, REPO } from './common.mjs';

export const BRIEFS = { wine: [], boats: ['trips.csv'], dental: [], ledger: [], race: [], perfume: [], clocks: [] };
export const OPEN = ['perfume', 'clocks']; // few facts and full freedom; run once per arm even with --repeat
export const LINE = 'Use Goldbeater to make them.';
export const NO_BROWSER = 'Do not open or launch any browser; none is available.';
export const promptFor = (id, arm) => fs.readFileSync(path.join(HERE, 'briefs', `${id}.md`), 'utf8').trimEnd() + `\n\n${NO_BROWSER}` + (arm === 'goldbeater' ? `\n\n${LINE}` : '') + '\n';
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');

const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (['node_modules', '.claude', '.agents', '.codex', '.git'].includes(e.name) || e.isSymbolicLink() ? [] : e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))])).sort();
const commit = (dir) => { try { const g = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); return g('rev-parse', '--short', 'HEAD') + (g('status', '--porcelain', '--', 'lib', 'server.mjs', 'cli.mjs', 'skills') ? ' with uncommitted changes' : ''); } catch { return null; } };

const LIMIT = /usage limit|rate limit|quota|RESOURCE_EXHAUSTED|hit your ([\w-]+ )*limit|too many requests|\b429\b/i;
// Some clients end a quota refusal as a success, so a run counts as finished only if its last words are not the refusal itself.
export const isRefused = (got) => got.result === 'refused' || (got.result === 'success' ? (got.reply || '').length < 300 && LIMIT.test(got.reply || '') : LIMIT.test([got.reply, got.notes, ...(got.problems || [])].join(' ')));
export const finalResult = (got) => (got.openedBrowser ? 'failed' : isRefused(got) ? 'refused' : got.result === 'success' && !got.tokens?.output ? 'empty' : got.result);
// A later rerun replaces the run folder, so what a refused attempt used is kept apart.
export function keepRefusal(run, r, f = path.join(REPO, 'results/haiku/refused.json')) {
  const all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  all.push({ run, model: r.model, date: r.date, wallSeconds: r.wallSeconds, costUSD: r.costUSD, tokens: r.tokens, said: (r.reply || (r.problems || []).join(' ')).replace(/ \([A-Z]\w+\/\w+\)/, '').slice(0, 200), filesMade: r.filesMade.map((x) => x.file) });
  fs.writeFileSync(f, JSON.stringify(all, null, 2) + '\n');
}
const REPORTS = path.join(os.homedir(), 'Library/Logs/DiagnosticReports'), chromeReports = () => { try { return fs.readdirSync(REPORTS).filter((f) => /chrom/i.test(f)); } catch { return []; } };
let running = 0;

async function run({ id, model, rep }, all, provider) {
  const o = { ...all, model };
  const label = slug([o.provider === 'claude' ? '' : o.provider, o.model, o.effort].filter(Boolean).join('-')), haiku = o.provider === 'claude' && o.model === 'haiku';
  const dest = o.smoke ? path.join(o.out, 'smoke', label, o.arm, id) : path.join(REPO, 'results', haiku ? 'haiku' : `models/${label}`, o.arm, `r${rep}`, id);
  if (o.skipDone && fs.existsSync(path.join(dest, 'run.json')) && JSON.parse(fs.readFileSync(path.join(dest, 'run.json'), 'utf8')).result === 'success') return;
  // The model can see its folder path, so the name says nothing about the arm.
  const work = path.join(o.out, 'projects', `${id}-${crypto.randomBytes(3).toString('hex')}`); fs.mkdirSync(work, { recursive: true });
  for (const f of BRIEFS[id]) fs.copyFileSync(path.join(HERE, 'briefs', f), path.join(work, f));
  const logs = path.join(o.out, 'logs'); fs.mkdirSync(logs, { recursive: true });
  const log = path.join(logs, `${label}-${o.arm}-r${rep}-${id}${o.smoke ? '-smoke' : ''}.log`), clean = (s) => String(s ?? '').replaceAll(work + '/', '').replaceAll(work, '.').replaceAll(o.plugin || '\0', 'GOLDBEATER').replaceAll(os.homedir(), '~').replace(/\/private\/tmp\/claude-\d+/g, 'TMP').replaceAll(os.userInfo().username, 'user');
  const job = { ...o, id, work, log, clean, prompt: promptFor(id, o.arm), given: BRIEFS[id] };
  if (o.dry) { console.log(JSON.stringify(provider.command(job), null, 2)); return; }
  const before = await provider.limits?.(job), crashed = chromeReports();
  running++; let most = running; const watch = setInterval(() => { most = Math.max(most, running); }, 1000);
  const t0 = Date.now(), got = await provider.run(job), seconds = +((Date.now() - t0) / 1000).toFixed(1); running--; clearInterval(watch);
  const after = await provider.limits?.(job), files = walk(work), made = files.filter((f) => !BRIEFS[id].includes(f));
  const result = finalResult(got), refused = result === 'refused';
  const r = { brief: id, arm: o.arm, repeat: rep, smoke: o.smoke, provider: o.provider, asked: { model: o.model, effort: o.effort || 'default' }, date: new Date().toISOString().slice(0, 10), wallSeconds: seconds, mostAtOnceHere: most, ...(before && { limitsLeft: { before, after } }), ...got, result, noBrowserRule: true, ...(got.openedBrowser && { failedBecause: `opened ${got.openedBrowser}` }), newChromeCrashReports: chromeReports().filter((x) => !crashed.includes(x)).length, filesMade: made.map((f) => ({ file: f, bytes: fs.statSync(path.join(work, f)).size })), ...(o.arm === 'goldbeater' && { goldbeater: { load: o.load, commit: commit(o.plugin) } }) };
  fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true });
  for (const f of files) { const t = path.join(dest, 'files', f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(work, f), t); }
  fs.writeFileSync(path.join(dest, 'run.json'), JSON.stringify(r, null, 2) + '\n');
  if (refused && !o.smoke) keepRefusal(path.relative(path.join(REPO, 'results'), dest), r);
  console.log(`${label} ${o.arm}/r${rep}/${id}: ${r.result}, ${r.wallSeconds} s, tokens ${JSON.stringify(r.tokens)}, $${r.costUSD ?? '?'}, ${r.toolErrors?.length ?? '?'} tool errors, made ${made.join(' ') || 'nothing'}${before ? `, limits ${JSON.stringify(before)} to ${JSON.stringify(after)}` : ''}`);
  return refused;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
  const o = { arm: opt('arm'), out: path.resolve(opt('out', '')), plugin: opt('goldbeater') && fs.realpathSync(opt('goldbeater')), load: opt('load', 'plugin'), provider: opt('provider', 'claude'), model: opt('model', ''), effort: opt('effort', opt('provider') === 'agy' ? '' : 'medium'), minutes: +opt('minutes', 20), skipDone: a.includes('--skip-done'), smoke: a.includes('--smoke'), dry: a.includes('--dry') };
  if (!['alone', 'goldbeater'].includes(o.arm) || !opt('out')) throw new Error('Needs --arm alone|goldbeater and --out DIR.');
  if (!['claude', 'agy', 'codex', 'openai'].includes(o.provider)) throw new Error('--provider is claude, agy, codex or openai.');
  if (o.arm === 'goldbeater' && !(o.plugin && fs.existsSync(path.join(o.plugin, 'server.mjs')))) throw new Error('--goldbeater must be the folder that holds server.mjs.');
  // Codex's sandbox can stop a program from reading a browser's files, not from starting it, and its hooks need a trust bypass that is not used here.
  if (o.provider === 'codex' && !o.dry && !a.includes('--codex-may-open-a-browser')) throw new Error('Codex is switched off: a script it writes could still start a browser on this computer. Run it on a machine with no browser, and say so with --codex-may-open-a-browser.');
  if (!['plugin', 'mcp'].includes(o.load)) throw new Error('--load is plugin or mcp.');
  const provider = await import(`./provider-${o.provider}.mjs`); o.model ||= provider.MODEL?.() || '';
  if (!o.model) throw new Error('Needs --model.');
  fs.mkdirSync(o.out, { recursive: true }); o.out = fs.realpathSync(o.out);
  if ((o.out + path.sep).startsWith(fs.realpathSync(REPO) + path.sep)) throw new Error('--out must be outside the repository.');
  const ids = opt('only', Object.keys(BRIEFS).join()).split(','), models = o.model.split(','), shut = new Set(); for (const id of ids) if (!BRIEFS[id]) throw new Error(`No brief ${id}.`);
  const todo = models.flatMap((model) => Array.from({ length: +opt('repeat', 1) }, (_, i) => ids.filter((id) => !i || !OPEN.includes(id)).map((id) => ({ id, model, rep: i + 1 }))).flat());
  const busy = path.join(o.out, `busy-${o.provider}`), alive = () => { try { process.kill(+fs.readFileSync(busy, 'utf8'), 0); return true; } catch { return false; } };
  if (!o.dry) { while (alive()) await new Promise((r) => setTimeout(r, 3000)); fs.writeFileSync(busy, String(process.pid)); }
  while (todo.length) { const j = todo.shift(); if (shut.has(j.model)) console.log(`not run, ${j.model} is at its limit: r${j.rep}/${j.id}`); else if (await run(j, o, provider)) shut.add(j.model); }
  if (!o.dry) fs.rmSync(busy, { force: true });
}
