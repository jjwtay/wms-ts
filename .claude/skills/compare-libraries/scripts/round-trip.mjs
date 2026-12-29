/**
 * Reads capabilities and writes them again, and counts the values that are still there. Prints
 * what is lost, and writes `results/round-trip.json`. `WMS_FIXTURES` has the files of real servers.
 */
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import process from "node:process";

import { DOMParser } from "@xmldom/xmldom";

import { TREE } from "./documents.mjs";
import { LOADERS } from "./tools.mjs";

const ELEMENT = 1;
const FLAGS = new Set(
  "queryable opaque noSubsets current nearestValue multipleValues SupportSLD UserLayer UserStyle RemoteWFS InlineFeature RemoteWCS".split(
    " ",
  ),
);
const meaningOf = (text, name) => {
  const value = text.trim();
  if (FLAGS.has(name)) {
    return String(value === "1" || value === "true");
  }
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value) ? String(Number(value)) : value;
};

/** Every value in a document, as its path and meaning, with how often it is there. */
function valuesOf(xml) {
  const values = new Map();
  const add = (path, text, name) => {
    const key = `${path}=${meaningOf(text, name)}`;
    values.set(key, (values.get(key) ?? 0) + 1);
  };
  const visit = (element, parent) => {
    const path = `${parent}/${element.localName}`;
    for (const { name, prefix, localName, value } of Array.from(element.attributes)) {
      if (!name.startsWith("xmlns") && prefix !== "xsi") {
        add(`${path}/@${localName}`, value, localName);
      }
    }
    const children = Array.from(element.childNodes).filter(({ nodeType }) => nodeType === ELEMENT);
    for (const child of children) {
      visit(child, path);
    }
    if (children.length === 0) {
      add(path, element.textContent);
    }
  };
  visit(new DOMParser().parseFromString(xml, "text/xml").documentElement, "");
  return values;
}

function compare(original, written) {
  const actual = valuesOf(written);
  const lost = {};
  let total = 0;
  let kept = 0;
  for (const [key, times] of valuesOf(original)) {
    const found = Math.min(times, actual.get(key) ?? 0);
    total += times;
    kept += found;
    if (found < times) {
      const path = key.slice(0, key.indexOf("="));
      lost[path] = (lost[path] ?? 0) + times - found;
    }
  }
  return { total, kept, lost };
}

const files = globSync("**/*.xml", { cwd: process.env.WMS_FIXTURES })
  .toSorted()
  .map((file) => [
    basename(file),
    readFileSync(join(process.env.WMS_FIXTURES, file), "utf8").replace(/^\uFEFF/, ""),
  ]);
files.push(["tree (made up)", TREE]);

const result = {};
for (const name of ["wms-ts", "jsonix"]) {
  const { rewrite } = await LOADERS[name]();
  result[name] = {};
  for (const [file, xml] of files) {
    try {
      const { total, kept, lost } = compare(xml, rewrite(xml));
      result[name][file] = `${kept} of ${total}`;
      console.log(`${name}, ${file}: kept ${kept} of ${total} ${JSON.stringify(lost)}`);
    } catch (error) {
      result[name][file] = "error";
      console.log(`${name}, ${file}: ${String(error?.message ?? error).slice(0, 200)}`);
    }
  }
}
writeFileSync("results/round-trip.json", JSON.stringify(result));
