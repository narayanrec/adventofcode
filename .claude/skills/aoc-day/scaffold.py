#!/usr/bin/env python3
"""Scaffold an Advent of Code day: <repo>/<year>/Day<N>/{day<N>_data, Day<N>.py, Day<N>.js}."""

import re
import sys
from datetime import date
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

PY_TEMPLATE = '''from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day{n}_data")
    return data_path.read_text(encoding="utf-8").strip()


def part1(data: str) -> None:
    print(data)


def part2(data: str) -> None:
    pass


if __name__ == "__main__":
    data = read_input()
    part1(data)
    part2(data)
'''

JS_TEMPLATE = '''const fs = require("node:fs");
const path = require("node:path");

function readInput() {{
  const dataPath = path.join(__dirname, "day{n}_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}}

function part1(data) {{
  console.log(data);
}}

function part2(data) {{}}

function main() {{
  const data = readInput();
  part1(data);
  part2(data);
}}

main();
'''


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: scaffold.py <day> [year]", file=sys.stderr)
        return 1

    match = re.search(r"\d+", sys.argv[1])
    if not match:
        print(f"Could not find a day number in {sys.argv[1]!r}", file=sys.stderr)
        return 1
    n = int(match.group())
    year = sys.argv[2] if len(sys.argv) > 2 else str(date.today().year)

    day_dir = REPO_ROOT / year / f"Day{n}"
    day_dir.mkdir(parents=True, exist_ok=True)

    files = {
        f"day{n}_data": "",
        f"Day{n}.py": PY_TEMPLATE.format(n=n),
        f"Day{n}.js": JS_TEMPLATE.format(n=n),
    }
    for name, content in files.items():
        target = day_dir / name
        if target.exists():
            print(f"skipped (exists): {target}")
            continue
        target.write_text(content, encoding="utf-8")
        print(f"created: {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
