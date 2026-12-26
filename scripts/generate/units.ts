/**
 * Reads the unit of each EPSG code from the SQL files of PROJ, which have the EPSG dataset.
 */
import { mapSystemsOf, rowsOf } from "./proj-sql.ts";
import type { Units } from "./unit-extract.ts";

/** The radius of WGS 84 at the equator. OGC takes a degree as one there, for scales. */
const RADIUS = 6_378_137;

interface Unit {
  readonly name: string;
  readonly meters: number;
}

/** The units of EPSG that have a size, by their code. One for angles is taken at the equator. */
function sizesOf(sql: string): Map<string, Unit> {
  const units = new Map<string, Unit>();
  for (const row of rowsOf(sql, "unit_of_measure")) {
    const [authority, code = "", name = "", kind, factor = ""] = row;
    if (authority === "EPSG" && factor !== "" && (kind === "length" || kind === "angle")) {
      units.set(code, { name, meters: Number(factor) * (kind === "angle" ? RADIUS : 1) });
    }
  }
  return units;
}

/** The unit of each EPSG code of a map that has the same one, with a size, for both axes. */
export function unitsOf(sql: string): Units {
  const sizes = sizesOf(sql);
  const meters = new Map<string, number>();
  const codes = new Map<number, string>();
  for (const { code, axes } of mapSystemsOf(sql)) {
    const [first, second] = axes;
    const unit = first === undefined ? undefined : sizes.get(first.unit);
    if (unit !== undefined && axes.length === 2 && first?.unit === second?.unit) {
      meters.set(unit.name, unit.meters);
      codes.set(code, unit.name);
    }
  }
  return { meters, codes };
}
