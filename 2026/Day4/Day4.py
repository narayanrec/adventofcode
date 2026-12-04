from pathlib import Path


def read_input() -> list[str]:
    data_path = Path(__file__).with_name("day4_data")
    text = data_path.read_text(encoding="utf-8").strip()
    return text.splitlines()


def fits(line: str, p: int) -> bool:
    # Repeating a length-p unit (last copy cut short) gives the line iff every residue
    # class mod p holds at most one distinct non-'?' colour; '?' can take that colour.
    for k in range(p):
        if len(set(line[k::p]) - {"?"}) > 1:
            return False
    return True


def min_period(line: str) -> int:
    # p = len(line) always fits, so this always returns.
    return next(p for p in range(1, len(line) + 1) if fits(line, p))


def part1(lines: list[str]) -> None:
    total = sum(min_period(line) for line in lines)
    print(f"Sum of minimum repeat lengths: {total}")


def part2(lines: list[str]) -> None:
    combined = "".join(lines)
    print(f"Minimum repeat length of combined string: {min_period(combined)}")


if __name__ == "__main__":
    lines = read_input()
    part1(lines)
    part2(lines)
