from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day3_data")
    return data_path.read_text(encoding="utf-8").strip()


def part1(data: str) -> None:
    print(data)


def part2(data: str) -> None:
    pass


if __name__ == "__main__":
    data = read_input()
    part1(data)
    part2(data)
