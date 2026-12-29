// The measuring tools themselves: same brief in both arms, no bypass flags, figures read correctly, keys never kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { LOOKS } from '../lib/looks.mjs';
import { BRIEFS, finalResult, LINE, NO_BROWSER, OPEN, promptFor } from './evals/run.mjs';
import { browserStarts, program } from './evals/common.mjs';
import { outcome, summarise } from './evals/usage.mjs';
import * as claude from './evals/provider-claude.mjs';
import * as agy from './evals/provider-agy.mjs';
import * as codex from './evals/provider-codex.mjs';
import * as openai from './evals/provider-openai.mjs';

process.env.EVAL_AGY = '/no/agy/in/tests';
const root = path.resolve(import.meta.dirname, '..');

test('both arms get the same brief, and no brief names a look', () => {
  for (const id of Object.keys(BRIEFS)) {
    const a = promptFor(id, 'alone'), b = promptFor(id, 'goldbeater');
    assert.equal(b, a.trimEnd() + `\n\n${LINE}\n`); assert.doesNotMatch(a, /goldbeater/i);
    assert.doesNotMatch(a, new RegExp(`\\b(${Object.keys(LOOKS).join('|')})\\b`, 'i'));
  }
});

test('every brief has facts to check, and the open briefs give full freedom', () => {
  const facts = JSON.parse(fs.readFileSync(path.join(root, 'test/evals/facts.json'), 'utf8'));
  for (const id of Object.keys(BRIEFS)) { assert.ok(Object.values(facts[id].facts).flat().length > 5, id); assert.equal(!!facts[id].open, OPEN.includes(id)); if (OPEN.includes(id)) assert.match(promptFor(id, 'alone'), /any library from a CDN/); }
});

test('no provider is ever started with a flag that skips permissions', () => {
  const job = { work: '/w', out: '/o', plugin: root, load: 'plugin', model: 'm', effort: 'medium' };
  for (const arm of ['alone', 'goldbeater']) for (const p of [claude, agy, codex]) {
    const a = p.command({ ...job, arm }).args.join(' ');
    assert.doesNotMatch(a, /dangerously|bypass|danger-full-access|--trust\b/);
    assert.equal(/server\.mjs/.test(a), arm === 'goldbeater' && p !== agy);
  }
});

test('Claude figures: thinking is kept out of content, and errors are kept', () => {
  const say = (id, content, out, think) => [{ type: 'stream_event', event: { type: 'message_start', message: { id } } }, { type: 'assistant', message: { id, content } }, { type: 'stream_event', event: { type: 'message_delta', usage: { output_tokens: out, output_tokens_details: { thinking_tokens: think } } } }];
  const r = summarise([{ type: 'system', subtype: 'init', model: 'x', tools: [] }, ...say('a', [{ type: 'tool_use', id: 't', name: 'Write', input: { file_path: 'a.html', content: 'x'.repeat(980) } }], 1100, 100),
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't', is_error: true, content: 'no' }] } }, ...say('b', [{ type: 'text', text: 'Done.' }], 50, 0),
    { type: 'result', subtype: 'success', num_turns: 2, usage: { input_tokens: 5, cache_read_input_tokens: 10, cache_creation_input_tokens: 20, output_tokens: 1150, output_tokens_details: { thinking_tokens: 100 } } }]);
  assert.equal(r.tokens.session, 1185); assert.equal(r.requests, 2); assert.equal(r.tokens.repliesAddUp, true); assert.equal(r.contentCharacters, 980);
  assert.ok(r.tokens.content > 930 && r.tokens.content < 1000, String(r.tokens.content)); assert.deepEqual(r.toolErrors, [{ tool: 'Write', text: 'no' }]);
});

test('a session that wakes up again reports twice, and both parts are counted', () => {
  const end = (out, cost) => ({ type: 'result', subtype: 'success', num_turns: 1, total_cost_usd: cost, result: `said ${out}`, usage: { input_tokens: 1, output_tokens: out, output_tokens_details: { thinking_tokens: 2 } } }), r = summarise([end(100, 1), end(7, 1.5)]);
  assert.equal(r.tokens.output, 107); assert.equal(r.tokens.session, 109); assert.equal(r.tokens.thinking, 4); assert.equal(r.costUSD, 1.5); assert.equal(r.turns, 2); assert.equal(r.reply, 'said 100');
});

