const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day7_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

class Point {
  constructor(name) {
    this.name = name;
    this.x = null; // null until resolved
    this.y = null;
  }
  get resolved() {
    return this.x !== null;
  }
}

class Instruction {
  // point: the point this instruction places; operation: "absolute" | "delta" |
  // "between"; points: [] for absolute, [ref] for delta, [a, b] for between.
  constructor(point, operation, points, offset = [0, 0]) {
    this.point = point;
    this.operation = operation;
    this.points = points;
    this.offset = offset; // the +dx,+dy of a delta
  }

  resolveDelta() {
    const [ref] = this.points;
    this.point.x = ref.x + this.offset[0];
    this.point.y = ref.y + this.offset[1];
  }

  resolveBetween() {
    // "between" is the midpoint; the input always gives whole numbers here.
    const [a, b] = this.points;
    const sx = a.x + b.x;
    const sy = a.y + b.y;
    if (sx % 2 !== 0 || sy % 2 !== 0) {
      throw new Error(`${this.point.name}: midpoint isn't whole`);
    }
    this.point.x = sx / 2;
    this.point.y = sy / 2;
  }

  resolve() {
    if (this.operation === "delta") this.resolveDelta();
    else if (this.operation === "between") this.resolveBetween();
    // absolute points are already placed when parsed
  }

  // The instruction as a linear equation, the same for x and y:
  //   absolute  P = (x, y)    delta  P - R = (dx, dy)    between  2P - A - B = 0
  equation() {
    const lhs = new Map();
    const add = (name, c) => lhs.set(name, (lhs.get(name) ?? 0) + c);
    let rhs = [0, 0];
    if (this.operation === "absolute") {
      add(this.point.name, 1);
      rhs = [this.point.x, this.point.y];
    } else if (this.operation === "delta") {
      add(this.point.name, 1);
      add(this.points[0].name, -1);
      rhs = this.offset;
    } else {
      add(this.point.name, 2);
      for (const p of this.points) add(p.name, -1);
    }
    for (const [name, c] of lhs) if (c === 0) lhs.delete(name);
    return [lhs, rhs];
  }
}

const ABSOLUTE = /^(\w+) is at (-?\d+),(-?\d+)$/;
const DELTA = /^(\w+) is ([+-]\d+),([+-]\d+) from (\w+)$/;
const BETWEEN = /^(\w+) is between (\w+) and (\w+)$/;

// Map each point's name to the instructions that place it (some names have several).
// One Point object per name, shared by every instruction that mentions it.
function parse(text) {
  const points = new Map();
  const point = (name) => {
    if (!points.has(name)) points.set(name, new Point(name));
    return points.get(name);
  };
  const byPoint = new Map();
  for (const line of text.split("\n")) {
    let m;
    let ins;
    if ((m = line.match(ABSOLUTE))) {
      const p = point(m[1]);
      p.x = Number(m[2]);
      p.y = Number(m[3]);
      ins = new Instruction(p, "absolute", []);
    } else if ((m = line.match(DELTA))) {
      ins = new Instruction(point(m[1]), "delta", [point(m[4])], [Number(m[2]), Number(m[3])]);
    } else if ((m = line.match(BETWEEN))) {
      ins = new Instruction(point(m[1]), "between", [point(m[2]), point(m[3])]);
    } else {
      throw new Error(`can't parse: ${line}`);
    }
    const name = ins.point.name;
    if (!byPoint.has(name)) byPoint.set(name, []);
    byPoint.get(name).push(ins);
  }
  return byPoint;
}

function instructionFor(name, byPoint) {
  const found = byPoint.get(name) ?? [];
  if (found.length !== 1) {
    throw new Error(`${name} has ${found.length} instructions, expected exactly 1`);
  }
  return found[0];
}

// Walk down from target towards absolute points, pushing one unresolved input at a
// time, then unwind: a point whose inputs are all resolved is computed and popped.
// Pushing one at a time keeps the stack a single chain, so a repeat means a cycle.
function locate(target, byPoint) {
  const start = instructionFor(target, byPoint).point;
  const stack = [start];
  const onStack = new Set([start.name]);
  while (stack.length) {
    const top = stack.at(-1);
    if (!top.resolved) {
      const ins = instructionFor(top.name, byPoint);
      const next = ins.points.find((p) => !p.resolved);
      if (next) {
        if (onStack.has(next.name)) throw new Error(`cycle through ${next.name}`);
        stack.push(next);
        onStack.add(next.name);
        continue;
      }
      ins.resolve();
    }
    stack.pop();
    onStack.delete(top.name);
  }
  return start;
}

