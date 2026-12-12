import heapq
from collections import deque
from pathlib import Path


def read_input() -> str:
    data_path = Path(__file__).with_name("day10_data")
    return data_path.read_text(encoding="utf-8").strip()
dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]]

def parse(data: str) -> list[list[str]]:
    ret = []
    region = []
    for row in data.splitlines():
        if row != "":
            region.append(row)
        else:
            ret.append(region)
            region = []
    return ret + [region] if region else ret      
  
def part1(data: list[list[str]]) -> None:
    product = 1
    for region in data:
        product *= minInstructions(region)

    print(f"Part 1: {product}")

def minInstructions(region: list[str]) -> int:
    robots = []
    seen = set()
    for r, row in enumerate(region):
        for c, ch in enumerate(row):
            if ch == "@":
                robots.append((r, c))
    total_instructions = 0
   
    for robot in robots:
        
        queue1 = [robot]
        num_instructions = -1
        while queue1:
            num_instructions += 1
            for _ in range(len(queue1)):
                r, c = queue1.pop(0)
                if region[r][c] == "S":
                    #print(f"Number of instructions for robot at {robot}: {num_instructions}")
                    total_instructions += num_instructions
                    continue
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < len(region) and 0 <= nc < len(region[0]) and region[nr][nc] != "#" and (nr, nc) not in seen:
                        queue1.append((nr, nc))
                        seen.add((nr, nc))
           
                    
    #print(f"Total Instructions: {total_instructions}")
    return total_instructions

def minInstructionsPart2(region: list[str]) -> int:
    start = tuple((r, c) for r, row in enumerate(region) for c, ch in enumerate(row) if ch == "@")

    def move(pos: tuple, dr: int, dc: int) -> tuple:
        r,c = pos
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(region) and 0 <= nc < len(region[0]) and region[nr][nc] != "#":
            return (nr, nc)
        return pos

    # dist[i][cell] = fewest moves from cell to a shelter, in robot i's maze
    dist = []
    for robot in start:
        maze, stack = {robot}, [robot]
        while stack:
            p = stack.pop()
            for dr, dc in dirs:
                n = move(p, dr, dc)
                if n not in maze:
                    maze.add(n)
                    stack.append(n)
        d = {p: 0 for p in maze if region[p[0]][p[1]] == "S"}
        queue = deque(d)
        while queue:
            p = queue.popleft()
            for dr, dc in dirs:
                n = move(p, dr, dc)
                if n not in d:
                    d[n] = d[p] + 1
                    queue.append(n)
        dist.append(d)

    # One instruction moves each robot at most one cell, so the slowest robot's
    # distance is a lower bound on the instructions still needed (A* heuristic).
    def h(tup: tuple) -> int:
        return max(dist[i][pos] for i, pos in enumerate(tup))

    best = {start: 0}
    heap = [(h(start), 0, start)]
    while heap:
        _, neg_steps, tup = heapq.heappop(heap)
        steps = -neg_steps
        if steps > best[tup]:
            continue  # stale entry
        if h(tup) == 0:  # every robot is on a shelter
            return steps
        for dr, dc in dirs:
            new_tup = tuple(move(pos, dr, dc) for pos in tup)
            if steps + 1 < best.get(new_tup, float("inf")):
                best[new_tup] = steps + 1
                heapq.heappush(heap, (steps + 1 + h(new_tup), -(steps + 1), new_tup))
    raise ValueError("robots can never all be in shelters at the same time")

def part2(data: list[list[str]]) -> None:
    product = 1
    for region in data:
        product *= minInstructionsPart2(region)
    
    print(f"Part 2: {product}")


if __name__ == "__main__":
    data = parse(read_input())
    part1(data)
    part2(data)
