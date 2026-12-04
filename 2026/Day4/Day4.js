const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day4_data");
  return fs.readFileSync(dataPath, "utf8").trim().split("\n");
}

// Repeating a length-p unit (last copy cut short) gives the line iff every residue
// class mod p holds at most one distinct non-'?' colour; '?' can take that colour.
// Single pass with one representative per class, bailing out on the first conflict.
function fits(line, p) {
  const rep = new Array(p).fill("?");
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "?") continue;
    const k = i % p;
    if (rep[k] === "?") rep[k] = c;
    else if (rep[k] !== c) return false;
  }
  return true;
}

// p = line.length always fits, so the loop always returns.
function minPeriod(line) {
  for (let p = 1; p < line.length; p++) {
    if (fits(line, p)) return p;
  }
  return line.length;
}

function part1(lines) {
  let total = 0;
  for (const line of lines) total += minPeriod(line);
  console.log(`Sum of minimum repeat lengths: ${total}`);
}

function part2(lines) {
  const combined = lines.join("");
  console.log(`Minimum repeat length of combined string: ${minPeriod(combined)}`);
}

function main() {
  const lines = readInput();
  part1(lines);
  part2(lines);
}

main();
