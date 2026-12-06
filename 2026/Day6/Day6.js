const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day6_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

// "5-7,6,2" links 5 with 7, 6 and 2; every link is stored both ways.
function parseConnections(text) {
  const conn = new Map();
  const link = (a, b) => {
    if (!conn.has(a)) conn.set(a, new Set());
    conn.get(a).add(b);
  };
  for (const line of text.split("\n")) {
    const [left, right] = line.split("-");
    const a = Number(left);
    for (const id of right.split(",").map(Number)) {
      link(a, id);
      link(id, a);
    }
  }
  return conn;
}

function onlyOne(ids, what) {
  if (ids.length !== 1) throw new Error(`expected one ${what}, found ${ids.length}`);
  return ids[0];
}

// Rebuilds the square grid, correct up to rotation/reflection: start at a corner
// (2 links), walk the top row along border cells (< 4 links), then fill each row from
// the one above, since each cell above has exactly one unplaced neighbour: the one below.
function buildGrid(conn) {
  const n = Math.round(Math.sqrt(conn.size));
  if (n * n !== conn.size) throw new Error(`${conn.size} ids don't form a square grid`);

  let corner = Infinity;
  for (const [id, nbrs] of conn) if (nbrs.size === 2 && id < corner) corner = id;
  const second = Math.min(...conn.get(corner));

  const placed = new Set([corner, second]);
  let row = [corner, second];
  while (row.length < n) {
    const next = onlyOne(
      [...conn.get(row.at(-1))].filter((id) => !placed.has(id) && conn.get(id).size < 4),
      "next border cell",
    );
    row.push(next);
    placed.add(next);
  }
  if (conn.get(row.at(-1)).size !== 2) throw new Error("top row doesn't end on a corner");
  const grid = [row];

  for (let r = 1; r < n; r++) {
    row = [];
    for (const id of grid[r - 1]) {
      const below = onlyOne(
        [...conn.get(id)].filter((nbrId) => !placed.has(nbrId)),
        "cell below",
      );
      row.push(below);
      placed.add(below);
    }
    grid.push(row);
  }
  return grid;
}

// Part 2: these lights pin the grid down; find where TARGET ends up.
const ANCHORS = new Map([
  [1, [47, 30]],
  [2, [29, 59]],
  [3, [56, 35]],
]);
const TARGET = 2026;

// The 8 symmetries of a square: 4 rotations, each optionally mirrored.
const SYMMETRIES = [
  (r, c) => [r, c],
  (r, c) => [r, -c],
  (r, c) => [-r, c],
  (r, c) => [-r, -c],
  (r, c) => [c, r],
  (r, c) => [c, -r],
  (r, c) => [-c, r],
  (r, c) => [-c, -r],
];

// Finds the one symmetry + offset that puts every anchor on its coordinates and returns
// a function mapping an id to its final coordinates. Only the ids asked about are
// mapped, rather than the Python's full coordinate table.
function place(grid, anchors) {
  const pos = new Map();
  grid.forEach((row, r) => row.forEach((id, c) => pos.set(id, [r, c])));
  const fits = [];
  for (const sym of SYMMETRIES) {
    const offsets = new Set();
    let offset;
    for (const [id, [x, y]] of anchors) {
      const [sx, sy] = sym(...pos.get(id));
      offset = [x - sx, y - sy];
      offsets.add(offset.join(","));
    }
    if (offsets.size === 1) fits.push([sym, offset]);
  }
  const [sym, [dx, dy]] = onlyOne(fits, "placement matching the anchors");
  return (id) => {
    const [sx, sy] = sym(...pos.get(id));
    return [sx + dx, sy + dy];
  };
}

function part1(grid) {
  const n = grid.length;
  const mid = Math.floor(n / 2);
  console.log(`Centre of the ${n}x${n} grid: ${grid[mid][mid]}`);
}

function part2(grid) {
  const [x, y] = place(grid, ANCHORS)(TARGET);
  console.log(`Light ${TARGET} is at ${x},${y}`);
}

function main() {
  // Both parts use the same grid, so it is built once here.
  const grid = buildGrid(parseConnections(readInput()));
  part1(grid);
  part2(grid);
}

main();
