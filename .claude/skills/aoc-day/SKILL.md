---
name: aoc-day
description: Scaffold a new Advent of Code day folder (DayN/ with dayN_data, DayN.py, DayN.js that read the data file and print it). Use when the user asks to scaffold, create or set up a new AoC day, e.g. "/aoc-day 3" or "set up day 3".
argument-hint: <day-number> [year]
---

# Scaffold an Advent of Code day

Creates `<repo>/<year>/Day<N>/` containing:

- `day<N>_data` — empty input file for the user to paste their puzzle input into
- `Day<N>.py` — reads `day<N>_data` next to itself and prints it (`part1`/`part2` stubs)
- `Day<N>.js` — the same in Node.js

## Steps

1. Get the day number from the arguments (`$ARGUMENTS`). Accept `3`, `Day3`, `day 3`, etc. If none was given, ask the user for it.
2. Year: use the second argument if given. Otherwise use the year folder the current working directory is inside (e.g. `2026`). If that's not clear, use the current year.
3. Run the scaffold script (it locates the repo root itself, so any cwd works):

   ```bash
   python3 "$(git rev-parse --show-toplevel)/.claude/skills/aoc-day/scaffold.py" <day> <year>
   ```

   The script refuses to overwrite: if any target file already exists, it skips that file and says so.
4. Tell the user which files were created and remind them to paste the puzzle input into `day<N>_data`. Run with `python3 Day<N>.py` / `node Day<N>.js` from inside the day folder.
