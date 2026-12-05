import re
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day5_data")
    return data_path.read_text(encoding="utf-8").strip()


class Button(ABC):
    @abstractmethod
    def press(self, value: int) -> int: ...


@dataclass(frozen=True)
class Append(Button):
    digits: str

    def press(self, value: int) -> int:
        # A 0 on screen is replaced rather than appended to.
        return int(self.digits) if value == 0 else int(str(value) + self.digits)


@dataclass(frozen=True)
class Mul(Button):
    n: int

    def press(self, value: int) -> int:
        return value * self.n


@dataclass(frozen=True)
class Div(Button):
    n: int

    def press(self, value: int) -> int:
        return value // self.n


@dataclass(frozen=True)
class Replace(Button):
    old: str
    new: str

    def press(self, value: int) -> int:
        # int() normalises leading zeros, e.g. 10 with [1->0] gives "00" -> 0.
        return int(str(value).replace(self.old, self.new))


@dataclass(frozen=True)
class Oct(Button):
    def press(self, value: int) -> int:
        return int(oct(value)[2:])  # drop the "0o" prefix


@dataclass(frozen=True)
class Bksp(Button):
    def press(self, value: int) -> int:
        # Dropping the last digit; a single digit becomes 0.
        return value // 10


def parse_button(label: str) -> Button:
    if label == "oct":
        return Oct()
    if label == "bksp":
        return Bksp()
    if label.startswith("*"):
        return Mul(int(label[1:]))
    if label.startswith("/"):
        return Div(int(label[1:]))
    if "->" in label:
        old, new = label.split("->")
        return Replace(old, new)
    if label.isdigit():
        return Append(label)
    raise ValueError(f"unknown button: [{label}]")


def parse_buttons(data: str) -> list[Button]:
    return [parse_button(label) for label in re.findall(r"\[([^\]]+)\]", data)]


def reachable_in_presses(buttons: list[Button], max_presses: int) -> set[int]:
    # A value's future depends only on the value, so expanding level by level over
    # sets covers every sequence of up to max_presses presses (repeats allowed).
    seen = frontier = {0}
    for _ in range(max_presses):
        frontier = {b.press(v) for v in frontier for b in buttons}
        seen = seen | frontier
    return seen


def reachable_on_display(buttons: list[Button], max_digits: int) -> set[int]:
    # Unlimited presses. A press whose result needs more than max_digits digits has
    # no effect: the value stays as it was, which is already seen, so it's dropped.
    # Values are bounded, so expanding only new values eventually runs out.
    limit = 10**max_digits
    seen = {0}
    frontier = {0}
    while frontier:
        results = {b.press(v) for v in frontier for b in buttons}
        frontier = {r for r in results if r < limit} - seen
        seen |= frontier
    return seen


def part1(buttons: list[Button]) -> None:
    values = reachable_in_presses(buttons, 3)
    print(f"Distinct values within 3 presses: {len(values)}, sum: {sum(values)}")


def part2(buttons: list[Button]) -> None:
    values = reachable_on_display(buttons, 4)
    print(f"Distinct values on a 4-digit display: {len(values)}, sum: {sum(values)}")


if __name__ == "__main__":
    buttons = parse_buttons(read_input())
    part1(buttons)
    part2(buttons)