// Exact rational arithmetic (JS has no Fraction): BigInt numerator/denominator,
// always reduced, with a positive denominator.
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

class Frac {
  constructor(n, d = 1n) {
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  static of(v) {
    return new Frac(BigInt(v));
  }
  isZero() {
    return this.n === 0n;
  }
  sub(o) {
    return new Frac(this.n * o.d - o.n * this.d, this.d * o.d);
  }
  mul(o) {
    return new Frac(this.n * o.n, this.d * o.d);
  }
  div(o) {
    return new Frac(this.n * o.d, this.d * o.n);
  }
  toString() {
    return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`;
  }
}

// Some points (like X) have no instruction of their own and are only pinned down by
// combining several instructions, e.g. two "between"s for the same point. So solve
// every instruction together as linear equations (Gauss-Jordan, exact fractions).
// Each row is {coeffs: Map name -> Frac, x: Frac, y: Frac}.
function solve(byPoint) {
  const pivots = new Map(); // pivot name -> row with coefficient 1 on that name

  // row -= f * other, dropping names whose coefficient becomes 0
  const subtract = (row, f, other, skip) => {
    for (const [n, c] of other.coeffs) {
      if (n === skip) continue;
      const v = (row.coeffs.get(n) ?? Frac.of(0)).sub(f.mul(c));
      if (v.isZero()) row.coeffs.delete(n);
      else row.coeffs.set(n, v);
    }
    row.x = row.x.sub(f.mul(other.x));
    row.y = row.y.sub(f.mul(other.y));
  };

  for (const instructions of byPoint.values()) {
    for (const ins of instructions) {
      const [lhs, [rx, ry]] = ins.equation();
      const row = {
        coeffs: new Map([...lhs].map(([n, c]) => [n, Frac.of(c)])),
        x: Frac.of(rx),
        y: Frac.of(ry),
      };
      // Remove every existing pivot name from the new equation.
      for (const name of [...row.coeffs.keys()].filter((n) => pivots.has(n))) {
        const f = row.coeffs.get(name);
        if (!f) continue;
        row.coeffs.delete(name);
        subtract(row, f, pivots.get(name), name);
      }
      if (row.coeffs.size === 0) {
        if (!row.x.isZero() || !row.y.isZero()) {
          throw new Error(`contradictory instructions at ${ins.point.name}`);
        }
        continue; // adds nothing new
      }
      // Pivot on one remaining name, then remove it from the earlier rows.
      const [name, f] = row.coeffs.entries().next().value;
      for (const [n, c] of row.coeffs) row.coeffs.set(n, c.div(f));
      row.x = row.x.div(f);
      row.y = row.y.div(f);
      for (const other of pivots.values()) {
        const g = other.coeffs.get(name);
        if (g) subtract(other, g, row, null);
      }
      pivots.set(name, row);
    }
  }

  // A point is determined when its row mentions nothing but itself. A few points off
  // the X/SHOVEL chains come out at half-coordinates, so values stay as fractions.
  const found = new Map();
  for (const [name, row] of pivots) if (row.coeffs.size === 1) found.set(name, [row.x, row.y]);
  return found;
}

function part1(byPoint) {
  const shovel = locate("SHOVEL", byPoint);
  console.log(`SHOVEL is at ${shovel.x},${shovel.y}`);
}

function part2(byPoint) {
  // X has no instruction of its own (it only appears in "HVQP is between JVC and X"),
  // so the stack can't start from it; solve all the instructions together instead.
  const found = solve(byPoint);
  if (!found.has("X")) throw new Error("the instructions don't pin down X");
  const [x, y] = found.get("X");
  if (x.d !== 1n || y.d !== 1n) throw new Error("X isn't at whole coordinates");
  console.log(`X is at ${x},${y}`);
}

function main() {
  const byPoint = parse(readInput());
  part1(byPoint);
  part2(byPoint);
}

main();
