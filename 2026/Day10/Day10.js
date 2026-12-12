const fs = require("node:fs");
const path = require("node:path");

const DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

function readInput() {
  const dataPath = path.join(__dirname, "day10_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

function parse(data) {
  return data.split(/\n\s*\n/).map((block) => block.split("\n"));
}

function findRobots(region) {
  const robots = [];
  region.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (row[c] === "@") robots.push([r, c]);
  });
  return robots;
}

// Same as the Python: one `seen` shared by all robots in the region, and every
// shelter popped adds its BFS depth.
function minInstructions(region) {
  const rows = region.length;
  const cols = region[0].length;
  const seen = new Uint8Array(rows * cols);
  let total = 0;
  for (const robot of findRobots(region)) {
    let level = [robot];
    let depth = 0;
    while (level.length) {
      const next = [];
      for (const [r, c] of level) {
        if (region[r][c] === "S") {
          total += depth;
          continue;
        }
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || region[nr][nc] === "#") continue;
          if (seen[nr * cols + nc]) continue;
          seen[nr * cols + nc] = 1;
          next.push([nr, nc]);
        }
      }
      level = next;
      depth++;
    }
  }
  return total;
}

// Min-heap of [f, g, state], ordered by f, then larger g first.
class Heap {
  constructor() {
    this.items = [];
  }

  less(a, b) {
    return a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]);
  }

  push(item) {
    const h = this.items;
    h.push(item);
    let i = h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(h[i], h[p])) break;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
  }

  pop() {
    const h = this.items;
    const top = h[0];
    const last = h.pop();
    if (h.length) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < h.length && this.less(h[l], h[m])) m = l;
        if (r < h.length && this.less(h[r], h[m])) m = r;
        if (m === i) break;
        [h[i], h[m]] = [h[m], h[i]];
        i = m;
      }
    }
    return top;
  }

  get size() {
    return this.items.length;
  }
}

// A* over the joint positions of all robots (each instruction moves every
// robot; blocked robots stay put). Heuristic: the slowest robot's distance to
// its shelter, which never overestimates.
function minInstructionsPart2(region) {
  const rows = region.length;
  const cols = region[0].length;
  const n = rows * cols;
  // step[d * n + cell] = cell after instruction d.
  const step = new Int32Array(4 * n);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      DIRS.forEach(([dr, dc], d) => {
        const nr = r + dr;
        const nc = c + dc;
        const open = nr >= 0 && nr < rows && nc >= 0 && nc < cols && region[nr][nc] !== "#";
        step[d * n + r * cols + c] = open ? nr * cols + nc : r * cols + c;
      });
    }
  }

  const start = findRobots(region).map(([r, c]) => r * cols + c);
  const dist = start.map((robot) => {
    const maze = new Set([robot]);
    const stack = [robot];
    while (stack.length) {
      const p = stack.pop();
      for (let d = 0; d < 4; d++) {
        const q = step[d * n + p];
        if (!maze.has(q)) {
          maze.add(q);
          stack.push(q);
        }
      }
    }
    const dd = new Int32Array(n).fill(-1);
    const queue = [];
    for (const p of maze) {
      if (region[Math.floor(p / cols)][p % cols] === "S") {
        dd[p] = 0;
        queue.push(p);
      }
    }
    for (let qi = 0; qi < queue.length; qi++) {
      const p = queue[qi];
      for (let d = 0; d < 4; d++) {
        const q = step[d * n + p];
        if (dd[q] < 0) {
          dd[q] = dd[p] + 1;
          queue.push(q);
        }
      }
    }
    return dd;
  });

  const h = (state) => {
    let m = 0;
    for (let i = 0; i < state.length; i++) m = Math.max(m, dist[i][state[i]]);
    return m;
  };

  const best = new Map([[start.join(","), 0]]);
  const heap = new Heap();
  heap.push([h(start), 0, start]);
  while (heap.size) {
    const [, steps, state] = heap.pop();
    if (steps > best.get(state.join(","))) continue; // stale entry
    if (h(state) === 0) return steps;
    for (let d = 0; d < 4; d++) {
      const next = state.map((p) => step[d * n + p]);
      const key = next.join(",");
      const known = best.get(key);
      if (known === undefined || steps + 1 < known) {
        best.set(key, steps + 1);
        heap.push([steps + 1 + h(next), steps + 1, next]);
      }
    }
  }
  throw new Error("robots can never all be in shelters at the same time");
}

function part1(data) {
  const product = data.reduce((acc, region) => acc * BigInt(minInstructions(region)), 1n);
  console.log(`Part 1: ${product}`);
}

function part2(data) {
  const product = data.reduce((acc, region) => acc * BigInt(minInstructionsPart2(region)), 1n);
  console.log(`Part 2: ${product}`);
}

function main() {
  const data = parse(readInput());
  part1(data);
  part2(data);
}

main();
