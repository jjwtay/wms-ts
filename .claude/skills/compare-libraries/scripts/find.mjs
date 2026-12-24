/** Finds packages for WMS on npm, and marks those that `libraries.json` does not have. */
import { readFileSync } from "node:fs";
import process from "node:process";

const QUERIES = [
  "wms",
  "wms capabilities",
  "wms parser",
  "wms client",
  "wms typescript",
  "wms getmap",
  "wms getfeatureinfo",
  "wms url",
  "web map service",
  "ogc web map service",
  "ogc client",
  "ogc schemas",
  "keywords:wms",
  "keywords:ogc",
];
const WMS = /\bwms\b|wms-|-wms|web ?map ?service|ogc.?(?:client|schemas|parser)/i;
/** WMS is also the name for software of warehouses, and of some products. */
const MAPS =
  /\bmaps?\b|mapping|\bogc\b|\bgeo|leaflet|openlayers|cesium|capabilit|\btiles?\b|web ?map/i;

const { compared, leftOut } = JSON.parse(
  readFileSync(new URL("../libraries.json", import.meta.url), "utf8"),
);

const found = new Map();
await Promise.all(
  QUERIES.map(async (query) => {
    const url = `https://registry.npmjs.org/-/v1/search?size=60&text=${encodeURIComponent(query)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
      console.log(`SEARCH FAILED for "${query}": ${response.status}`);
      process.exitCode = 1;
      return;
    }
    for (const entry of (await response.json()).objects) {
      found.set(entry.package.name, entry);
    }
  }),
);

function statusOf(name) {
  if (name.startsWith("@wms-ts/")) {
    return "ours";
  }
  if (name in compared) {
    return "compared";
  }
  return name in leftOut ? "left out" : "unlisted";
}

const relevant = [...found.values()]
  .filter(({ package: { name, description = "", keywords = [] } }) => {
    const text = [name, description, ...keywords].join(" ");
    return name in compared || (WMS.test(text) && MAPS.test(text));
  })
  .toSorted((a, b) => (b.downloads?.monthly ?? 0) - (a.downloads?.monthly ?? 0));
for (const { package: entry, downloads } of relevant) {
  const { name, version, date = "", description = "" } = entry;
  const monthly = String(downloads?.monthly ?? "?").padStart(9);
  console.log(
    `${statusOf(name).padEnd(9)} ${monthly}/month  ${name} ${version} ${date.slice(0, 10)}  ${description.slice(0, 90)}`,
  );
}
