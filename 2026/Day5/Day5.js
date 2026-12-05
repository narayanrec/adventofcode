const fs = require("node:fs");
const path = require("node:path");

function readInput() {
  const dataPath = path.join(__dirname, "day5_data");
  return fs.readFileSync(dataPath, "utf8").trim();
}

// One class per operation, each with press(value) -> new value.
// Values stay small (part 1 is 3 presses, part 2 is capped at 4 digits), so Number is exact.
class Append {
  constructor(digits) {
    this.digits = digits;
  }
  press(value) {
    // A 0 on screen is replaced rather than appended to.
    return value === 0 ? Number(this.digits) : Number(`${value}${this.digits}`);
  }
}

class Mul {
  constructor(n) {
    this.n = n;
  }
  press(value) {
    return value * this.n;
  }
}

class Div {
  constructor(n) {
    this.n = n;
  }
  press(value) {
    return Math.floor(value / this.n);
  }
}

class Replace {
  constructor(oldText, newText) {
    this.oldText = oldText;
    this.newText = newText;
  }
  press(value) {
    // Number() normalises leading zeros, e.g. 10 with [1->0] gives "00" -> 0.
    return Number(String(value).replaceAll(this.oldText, this.newText));
  }
}

class Oct {
  press(value) {
    return Number(value.toString(8));
  }
}

class Bksp {
  press(value) {
    // Dropping the last digit; a single digit becomes 0.
    return Math.floor(value / 10);
  }
}

function parseButton(label) {
  if (label === "oct") return new Oct();
  if (label === "bksp") return new Bksp();
  if (label.startsWith("*")) return new Mul(Number(label.slice(1)));
  if (label.startsWith("/")) return new Div(Number(label.slice(1)));
  if (label.includes("->")) {
    const [oldText, newText] = label.split("->");
    return new Replace(oldText, newText);
  }
  if (/^\d+$/.test(label)) return new Append(label);
  throw new Error(`unknown button: [${label}]`);
}

function parseButtons(data) {
  return [...data.matchAll(/\[([^\]]+)\]/g)].map((m) => parseButton(m[1]));
}

// A value's future depends only on the value, so expanding level by level over
// sets covers every sequence of up to maxPresses presses (repeats allowed).
function reachableInPresses(buttons, maxPresses) {
  const seen = new Set([0]);
  let frontier = new Set([0]);
  for (let i = 0; i < maxPresses; i++) {
    const next = new Set();
    for (const v of frontier) for (const b of buttons) next.add(b.press(v));
    for (const v of next) seen.add(v);
    frontier = next;
  }
  return seen;
}

// Unlimited presses; a press giving more than maxDigits digits has no effect, so it's
// dropped. Values are bounded by 10**maxDigits, so a flag array plus a queue (each value
// expanded once) replaces the Python's sets.
function reachableOnDisplay(buttons, maxDigits) {
  const limit = 10 ** maxDigits;
  const seen = new Uint8Array(limit);
  const queue = [0];
  seen[0] = 1;
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i];
    for (const b of buttons) {
      const r = b.press(v);
      if (r < limit && !seen[r]) {
        seen[r] = 1;
        queue.push(r);
      }
    }
  }
  return queue;
}

function sum(values) {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

function part1(buttons) {
  const values = reachableInPresses(buttons, 3);
  console.log(`Distinct values within 3 presses: ${values.size}, sum: ${sum(values)}`);
}

function part2(buttons) {
  const values = reachableOnDisplay(buttons, 4);
  console.log(
    `Distinct values on a 4-digit display: ${values.length}, sum: ${sum(values)}`,
  );
}

function main() {
  const buttons = parseButtons(readInput());
  part1(buttons);
  part2(buttons);
}

main();
