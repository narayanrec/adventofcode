const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day3_data");
  const lines = fs.readFileSync(dataPath, "utf8").trim().split("\n");
  // Store the grid as Uint8Arrays: 1 where the cell is '#', so corner checks are plain array reads.
  return lines.map((line) => Uint8Array.from(line, (ch) => (ch === "#" ? 1 : 0)));
}

function part1(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!grid[r][c]) continue;
      // (r, c) is the top-left corner; try every side length that fits in the grid.
      const maxK = Math.min(rows - r, cols - c);
      for (let k = 1; k < maxK; k++) {
        if (grid[r][c + k] && grid[r + k][c] && grid[r + k][c + k]) count++;
      }
    }
  }
  console.log(`Number of squares: ${count}`);
}

function part2(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    const top = grid[r];
    for (let c = 0; c < cols; c++) {
      // (r, c) is the top-left of a bounding box of size n. A square tilted by t
      // (0 <= t < n) touches each side of the box once; t = 0 is the straight square.
      const maxN = Math.min(rows - r, cols - c);
      for (let n = 1; n < maxN; n++) {
        const bottom = grid[r + n];
        for (let t = 0; t < n; t++) {
          if (top[c + t] && grid[r + t][c + n] && bottom[c + n - t] && grid[r + n - t][c]) count++;
        }
      }
    }
  }
  console.log(`Number of squares (including rotated): ${count}`);
}

function main() {
  const grid = readInput();
  part1(grid);
  part2(grid);
}

main();
