/**
 * Runs the whole comparison: `node compare.mjs <empty directory> [--local]`.
 *
 * It installs the newest versions of the other libraries in the directory, with our published
 * packages, or with those of this working tree for `--local`. All output goes to `results/` in
 * there. It ends with what changed since `previous.json`.
 */
import { execFile, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const SKILL = fileURLToPath(new URL("..", import.meta.url));
const REPOSITORY = resolve(SKILL, "../../..");
const PACKAGES = ["wms130", "parser", "request", "feature-info"];
const CHECKS = ["judge", "round-trip", "size"];
const SPEED_ROUNDS = 3;
const SPEED_TOOLS = [
  "wms-ts",
  "ogc-client",
  "ol",
  "loaders.gl",
  "wms-client",
  "wms-capabilities",
  "jsonix",
];

const args = process.argv.slice(2);
const isLocal = args.includes("--local");
const directory = args.find((arg) => !arg.startsWith("--"));
if (directory === undefined) {
  throw new Error("say in which empty directory to work");
}
const work = resolve(directory);
mkdirSync(work, { recursive: true });
if (readdirSync(work).length > 0) {
  throw new Error(`${work} is not empty`);
}
const results = join(work, "results");
mkdirSync(results);

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const npm = (options, cwd = work) =>
  execFileSync("npm", ["--loglevel=error", ...options], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });

/** What to install for our packages. */
function ourPackages() {
  if (!isLocal) {
    return PACKAGES.map((name) => `@wms-ts/${name}@latest`);
  }
  const packed = join(work, "packed");
  mkdirSync(packed);
  npm(["run", "build"], REPOSITORY);
  for (const name of PACKAGES) {
    npm(["pack", "-w", `packages/${name}`, "--pack-destination", packed], REPOSITORY);
  }
  return readdirSync(packed).map((file) => join(packed, file));
}

/** Installs everything, and gives the versions of what is compared. */
function install() {
  writeFileSync(join(work, "package.json"), '{ "private": true, "type": "module" }');
  const compared = Object.keys(readJson(join(SKILL, "libraries.json")).compared);
  // The packages of loaders.gl only work together in the same version.
  const loaders = npm(["view", "@loaders.gl/ogc", "version"]).trim();
  const { devDependencies } = readJson(join(REPOSITORY, "package.json"));
  const ours = [
    "@gml-ts/geojson",
    "@gml-ts/parser",
    "@xmlez/adapter-domparser",
    "@xmlez/adapter-fast-xml-parser",
  ];
  const others = ["@xmldom/xmldom", "axios", "esbuild", "jsdom", "jsonix", "proj4", "w3c-schemas"];
  // The code of others: nothing of it may run while it is installed.
  const flags = ["--ignore-scripts", "--no-audit", "--no-fund", "--legacy-peer-deps"];
  npm([
    "install",
    "--prefer-online",
    ...flags,
    ...compared.filter((name) => !name.startsWith("@loaders.gl/")),
    `@loaders.gl/ogc@${loaders}`,
    `@loaders.gl/core@${loaders}`,
    ...others,
    ...ours.map((name) => `${name}@${devDependencies[name]}`),
    ...ourPackages(),
  ]);
  return Object.fromEntries(
    [...PACKAGES.map((name) => `@wms-ts/${name}`), ...compared].map((name) => [
      name,
      readJson(join(work, "node_modules", name, "package.json")).version,
    ]),
  );
}

const env = { ...process.env, WMS_FIXTURES: join(REPOSITORY, "packages/parser/tests/fixtures") };
const failed = [];

/** Runs a script in the directory, and gives what it printed. */
async function script(name, ...options) {
  const label = [name, ...options].join(" ");
  try {
    const { stdout } = await run(process.execPath, [`${name}.mjs`, ...options], {
      cwd: work,
      env,
      timeout: 60_000,
      maxBuffer: 2 ** 26,
    });
    return stdout;
  } catch (error) {
    failed.push(label);
    return `FAILED: ${label}\n${error.stdout ?? ""}\n${error.stderr ?? error.message}`;
  }
}

const versions = install();
cpSync(join(SKILL, "scripts"), work, { recursive: true });
await Promise.all(
  CHECKS.map(async (name) => {
    writeFileSync(join(results, `${name}.txt`), await script(name));
  }),
);
// One after the other, and after everything else, so that they do not disturb each other. The rounds
// are spread over time, and the fastest counts: other programs only ever make a run slower.
const speed = {};
for (let round = 0; round < SPEED_ROUNDS; round += 1) {
  for (const tool of SPEED_TOOLS.filter((name) => speed[name]?.error === undefined)) {
    const output = await script("speed", tool);
    try {
      const result = JSON.parse(output);
      speed[tool] = result.medianMs < (speed[tool]?.medianMs ?? Infinity) ? result : speed[tool];
    } catch {
      speed[tool] = { error: output.slice(0, 300) };
    }
  }
}

