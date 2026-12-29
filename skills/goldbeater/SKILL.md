---
name: goldbeater
description: Makes finished, matching websites, landing pages, apps, dashboards, printable documents, GitHub READMEs, games and animated backgrounds, and removes the generated look from existing files. Use when the user asks to build, design, restyle, brand or de-slop any of these.
disable-model-invocation: true
---

The goldbeater tools do the design. You supply words and facts.

Call `make` once, with `brand` and every file the user wants in that one call. `dir` is the full path of the project folder. Its description shows what each kind takes, so you need no plan, no `slots` and no look around first, unless the facts are in files.

- Use only facts the user gave you or that are in the project. Leave a part out rather than invent it. No made-up quotes, customers or numbers. If you must draft example prices or rows, say so when you finish.
- Write for the reader: a headline with a point of view, short plain sentences, every price, time and rule you were given.
- A site already has live art, motion and sound. When the subject suits one, name a `backdrop`; give a count worth seeing `"tally":true`.
- Never write HTML or CSS for these kinds, and never read the made files back. They are finished.
- For numbers in a CSV, send the file name and columns. Never add up by hand.
- To change words later, send `make` only the values in `set`. To change the design, call `brand` with a new `look`, `color` or `art`.
- If `make` refuses because a file exists, ask the user before sending `overwrite`.
- For pages made another way, call `check` with `fix`, then repair what is left in that file yourself. Ask the user about every item marked "confirm".

Finish in a few plain sentences: the files, what you left out, and what the user should confirm, above all any date, sum or fact that looks wrong. Do not retell the content.
