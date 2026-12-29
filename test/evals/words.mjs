// The words of each page after its own scripts have run, read without a browser, for check.py when a page cannot be captured.
//   JSDOM=/any/folder/node_modules/jsdom/lib/api.js node test/evals/words.mjs OUT RUN...    (RUN is a folder such as results/haiku/goldbeater/r1/wine)
// OUT gets the same .json files as capture.py, marked readBy. jsdom draws nothing, so script errors and hidden words are not known.
// A file that capture.py wrote is left alone.
import fs from 'node:fs';
import path from 'node:path';
const { JSDOM, VirtualConsole } = await import(process.env.JSDOM), [out, ...runs] = process.argv.slice(2);
class Watch { observe() {} unobserve() {} disconnect() {} }
for (const run of runs) for (const page of fs.readdirSync(path.join(run, 'files')).filter((f) => f.endsWith('.html'))) {
  const to = path.join(out, `${path.resolve(run).split(path.sep).slice(-4).join('-')}-${page}.json`); if (fs.existsSync(to) && !JSON.parse(fs.readFileSync(to)).readBy) continue;
  const { window: w } = new JSDOM(fs.readFileSync(path.join(run, 'files', page), 'utf8'), { runScripts: 'dangerously', url: 'https://page.example/', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
    beforeParse(x) { x.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); x.IntersectionObserver = x.ResizeObserver = Watch; x.scrollTo = () => {}; } });
  await new Promise((r) => setTimeout(r, 300));
  const d = w.document, label = [...d.querySelectorAll('[aria-label],[alt],[title],[placeholder]')].map((e) => ['aria-label', 'alt', 'title', 'placeholder'].map((k) => e.getAttribute(k)).filter(Boolean).join(' ')), links = [...d.querySelectorAll('a[href^="tel:"],a[href^="mailto:"]')].map((a) => a.getAttribute('href'));
  for (const e of d.querySelectorAll('script,style,noscript,template')) e.remove();
  for (const e of d.body.querySelectorAll('*')) if (/^(ADDRESS|ARTICLE|BR|BUTTON|D[DLT]|DIV|FIG|FOOTER|FORM|H[1-6]|HEADER|LABEL|LI|MAIN|NAV|OPTION|P|SECTION|SUMMARY|T[DHR])/.test(e.tagName)) e.after('\n'); else e.after(' ');
  const words = [d.title, d.querySelector('meta[name=description]')?.content || '', d.body.textContent, ...label.map((l) => `[${l}]`), ...new Set(links)].join('\n').replace(/[ \t]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n');
  fs.writeFileSync(to, JSON.stringify({ readBy: 'jsdom', words, scriptErrors: null, loadsFrom: null, creditsHidden: [] }, null, 1)); w.close();
}
