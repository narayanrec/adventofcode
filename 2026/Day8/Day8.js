const fs = require("node:fs");
const path = require("node:path");

const SEED = "nctkdbwv";
const LEN = 16;

function readInput() {
  const dataPath = path.join(__dirname, "day8_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

// Index p (0-indexed) of the generated string, traced back to the seed.
// Chunk n (n >= 1) starts at base + (n-1)n/2 and is seed[n-1 : 2n-1] reversed,
// so offset k in chunk n is a copy of index 2n-2-k. All values stay < 2^53.
function charAt(seed, p) {
  const base = seed.length;
  while (p >= base) {
    let n = Math.floor(Math.sqrt(2 * (p - base)));
    while (base + (n * (n + 1)) / 2 <= p) n++;
    while (base + ((n - 1) * n) / 2 > p) n--;
    const k = p - (base + ((n - 1) * n) / 2);
    p = 2 * n - 2 - k;
  }
  return seed[p];
}

function password(start) {
  let out = "";
  for (let i = 0; i < LEN; i++) out += charAt(SEED, start - 1 + i);
  return out;
}

function part1() {
  console.log(`Part 1: ${password(1313)}`);
}

function part2() {
  console.log(`Part 2: ${password(100000000000000 + 1313)}`);
}

function main() {
  readInput();
  part1();
  part2();
}

main();
