# Prompt for Claude Code

Open Claude Code in this folder and paste everything below the line.

---

You are finishing Goldbeater, the project in this folder. It is a zero-dependency Node MCP server, command line tool and Claude Code plugin. A model sends words and facts, and Goldbeater renders the finished website, app, dashboard, document, README or game in one matching brand. The model never writes HTML or CSS. That is the core idea, so do not change it.

Read these first, in this order: `README.md`, `docs/STATUS.md`, `results/README.md`, `results/code-review.md`, `results/design-critique/report.md`. Then read `lib/`. Paths starting with `/tmp` or `/home/claude` in the reports are from another machine. The code has moved on since both reports were written, so check each point against the current code and apply edits by hand. Do not run `patch.py` or copy its files over.

## Rules
- Work on a new branch. Commit after each numbered step with a clear message. Do not push, publish, or change the licence unless I say so.
- `npm test` must pass before every commit. Every bug you fix gets a test that fails without the fix.
- No runtime dependencies and no network calls from the server or command line tool.
- Four MCP tools at most. Keep the tool list under 900 tokens; a test checks this.
- Content is data. Escape every value that reaches HTML, SVG, CSS, script, Markdown or front matter.
- Never overwrite a file Goldbeater did not make without `overwrite:true` and a byte-for-byte backup.
- Write original code. Learn from other projects only where the licence allows, and credit them in `NOTICE`.
- Look at your work. After any visual change, take screenshots at 1440, 820 and 390 and open them before you call it done.
- Use subagents for independent work, each in its own git worktree, then merge one at a time. Do not let two edit the same renderer.
- Report results honestly, including tests that fail or that you skipped.

## Set up
1. Run `git status`. The files are here but not committed. Review them, then commit them on your branch as the starting point.
2. Create `.mcp.json` in this folder. The app that copied the project here is not allowed to write that file:
   `{ "mcpServers": { "goldbeater": { "command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/server.mjs"] } } }`
   Then run `claude plugin validate .`
3. Run `npm test`. Expect 17 passes.
4. For the browser checks: `npm install --prefix tools`, then `pip install playwright pillow numpy fonttools brotli`. They use your installed Chrome; set `CHROME` to its path if it is not found.
5. `node test/samples.mjs samples` builds the six sample brands. `results/everything.zip` has the earlier output to compare with.

## Work, in order

### 1. Finish the bug list
From `results/code-review.md`. Findings 1, 2, 5, 6, 9 and 16 are fixed and tested. Prove and fix the rest: 3 (date formats, blank dates, total rows), 4 (gaps in a series must show as gaps, not zero), 7, 8 and 18 (automatic fixes that can damage good code), 10, 11, 12, 13 (slow with many groups), 14, 15, 17, 19 and 20. Then cover what the reviewer did not reach: time every checker rule on a 2 MB file and make none take over a second, try your own injection attacks on every kind, and test a read-only folder and a broken `.goldbeater/brand.json`.

### 2. Raise the design from 7 to 9 out of 10
From `results/design-critique/report.md`. Apply changes 1 to 9, then do 10 to 12, which were never looked at. The weakest parts are the game (4.5), the app (6), and the sameness of `press` and `porcelain`. Test each change with odd brand colours too, because the critic used only the built-in ones. After each change:
- `python3 tools/shot.py out 1440 900 full samples/*/index.html` (also 820 and 390), then look
- `python3 tools/text-over-art.py samples/*/index.html`
- `python3 tools/readable.py samples/*/{index,app,dashboard,document}.html`
When finished, have a fresh subagent score every look and kind without telling it the earlier scores. Repeat until sites average 8.5 or you have done three rounds, then tell me the scores either way.

### 3. Two new looks
- `orchard`: food producers, children, play, markets, craft. Warm, confident, big soft lettering.
- `velvet`: galleries, museums, watches, property, photography. A real deep colour that is not wine, teal or near-black.
Each needs its own new WebGL artwork in `lib/art.mjs`, a matching still SVG version, a page structure that differs from its neighbours, a sample brand in `lib/samples.mjs`, a data entry in `studio/studio.js`, words in `fits`, and baked lettering (`tools/glyphs.py`, SIL OFL fonts only, credited in `NOTICE` and `lib/glyphs.LICENSE.txt`). Avoid cream with serif and rust, purple gradients, and near-black with neon.

### 4. Languages
Add `lang` to the content. Set `html lang`, and `dir="rtl"` for Arabic, Hebrew, Persian and Urdu, using logical CSS properties. Add accented Latin letters to the banner lettering, and fall back to real text for scripts it cannot draw. Test with French, Arabic and Japanese brands.

### 5. Prove it on small models
- Run at least five varied briefs on Haiku, each with Goldbeater and alone, in fresh sessions. Record content tokens, whole-session tokens, time, errors, and any fact that was wrong or invented. Earlier runs are in `results/README.md` and the archive.
- If Ollama is installed, repeat with one local model of 7B to 14B through `cli.mjs`. If it is not, ask me before installing anything.
- Build `results/blind-test.html`: pairs of unlabelled screenshots in random order, a choice for each, and a tally at the end, so I can test it on ten people. The aim is that at least 7 in 10 prefer ours. Do not fill in results yourself.

### 6. Studio
Run `node studio/build.mjs studio-dist`, serve it locally, and test every control with a stand-in for `window.claude`. Make sure it works with the new looks and shows a clear message when Claude is not available.

### 7. Ready to share
Update `README.md` by editing `docs/readme-content.json` and running `node cli.mjs make readme docs/readme-content.json --overwrite`. Add real screenshots, a `CHANGELOG.md`, and a GitHub Actions workflow that runs `npm test` on Node 20, 22 and 24. Update `docs/STATUS.md`. Then stop and show me a summary, the final screenshots, and the exact commands to push and release. Wait for my yes.

Start with the set-up, then tell me your plan for step 1 in a few lines and begin.
