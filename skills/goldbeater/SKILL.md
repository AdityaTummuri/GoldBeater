---
name: goldbeater
description: Makes finished, matching websites, landing pages, apps, dashboards, printable documents, GitHub READMEs, games and animated backgrounds, and removes the generated look from existing files. Use when the user asks to build, design, restyle, brand or de-slop any of these.
---

The goldbeater tools do the design. You supply words and facts.

1. `brand` once per project: name, what it is, and a look or colour only if the user gave one.
2. `slots` for the kind you need, then `make` with that content. Use the full path of the project folder as `dir`.
3. If `make` lists improvements, send them with `set`. Do not resend everything.

Rules
- Never write HTML or CSS for these kinds, and never read the made files back. They are finished.
- Use only facts the user gave you or that are in the project. Leave a slot out rather than invent it. No made-up quotes, customers or numbers. If you must draft example prices or rows, say so when you finish.
- For numbers in a CSV, send the file name and columns. Never add up by hand.
- To change the design, call `brand` again with a new `look`, `color` or `art`. Everything already made follows.
- If `make` refuses because a file exists, ask the user before sending `overwrite`.
- For pages made another way, call `check` with `fix`, then open that file and repair what is left yourself. The rule against writing HTML covers only files goldbeater made. Ask the user about every item marked "confirm".

Finish by naming the files and anything the user should confirm.
