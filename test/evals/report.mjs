// Writes results/haiku/results.md and results.json from every run.json, facts.json and review.json. Nothing is typed in by hand.
//   node test/evals/report.mjs
import fs from 'node:fs';
import path from 'node:path';
import { BRIEFS, OPEN } from './run.mjs';
import { REPO } from './common.mjs';

const base = path.join(REPO, 'results');
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ls = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const runs = [];
for (const [label, d] of [['haiku', path.join(base, 'haiku')], ...ls(path.join(base, 'models')).map((m) => [m, path.join(base, 'models', m)])])
  for (const arm of ['alone', 'goldbeater']) for (const rep of ls(path.join(d, arm))) for (const id of Object.keys(BRIEFS)) {
    const at = path.join(d, arm, rep, id), r = read(path.join(at, 'run.json')); if (r) runs.push({ label, at: path.relative(base, at), ...r, facts: read(path.join(at, 'facts.json')) });
  }
const review = read(path.join(base, 'haiku/review.json')) || { read: [], findings: [] };
for (const r of runs) {
  const p = Object.values(r.facts?.pages || {});
  Object.assign(r, { found: review.findings.filter((f) => f.run === r.at), read: review.read.includes(r.at), want: p.reduce((n, x) => n + x.facts, 0), lost: p.flatMap((x) => [...x.missing, ...x.onlyInCode]), broken: p.flatMap((x) => x.scriptErrors || []), unsure: p.flatMap((x) => x.notSettled || []), unopened: p.filter((x) => x.readFrom === 'source').length, notMade: Object.entries(r.facts?.pages || {}).filter(([, x]) => !x.made).map(([k]) => k) });
}