test('a program that has finished but is kept open by something it started is closed', { timeout: 60000 }, async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-eval-')), t = Date.now();
  const r = await program({ cmd: process.execPath, args: ['-e', 'console.log("over"); setInterval(() => {}, 1000)'], env: process.env, cwd: d, log: path.join(d, 'log'), minutes: 2, over: /over/, grace: 1000, every: 200 });
  assert.equal(r.closedAfterEnd, true); assert.equal(r.timedOut, false); assert.ok(Date.now() - t < 20000); fs.rmSync(d, { recursive: true });
});

test('a run in which a browser appears is ended, with everything it started, and is marked failed', { timeout: 60000 }, async () => {
  // "sleep" stands in for the browser, started by a shell that ends at once, so that its parent is gone.
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-eval-')), t = Date.now(), alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
  const r = await program({ cmd: '/bin/sh', args: ['-c', '(sleep 321 & echo $! > pid); cat; while true; do /bin/date > /dev/null; done'], env: process.env, cwd: d, log: path.join(d, 'log'), minutes: 2, every: 100, isBrowser: (n) => /sleep$/.test(n) });
  assert.equal(r.openedBrowser, 'sleep'); assert.ok(Date.now() - t < 20000); assert.equal(alive(+fs.readFileSync(path.join(d, 'pid'), 'utf8')), false); fs.rmSync(d, { recursive: true });
  assert.equal(finalResult({ result: 'success', reply: 'Done.', tokens: { output: 9 }, openedBrowser: 'chrome' }), 'failed');
});

test('a page looked at through a script the model wrote counts as a started browser', () => {
  const qt = 'from PySide6.QtWebEngineWidgets import QWebEngineView', run = 'python3 build.py && python3 source/shot.py index.html a.png 1440 900';
  assert.equal(browserStarts([run], [{ file: '/x/source/shot.py', text: qt }]), 1); assert.equal(browserStarts([run], [{ file: '/x/source/shot.py', text: 'print(1)' }]), 0);
  assert.equal(browserStarts([`cat > shot.py <<'E'\n${qt}\nE\nls`, 'python3 shot.py', 'rm shot.py']), 1); assert.equal(browserStarts(['which chromium', '"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version']), 0);
  assert.equal(browserStarts(['google-chrome --headless --screenshot=a.png index.html']), 1);
});

test('browsers are closed off for every provider, in both arms', () => {
  const job = { work: fs.mkdtempSync(path.join(os.tmpdir(), 'gb-eval-')), out: '/o', plugin: root, load: 'plugin', model: 'm', effort: 'medium' };
  for (const arm of ['alone', 'goldbeater']) {
    for (const id of Object.keys(BRIEFS)) assert.ok(promptFor(id, arm).includes(NO_BROWSER));
    for (const p of [claude, agy, codex]) for (const w of ['/Applications/Google Chrome.app', 'ms-playwright']) assert.ok(p.command({ ...job, arm }).args.join(' ').includes(w));
  }
  const ask = (c) => execFileSync(process.execPath, [path.join(root, 'test/evals/no-browser-hook.mjs')], { encoding: 'utf8', input: JSON.stringify({ toolCall: { name: 'run_command', args: { CommandLine: c } }, lastUserInput: 'playwright' }) }).trim();
  assert.equal(JSON.parse(ask('cd /tmp && node -e "require(\'playwright\')"')).decision, 'deny'); assert.equal(ask('ls -la'), ''); assert.equal(ask("cat > index.html <<'E'\n<style>h1{-webkit-font-smoothing:antialiased}</style>\nE"), '');
  // A script that starts one is caught too, wherever the command finds it.
  fs.mkdirSync(path.join(job.work, 'x')); fs.writeFileSync(path.join(job.work, 'x/shot.py'), 'run(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"])'); fs.writeFileSync(path.join(job.work, 'x/ok.py'), 'print(1)');
  assert.equal(JSON.parse(ask(`cd ${job.work}/x && python3 shot.py`)).decision, 'deny'); assert.equal(JSON.parse(ask(`python3 "${job.work}/x/shot.py"`)).decision, 'deny'); assert.equal(ask(`cd ${job.work}/x && python3 ok.py`), '');
  fs.rmSync(job.work, { recursive: true });
});

