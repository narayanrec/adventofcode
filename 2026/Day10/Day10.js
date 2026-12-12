const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day10_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

function part1(data) {
  console.log(data);
}

function part2(data) {}

function main() {
  const data = readInput();
  part1(data);
  part2(data);
}

main();
