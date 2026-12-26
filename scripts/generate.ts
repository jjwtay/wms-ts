/**
 * Generates the types of each kind of WMS document from its schema, and its
 * parser from those types. Also the axis order and the unit of the EPSG codes, from
 * `data/epsg/`.
 *
 * Run `npm run generate` after changing a schema or updating `@xmlez/*`. With
 * `--check` (`npm run generate:check`) nothing is written, and the exit code is
 * 1 when a generated module is out of date.
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { AXIS_ORDER_MODULE, generateAxisOrderModule } from "./generate/axis-order-module.ts";
import { emit } from "./generate/output.ts";
import { generateParserModule } from "./generate/parser-module.ts";
import { TARGETS } from "./generate/targets.ts";
import { generateTypesModule } from "./generate/types-module.ts";
import { generateUnitModule, UNIT_MODULE } from "./generate/unit-module.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const check = process.argv.includes("--check");
const stale: string[] = [];

async function update(file: string, code: string): Promise<boolean> {
  const current = await emit(path.join(root, file), code, check);
  if (!current) {
    stale.push(file);
  }
  console.log(`${current ? "Up to date" : check ? "Out of date" : "Wrote"}: ${file}`);
  return current;
}

for (const target of TARGETS) {
  const typesCurrent = await update(target.types, await generateTypesModule(target, root));
  // The parser is generated from the types on disk, which `--check` leaves out of date.
  if (typesCurrent || !check) {
    await update(target.parser, generateParserModule(target, root));
  }
}

await update(AXIS_ORDER_MODULE, await generateAxisOrderModule(root));
await update(UNIT_MODULE, await generateUnitModule(root));

if (check && stale.length > 0) {
  console.error("Run `npm run generate` to update the generated modules.");
  process.exitCode = 1;
}
