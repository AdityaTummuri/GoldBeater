#!/usr/bin/env node
// MCP server over stdio. No dependencies and no network.
import { TOOLS, call } from './lib/tools.mjs';

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], MAX = 32e6; // bytes in one message
const send = (m) => { try { process.stdout.write(JSON.stringify(m) + '\n'); } catch {} };
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

// One message in, one answer out, or undefined when none is due.
function answer(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return fail(null, -32600, 'Invalid request: expected an object.');
  if (m.method === undefined && ('result' in m || 'error' in m)) return; // a reply, and we never ask
  const id = m.id, named = typeof id === 'string' || typeof id === 'number';
  if (typeof m.method !== 'string' || (id !== undefined && id !== null && !named)) return fail(named ? id : null, -32600, 'Invalid request: it needs a method and an id that is a string or a number.');
  if (id === undefined) return; // a notification: nothing to do and nobody to tell
  const p = m.params && typeof m.params === 'object' && !Array.isArray(m.params) ? m.params : {}, ok = (result) => ({ jsonrpc: '2.0', id, result });
  try {
    if (m.method === 'initialize') return ok({ protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'goldbeater', version: '0.1.0' }, instructions: 'Makes finished, matching websites, records apps, dashboards, printable documents, READMEs and games from words and facts. Use it when the user asks to build or design any of these. Load only the make tool: one call makes everything asked for and the files are then finished. Never invent quotes, customers or numbers.' });
    if (m.method === 'ping') return ok({});
    if (m.method === 'tools/list') return ok({ tools: TOOLS });
    if (m.method !== 'tools/call') return fail(id, -32601, `Method not found: ${m.method.slice(0, 80)}`);
    let a = p.arguments; if (typeof a === 'string') try { a = JSON.parse(a); } catch {}
    try { return ok({ content: [{ type: 'text', text: call(p.name, a) }] }); } catch (e) { return ok({ content: [{ type: 'text', text: e.message }], isError: true }); }
  } catch { return fail(id, -32603, 'Internal error.'); }
}
function receive(line) {
  const s = line.toString('utf8').replace(/^\uFEFF/, '').trim(); if (!s) return;
  let m; try { m = JSON.parse(s); } catch { return send(fail(null, -32700, 'Parse error')); }
  if (!Array.isArray(m)) { const r = answer(m); return r && send(r); }
  if (!m.length) return send(fail(null, -32600, 'Invalid request: the batch is empty.')); const r = m.map(answer).filter(Boolean); if (r.length) send(r);
}

// Split on newline bytes only. readline also splits on U+2028, which is legal inside a JSON string, and holds a line of any size.
let held = [], size = 0;
const keep = (b) => { size += b.length; if (size <= MAX) held.push(b); else held = []; };
const flush = () => { const big = size > MAX, b = Buffer.concat(held); held = []; size = 0; if (big) send(fail(null, -32600, `The message is larger than ${MAX / 1e6} MB. Put large data in a file and send its name.`)); else receive(b); };
process.stdin.on('data', (b) => { let at = 0, n; while ((n = b.indexOf(10, at)) >= 0) { keep(b.subarray(at, n)); flush(); at = n + 1; } if (at < b.length) keep(b.subarray(at)); });
process.stdin.on('end', () => { if (size) flush(); });
process.stdin.on('error', () => {}); process.stdout.on('error', () => process.exit(0)); // the client has gone
