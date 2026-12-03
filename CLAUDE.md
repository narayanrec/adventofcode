# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Puzzle solutions, one folder per day: `<year>/Day<N>/` holds `day<N>_data` (puzzle input), `Day<N>.py` and `Day<N>.js`. Each script reads the data file next to itself and prints the part 1 and part 2 answers. Use only the standard library (Python 3, Node `node:` modules). There is no package manager, build or test setup.

- New day: use the `/aoc-day` skill (`.claude/skills/aoc-day/scaffold.py`). Don't create these files by hand.
- Run: `python3 Day<N>.py` and `node Day<N>.js` (either works from any cwd).
- Workflow: the user writes the Python solution themselves. Claude's job is to port it to `Day<N>.js` and optimize it there (use `/port-js`). Don't write or rewrite the Python solution unless asked.
- Lint: `uvx ruff check .` and `npx --yes eslint@9 .` (configs: `ruff.toml`, `eslint.config.js`). A PostToolUse hook runs these on each edited file. Stay on ESLint 9: v10 doesn't support the local Node 23.
- Python and JS must agree: after changing either file for a day, run both and confirm they print the same answers.