const read = (name) => {
  const path = join(results, `${name}.json`);
  return existsSync(path) ? readJson(path) : {};
};
const summary = {
  date: new Date().toISOString().slice(0, 10),
  node: process.version,
  ours: isLocal ? "working tree" : "published",
  versions,
  cases: read("cases"),
  roundTrip: read("round-trip"),
  size: read("size"),
  speed,
};
writeFileSync(join(results, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);

// The report -----------------------------------------------------------------

/** Every key of either, so that what disappeared is noticed too. */
const keysOf = (...objects) => new Set(objects.flatMap((object) => Object.keys(object ?? {})));
const groupOf = (title) => title.slice(0, title.indexOf(":"));
const groups = [...new Set(Object.keys(Object.values(summary.cases)[0] ?? {}).map(groupOf))];
const kilobytes = (size) => (typeof size === "number" ? `${(size / 1000).toFixed(1)} KB` : size);

console.log("Versions:", JSON.stringify(versions));
console.log(
  `\nRight answers, then what the library does not have (-) or leaves to the caller (~):`,
);
console.log(["".padEnd(18), ...groups.map((group) => group.padEnd(20))].join(""));
for (const [tool, verdicts] of Object.entries(summary.cases)) {
  const cells = groups.map((group) => {
    const own = Object.entries(verdicts)
      .filter(([title]) => groupOf(title) === group)
      .map(([, verdict]) => verdict);
    const count = (wanted) => own.filter((verdict) => verdict === wanted).length;
    const byHand = count("by hand") > 0 ? ` ~${count("by hand")}` : "";
    const none = count("none") > 0 ? ` -${count("none")}` : "";
    return `${count("ok")}/${own.length}${none}${byHand}`.padEnd(20);
  });
  console.log(tool.padEnd(18) + cells.join(""));
}
console.log("\nValues kept when capabilities are read and written, by the two that can write:");
for (const [tool, files] of Object.entries(summary.roundTrip)) {
  const text = Object.entries(files).map(([file, kept]) => `${file} ${kept}`);
  console.log(" ", tool.padEnd(16), text.join(", "));
}
console.log("\nTime to read capabilities of 3000 layers, one library at a time:");
for (const [tool, { medianMs, bestMs, megabytes, isComplete, error }] of Object.entries(speed)) {
  const text =
    error ??
    `median ${medianMs} ms, best ${bestMs} ms, for ${megabytes} MB${isComplete ? "" : ", LAYERS MISSING"}`;
  console.log(" ", tool.padEnd(16), text);
}
console.log("\nSize in the browser, gzip:");
for (const [name, size] of Object.entries(summary.size)) {
  console.log(" ", name.padEnd(36), kilobytes(size));
}

const PREVIOUS = join(SKILL, "previous.json");
if (existsSync(PREVIOUS)) {
  const before = readJson(PREVIOUS);
  const changes = [];
  const note = (what, from, to) => {
    if (from !== to) {
      changes.push(`${what}: ${from ?? "not compared"} -> ${to ?? "no longer compared"}`);
    }
  };
  for (const name of keysOf(before.versions, versions)) {
    note(name, before.versions[name], versions[name]);
  }
  for (const part of ["cases", "roundTrip"]) {
    for (const tool of keysOf(before[part], summary[part])) {
      const [old, now] = [before[part][tool], summary[part][tool]];
      for (const title of keysOf(old, now)) {
        note(`${tool}, ${title}`, old?.[title], now?.[title]);
      }
    }
  }
  for (const name of keysOf(before.size, summary.size)) {
    const [old, size] = [before.size[name], summary.size[name]];
    const isClose =
      typeof old === "number" && typeof size === "number" && Math.abs(size / old - 1) <= 0.05;
    if (!isClose) {
      note(`size, ${name}`, kilobytes(old), kilobytes(size));
    }
  }
  console.log(`\nChanged since ${before.date} (${before.ours}), without the speed:`);
  console.log(changes.length > 0 ? changes.map((line) => `  ${line}`).join("\n") : "  nothing");
} else {
  console.log("\nThere is no previous.json, so nothing to compare with.");
}
console.log(`\nEverything is in ${results}`);
if (failed.length > 0) {
  console.log(`FAILED, so not compared: ${failed.join(", ")}`);
  process.exitCode = 1;
}
