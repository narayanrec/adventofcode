const fs = require("node:fs");
const path = require("node:path");

const EXAMPLE = `...#..
......
F...F.
L..7..
......
...#..`;

// Directions as bits; [dr, dc, opposite bit].
const U = 1;
const D = 2;
const L = 4;
const R = 8;
const DIRS = [
  [U, -1, 0, D],
  [D, 1, 0, U],
  [L, 0, -1, R],
  [R, 0, 1, L],
];

// Shapes as direction bitmasks, plus their base print times (µs).
const SHAPE_CHARS = ["|", "-", "F", "7", "L", "J"];
const SHAPE_DIRS = [U | D, L | R, D | R, D | L, U | R, U | L];
const COST = { "|": 2, "-": 3, F: 5, 7: 7, L: 11, J: 13 };
const ALL_SHAPES = 0b111111;

function readInput() {
  const dataPath = path.join(__dirname, "day9_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

function parse(data) {
  return data.split("\n");
}

// Part 1: arc-consistency on per-cell shape candidates (6-bit masks).
function deduce(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const n = rows * cols;
  const isOpen = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c] !== "#";
  const cand = new Int8Array(n).fill(-1); // -1 = '#'

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      if (ch === "#") continue;
      const given = SHAPE_CHARS.indexOf(ch);
      let mask = given >= 0 ? 1 << given : ALL_SHAPES;
      for (const [bit, dr, dc] of DIRS) {
        if (isOpen(r + dr, c + dc)) continue;
        for (let s = 0; s < 6; s++) if (SHAPE_DIRS[s] & bit) mask &= ~(1 << s);
      }
      cand[r * cols + c] = mask;
    }
  }

  // Which shapes (as a mask) use / point back along each direction bit.
  const uses = {};
  for (const [bit] of DIRS) {
    uses[bit] = 0;
    for (let s = 0; s < 6; s++) if (SHAPE_DIRS[s] & bit) uses[bit] |= 1 << s;
  }

  const queue = [];
  const queued = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (cand[i] >= 0) {
      queue.push(i);
      queued[i] = 1;
    }
  }
  for (let qi = 0; qi < queue.length; qi++) {
    const cell = queue[qi];
    queued[cell] = 0;
    const r = Math.floor(cell / cols);
    const c = cell % cols;
    const before = cand[cell];
    for (const [bit, dr, dc, back] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!isOpen(nr, nc)) continue;
      const nb = cand[nr * cols + nc];
      if ((nb & uses[back]) === 0) cand[cell] &= ~uses[bit]; // never links back
      else if ((nb & ~uses[back]) === 0) cand[cell] &= uses[bit]; // always links back
    }
    if (cand[cell] !== before) {
      for (const [, dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        const j = nr * cols + nc;
        if (isOpen(nr, nc) && !queued[j]) {
          queue.push(j);
          queued[j] = 1;
        }
      }
    }
  }

  const out = grid.map((row) => row.split(""));
  for (let i = 0; i < n; i++) {
    const m = cand[i];
    if (m > 0 && (m & (m - 1)) === 0) {
      out[Math.floor(i / cols)][i % cols] = SHAPE_CHARS[31 - Math.clz32(m)];
    }
  }
  return out.map((row) => row.join(""));
}

function printTime(grid) {
  let total = 0;
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const cost = COST[row[c]];
      if (cost !== undefined) total += cost * (1 + r + 1000 * c);
    }
  });
  return total;
}

class Contradiction extends Error {}

// Part 2 state. Edge between a and its right / down neighbour is stored at
// 2a / 2a+1 in a flat Int8Array (0 unknown, 1 ON, -1 OFF), so a branch copy is
// a few typed-array slices instead of copying hash maps.
class LoopState {
  constructor(cols, nbrs, n) {
    this.cols = cols;
    this.nbrs = nbrs; // cell -> [[dirBit, neighbour], ...]; null for '#'
    this.n = n; // number of open cells
    const size = nbrs.length;
    this.edge = new Int8Array(2 * size);
    this.on = new Uint8Array(size);
    this.unk = new Uint8Array(size);
    this.end = new Int32Array(size).fill(-1); // other end of a path piece
    this.onTotal = 0;
    this.queue = [];
    for (let a = 0; a < size; a++) if (nbrs[a]) this.unk[a] = nbrs[a].length;
  }

  copy() {
    const s = Object.create(LoopState.prototype);
    s.cols = this.cols;
    s.nbrs = this.nbrs;
    s.n = this.n;
    s.edge = this.edge.slice();
    s.on = this.on.slice();
    s.unk = this.unk.slice();
    s.end = this.end.slice();
    s.onTotal = this.onTotal;
    s.queue = [];
    return s;
  }

  key(a, b) {
    if (b === a + 1) return 2 * a;
    if (b === a - 1) return 2 * b;
    if (b === a + this.cols) return 2 * a + 1;
    return 2 * b + 1;
  }

  state(a, b) {
    return this.edge[this.key(a, b)];
  }

