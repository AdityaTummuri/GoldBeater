// Shared by the runner and its providers.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '../..');
export const lines = (s) => s.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });

// How many of a model's own shell commands started a browser, by name or through a script that the model wrote (`written`, the
// text of its files). Qt's web view and the like count: they are Chromium or WebKit inside another program. Looking for one does not.
const ENGINE = /chrom|playwright|puppeteer|firefox|webkit|webengine|webview|headless|selenium/i, LAUNCH = /Google Chrome|google-chrome|chromium|chrome-headless|playwright|puppeteer|webengine|wkwebview|selenium/i;
export function browserStarts(commands, written = []) {
  const scripts = written.filter((w) => LAUNCH.test(w.text)).map((w) => w.file);
  for (const c of commands) for (const m of c.matchAll(/>\s*["']?([^\s"'<>|;&]+\.(?:py|[mc]?js|sh))["']?\s*<<-?\s*\\?["']*(\w+)["']*([\s\S]*?)\n\s*\2\b/g)) if (LAUNCH.test(m[3])) scripts.push(m[1]);
  const names = [...new Set(scripts.map((f) => path.basename(f)).filter((f) => /\.(py|[mc]?js|sh)$/.test(f)))].map((n) => new RegExp(`(python[\\d.]*|node|sh|bash|zsh)\\s+(-\\S+\\s+)*["']?([^\\s"';|&]*/)?${n.replace(/\W/g, '\\$&')}`));
  return commands.filter((c) => (/--headless|--screenshot|--print-to-pdf|\.launch(PersistentContext)?\(|QWebEngineView\(|WKWebView/.test(c) && ENGINE.test(c)) || names.some((n) => n.test(c))).length;
}

// No run may open a browser on this computer. Every brief says so; these close the usual ways for that one run; and the watch below ends a run that does it anyway.
const NOWHERE = '/nonexistent/no-browser';
export const NO_BROWSER_ENV = { PLAYWRIGHT_BROWSERS_PATH: NOWHERE, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1', PUPPETEER_EXECUTABLE_PATH: NOWHERE, PUPPETEER_CACHE_DIR: NOWHERE, PUPPETEER_SKIP_DOWNLOAD: '1', CHROME_PATH: NOWHERE, CHROME_BIN: NOWHERE, CHROME: NOWHERE, BROWSER: '/usr/bin/false' };
export const BROWSER_FILES = [...['Google Chrome', 'Google Chrome for Testing', 'Google Chrome Canary', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Firefox', 'Safari', 'Arc', 'Opera', 'Vivaldi'].map((n) => `/Applications/${n}.app`), ...['Library/Caches/ms-playwright', '.cache/ms-playwright', '.cache/puppeteer'].map((d) => path.join(os.homedir(), d)), '/usr/bin/open', '/usr/bin/osascript'];
export const BROWSER_WORDS = ['Google Chrome', 'google-chrome', 'chrome-headless-shell', 'headless_shell', 'chromium', 'Chromium', 'playwright', 'puppeteer', '--headless', 'firefox', 'Firefox', 'Microsoft Edge', 'msedge', 'safaridriver', 'osascript', 'webbrowser', 'webengine', 'wkwebview', 'webkit2', 'selenium', 'qlmanage'];
export const HOOK = `${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(HERE, 'no-browser-hook.mjs'))}`;
const BROWSER_PROGRAM = /(Google Chrome|chrome-headless-shell|headless_shell|chromium|firefox|Microsoft Edge|Brave Browser|Safari|WebKit|WebEngine)[^/]*$/i;
const table = () => { try { return execFileSync('ps', ['-axo', 'pid=,ppid=,pgid=,comm='], { encoding: 'utf8' }).split('\n').flatMap((l) => { const m = l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/); return m ? [{ pid: +m[1], parent: +m[2], group: +m[3], name: m[4] }] : []; }); } catch { return []; } };
// The processes that came from this run: its own group, its children, and theirs, also after a parent has gone.
export function family(root, known = { pids: new Set([root]), groups: new Set([root]) }, all = table()) {
  for (let more = true; more;) { more = false; for (const p of all) if (!known.pids.has(p.pid) && (known.pids.has(p.parent) || known.groups.has(p.group))) { known.pids.add(p.pid); known.groups.add(p.group); more = true; } }
  return { known, now: all.filter((p) => known.pids.has(p.pid)) };
}
const end = (pids) => { for (const p of pids) try { process.kill(p, 'SIGKILL'); } catch { /* gone already */ } };

// Runs one program to the end, and stops only what that program started: when it is over time, when a browser appears under it,
// or when it has said it is finished (`over` is in its log) and something it started still keeps it open a minute later.
export async function program({ cmd, args, env, input = '', cwd, log, minutes, over, grace = 60000, every = 500, isBrowser = (name) => BROWSER_PROGRAM.test(name) }) {
  const child = spawn(cmd, args, { cwd, env: { ...env, ...NO_BROWSER_ENV }, detached: true, stdio: ['pipe', fs.openSync(log, 'w'), fs.openSync(log + '.err', 'w')] });
  child.stdin.on('error', () => {}); child.stdin.end(input);
  const t0 = Date.now(); let timedOut = false, said = 0, closedAfterEnd = false, openedBrowser, known, size = 0;
  const stop = () => { const f = family(child.pid, known); end(f.now.map((p) => p.pid)); }, bye = () => { stop(); process.exit(1); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, bye);
  const look = setInterval(() => {
    const f = family(child.pid, known); known = f.known;
    const b = f.now.find((p) => isBrowser(p.name)); if (b && !openedBrowser) { openedBrowser = path.basename(b.name); stop(); return; }
    if (Date.now() - t0 > minutes * 60000) { timedOut = true; stop(); return; }
    if (over && !said && fs.statSync(log).size !== size) { size = fs.statSync(log).size; if (over.test(fs.readFileSync(log, 'utf8'))) said = Date.now(); }
    if (said && Date.now() - said > grace) { closedAfterEnd = true; stop(); }
  }, every);
  const exit = await new Promise((r) => { child.on('error', () => r(-1)); child.on('close', r); }); clearInterval(look);
  stop(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.off(s, bye);
  return { exit, timedOut, ...(openedBrowser && { openedBrowser }), ...(closedAfterEnd && { closedAfterEnd, wallSeconds: +((said - t0) / 1000).toFixed(1) }), stdout: fs.readFileSync(log, 'utf8'), stderr: fs.readFileSync(log + '.err', 'utf8') };
}
