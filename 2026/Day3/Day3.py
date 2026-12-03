from pathlib import Path


def read_input() -> list[list[str]]:
    data_path = Path(__file__).with_name("day3_data")
    text = data_path.read_text(encoding="utf-8").strip()
    return [list(line) for line in text.splitlines()]


def part1(grid: list[list[str]]) -> None:
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "#":
                continue
            # (r, c) is the top-left corner; try every side length that fits in the grid.
            for k in range(1, min(rows - r, cols - c)):
                if grid[r][c + k] == "#" and grid[r + k][c] == "#" and grid[r + k][c + k] == "#":
                    count += 1
    print(f"Number of squares: {count}")


def part2(grid: list[list[str]]) -> None:
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            # (r, c) is the top-left of a bounding box of size n. A square tilted by t
            # (0 <= t < n) touches each side of the box once; t = 0 is the straight square.
            for n in range(1, min(rows - r, cols - c)):
                for t in range(n):
                    if (
                        grid[r][c + t] == "#"  # top
                        and grid[r + t][c + n] == "#"  # right
                        and grid[r + n][c + n - t] == "#"  # bottom
                        and grid[r + n - t][c] == "#"  # left
                    ):
                        count += 1
    print(f"Number of squares (including rotated): {count}")


if __name__ == "__main__":
    grid = read_input()
    part1(grid)
    part2(grid)
