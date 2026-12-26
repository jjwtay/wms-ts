/**
 * Updates `data/epsg/` from the EPSG dataset, as a release of PROJ has it:
 *
 *     npm run update:epsg -- 9.9.1
 *
 * Then look at the difference, run `npm run generate`, and write the versions in the
 * README of `@wms-ts/epsg`.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { axisOrderExtract } from "./generate/axis-order-extract.ts";
import { AXIS_ORDER_EXTRACT } from "./generate/axis-order-module.ts";
import { axisOrdersOf } from "./generate/axis-orders.ts";
import { downloadFile } from "./generate/downloaded-schemas.ts";
import { unitExtract } from "./generate/unit-extract.ts";
import { UNIT_EXTRACT } from "./generate/unit-module.ts";
import { unitsOf } from "./generate/units.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const version = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error("Give the version of PROJ: npm run update:epsg -- 9.9.1");
}

async function fileOfProj(file: string): Promise<string> {
  const base = `https://raw.githubusercontent.com/OSGeo/PROJ/${version}`;
  return (await downloadFile(`${base}/${file}`)).toString("utf8");
}

/** A value of `metadata.sql`, such as the version of the dataset. */
function metadata(sql: string, name: string): string {
  const value = sql.split(`VALUES('${name}', '`)[1]?.split("'")[0];
  if (value === undefined) {
    throw new Error(`PROJ ${version} does not say its ${name}`);
  }
  return value;
}

const [license, about, ...tables] = await Promise.all(
  [
    "COPYING",
    "data/sql/metadata.sql",
    "data/sql/axis.sql",
    "data/sql/geodetic_crs.sql",
    "data/sql/projected_crs.sql",
    "data/sql/unit_of_measure.sql",
  ].map(fileOfProj),
);
if (license === undefined || about === undefined) {
  throw new Error("Unreachable: every file is there, or the download has thrown");
}
const dataset = `${metadata(about, "EPSG.VERSION")} (${metadata(about, "EPSG.DATE")})`;
const sql = tables.join("\n");
const orders = axisOrdersOf(sql);
const units = unitsOf(sql);
const source = `EPSG dataset ${dataset} of the IOGP, as PROJ ${version} has it`;
const extract = path.join(root, AXIS_ORDER_EXTRACT);
await writeFile(extract, axisOrderExtract(orders, source));
await writeFile(path.join(root, UNIT_EXTRACT), unitExtract(units, source));
await writeFile(path.join(path.dirname(extract), "LICENSE-PROJ.txt"), license);
console.log(
  `Wrote the order of ${orders.size} codes and the unit of ${units.codes.size}, of the ${source}`,
);