test('a quota refusal is never counted as a finished run, even when the client calls it a success', () => {
  for (const f of ['claude-refused-at-start', 'claude-refused-midway']) { // cut down from two real logs
    const events = fs.readFileSync(path.join(root, `test/evals/fixtures/${f}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)), end = events.at(-1);
    assert.equal(end.subtype, 'success'); assert.equal(finalResult(summarise(events)), 'refused');
    // Any client that gives only the words, with no error flag, is caught as well.
    assert.equal(finalResult({ result: 'success', reply: end.result, tokens: { output: 9 } }), 'refused');
  }
  assert.equal(outcome({ subtype: 'success', is_error: true, api_error_status: 500 }), 'api_error');
  assert.equal(finalResult({ result: 'success', reply: 'Both pages are made.', tokens: { output: 9 } }), 'success');
  assert.equal(finalResult({ result: 'success', reply: '', tokens: { output: 0 } }), 'empty');
  assert.equal(finalResult(codex.read([{ type: 'turn.failed', error: { message: "You've hit your usage limit." } }])), 'refused');
  assert.equal(finalResult(agy.read([{ event: 'result', result: { status: 'ERROR' } }], String, 'RESOURCE_EXHAUSTED: quota')), 'refused');
});

test('Codex input includes cached tokens and is not counted twice', () => {
  const r = codex.read([{ type: 'turn.completed', usage: { input_tokens: 100, cached_input_tokens: 60, output_tokens: 30, reasoning_output_tokens: 10 } }]);
  assert.equal(r.tokens.input, 40); assert.equal(r.tokens.session, 130); assert.equal(r.result, 'success');
  assert.equal(codex.read([{ type: 'turn.failed', error: { message: 'usage limit' } }]).result, 'failed');
});

test('a small model behind a chat endpoint works in both arms, retries once, and its key is never kept', async () => {
  const KEY = 'sk-not-a-real-key', asked = []; let n = 0;
  const srv = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)).on('end', () => {
    const m = JSON.parse(b).messages, t = m[0].content; asked.push(m.length); assert.equal(q.headers.authorization, `Bearer ${KEY}`);
    const content = /=== FILE/.test(t) ? (n++ ? ['index.html', 'README.md'].map((f) => `=== FILE: ${f} ===\n<p>hi</p>\n=== END ===`).join('\n') : `sorry ${KEY}`) : /First, brand/.test(t) ? '{"name":"Tallybeam","what":"software"}' : /make site/.test(t) ? '```json\n{"hero":{"title":"Match payments to invoices","text":"On your own computer."}}\n```' : '{"tagline":"Match payments","intro":"A command line tool.","install":"npm install -g tallybeam"}';
    s.end(JSON.stringify({ model: 'tiny-1', choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }));
  }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  Object.assign(process.env, { EVAL_BASE_URL: `http://127.0.0.1:${srv.address().port}/v1`, EVAL_API_KEY: KEY });
  try {
    for (const arm of ['alone', 'goldbeater']) {
      const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gb-eval-')), work = path.join(out, 'w'); fs.mkdirSync(work);
      const r = await openai.run({ id: 'ledger', arm, work, given: [], plugin: root, model: 'tiny', effort: '', minutes: 1, log: path.join(out, 'log'), clean: String, prompt: promptFor('ledger', arm) });
      assert.equal(r.result, 'success', JSON.stringify(r)); assert.equal(r.model, 'tiny-1'); assert.ok(fs.existsSync(path.join(work, 'index.html')) && fs.existsSync(path.join(work, 'README.md')));
      assert.equal(r.toolErrors.length, arm === 'alone' ? 1 : 0); assert.ok(!JSON.stringify(r).includes(KEY) && !fs.readFileSync(path.join(out, 'log'), 'utf8').includes(KEY));
      fs.rmSync(out, { recursive: true });
    }
  } finally { srv.close(); delete process.env.EVAL_BASE_URL; delete process.env.EVAL_API_KEY; }
});
