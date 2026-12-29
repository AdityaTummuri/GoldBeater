#!/usr/bin/env node
// MCP server over stdio. No dependencies and no network.
import readline from 'node:readline';
import { TOOLS, call } from './lib/tools.mjs';

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');

function handle(m) {
  if (!m || typeof m !== 'object' || m.method === undefined) return;
  const { id, method } = m, params = m.params ?? {}, ok = (result) => id !== undefined && send({ id, result });
  if (method === 'initialize') return ok({ protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'goldbeater', version: '0.1.0' }, instructions: 'Makes finished, matching sites, dashboards and READMEs. Order: brand, slots, make. Send words and facts; the design is done for you. Leave out anything you do not know. Never invent quotes, customers or numbers.' });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: TOOLS });
  if (method === 'tools/call') {
    try { return ok({ content: [{ type: 'text', text: call(params.name, params.arguments || {}) }] }); }
    catch (e) { return ok({ content: [{ type: 'text', text: e.message }], isError: true }); }
  }
  if (id !== undefined) send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
}

readline.createInterface({ input: process.stdin }).on('line', (l) => {
  if (!l.trim()) return;
  let m; try { m = JSON.parse(l); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  Array.isArray(m) ? m.forEach(handle) : handle(m);
});
