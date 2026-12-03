const fs = require("node:fs");
const path = require("node:path");

const WAYPOINTS = { r: 0, o: 1, y: 2, g: 3, b: 4, v: 5 };

// Greedy max-distance order starting from "r": the walk drains the current
// colour (each repeat costs a full lap of 6), then steps backward to the
// nearest colour that still has occurrences.
const GREEDY_ORDER = ["r", "v", "b", "g", "y", "o"];

// Forward distance from one waypoint to another; same waypoint = full lap (6).
function distance(from, to) {
  return ((WAYPOINTS[to] - WAYPOINTS[from] + 5) % 6) + 1;
}

function part1(instructions) {
  let total = 0;
  let current = "r";
  for (const next of instructions) {
    total += distance(current, next);
    current = next;
  }

  console.log(`\nTotal distance traveled: ${total}`);
}

function part2(instructions) {
  const counts = { r: 0, o: 0, y: 0, g: 0, b: 0, v: 0 };
  for (const ch of instructions) {
    counts[ch]++;
  }

  let total = 0;
  let prev = "r";
  for (const colour of GREEDY_ORDER) {
    const count = counts[colour];
    if (count > 0) {
      total += distance(prev, colour) + (count - 1) * 6;
      prev = colour;
      console.log("prev is: ", prev);
    }
  }

  console.log(`\nTotal distance traveled: ${total}`);
}

function main() {
  const dataPath = path.join(__dirname, "day2_data");
  const instructions = fs.readFileSync(dataPath, "utf8").trim();
  part1(instructions);
  part2(instructions);
}

main();
