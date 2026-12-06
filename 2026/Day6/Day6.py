from collections import defaultdict
from math import isqrt
from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day6_data")
    return data_path.read_text(encoding="utf-8").strip()


def parse_connections(text: str) -> dict[int, set[int]]:
    # "5-7,6,2" links 5 with 7, 6 and 2; every link is stored both ways.
    conn: dict[int, set[int]] = defaultdict(set)
    for line in text.splitlines():
        left, right = line.split("-")
        a = int(left)
        for id in map(int, right.split(",")):
            conn[a].add(id)
            conn[id].add(a)
    return dict(conn)


def build_grid(
    conn: dict[int, set[int]], start: tuple[int, int] | None = None
) -> list[list[int]]:
    # start = (corner, its neighbour along the top row); any choice gives the same grid
    # up to rotation/reflection.
    n = isqrt(len(conn))
    assert n * n == len(conn), f"{len(conn)} numbers don't form a square grid"

    if start is None:
        corner = min(id for id, nbrs in conn.items() if len(nbrs) == 2)
        start = (corner, min(conn[corner]))
    corner, second = start
    assert len(conn[corner]) == 2 and second in conn[corner]

    # Top row: walk along the border. Border cells have 3 links and corners 2, so the
    # next cell is the unplaced neighbour with fewer than 4 links (not the interior one).
    row = [corner, second]
    placed = set(row)
    while len(row) < n:
        (nxt,) = [
            id for id in conn[row[-1]] if id not in placed and len(conn[id]) < 4
        ]
        row.append(nxt)
        placed.add(nxt)
    assert len(conn[row[-1]]) == 2, "top row doesn't end on a corner"
    grid = [row]

    # Every other row: with the row above filled, each of its cells has left, right and
    # up already placed, so its one unplaced neighbour is the cell directly below.
    for _ in range(n - 1):
        row = []
        for id in grid[-1]:
            (below,) = [nbr_id for nbr_id in conn[id] if nbr_id not in placed]
            row.append(below)
            placed.add(below)
        grid.append(row)
    return grid


Coord = tuple[int, int]

# Part 2: these lights pin the grid down; find where TARGET ends up.
ANCHORS: dict[int, Coord] = {1: (47, 30), 2: (29, 59), 3: (56, 35)}
TARGET = 2026

# The 8 symmetries of a square: 4 rotations, each optionally mirrored.
SYMMETRIES = [
    lambda r, c: (r, c),
    lambda r, c: (r, -c),
    lambda r, c: (-r, c),
    lambda r, c: (-r, -c),
    lambda r, c: (c, r),
    lambda r, c: (c, -r),
    lambda r, c: (-c, r),
    lambda r, c: (-c, -r),
]


def place(grid: list[list[int]], anchors: dict[int, Coord]) -> dict[int, Coord]:
    # build_grid's layout is right up to rotation/reflection and position. Find the one
    # symmetry + offset that puts every anchor on its coordinates, and apply it to all.
    pos = {id: (r, c) for r, row in enumerate(grid) for c, id in enumerate(row)}
    fits = []
    for sym in SYMMETRIES:
        offsets = set()
        for id, (x, y) in anchors.items():
            sx, sy = sym(*pos[id])
            offsets.add((x - sx, y - sy))
        if len(offsets) == 1:
            fits.append((sym, offsets.pop()))
    assert len(fits) == 1, f"{len(fits)} placements match the anchors"
    sym, (dx, dy) = fits[0]
    coords = {}
    for id, (r, c) in pos.items():
        sx, sy = sym(r, c)
        coords[id] = (sx + dx, sy + dy)
    return coords


def part1(conn: dict[int, set[int]]) -> None:
    grid = build_grid(conn)
    n = len(grid)
    print(f"Centre of the {n}x{n} grid: {grid[n // 2][n // 2]}")


def part2(conn: dict[int, set[int]]) -> None:
    x, y = place(build_grid(conn), ANCHORS)[TARGET]
    print(f"Light {TARGET} is at {x},{y}")


if __name__ == "__main__":
    conn = parse_connections(read_input())
    part1(conn)
    part2(conn)
