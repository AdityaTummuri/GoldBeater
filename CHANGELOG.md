# Changelog

## 0.2.0, not released

### New
- The game is rebuilt: a poster start screen, blocks and ground of its own in each look, combos, pause, optional sound, and play without Matter.js.
- Each look has its own page structure for sites, apps and documents.
- Sites have a phone menu. Dashboards have a lead number, small trend lines and a data table that works without scripts.
- Apps have live summary figures, sortable columns with a total, a phone layout, and status shown by colour, shape and word.
- Documents show code, lists, links and table totals, and keep line breaks.
- Banner and icon lettering draws accented Latin letters.

### Fixed
- Dashboards refuse unclear dates and mixed currencies instead of guessing, show missing months as gaps, never add up ID columns, and say when refunds are in a total.
- Dashboards no longer group by a column of email addresses unless you name it.
- A second document no longer replaces the first without a copy. Either every file of a request is written or none is.
- Content that has no place on the page is named in the reply instead of vanishing.
- `check --fix` makes only exact edits in safe places. Rules without a safe fix only report.
- `check` tests every file it is given, and stays fast on large and hostile files.
- The server keeps running after bad messages.

### Changed
- Raw HTML in README text is shown as text.
- A button with nowhere to lead is left out, and the reply says so.

## 0.1.0

First version: site, app, dashboard, document, README, game and artwork in six looks.
