import type { BaseUrl, GetStylesOptions } from "../types.js";
import { notEmpty } from "./checks.js";
import { list, requestUrl } from "./url.js";

/**
 * The URL that asks for the styles of layers, as a document of SLD. A server that has the
 * operation lists it in its capabilities. It is not in WMS 1.3.0, where MapServer, ArcGIS Server
 * and QGIS Server add it. GeoServer only has it in 1.1.1: pass that `version`.
 *
 * The server decides whether the answer is SLD 1.0.0 or 1.1.0. MapServer gives 1.1.0 for a
 * request of 1.3.0, and 1.0.0 for an older one.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in
 * it are kept, unless the request has them too.
 * @param options - The layers; see {@link GetStylesOptions}.
 * @returns The URL, for `fetch`.
 * @throws `RangeError` when there are no layers.
 *
 * @example
 * ```ts
 * import { getStylesUrl } from "@wms-ts/request";
 *
 * getStylesUrl("https://example.com/wms", { layers: ["roads", "rivers"] });
 * ```
 */
export function getStylesUrl(base: BaseUrl, options: GetStylesOptions): string {
  const query = { LAYERS: list(notEmpty("layers", options.layers)) };
  return requestUrl(base, "GetStyles", query, options);
}
