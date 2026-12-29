// Codex, headless, in its workspace sandbox. The user's config.toml, rules and saved sessions are left out of both arms.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { BROWSER_FILES, browserStarts, lines, NO_BROWSER_ENV, program } from './common.mjs';

const CODEX = process.env.EVAL_CODEX || 'codex';
// Off in both arms: things that reach outside the run folder or bring in the user's own add-ons.
const OFF = ['apps', 'plugins', 'remote_plugin', 'browser_use', 'browser_use_external', 'computer_use', 'in_app_browser', 'image_generation', 'hooks', 'external_agent_memory_import'];

export function command({ arm, work, plugin, model, effort }) {
  const t = JSON.stringify, server = arm === 'goldbeater' ? ['mcp_servers.goldbeater.command=' + t(process.execPath), 'mcp_servers.goldbeater.args=' + t([path.join(plugin, 'server.mjs')]), 'mcp_servers.goldbeater.default_tools_approval_mode="approve"'] : [];
  // The built-in workspace sandbox (writes only in the run folder and temp folders, no network), with the browsers closed off as well.
  const shut = ['default_permissions="eval"', 'permissions.eval.extends=":workspace"', `permissions.eval.filesystem={${BROWSER_FILES.map((f) => `${t(f)}="none"`).join(',')}}`, `shell_environment_policy.set={${Object.entries(NO_BROWSER_ENV).map(([k, v]) => `${k}=${t(v)}`).join(',')}}`];
  return { cmd: CODEX, args: ['exec', '--json', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check', '--no-read-memories', '--no-subagents', '--web-search', 'disabled', '-C', work, '-m', model, ...(effort ? ['--effort', effort] : []), ...OFF.flatMap((f) => ['--disable', f]), ...['approval_policy="never"', ...shut, ...server].flatMap((c) => ['-c', c]), '-'] };
}

export async function run(job) {
  const r = await program({ ...command(job), env: process.env, cwd: job.work, input: job.prompt, log: job.log, minutes: job.minutes });
  return { exit: r.exit, timedOut: r.timedOut, openedBrowser: r.openedBrowser, model: job.model, ...read(lines(r.stdout), job.clean, r.stderr) };
}

export function read(events, clean = String, stderr = '') {
  const items = events.filter((e) => e.type === 'item.completed').map((e) => e.item), ends = events.filter((e) => e.type === 'turn.completed'), bad = events.filter((e) => e.type === 'turn.failed' || e.type === 'error');
  const sum = (k) => ends.reduce((n, e) => n + (e.usage?.[k] || 0), 0), all = sum('input_tokens'), cacheRead = sum('cached_input_tokens'), cacheWrite = sum('cache_write_input_tokens'), output = sum('output_tokens'), tools = {};
  const calls = items.filter((i) => !['agent_message', 'reasoning', 'todo_list', 'error'].includes(i.type)); for (const i of calls) { const n = i.tool || i.type; tools[n] = (tools[n] || 0) + 1; }
  return {
    client: 'Codex CLI', result: ends.length && !bad.some((e) => e.type === 'turn.failed') ? 'success' : 'failed', turns: ends.length, costUSD: null,
    counted: 'Codex usage from turn.completed. Its input figure includes cached tokens, which are split out here. output includes reasoning. File text is not counted apart, so content is null.',
    tokens: { input: all - cacheRead - cacheWrite, cacheRead, cacheWrite, output, session: all + output, thinking: sum('reasoning_output_tokens'), content: null },
    requests: null, // Codex does not say how many
    tools, toolErrors: calls.filter((i) => i.status === 'failed').map((i) => ({ tool: i.type, text: clean(i.aggregated_output || i.error?.message || i.command).slice(-300) })), problems: bad.map((e) => clean(e.message || e.error?.message).slice(0, 300)), notes: clean(stderr).trim().slice(-400) || undefined,
    startedBrowser: browserStarts(calls.map((i) => i.command || '')), reply: clean(items.filter((i) => i.type === 'agent_message').at(-1)?.text),
  };
}

// Asks Codex's own app server for the account's rate limits. Only percentages are kept.
export async function limits() {
  const c = spawn(CODEX, ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'] }); let buf = '', timer;
  const ask = (o) => c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n');
  const got = await new Promise((done) => {
    timer = setTimeout(() => done(null), 20000); c.on('error', () => done(null));
    c.stdout.on('data', (d) => { buf += d; const ls = buf.split('\n'); buf = ls.pop(); for (const m of lines(ls.join('\n'))) { if (m.id === 1) { ask({ method: 'initialized' }); ask({ id: 2, method: 'account/rateLimits/read' }); } if (m.id === 2) done(m.result || null); } });
    ask({ id: 1, method: 'initialize', params: { clientInfo: { name: 'evals', version: '1' } } });
  });
  clearTimeout(timer); c.kill(); const l = got?.rateLimits; if (!l) return null;
  const w = [l.primary, l.secondary].filter(Boolean).map((x) => ({ left: 100 - x.usedPercent, minutes: x.windowDurationMins })), pick = (f) => w.find(f)?.left ?? null;
  return { fiveHour: pick((x) => x.minutes <= 1440), weekly: pick((x) => x.minutes > 1440) };
}
