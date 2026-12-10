from collections import deque
from pathlib import Path

EXAMPLE = """\
...#..
......
F...F.
L..7..
......
...#.."""

# direction -> (dr, dc, opposite direction)
DIRS = {
    "U": (-1, 0, "D"),
    "D": (1, 0, "U"),
    "L": (0, -1, "R"),
    "R": (0, 1, "L"),
}

# trace -> directions it connects to
SHAPES = {
    "|": {"U", "D"},
    "-": {"L", "R"},
    "F": {"D", "R"},
    "7": {"D", "L"},
    "L": {"U", "R"},
    "J": {"U", "L"},
}

# base print time in microseconds
COST = {"|": 2, "-": 3, "F": 5, "7": 7, "L": 11, "J": 13}


def read_input() -> str:
    data_path = Path(__file__).with_name("day9_data")
    return data_path.read_text(encoding="utf-8").strip()


def parse(data: str) -> list[str]:
    return data.splitlines()


def deduce(grid: list[str]) -> list[str]:
    """Fill in every '.' whose shape is forced, by constraint propagation."""
    rows, cols = len(grid), len(grid[0])

    def open_cell(r: int, c: int) -> bool:
        return 0 <= r < rows and 0 <= c < cols and grid[r][c] != "#"

    # Candidate shapes per non-'#' cell, minus those pointing off-grid or into '#'.
    cand: dict[tuple[int, int], set[str]] = {}
    for r, row in enumerate(grid):
        for c, ch in enumerate(row):
            if ch == "#":
                continue
            options = {ch} if ch in SHAPES else set(SHAPES)
            cand[r, c] = {
                s
                for s in options
                if all(open_cell(r + DIRS[d][0], c + DIRS[d][1]) for d in SHAPES[s])
            }

    queue = deque(cand)
    queued = set(cand)
    while queue:
        cell = queue.popleft()
        queued.discard(cell)
        r, c = cell
        before = len(cand[cell])
        for d, (dr, dc, back) in DIRS.items():
            nb = cand.get((r + dr, c + dc))
            if nb is None:
                continue  # off-grid or '#': already handled up front
            links_back = [back in SHAPES[s] for s in nb]
            if not any(links_back):
                # Neighbour can never point back: this cell can't point at it.
                cand[cell] = {s for s in cand[cell] if d not in SHAPES[s]}
            elif all(links_back):
                # Neighbour always points here: this cell must point back.
                cand[cell] = {s for s in cand[cell] if d in SHAPES[s]}
        if len(cand[cell]) < before:
            for dr, dc, _ in DIRS.values():
                nb_cell = (r + dr, c + dc)
                if nb_cell in cand and nb_cell not in queued:
                    queue.append(nb_cell)
                    queued.add(nb_cell)

    out = [list(row) for row in grid]
    for (r, c), options in cand.items():
        if len(options) == 1:
            out[r][c] = next(iter(options))
    return ["".join(row) for row in out]


def print_time(grid: list[str]) -> int:
    total = 0
    for r, row in enumerate(grid):
        for c, ch in enumerate(row):
            if ch in COST:
                total += COST[ch] * (1 + r + 1000 * c)
    return total


class Contradiction(Exception):
    pass


