// Turns a Claude Code stream-json log into the figures we report. Token counts are the API's own, from the final result event.
// "content" is the part that ends up in files or in a goldbeater call: Write and Edit text, shell commands that write a file,
// and goldbeater arguments. The API does not count it apart, so each reply's non-thinking tokens are split by characters.
import { browserStarts } from './common.mjs';

export const COUNTED = 'API usage from the final result event. content is non-thinking output, split by characters.';
const text = (b) => (b.type === 'text' ? b.text : b.type === 'tool_use' ? JSON.stringify(b.input) : '');
export const payload = (b) => {
  if (b.type !== 'tool_use') return '';
  const i = b.input || {};
  if (b.name === 'Write') return i.content || '';
  if (b.name === 'Edit') return i.new_string || '';
  if (b.name === 'Bash') return /<<|(^|[^0-9&>])>{1,2}\s*[^&\s]|writeFile|\.write\(/.test(i.command || '') ? i.command : '';
  return /goldbeater__/.test(b.name) ? JSON.stringify(i) : '';
};

// Percent left, as the service last reported it during the run.
const limits = (events) => { const i = events.filter((e) => e.type === 'rate_limit_event').at(-1)?.rate_limit_info, w = i?.unifiedWindows || {}, left = (x) => (x ? Math.round(100 - 100 * x.utilization) : null); return i ? { fiveHour: left(w.five_hour), weekly: left(w.seven_day), usingPaidOverage: !!i.isUsingOverage } : undefined; };

// A refused request still ends with subtype "success"; is_error and the status tell it apart.
export const outcome = (end) => (end.api_error_status === 429 ? 'refused' : end.is_error && end.subtype === 'success' ? 'api_error' : end.subtype || 'none');

export function summarise(events, clean = String) {
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init') || {}, ends = events.filter((e) => e.type === 'result'), end = ends.at(-1) || {};
  // A session wakes up again when a program it left running ends, and then reports twice. Tokens and turns are per report, cost is the total so far.
  const denials = ends.flatMap((e) => e.permission_denials || []).filter((d, i, all) => all.findIndex((x) => x.tool_use_id === d.tool_use_id) === i);
  const u = (k) => ends.reduce((n, e) => n + (e.usage?.[k] || 0), 0);
  const replies = new Map(); let id = null;
  const get = (k) => replies.get(k) || replies.set(k, { out: 0, think: 0, all: 0, content: 0 }).get(k);
  const tools = {}, names = {}, errors = [], shell = new Map(), written = []; let chars = 0;
  for (const e of events) {
    if (e.type === 'stream_event' && e.event.type === 'message_start') id = e.event.message.id;
    if (e.type === 'stream_event' && e.event.type === 'message_delta' && id) { const r = get(id); r.out = e.event.usage?.output_tokens || r.out; r.think = e.event.usage?.output_tokens_details?.thinking_tokens || r.think; }
    if (e.type === 'assistant') for (const b of e.message.content) {
      const r = get(e.message.id), p = payload(b), all = JSON.stringify(text(b)).length; r.all += all; r.content += p ? Math.min(JSON.stringify(p).length, all) : 0; chars += p.length;
      if (b.type === 'tool_use') { tools[b.name] = (tools[b.name] || 0) + 1; names[b.id] = b.name; if (b.name === 'Bash') shell.set(b.id, b.input?.command || ''); if (b.input?.file_path) written.push({ file: b.input.file_path, text: b.input.content || b.input.new_string || '' }); }
    }
    if (e.type === 'user' && Array.isArray(e.message.content)) for (const b of e.message.content) if (b.type === 'tool_result' && b.is_error) errors.push({ tool: names[b.tool_use_id] || '?', text: clean(typeof b.content === 'string' ? b.content : (b.content || []).map((c) => c.text || '').join(' ')).slice(0, 300) });
  }
  const sum = [...replies.values()], content = Math.round(sum.reduce((n, r) => n + (r.all ? ((r.out - r.think) * r.content) / r.all : 0), 0));
  const input = u('input_tokens'), cacheRead = u('cache_read_input_tokens'), cacheWrite = u('cache_creation_input_tokens'), output = u('output_tokens');
  return {
    model: init.model, client: `Claude Code ${init.claude_code_version}`, result: outcome(end), turns: ends.length ? ends.reduce((n, e) => n + (e.num_turns || 0), 0) : null, apiSeconds: end.duration_api_ms ? +(end.duration_api_ms / 1000).toFixed(1) : null, costUSD: end.total_cost_usd ?? null,
    counted: COUNTED, tokens: { input, cacheRead, cacheWrite, output, session: input + cacheRead + cacheWrite + output, thinking: ends.reduce((n, e) => n + (e.usage?.output_tokens_details?.thinking_tokens || 0), 0), content, repliesAddUp: sum.reduce((n, r) => n + r.out, 0) === output },
    contentCharacters: chars, requests: sum.filter((r) => r.out).length, tools, toolErrors: errors, startedBrowser: browserStarts([...shell].filter(([k]) => !denials.some((d) => d.tool_use_id === k)).map(([, c]) => c), written), permissionDenials: denials.map((d) => ({ tool: d.tool_name, input: clean(JSON.stringify(d.tool_input)).slice(0, 300) })),
    loaded: { tools: init.tools, mcp: (init.mcp_servers || []).map((s) => `${s.name}: ${s.status}`), plugins: (init.plugins || []).map((p) => p.name).filter((n) => !n.startsWith('cc-plugin-')), skills: init.skills },
    limitsLeft: limits(events), reply: clean((end.is_error ? end : ends[0] || end).result),
  };
}
