// Claude Code, headless. No user settings, user plugins, CLAUDE.md, memory or connectors in either arm.
import os from 'node:os';
import path from 'node:path';
import { BROWSER_FILES, BROWSER_WORDS, HOOK, lines, program, REPO } from './common.mjs';
import { summarise } from './usage.mjs';

export const MODEL = () => 'haiku';
const TOOLS = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash', 'Skill'];
const SHELL = ['ls', 'cat', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'awk', 'grep', 'sed', 'node', 'python3', 'pwd', 'echo'];

export function command({ arm, work, out, plugin, load, model, effort }) {
  const gb = arm === 'goldbeater', shut = [REPO, out, ...(gb ? [plugin] : [])];
  // Shell commands run in the operating system sandbox: no network, and no reading this repository or other runs.
  const settings = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: HOOK, timeout: 10 }] }] }, permissions: { deny: BROWSER_WORDS.map((w) => `Bash(*${w}*)`) }, sandbox: { enabled: true, autoAllowBashIfSandboxed: false, allowUnsandboxedCommands: false, filesystem: { denyRead: [...shut, ...BROWSER_FILES], allowRead: [work], denyWrite: [os.homedir(), REPO, path.join(out, 'logs'), path.join(out, 'smoke'), ...(gb ? [plugin] : [])] } } };
  // --strict-mcp-config also ignores a plugin's own .mcp.json, so its server is named here instead.
  const servers = gb ? { goldbeater: { command: 'node', args: [path.join(plugin, 'server.mjs')] } } : {};
  return { cmd: 'claude', args: ['-p', '--model', model, ...(effort ? ['--effort', effort] : []), '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--setting-sources', '', '--settings', JSON.stringify(settings), '--strict-mcp-config', '--mcp-config', JSON.stringify({ mcpServers: servers }),
    ...(gb && load === 'plugin' ? ['--plugin-dir', plugin] : []),
    '--tools', TOOLS.join(','), '--allowedTools', ['Skill', ...SHELL.map((c) => `Bash(${c} *)`), ...(gb ? ['mcp__goldbeater'] : [])].join(','),
    '--permission-mode', 'acceptEdits', '--permission-prompts', 'none', '--no-session-persistence', '--no-chrome', '--max-budget-usd', '15'] };
}

export async function run(job) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC_(MODEL|SMALL|DEFAULT))/.test(k))); env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1';
  const r = await program({ ...command(job), env, cwd: job.work, input: job.prompt, log: job.log, minutes: job.minutes, over: /"type":"result"/ });
  return { exit: r.exit, timedOut: r.timedOut, openedBrowser: r.openedBrowser, ...(r.closedAfterEnd && { closedAfterEnd: true, wallSeconds: r.wallSeconds }), ...summarise(lines(r.stdout), job.clean) };
}
