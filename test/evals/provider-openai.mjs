// Small models behind any OpenAI-compatible chat endpoint. They have no tools, so the runner does the file work.
//   EVAL_BASE_URL=https://…/v1 EVAL_MODEL=name EVAL_API_KEY=… node test/evals/run.mjs --provider openai --arm alone --out DIR
// alone: the model answers with whole files. goldbeater: it reads what `slots` says, answers with JSON, and cli.mjs makes the page.
// Either way a failed step gets one more try with the error text. The key is read from the environment and never written anywhere.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { HERE } from './common.mjs';

export const MODEL = () => process.env.EVAL_MODEL;
const OUTPUTS = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(HERE, 'facts.json'), 'utf8'))).filter(([k]) => k !== 'how').map(([k, v]) => [k, v.outputs]));
const hide = (s) => (process.env.EVAL_API_KEY ? String(s).replaceAll(process.env.EVAL_API_KEY, '[key]') : String(s));
export const command = ({ model }) => ({ post: `${process.env.EVAL_BASE_URL}/chat/completions`, model, key: process.env.EVAL_API_KEY ? 'set' : 'not set' });

export function filesIn(text) {
  const out = {}; for (const m of text.matchAll(/^=== FILE: ([\w.-]+) ===[ \t]*\n([\s\S]*?)\n=== END ===[ \t]*$/gm)) out[m[1]] = m[2].replace(/^```\w*\n([\s\S]*?)\n```\s*$/, '$1') + '\n';
  return out;
}
export function jsonIn(text) { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('The answer held no JSON object.'); return JSON.parse(text.slice(a, b + 1)); }

export async function run(job) {
  const { work, arm, model, effort, given, id, plugin, clean, minutes, log } = job, base = process.env.EVAL_BASE_URL, stop = Date.now() + minutes * 60000;
  if (!base || !process.env.EVAL_API_KEY) throw new Error('Set EVAL_BASE_URL, EVAL_MODEL and EVAL_API_KEY.');
  if (!/^https:|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(base)) throw new Error('EVAL_BASE_URL must be https.');
  const use = { in: 0, cached: 0, out: 0, think: 0, known: true }, tools = { chat: 0 }, toolErrors = []; let named = null, last = '', content = 0;
  const chat = async (messages) => {
    tools.chat++;
    const r = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, { method: 'POST', signal: AbortSignal.timeout(Math.max(1000, stop - Date.now())), headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.EVAL_API_KEY}` }, body: JSON.stringify({ model, messages }) });
    if (!r.ok) throw Object.assign(new Error(`${r.status} ${hide(await r.text()).slice(0, 300)}`), { http: true });
    const d = await r.json(), u = d.usage; named = d.model || named; last = d.choices?.[0]?.message?.content || ''; content += last.length;
    if (u) { use.in += u.prompt_tokens || 0; use.cached += u.prompt_tokens_details?.cached_tokens || 0; use.out += u.completion_tokens || 0; use.think += u.completion_tokens_details?.reasoning_tokens || 0; } else use.known = false;
    fs.appendFileSync(log, hide(JSON.stringify({ sent: messages.at(-1), got: last, usage: u })) + '\n'); return last;
  };
  // Ask, try the answer, and on failure show the error once.
  const step = async (name, messages, act) => { for (let go = 0; ; go++) { const a = await chat(messages); try { return act(a); } catch (e) { toolErrors.push({ tool: name, text: clean(hide(e.message)).slice(0, 300) }); if (go) return null; messages.push({ role: 'assistant', content: a }, { role: 'user', content: `That did not work: ${clean(e.message).slice(0, 1500)}\nAnswer again in full.` }); } } };
  const data = given.map((f) => `\n${f}:\n${fs.readFileSync(path.join(work, f), 'utf8')}`).join(''), want = Object.entries(OUTPUTS[id]); let result = 'success', problems;
  fs.writeFileSync(log, '');
  try {
    if (arm === 'alone') await step('files', [{ role: 'user', content: `${job.prompt}${data}\nAnswer with every file in full and nothing else. Put each one between these two lines:\n=== FILE: name ===\n=== END ===` }], (a) => {
      const got = filesIn(a); for (const [, f] of want) if (got[f]) fs.writeFileSync(path.join(work, f), got[f]);
      const lost = want.filter(([, f]) => !fs.existsSync(path.join(work, f))).map(([, f]) => f); if (lost.length) throw new Error(`Missing or unfinished: ${lost.join(', ')}.`);
    });
    else {
      const cli = (...a) => { try { return execFileSync(process.execPath, [path.join(plugin, 'cli.mjs'), ...a], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { throw new Error(e.stderr || e.message); } };
      const skill = fs.readFileSync(path.join(plugin, 'skills/goldbeater/SKILL.md'), 'utf8').replace(/^---[\s\S]*?---\s*/, ''), head = `${skill}\nYou cannot call the tools yourself. Answer with JSON only, and it will be passed on.\n\nThe request:\n${job.prompt}${given.map((f) => `\nFirst lines of ${f}:\n${fs.readFileSync(path.join(work, f), 'utf8').split('\n').slice(0, 4).join('\n')}\n`).join('')}`;
      await step('brand', [{ role: 'user', content: `${head}\nFirst, brand. Answer {"name":"","what":"what it is, one line"}` }], (a) => { const b = jsonIn(a); if (!b.name) throw new Error('name is empty.'); return cli('brand', `--name=${b.name}`, `--what=${b.what || ''}`); });
      for (const [kind] of want) await step(`make ${kind}`, [{ role: 'user', content: `${head}\nNow make ${kind}. slots says:\n${cli('slots', kind)}` }], (a) => {
        const f = `${log}.${kind}.json`; let c = jsonIn(a); if (c.content && c.kind) c = c.content; fs.writeFileSync(f, JSON.stringify(c)); return cli('make', kind, f);
      });
    }
    if (want.some(([, f]) => !fs.existsSync(path.join(work, f)))) result = 'incomplete';
  } catch (e) { result = 'failed'; problems = [clean(hide(e.message)).slice(0, 300)]; }
  return {
    exit: 0, timedOut: Date.now() > stop, model: named || model, client: 'chat endpoint, no tools', result, turns: tools.chat, requests: tools.chat, costUSD: null, effortSent: false, effort: effort ? 'not sent, the endpoint has no common setting' : undefined,
    counted: use.known ? 'Endpoint usage, added over all calls. prompt tokens include the whole conversation each time.' : 'The endpoint gave no usage for at least one call, so tokens are too low.',
    tokens: { input: use.in - use.cached, cacheRead: use.cached, cacheWrite: null, output: use.out, session: use.in + use.out, thinking: use.think, content: use.out - use.think }, contentCharacters: content, tools, toolErrors, problems, reply: clean(hide(last)).slice(0, 600),
  };
}
