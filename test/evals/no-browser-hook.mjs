// Claude Code and Antigravity ask this before each shell command. It says no when the command, or a script the command runs, names
// a browser. Otherwise it says nothing, so that their own rules decide; an answer of "allow" would skip those.
// It is needed because their sandboxes can stop a program from reading a browser's files but not from starting it.
import fs from 'node:fs';
import path from 'node:path';
import { BROWSER_WORDS } from './common.mjs';
const named = (t) => BROWSER_WORDS.some((w) => t.toLowerCase().includes(w.toLowerCase())) || /\bopen\s+(-\w+\s+)*["']?(https?:|\S*\.html)/.test(t);
let s = ''; for await (const d of process.stdin) s += d;
let i = {}; try { i = JSON.parse(s); } catch { /* read it as it is */ }
const command = i.tool_input?.command ?? i.toolCall?.args?.CommandLine ?? s, here = i.toolCall?.args?.Cwd || i.cwd || process.cwd();
const full = command.replace(/\$\{?(TMPDIR|HOME|PWD)\}?/g, (_, k) => (k === 'PWD' ? here : process.env[k] || '')), words = full.match(/"[^"]*"|'[^']*'|[^\s;&|<>()"']+/g) || [], bare = words.map((w) => w.replace(/^["']|["']$/g, ''));
const places = [here, ...bare.flatMap((w, n) => (bare[n - 1] === 'cd' ? [path.resolve(here, w)] : []))];
const isScript = (f) => { try { if (!fs.statSync(f).isFile() || fs.statSync(f).size > 5e6) return false; return /\.(py|[mc]?js|ts|sh|zsh|bash|rb|pl|command)$/.test(f) || fs.readFileSync(f, 'latin1').startsWith('#!'); } catch { return false; } };
const scripts = new Set(places.flatMap((p) => bare.map((w) => path.resolve(p, w))).filter(isScript));
if (named(full) || [...scripts].some((f) => named(fs.readFileSync(f, 'utf8')))) {
  const reason = 'No browser is available.';
  console.log(JSON.stringify(i.tool_name ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } } : { decision: 'deny', reason }));
}
