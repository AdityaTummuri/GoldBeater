// Antigravity, headless. Everything is set for this session or in the run folder; the saved agy settings and MCP list are not touched.
// agy has no switch that hides the user's own plugins and MCP servers. They are denied here, in both arms, but their
// descriptions still count as input tokens, so compare agy runs with each other and not with other clients.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BROWSER_FILES, BROWSER_WORDS, browserStarts, HOOK, lines, program } from './common.mjs';

const AGY = () => process.env.EVAL_AGY || path.join(os.homedir(), '.local/bin/agy');
const others = () => { try { return execFileSync(AGY(), ['mcp', 'list'], { encoding: 'utf8' }).split('\n').slice(1).map((l) => l.trim().split(/\s+/)).filter((c) => c[2] === 'enabled').map((c) => c[0]); } catch { return []; } };

export function command({ arm, work, model, effort }) {
  const gb = arm === 'goldbeater';
  const settings = { model, useG1Credits: false, toolPermission: 'proceed-in-sandbox', enableTerminalSandbox: true, allowNonWorkspaceAccess: false, trustedWorkspaces: [work], permissions: { allow: [`write_file(${work}/*)`, ...(gb ? ['mcp(goldbeater_goldbeater/*)'] : [])], ask: [], deny: [...BROWSER_WORDS.filter((w) => !w.startsWith('--')).map((w) => `command(${w})`), ...BROWSER_FILES.flatMap((f) => [`command(${f})`, `read_file(${f})`]), ...others().filter((n) => !/goldbeater/.test(n)).map((n) => `mcp(${n}/*)`)] } };
  return { cmd: AGY(), args: ['--model', model, ...(effort ? ['--effort', effort] : []), '--mode', 'accept-edits', '--sandbox', '--no-server', '--output-format', 'stream-json', '--settings', JSON.stringify(settings)] };
}

// A plugin in the run folder is agy's own way to add a server to one workspace.
function addPlugin(work, plugin, load) {
  const d = path.join(work, '.agents/plugins/goldbeater'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'plugin.json'), JSON.stringify({ name: 'goldbeater', version: '0.1.0', description: 'Design engine for AI agents.' }));
  fs.writeFileSync(path.join(d, 'mcp_config.json'), JSON.stringify({ mcpServers: { goldbeater: { command: process.execPath, args: [path.join(plugin, 'server.mjs')] } } }));
  if (load === 'plugin') fs.cpSync(path.join(plugin, 'skills/goldbeater'), path.join(d, 'skills/goldbeater'), { recursive: true });
}

export async function run(job) {
  if (job.arm === 'goldbeater') addPlugin(job.work, job.plugin, job.load);
  // agy's own rules match the start of a command only, so a hook in the run folder reads the whole line as well.
  fs.mkdirSync(path.join(job.work, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(job.work, '.agents/hooks.json'), JSON.stringify({ 'no-browser': { PreToolUse: [{ matcher: 'run_command', hooks: [{ type: 'command', command: HOOK, timeout: 10 }] }] } }));
  const c = command(job); c.args.push('-p', job.prompt);
  const r = await program({ ...c, env: process.env, cwd: job.work, log: job.log, minutes: job.minutes });
  return { exit: r.exit, timedOut: r.timedOut, openedBrowser: r.openedBrowser, ...read(lines(r.stdout), job.clean, r.stderr) };
}

export function read(events, clean = String, stderr = '') {
  const init = events.find((e) => e.event === 'init')?.init || {}, end = events.filter((e) => e.event === 'result').at(-1)?.result || {}, u = end.usage || {}, tools = {}, toolErrors = [];
  const steps = events.filter((e) => e.event === 'step_update' && e.step_update.step_type === 'tool' && e.step_update.state !== 'ACTIVE').map((e) => e.step_update);
  for (const s of steps) { tools[s.tool_name] = (tools[s.tool_name] || 0) + 1; if (s.state === 'ERROR') toolErrors.push({ tool: s.tool_name, text: clean(s.tool_info?.error?.message).slice(0, 300) }); }
  const input = u.input_tokens || 0, cacheRead = u.cache_read_tokens || 0, output = u.output_tokens || 0;
  return {
    model: init.model, client: 'Antigravity CLI', result: String(end.status || 'none').toLowerCase(), turns: end.num_turns ?? null, costUSD: null,
    counted: 'Antigravity usage from the final result event. input excludes cacheRead, output includes thinking. Cache writes are not reported, and file text is not in the log, so content is null.',
    tokens: { input, cacheRead, cacheWrite: null, output, session: input + cacheRead + output, thinking: u.thinking_tokens || 0, content: null },
    requests: events.filter((e) => e.event === 'step_update' && e.step_update.step_type === 'agent_response' && e.step_update.state === 'DONE' && e.step_update.usage).length,
    tools, toolErrors, startedBrowser: browserStarts(steps.map((s) => s.tool_info?.parameters?.CommandLine || JSON.stringify(s.tool_info?.parameters || ''))), permissionDenials: end.denied_actions || [], notes: clean(stderr).trim().slice(0, 400) || undefined, reply: clean(end.response),
  };
}

// Percent left, as `agy usage` prints it. Rows look like: Gemini Models <tab> Five Hour Limit Remaining <tab> 100% <tab> time
export function limits() {
  const out = execFileSync(AGY(), ['usage'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const left = (re) => { const v = out.split('\n').filter((l) => /^Gemini/.test(l) && re.test(l)).map((l) => +l.match(/([\d.]+)%/)?.[1]).filter((n) => !Number.isNaN(n)); return v.length ? Math.min(...v) : null; };
  return { fiveHour: left(/five hour/i), weekly: left(/weekly/i) };
}
