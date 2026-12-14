import math
from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day8_data")
    return data_path.read_text(encoding="utf-8").strip()


def part1(data: str) -> None:
    seed = "nctkdbwv"
    #nctkdbwv, nctkdbwvn, nctkdbwvntc, nctkdbwvntcdkt wbdknvwbd
    start = 1313
    l = 16
    n = 1
    while len(seed) < 1329:
        seed = f"{seed}{seed[n-1:n-1+n][::-1]}"
        n += 1
    print(seed)
    print(f"Part 1: {seed[start-1:start-1+l]}")


def char_at(seed: str, p: int) -> str:
    # p is 0-indexed; chunk n is seed[n-1:2n-1] reversed
    base = len(seed)
    while p >= base:
        # find chunk n: base + (n-1)n/2 <= p < base + n(n+1)/2
        n = math.isqrt(2 * (p - base))
        while base + n * (n + 1) // 2 <= p:
            n += 1
        while base + (n - 1) * n // 2 > p:
            n -= 1
        k = p - (base + (n - 1) * n // 2)  # offset inside chunk n
        p = 2 * n - 2 - k
    return seed[p]


def part2(data: str) -> None:
    seed = "nctkdbwv"
    start = 100000000000000 + 1313
    l = 16
    print(f"Part 2: {''.join(char_at(seed, start - 1 + i) for i in range(l))}")


if __name__ == "__main__":
    data = read_input()
    part1(data)
    part2(data)
