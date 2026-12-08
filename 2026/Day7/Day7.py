import re
from collections import defaultdict
from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day7_data")
    return data_path.read_text(encoding="utf-8").strip()


@dataclass(eq=False)
class Point:
    name: str
    x: int | None = None  # None until resolved
    y: int | None = None

    @property
    def resolved(self) -> bool:
        return self.x is not None


@dataclass
class Instruction:
    point: Point  # the point this instruction places
    operation: str  # "absolute" | "delta" | "between"
    points: list[Point]  # [] for absolute, [ref] for delta, [a, b] for between
    offset: tuple[int, int] = (0, 0)  # the +dx,+dy of a delta

    def resolve_delta(self) -> None:
        (ref,) = self.points
        dx, dy = self.offset
        self.point.x = ref.x + dx
        self.point.y = ref.y + dy

    def resolve_between(self) -> None:
        # "between" is the midpoint; the input always gives whole numbers here.
        a, b = self.points
        sx, sy = a.x + b.x, a.y + b.y
        assert sx % 2 == 0 and sy % 2 == 0, f"{self.point.name}: midpoint isn't whole"
        self.point.x = sx // 2
        self.point.y = sy // 2

    def resolve(self) -> None:
        if self.operation == "delta":
            self.resolve_delta()
        elif self.operation == "between":
            self.resolve_between()
        # absolute points are already placed when parsed

    def equation(self) -> tuple[dict[str, int], tuple[int, int]]:
        # The instruction as a linear equation, the same for x and y:
        #   absolute  P = (x, y)    delta  P - R = (dx, dy)    between  2P - A - B = 0
        lhs: dict[str, int] = defaultdict(int)
        lhs[self.point.name] += 1
        rhs = (0, 0)
        if self.operation == "absolute":
            rhs = (self.point.x, self.point.y)
        elif self.operation == "delta":
            lhs[self.points[0].name] -= 1
            rhs = self.offset
        else:
            lhs[self.point.name] += 1
            for p in self.points:
                lhs[p.name] -= 1
        return {name: c for name, c in lhs.items() if c}, rhs


ABSOLUTE = re.compile(r"(\w+) is at (-?\d+),(-?\d+)")
DELTA = re.compile(r"(\w+) is ([+-]\d+),([+-]\d+) from (\w+)")
BETWEEN = re.compile(r"(\w+) is between (\w+) and (\w+)")


def parse(text: str) -> dict[str, list[Instruction]]:
    # One Point object per name, shared by every instruction that mentions it.
    points: dict[str, Point] = {}

    def point(name: str) -> Point:
        return points.setdefault(name, Point(name))

    # Map each point's name to the instructions that place it (some names have several).
    by_point: dict[str, list[Instruction]] = defaultdict(list)
    for line in text.splitlines():
        if m := ABSOLUTE.fullmatch(line):
            p = point(m[1])
            p.x, p.y = int(m[2]), int(m[3])
            ins = Instruction(p, "absolute", [])
        elif m := DELTA.fullmatch(line):
            ins = Instruction(
                point(m[1]), "delta", [point(m[4])], (int(m[2]), int(m[3]))
            )
        elif m := BETWEEN.fullmatch(line):
            ins = Instruction(point(m[1]), "between", [point(m[2]), point(m[3])])
        else:
            raise ValueError(f"can't parse: {line}")
        by_point[ins.point.name].append(ins)
    return dict(by_point)


def instruction_for(name: str, by_point: dict[str, list[Instruction]]) -> Instruction:
    found = by_point.get(name, [])
    if len(found) != 1:
        raise ValueError(f"{name} has {len(found)} instructions, expected exactly 1")
    return found[0]


def locate(target: str, by_point: dict[str, list[Instruction]]) -> Point:
    # Walk down from target towards absolute points, pushing one unresolved input at a
    # time, then unwind: a point whose inputs are all resolved is computed and popped.
    # Pushing one at a time keeps the stack a single chain, so a repeat means a cycle.
    # (One Point object per name and eq=False, so `in` compares identity; the chain is
    # short, so scanning it is cheap.)
    start = instruction_for(target, by_point).point
    stack = [start]
    while stack:
        top = stack[-1]
        if not top.resolved:
            ins = instruction_for(top.name, by_point)
            pending = [p for p in ins.points if not p.resolved]
            if pending:
                nxt = pending[0]
                if nxt in stack:
                    raise ValueError(f"cycle through {nxt.name}")
                stack.append(nxt)
                continue
            ins.resolve()
        stack.pop()
    return start


Row = tuple[dict[str, Fraction], Fraction, Fraction]  # coefficients, rhs x, rhs y


def solve(
    by_point: dict[str, list[Instruction]],
) -> dict[str, tuple[Fraction, Fraction]]:
    # Some points (like X) have no instruction of their own and are only pinned down by
    # combining several instructions, e.g. two "between"s for the same point. So solve
    # every instruction together as linear equations (Gauss-Jordan, exact Fractions).
    pivots: dict[str, Row] = {}  # pivot name -> row with coefficient 1 on that name
    for instructions in by_point.values():
        for ins in instructions:
            lhs, (rx, ry) = ins.equation()
            coeffs = {name: Fraction(c) for name, c in lhs.items()}
            x, y = Fraction(rx), Fraction(ry)
            # Remove every existing pivot name from the new equation.
            for name in [n for n in coeffs if n in pivots]:
                f = coeffs.pop(name, 0)
                if not f:
                    continue
                prow, px, py = pivots[name]
                for n, c in prow.items():
                    if n != name:
                        coeffs[n] = coeffs.get(n, 0) - f * c
                        if not coeffs[n]:
                            del coeffs[n]
                x, y = x - f * px, y - f * py
            if not coeffs:
                if x or y:
                    raise ValueError(f"contradictory instructions at {ins.point.name}")
                continue  # adds nothing new
            # Pivot on one remaining name, then remove it from the earlier rows.
            name, f = next(iter(coeffs.items()))
            coeffs = {n: c / f for n, c in coeffs.items()}
            x, y = x / f, y / f
            for other, (prow, px, py) in pivots.items():
                g = prow.get(name)
                if g:
                    for n, c in coeffs.items():
                        prow[n] = prow.get(n, 0) - g * c
                        if not prow[n]:
                            del prow[n]
                    pivots[other] = (prow, px - g * x, py - g * y)
            pivots[name] = (coeffs, x, y)

    # A point is determined when its row mentions nothing but itself. A few points off
    # the X/SHOVEL chains come out at half-coordinates, so values stay as Fractions.
    return {name: (x, y) for name, (prow, x, y) in pivots.items() if len(prow) == 1}


def part1(by_point: dict[str, list[Instruction]]) -> None:
    shovel = locate("SHOVEL", by_point)
    print(f"SHOVEL is at {shovel.x},{shovel.y}")


def part2(by_point: dict[str, list[Instruction]]) -> None:
    # X has no instruction of its own (it only appears in "HVQP is between JVC and X"),
    # so the stack can't start from it; solve all the instructions together instead.
    found = solve(by_point)
    if "X" not in found:
        raise ValueError("the instructions don't pin down X")
    x, y = found["X"]
    assert x.denominator == 1 and y.denominator == 1, "X isn't at whole coordinates"
    print(f"X is at {x},{y}")


if __name__ == "__main__":
    by_point = parse(read_input())
    part1(by_point)
    part2(by_point)
