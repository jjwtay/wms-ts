import { EPSG_UNITS, METERS_PER_UNIT } from "../generated/units.js";
import { crsNameOf, epsgCodeOf } from "./crs-name.js";
import { unitIn, type UnitRun, unitRunsOf } from "./unit-table.js";

/** The runs of EPSG codes, once they are needed. */
let epsgRuns: readonly UnitRun[] | undefined;

/** Those of the WMS standard in degrees. `CRS:1` is in pixels. */
const IN_DEGREES = /^CRS:(?:27|83|84)$/;

/** A degree of the equator, with the radius of WGS 84. */
const DEGREE = (Math.PI * 6_378_137) / 180;

/**
 * How many meters a unit of a coordinate reference system has, which turns the scale
 * denominators of WMTS and OGC API – Tiles into resolutions. Known are `CRS:84`, `CRS:83`
 * and `CRS:27`, and the projected and geographic 2D systems of the EPSG dataset. About a
 * quarter of the projected ones are not in meters: many of the United States are in feet.
 *
 * A degree is one of the equator, with the radius of WGS 84, for every geographic system. That is
 * how the standards define a scale.
 *
 * @param crs - The coordinate reference system, as the capabilities have it. The
 * URN and the URL that OGC has for a system are known too.
 * @returns The meters, or `undefined` when the unit is not known.
 *
 * @example
 * ```ts
 * import { metersPerUnitOf } from "@wms-ts/epsg";
 *
 * metersPerUnitOf("EPSG:3857"); // 1
 * metersPerUnitOf("EPSG:4326"); // 111319.49...
 * metersPerUnitOf("EPSG:2263"); // 0.3048006...: US survey feet
 * ```
 */
export function metersPerUnitOf(crs: string): number | undefined {
  const name = crsNameOf(crs);
  if (IN_DEGREES.test(name)) {
    return DEGREE;
  }
  const code = epsgCodeOf(name);
  if (code === undefined) {
    return undefined;
  }
  epsgRuns ??= unitRunsOf(EPSG_UNITS);
  return unitIn(epsgRuns, METERS_PER_UNIT, code);
}
