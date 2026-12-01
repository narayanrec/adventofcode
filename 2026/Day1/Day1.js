const fs = require("node:fs");
const path = require("node:path");

function main() {
  const dataPath = path.join(__dirname, "day1_data");
  const ids = fs
    .readFileSync(dataPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(Number);

  const idFrequencies = new Map();
  for (const id of ids) {
    idFrequencies.set(id, (idFrequencies.get(id) ?? 0) + 1);
  }

  const frequencies = [...idFrequencies.entries()];
  const mostFrequent = [...frequencies]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const leastFrequent = [...frequencies]
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .slice(0, 3);

  const topProduct = mostFrequent.reduce((product, [id]) => product * id, 1);
  console.log(`\nProduct of the top 3 most frequent IDs: ${topProduct}`);

  const bottomProduct = leastFrequent.reduce(
    (product, [id]) => product * id,
    1,
  );
  console.log(`\nProduct of the bottom 3 least frequent IDs: ${bottomProduct}`);
}

main();