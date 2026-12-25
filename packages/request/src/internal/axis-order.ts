import { EPSG_AXIS_ORDERS } from "../generated/epsg-axis-orders.js";
import type { AxisOrder } from "../types.js";
import { orderIn, type OrderRun, orderRunsOf } from "./order-table.js";

/** Web Mercator, by the codes of Google and Esri, which EPSG does not have. */
const WEB_MERCATOR: ReadonlySet<number> = new Set([900913, 102100]);

/** The runs of EPSG codes, once they are needed. */
let epsgRuns: readonly OrderRun[] | undefined;

/** Those that the WMS standard defines, in its Annex B. */
const OF_WMS = /^(?:CRS:(?:1|27|83|84)|AUTO2:4200[1-5](?:,.*)?)$/i;

/**
 * The axis order of a coordinate reference system, in which WMS 1.3.0 wants the
 * `BBOX`. Known are those that the standard defines, such as `CRS:84`, and the
 * projected and geographic 2D systems of the EPSG dataset. Not known are the few of
 * them whose axes point south or west, as those of `EPSG:2065` do, the polar ones
 * that have the northing first, such as `EPSG:32661`, and codes that are newer than
 * this package.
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
  if (WEB_MERCATOR.has(code)) {
    return "east-north";
  }
  epsgRuns ??= orderRunsOf(EPSG_AXIS_ORDERS);
  return orderIn(epsgRuns, code);
}