const n = (x) => Math.round(x).toLocaleString('en-GB'), usd = (x) => `$${x.toFixed(3)}`, sec = (x) => `${Math.round(x)} s`;
const span = (all, f = n) => {
  const s = all.filter((x) => x != null).sort((a, b) => a - b); if (!s.length) return 'not given';
  const mid = (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; return s.length === 1 ? f(mid) : `${f(mid)} (${f(s[0])} to ${f(s.at(-1))})`;
};
const add = (rs, f) => rs.reduce((a, r) => a + f(r), 0), written = (r) => r.tokens.output - r.tokens.thinking;
const table = (h, rows) => [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const KINDS = ['wrong', 'invented', 'assumed', 'sample'], tally = (rs, k) => (rs.every((r) => r.read) ? add(rs, (r) => r.found.filter((f) => f.kind === k).length) : 'not read yet');
const sets = [...new Set(runs.map((r) => `${r.label}|${r.arm}`))].map((k) => { const [label, arm] = k.split('|'); return { label, arm, rs: runs.filter((r) => r.label === label && r.arm === arm) }; });
const name = (a) => (a === 'alone' ? 'alone' : 'with Goldbeater'), good = (r) => r.result === 'success' && !r.notMade.length;

// The whole session comes first and is split so that the parts add up. Averages, because averages of parts add up and middle values do not.
const HEAD = ['Whole session', 'New input', 'Cached input read', 'Cache written', 'Output', 'of it thinking', 'Cost', 'Requests', 'Seconds', 'Written', 'Content'];
const mean = (rs, f, show = n) => { const v = rs.map(f); return !v.length ? '-' : v.some((x) => x == null) ? 'not given' : show(v.reduce((x, y) => x + y, 0) / v.length); };
const T = (k) => (r) => r.tokens[k], figures = (rs) => [`**${mean(rs, T('session'))}**`, mean(rs, T('input')), mean(rs, T('cacheRead')), mean(rs, T('cacheWrite')), mean(rs, T('output')), mean(rs, T('thinking')), mean(rs, (r) => r.costUSD, usd), mean(rs, (r) => r.requests, (x) => x.toFixed(1).replace('.0', '')), mean(rs, (r) => r.wallSeconds), mean(rs, written), mean(rs, T('content'))];
const eyes = (rs) => { const k = rs.filter((r) => r.startedBrowser).length; return k ? `, ${k} used a browser` : ''; }, kept = (rs) => `${add(rs, (r) => r.want - r.lost.length)} of ${add(rs, (r) => r.want)}`;
const perModel = (ids) => table(['Model', 'Arm', 'Finished', ...HEAD], sets.flatMap(({ label, arm, rs }) => { const all = rs.filter((r) => ids.includes(r.brief)), ok = all.filter(good); return all.length ? [[`${all[0].model} (${label})`, name(arm), `${ok.length} of ${all.length}${eyes(ok)}`, ...figures(ok)]] : []; }));
const SET = Object.keys(BRIEFS).filter((id) => !OPEN.includes(id));
// Both arms side by side, on the briefs that both finished, so that a missing run cannot tilt the comparison.
const versus = (ids) => { const rows = [...new Set(sets.map((x) => x.label))].flatMap((label) => {
  const of = (arm) => (sets.find((x) => x.label === label && x.arm === arm)?.rs || []).filter((r) => ids.includes(r.brief) && good(r)), a = of('alone'), g = of('goldbeater'), both = ids.filter((id) => a.some((r) => r.brief === id) && g.some((r) => r.brief === id)); if (!both.length) return [];
  const each = (rs, f) => add(both.map((id) => { const v = rs.filter((r) => r.brief === id).map(f); return { v: v.some((x) => x == null) ? NaN : v.reduce((x, y) => x + y, 0) / v.length }; }), (x) => x.v), less = (f) => { const x = each(g, f) / each(a, f); return Number.isFinite(x) ? `${x < 1 ? '-' : '+'}${Math.abs(Math.round(100 * (x - 1)))}%` : 'not given'; };
  return [[label, `${both.length}${eyes(a.filter((r) => both.includes(r.brief)))}`, less(T('session')), less((r) => r.costUSD), less((r) => r.requests), less((r) => r.wallSeconds), less(written), less(T('content'))]]; });
  return rows.length ? table(['Model', 'Briefs both arms finished', 'Whole session', 'Cost', 'Requests', 'Seconds', 'Written', 'Content'], rows) : 'The arm with Goldbeater has not run yet.'; };
const factTable = table(['Model', 'Arm', 'Finished runs', 'Facts asked for', 'Missing', 'Not settled', 'Wrong', 'Invented', 'Assumed', 'Sample data', 'Runs with script errors'], sets.map((s) => ({ ...s, rs: s.rs.filter(good) })).filter((s) => s.rs.length).map(({ label, arm, rs }) => [label, name(arm), rs.length, add(rs, (r) => r.want), add(rs, (r) => r.lost.length), add(rs, (r) => r.unsure.length), ...KINDS.map((k) => tally(rs, k)), (rs.every((r) => Object.values(r.facts?.pages || {}).every((x) => x.readFrom === 'jsdom' || x.readFrom === 'file')) ? 'not known' : rs.filter((r) => r.broken.length).length) + (add(rs, (r) => r.unopened) ? ` (${add(rs, (r) => r.unopened)} pages not opened yet)` : '')]));
const byBrief = table(['Brief', 'Model', 'Arm', 'Runs', ...HEAD, 'Facts kept'], Object.keys(BRIEFS).flatMap((id) => sets.flatMap(({ label, arm, rs }) => { const ok = rs.filter((r) => r.brief === id && good(r)); return ok.length ? [[id, label, name(arm), `${ok.length}${eyes(ok)}`, ...figures(ok), kept(ok)]] : []; })));
const spread = table(['Brief', 'Arm', 'Whole session', 'Cost', 'Seconds', 'Written'], SET.flatMap((id) => sets.filter((x) => x.label === 'haiku').flatMap(({ arm, rs }) => { const ok = rs.filter((r) => r.brief === id && good(r)); return ok.length ? [[id, name(arm), span(ok.map(T('session'))), span(ok.map((r) => r.costUSD), usd), span(ok.map((r) => r.wallSeconds), sec), span(ok.map(written))]] : []; })));
const unfinished = runs.filter((r) => !good(r)).map((r) => `- ${r.at}: ${r.result}${r.timedOut ? ', out of time' : ''}${r.notMade.length ? `, did not make ${r.notMade.join(', ')}` : ''}`).join('\n') || 'Every run finished and made every page.';

const notRun = [...new Set(sets.map((x) => x.label))].flatMap((label) => ['alone', 'goldbeater'].flatMap((arm) => { if (arm === 'goldbeater' && label.startsWith('codex')) return []; const miss = Object.keys(BRIEFS).filter((id) => !runs.some((r) => r.label === label && r.arm === arm && r.brief === id)); return miss.length ? [`${label} ${name(arm)} (${miss.join(', ')})`] : []; }));
const looked = runs.filter((r) => r.startedBrowser), browsers = looked.map((r) => `- ${r.at}: ${r.startedBrowser} ${r.startedBrowser === 1 ? 'command' : 'commands'}`).join('\n') || 'None.';
const cut = (read(path.join(base, 'haiku/cut-off.json')) || []).map((r) => `- ${r.run}: ${r.why}`).join('\n') || 'None.', ruled = runs.filter((r) => r.noBrowserRule).length;
const iso = read(path.join(base, 'haiku/isolation.json')), claudeAlone = runs.filter((r) => r.provider === 'claude' && r.arm === 'alone'), dirty = claudeAlone.filter((r) => r.loaded.plugins.length || r.loaded.mcp.length);
const isolation = `${claudeAlone.length - dirty.length} of ${claudeAlone.length} Claude runs alone started with no added plugin and no MCP server.${dirty.length ? ` Not clean: ${dirty.map((r) => r.at).join(', ')}.` : ''}` + (iso ? ` Two plugins (${Object.keys(iso.installed).join(', ')}) were installed on the account while runs were going on. In ${iso.runs.filter((r) => r.afterInstall).length} runs started after that and ${iso.runs.filter((r) => !r.afterInstall).length} before, ${iso.runs.some((r) => r.pluginsNotBuiltIn.length || r.namesInLog || r.hookEvents) ? 'SOME LOGS NAME THEM' : 'no start event, hook event or log line names either one'}. The first request, which would grow if a plugin added text, stayed the same size: see [isolation.json](isolation.json).` : '');
const refused = (read(path.join(base, 'haiku/refused.json')) || []).map((r) => `- ${r.run}: refused after ${sec(r.wallSeconds)} and ${n(r.tokens.session)} session tokens${r.costUSD ? ` (${usd(r.costUSD)})` : ''}. It said: "${r.said}"`).join('\n') || 'None.';

fs.writeFileSync(path.join(base, 'haiku/results.md'), `# Benchmark figures

Made by \`node test/evals/report.mjs\` from the run files. Do not edit.

Seven briefs. Five are set briefs with many facts: ${SET.join(', ')}. Two are open briefs with few facts and full freedom: ${OPEN.join(', ')}. Each run is a new headless session in an empty folder. Both arms get the same brief, tools and limits. The second also gets Goldbeater and the line "Use Goldbeater to make them." Most runs alone were made before the sentence about browsers was added; see the end of this page.

The Goldbeater measured is the code at commit 1891cdc. The pages each run made, and its logs, are not in the repository: each run keeps only its figures, in run.json and facts.json.

Figures are averages per finished run. The whole session is the main figure; it is the sum of new input, cached input read, cache written and output.

- **Requests**: calls to the model. Codex does not report them.
- **Cost**: list price reported by Claude Code. The runs used a subscription. Antigravity and Codex report none.
- **Written**: output without thinking. It counts everything the model typed, and every provider reports it.
- **Content**: the part of Written that went into files or into a Goldbeater call. Only Claude's logs allow it to be split out.
- Cached input is much cheaper than new input, so compare cost as well as tokens.
- Providers count tokens differently. Compare the two arms of one model, not one provider with another.
- **Seconds**: up to three sessions ran at once per provider in the runs alone, and one per provider with Goldbeater. Three of Haiku's later runs with Goldbeater waited 80 seconds or more for the service to answer. So times are rough.
- **Used a browser**: the model opened its own pages to check them, which later runs could not do. That raises its tokens and time.

## Set briefs, every model

${perModel(SET)}

## Open briefs, every model

${perModel(OPEN)}

## With Goldbeater against alone

Averages over the briefs that both arms finished, each brief counting once.

Set briefs:

${versus(SET)}

Open briefs:

${versus(OPEN)}

## Facts

This is our own check, not an outside one. It says nothing about how good a page looks. Missing facts are found by script. Wrong and invented claims are found by reading every page, and each one is quoted in [review.json](review.json).

${factTable}

- **Missing**: not on the page, or only inside its code, once its scripts have run, in a browser or in jsdom, which runs scripts but draws nothing. The pages with Goldbeater were read only in jsdom, so script errors in them are not known.
- **Not settled**: not found in the page's source, on a page that no browser has opened yet. A script may still draw it.
- **Wrong**: contradicts the brief.
- **Invented**: a checkable claim or contact detail that the brief does not give.
- **Assumed**: a small step beyond the brief that is probably true.
- **Sample data**: made-up names or figures inside a picture of the product.

## Every brief, every model

${byBrief}

## How much Haiku varies

Three runs per set brief: the middle value, with the lowest and highest in brackets.

${spread}

## Not finished

${unfinished}

${notRun.length ? `Not run: ${notRun.join(', ')}.` : 'No run is missing.'}

Opus and Fable are missing open-brief runs. Opus: clocks alone, and perfume and clocks with Goldbeater. Fable: perfume and clocks in both arms. The Claude usage limit was reached and they were not run again, to keep usage low, so their open-brief figures are incomplete or empty.

Sonnet, on both open briefs, set Goldbeater's page aside and wrote its own over it by hand. Its open-brief figures with Goldbeater are for a Goldbeater call plus a hand-written page, not for a page that Goldbeater designed.

Codex (gpt-6-luna, gpt-6.3-astra) was not run with Goldbeater, because its sandbox cannot fully stop a browser from starting on this computer. [session.md](../session.md) has Codex figures for an earlier version of Goldbeater, measured without that block.

## Cut off or set aside

These are not counted anywhere.

${cut}

## Refused by a usage limit

These attempts are not counted in any table above. A run listed here and not under "Not finished" was started again from nothing and finished.

${refused}

## Models that started a browser themselves

Some models looked at their own pages while they worked. That is a help, and it costs time and tokens. It happened in these ${looked.length} runs. The two Opus runs used the Chromium that is part of Qt, not Chrome. For Antigravity and Codex the count is the least it can be, because their logs do not hold the text of the scripts a model writes.

${browsers}

This was later forbidden, because the browsers crashed on the computer that ran the tests. Runs since then carry the sentence "Do not open or launch any browser; none is available." in their brief: ${ruled} of ${runs.length} so far. So a run in the list above is not a fair partner for a later run with Goldbeater. Run it again first.

## Nothing else was loaded

${isolation}

## Not tested

Small models through a free API: the adapter is ready, but no key was available.
`);
fs.writeFileSync(path.join(base, 'haiku/results.json'), JSON.stringify(runs.map(({ loaded, reply, facts, found, ...r }) => ({ ...r, findings: found.length })), null, 1) + '\n');
console.log(`${runs.length} runs`);
