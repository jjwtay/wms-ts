import type { BaseUrl, GetMapOptions } from "../types.js";
import { mapQuery } from "./map-query.js";
import { requestUrl } from "./url.js";

/**
 * The URL of a map. The box is `[west, south, east, north]` for every coordinate
 * reference system; it is written in the axis order that the system has in the version
 * of the request.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in
 * it are kept, unless the request has them too.
 * @param options - What to draw; see {@link GetMapOptions}.
 * @returns The URL, for `fetch` or an `<img>`.
 * @throws {@link UnknownAxisOrderError} when the axis order of `crs` is not known
 * and there is no `axisOrder`; `RangeError` when a value makes no sense, such as
 * a box whose west is not less than its east.
 *
 * @example
 * ```ts
 * import { getMapUrl } from "@wms-ts/request";
 *
 * const url = getMapUrl("https://example.com/wms", {
 *   layers: ["roads"],
 *   crs: "EPSG:4326",
 *   bbox: [-10, 40, 5, 50], // written as BBOX=40,-10,50,5
 *   width: 600,
 *   height: 400,
 *   format: "image/png",
 *   time: new Date(),
 * });
 * ```
 */
export function getMapUrl(base: BaseUrl, options: GetMapOptions): string {
  return requestUrl(base, "GetMap", mapQuery(options), options);
}
