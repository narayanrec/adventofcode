const fs = require("node:fs");
const path = require("node:path");

const WAYPOINTS = { r: 0, o: 1, y: 2, g: 3, b: 4, v: 5 };

const MAX_DIST = {
  r: ["r", "v", "b", "g", "y", "o"],
  o: ["o", "r", "v", "b", "g", "y"],
  y: ["y", "o", "r", "v", "b", "g"],
  g: ["g", "y", "o", "r", "v", "b"],
  b: ["b", "g", "y", "o", "r", "v"],
  v: ["v", "b", "g", "y", "o", "r"],
};

function readInstructions() {
  const dataPath = path.join(__dirname, "day2_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

function distance(from, to) {
  let difference = WAYPOINTS[to] - WAYPOINTS[from];
  if (difference <= 0) {
    difference += 6;
  }
  return difference;
}

function part1() {
  const instructions = readInstructions();

  let total = 0;
  let current = "r";
  for (const next of instructions) {
    total += distance(current, next);
    current = next;
  }

  console.log(`\nTotal distance traveled: ${total}`);
}

function part2() {
  const counts = new Map();
  for (const ch of readInstructions()) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }

  let total = 0;
  let current = "r";
  while (!isLastInstruction(current, counts)) {
    for (const destination of MAX_DIST[current]) {
      if ((counts.get(destination) ?? 0) > 0) {
        total += distance(current, destination);
        current = destination;
        counts.set(destination, counts.get(destination) - 1);
        break;
      }
    }
  }

  console.log(`\nTotal distance traveled: ${total}`);
}

function isLastInstruction(instruction, counts) {
  return !MAX_DIST[instruction].some((d) => (counts.get(d) ?? 0) > 0);
}

part1();
part2();
