---
name: port-js
description: Port an Advent of Code day's Python solution (DayN.py) to JavaScript (DayN.js) and verify both print the same answers. Use when the user asks to port, translate or convert a day to JS, or to optimize a day's JS version, e.g. "/port-js 3".
argument-hint: <day-number> [year]
---

# Port DayN.py to DayN.js

1. Get the day number from `$ARGUMENTS` (accept `3`, `Day3`, `day 3`). Year: use the second argument, else the year folder the cwd is in, else the most recent year folder in the repo. The folder is `<repo>/<year>/Day<N>/`.
2. Read `Day<N>.py` in full. If it is still the scaffold stub (`part1` only prints the data), stop and tell the user there's nothing to port yet.
3. Write `Day<N>.js` with the same structure as the scaffold template: `require("node:fs")` and `require("node:path")`, read `day<N>_data` via `path.join(__dirname, ...)` and `.trim()` it, define `part1`/`part2` and call them from `main()`. Standard library only.
   - Keep the same output text as the Python so the outputs can be compared.
   - Idiomatic, efficient JS is welcome: closed-form math or a simpler algorithm instead of a literal translation, as long as the results are the same. Add a short comment explaining any non-obvious shortcut.
   - If `Day<N>.js` already has a real solution, edit it instead of starting over.
4. Verify from the day folder:

   ```bash
   cd <repo>/<year>/Day<N> && diff <(python3 Day<N>.py) <(node Day<N>.js) && echo MATCH
   ```

   If the outputs differ, find out why and fix the JS. Don't change the Python unless it has an obvious bug, and if it does, tell the user rather than fixing it quietly. Leave out debug-only `console.log` lines.
5. Report the answers and whether the two languages match, and describe any optimization you made in one line.
