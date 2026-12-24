/** Runs all cases with every library. Prints them, and writes `results/cases.json`. */
import { writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

import { CASES } from "./cases.mjs";
import { LOADERS } from "./tools.mjs";

/** The lists whose order says nothing: those of names. */
const sorted = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value.toSorted()
    : value;
const plain = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

/**
 * `ok`, `wrong`, `none` when a library does not have it, `by hand` when the caller has to do it,
 * or `error` when it throws.
 */
async function judge(tool, { ask, expected }) {
  let actual;
  try {
    actual = await ask(tool);
  } catch (error) {
    const isMissing =
      error instanceof TypeError && /^tool\S* is not a function/.test(error.message);
    return isMissing
      ? { verdict: "none" }
      : { verdict: "error", actual: String(error?.message ?? error).slice(0, 200) };
  }
  if (actual === undefined || actual === null) {
    return { verdict: "none" };
  }
  if (actual === "by hand") {
    return { verdict: "by hand" };
  }
  return isDeepStrictEqual(sorted(plain(actual)), sorted(plain(expected)))
    ? { verdict: "ok" }
    : { verdict: "wrong", actual: JSON.stringify(actual)?.slice(0, 300) };
}

const { log, warn, error: logError } = console;
Object.assign(console, { log() {}, warn() {}, error() {} });
const verdicts = {};
const details = [];
for (const [name, load] of Object.entries(LOADERS)) {
  const tool = await load();
  verdicts[name] = {};
  for (const [group, cases] of Object.entries(CASES)) {
    for (const [title, one] of Object.entries(cases)) {
      const { verdict, actual } = await judge(tool, one);
      verdicts[name][`${group}: ${title}`] = verdict;
      if (actual !== undefined) {
        details.push(`${name}, ${group}: ${title}: ${verdict}\n    ${actual}`);
      }
    }
  }
}
Object.assign(console, { log, warn, error: logError });

const tools = Object.keys(verdicts);
const titles = Object.keys(verdicts[tools[0]]);
const width = Math.max(...titles.map(({ length }) => length)) + 2;
console.log("".padEnd(width) + tools.map((tool) => tool.padEnd(18)).join(""));
for (const title of titles) {
  console.log(title.padEnd(width) + tools.map((tool) => verdicts[tool][title].padEnd(18)).join(""));
}
console.log(`\nWhat was given in place of the right answer:\n\n${details.join("\n")}`);
writeFileSync("results/cases.json", JSON.stringify(verdicts));
process.exit(0);