class LoopState:
    """Edge-based state for the one-loop solver.

    Cells are ids r*cols+c. Each edge between adjacent open cells is
    unknown (0), ON (1) or OFF (-1). ON edges form path pieces; `end` maps
    each piece's end cell to its other end so we can refuse early loops.
    """

    def __init__(self, nbrs: dict[int, list[tuple[str, int]]]) -> None:
        self.nbrs = nbrs
        self.n = len(nbrs)
        self.edge: dict[tuple[int, int], int] = {}
        for a, lst in nbrs.items():
            for _, b in lst:
                self.edge[min(a, b), max(a, b)] = 0
        self.on = dict.fromkeys(nbrs, 0)
        self.unk = {a: len(lst) for a, lst in nbrs.items()}
        self.end: dict[int, int] = {}
        self.on_total = 0
        self.queue: list[int] = []

    def copy(self) -> "LoopState":
        s = object.__new__(LoopState)
        s.nbrs, s.n = self.nbrs, self.n
        s.edge, s.on, s.unk = self.edge.copy(), self.on.copy(), self.unk.copy()
        s.end, s.on_total, s.queue = self.end.copy(), self.on_total, []
        return s

    def set_on(self, a: int, b: int) -> None:
        key = (min(a, b), max(a, b))
        if self.edge[key] == 1:
            return
        if self.edge[key] == -1:
            raise Contradiction
        ea, eb = self.end.get(a, a), self.end.get(b, b)
        if ea == b and self.on_total + 1 != self.n:
            raise Contradiction  # would close a loop that misses cells
        self.edge[key] = 1
        self.on_total += 1
        for x in (a, b):
            self.on[x] += 1
            self.unk[x] -= 1
            if self.on[x] > 2:
                raise Contradiction
            self.end.pop(x, None)
        if ea != b:  # join two pieces: their far ends now point at each other
            self.end[ea], self.end[eb] = eb, ea
        self.queue += (a, b, ea, eb)

    def set_off(self, a: int, b: int) -> None:
        key = (min(a, b), max(a, b))
        if self.edge[key] == -1:
            return
        if self.edge[key] == 1:
            raise Contradiction
        self.edge[key] = -1
        self.unk[a] -= 1
        self.unk[b] -= 1
        self.queue += (a, b)

    def state(self, a: int, b: int) -> int:
        return self.edge[min(a, b), max(a, b)]

    def propagate(self) -> None:
        while self.queue:
            x = self.queue.pop()
            on, unk = self.on[x], self.unk[x]
            if on > 2 or on + unk < 2:
                raise Contradiction
            if unk:
                unknown = [b for _, b in self.nbrs[x] if self.state(x, b) == 0]
                if on == 2:
                    for b in unknown:
                        self.set_off(x, b)
                elif on + unk == 2:
                    for b in unknown:
                        self.set_on(x, b)
            if self.on[x] == 1 and self.on_total + 1 != self.n:
                # Linking x to its own piece's other end would close an early loop.
                p = self.end[x]
                key = (min(x, p), max(x, p))
                if self.edge.get(key) == 0:
                    self.set_off(x, p)


def solve_loop(grid: list[str]) -> list[str]:
    """Fill every non-'#' cell so all traces form a single closed loop."""
    rows, cols = len(grid), len(grid[0])
    nbrs: dict[int, list[tuple[str, int]]] = {}
    for r, row in enumerate(grid):
        for c, ch in enumerate(row):
            if ch == "#":
                continue
            nbrs[r * cols + c] = [
                (d, (r + dr) * cols + c + dc)
                for d, (dr, dc, _) in DIRS.items()
                if 0 <= r + dr < rows and 0 <= c + dc < cols and grid[r + dr][c + dc] != "#"
            ]

    start = LoopState(nbrs)
    for a, lst in nbrs.items():
        ch = grid[a // cols][a % cols]
        if ch in SHAPES:
            dirs = dict(lst)
            if not SHAPES[ch] <= dirs.keys():
                raise ValueError(f"trace {ch} at {divmod(a, cols)} points off the board")
            for d, b in lst:
                (start.set_on if d in SHAPES[ch] else start.set_off)(a, b)
    start.queue += list(nbrs)

    stack = [start]
    while stack:
        st = stack.pop()
        try:
            st.propagate()
        except Contradiction:
            continue
        open_cells = [a for a in nbrs if st.unk[a]]
        if not open_cells:
            return loop_to_grid(grid, st)
        # Branch on a path end with the fewest choices (or any cell, if none).
        ends = [a for a in open_cells if st.on[a] == 1]
        pick = min(ends or open_cells, key=st.unk.__getitem__)
        for _, b in nbrs[pick]:
            if st.state(pick, b) == 0:
                child = st.copy()
                try:
                    child.set_on(pick, b)
                except Contradiction:
                    continue
                stack.append(child)
    raise ValueError("no single-loop filling exists")


def loop_to_grid(grid: list[str], st: LoopState) -> list[str]:
    cols = len(grid[0])
    by_dirs = {frozenset(dirs): ch for ch, dirs in SHAPES.items()}
    out = [list(row) for row in grid]
    for a, lst in st.nbrs.items():
        dirs = frozenset(d for d, b in lst if st.state(a, b) == 1)
        out[a // cols][a % cols] = by_dirs[dirs]
    # Sanity check: walking the loop from any cell visits every open cell.
    first = next(iter(st.nbrs))
    prev, cur, steps = None, first, 0
    while True:
        nxt = next(b for _, b in st.nbrs[cur] if b != prev and st.state(cur, b) == 1)
        prev, cur, steps = cur, nxt, steps + 1
        if cur == first:
            break
    if steps != st.n:
        raise ValueError(f"loop covers {steps} of {st.n} cells")
    return ["".join(row) for row in out]


def part1(data: str) -> None:
    grid = deduce(parse(data))
    print(print_time(grid))


def part2(data: str) -> None:
    print(print_time(solve_loop(parse(data))))


if __name__ == "__main__":
    data = read_input() or EXAMPLE  # fall back to the example until input is pasted
    part1(data)
    part2(data)
