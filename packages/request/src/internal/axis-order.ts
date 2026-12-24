import type { AxisOrder } from "../types.js";

/**
 * The EPSG codes that are known, from the axes that the EPSG dataset has for them
 * (https://spatialreference.org/ref/epsg/<code>/projjson.json). Check a code there
 * before you add it: similar systems differ, as EPSG:3006 of Sweden and EPSG:3067
 * of Finland do.
 */
const EAST_NORTH: ReadonlySet<number> = new Set([
  // The world: Web Mercator (thrice, and 102100 is of Esri), World Mercator, Equal Earth.
  3857, 900913, 102100, 3395, 8857,
  // Polar maps: x is first, though both axes point north or south.
  3031, 3413, 3976, 3995,
  // Belgium, Croatia, Czechia, Finland, France, Netherlands, Portugal, Slovenia, Switzerland, UK.
  31370, 3812, 3765, 5514, 3067, 2154, 28992, 3763, 3794, 2056, 21781, 27700,
  // Australia, Canada, USA.
  3112, 3577, 3347, 3978, 5070, 3338,
]);

const NORTH_EAST: ReadonlySet<number> = new Set([
  // Latitude and longitude: WGS 84, and those of Europe, America, Asia and Oceania.
  4326, 4258, 4171, 4230, 4277, 4289, 4312, 4313, 4314, 4267, 4269, 4617, 4674, 4490, 4612, 6668,
  4167, 4283, 7844,
  // Europe: LAEA and LCC.
  3035, 3034,
  // Austria, Estonia, Germany, Latvia, Lithuania, Luxembourg, Poland, Sweden.
  31254, 31255, 31256, 31257, 31258, 31259, 31287, 3416, 3301, 31466, 31467, 31468, 31469, 3059,
  3346, 2169, 2176, 2177, 2178, 2179, 2180, 3006, 3021,
  // Hong Kong, Korea, New Zealand, Singapore.
  2326, 5179, 5186, 2193, 3414,
]);

/** The zones of UTM, all of them with the easting first: WGS 84 north and south, and ETRS89. */
const UTM: readonly (readonly [first: number, last: number])[] = [
  [32601, 32660],
  [32701, 32760],
  [25828, 25837],
];

/** Those that the WMS standard defines, in its Annex B. */
const OF_WMS = /^(?:CRS:(?:1|27|83|84)|AUTO2:4200[1-5](?:,.*)?)$/i;

/**
 * The axis order of a coordinate reference system, in which WMS 1.3.0 wants the
 * `BBOX`. Known are those that the standard defines, such as `CRS:84`, and the EPSG
 * codes that are common on maps.
 *
 * @param crs - The coordinate reference system, as the capabilities have it.
 * @returns The order, or `undefined` when it is not known.
 *
 * @example
 * ```ts
 * import { axisOrderOf } from "@wms-ts/request";
 *
 * axisOrderOf("EPSG:4326"); // "north-east": latitude first
 * axisOrderOf("CRS:84"); // "east-north": longitude first
 * ```
 */
export function axisOrderOf(crs: string): AxisOrder | undefined {
  if (OF_WMS.test(crs)) {
    return "east-north";
  }
  const code = Number(/^EPSG:([0-9]+)$/i.exec(crs)?.[1]);
  if (EAST_NORTH.has(code) || UTM.some(([first, last]) => code >= first && code <= last)) {
    return "east-north";
  }
  return NORTH_EAST.has(code) ? "north-east" : undefined;
}