  setOn(a, b) {
    const k = this.key(a, b);
    if (this.edge[k] === 1) return;
    if (this.edge[k] === -1) throw new Contradiction();
    const ea = this.end[a] < 0 ? a : this.end[a];
    const eb = this.end[b] < 0 ? b : this.end[b];
    if (ea === b && this.onTotal + 1 !== this.n) throw new Contradiction(); // early loop
    this.edge[k] = 1;
    this.onTotal++;
    for (const x of [a, b]) {
      this.on[x]++;
      this.unk[x]--;
      if (this.on[x] > 2) throw new Contradiction();
      this.end[x] = -1;
    }
    if (ea !== b) {
      this.end[ea] = eb;
      this.end[eb] = ea;
    }
    this.queue.push(a, b, ea, eb);
  }

  setOff(a, b) {
    const k = this.key(a, b);
    if (this.edge[k] === -1) return;
    if (this.edge[k] === 1) throw new Contradiction();
    this.edge[k] = -1;
    this.unk[a]--;
    this.unk[b]--;
    this.queue.push(a, b);
  }

  propagate() {
    while (this.queue.length) {
      const x = this.queue.pop();
      const on = this.on[x];
      const unk = this.unk[x];
      if (on > 2 || on + unk < 2) throw new Contradiction();
      if (unk) {
        const unknown = this.nbrs[x].filter(([, b]) => this.state(x, b) === 0);
        if (on === 2) for (const [, b] of unknown) this.setOff(x, b);
        else if (on + unk === 2) for (const [, b] of unknown) this.setOn(x, b);
      }
      if (this.on[x] === 1 && this.onTotal + 1 !== this.n) {
        // Linking x to its own piece's other end would close an early loop.
        const p = this.end[x];
        if (this.nbrs[x].some(([, b]) => b === p) && this.state(x, p) === 0) this.setOff(x, p);
      }
    }
  }
}

function solveLoop(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const nbrs = new Array(rows * cols).fill(null);
  let n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "#") continue;
      n++;
      nbrs[r * cols + c] = DIRS.filter(([, dr, dc]) => {
        const nr = r + dr;
        const nc = c + dc;
        return nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] !== "#";
      }).map(([bit, dr, dc]) => [bit, (r + dr) * cols + c + dc]);
    }
  }

  const start = new LoopState(cols, nbrs, n);
  for (let a = 0; a < nbrs.length; a++) {
    if (!nbrs[a]) continue;
    const s = SHAPE_CHARS.indexOf(grid[Math.floor(a / cols)][a % cols]);
    if (s < 0) continue;
    const have = nbrs[a].reduce((m, [bit]) => m | bit, 0);
    if ((SHAPE_DIRS[s] & ~have) !== 0) {
      throw new Error(`trace at ${Math.floor(a / cols)},${a % cols} points off the board`);
    }
    for (const [bit, b] of nbrs[a]) {
      if (SHAPE_DIRS[s] & bit) start.setOn(a, b);
      else start.setOff(a, b);
    }
  }
  for (let a = 0; a < nbrs.length; a++) if (nbrs[a]) start.queue.push(a);

  const stack = [start];
  while (stack.length) {
    const st = stack.pop();
    try {
      st.propagate();
    } catch (e) {
      if (e instanceof Contradiction) continue;
      throw e;
    }
    // Branch on a path end with the fewest choices (or any open cell).
    let pick = -1;
    let pickEnd = false;
    for (let a = 0; a < nbrs.length; a++) {
      if (!nbrs[a] || !st.unk[a]) continue;
      const isEnd = st.on[a] === 1;
      if (pick < 0 || (isEnd && !pickEnd) || (isEnd === pickEnd && st.unk[a] < st.unk[pick])) {
        pick = a;
        pickEnd = isEnd;
      }
    }
    if (pick < 0) return loopToGrid(grid, st);
    for (const [, b] of nbrs[pick]) {
      if (st.state(pick, b) !== 0) continue;
      const child = st.copy();
      try {
        child.setOn(pick, b);
      } catch (e) {
        if (e instanceof Contradiction) continue;
        throw e;
      }
      stack.push(child);
    }
  }
  throw new Error("no single-loop filling exists");
}

function loopToGrid(grid, st) {
  const cols = grid[0].length;
  const out = grid.map((row) => row.split(""));
  let first = -1;
  for (let a = 0; a < st.nbrs.length; a++) {
    if (!st.nbrs[a]) continue;
    if (first < 0) first = a;
    const mask = st.nbrs[a].reduce((m, [bit, b]) => (st.state(a, b) === 1 ? m | bit : m), 0);
    out[Math.floor(a / cols)][a % cols] = SHAPE_CHARS[SHAPE_DIRS.indexOf(mask)];
  }
  // Sanity check: walking the loop from any cell visits every open cell.
  let prev = -1;
  let cur = first;
  let steps = 0;
  do {
    const [, nxt] = st.nbrs[cur].find(([, b]) => b !== prev && st.state(cur, b) === 1);
    prev = cur;
    cur = nxt;
    steps++;
  } while (cur !== first);
  if (steps !== st.n) throw new Error(`loop covers ${steps} of ${st.n} cells`);
  return out.map((row) => row.join(""));
}

function part1(data) {
  console.log(printTime(deduce(parse(data))));
}

function part2(data) {
  console.log(printTime(solveLoop(parse(data))));
}

function main() {
  const data = readInput() || EXAMPLE; // fall back to the example until input is pasted
  part1(data);
  part2(data);
}

main();
