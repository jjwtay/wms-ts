import type { BaseUrl, GetFeatureInfoOptions } from "../types.js";
import { notEmpty, whole } from "./checks.js";
import { mapQuery } from "./map-query.js";
import { encoded, list, requestUrl } from "./url.js";
import { isOld } from "./versions.js";

/**
 * The URL that asks what is at a pixel of a map. Give it the options of the map
 * that is shown, with the pixel and the format of the answer.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in
 * it are kept, unless the request has them too.
 * @param options - The map, and what to ask about it; see {@link GetFeatureInfoOptions}.
 * @returns The URL, for `fetch`.
 * @throws What {@link getMapUrl} throws, and `RangeError` when the pixel is not on
 * the map.
 *
 * @example
 * ```ts
 * import { getFeatureInfoUrl } from "@wms-ts/request";
 *
 * const url = getFeatureInfoUrl("https://example.com/wms", {
 *   ...map, // the options of getMapUrl
 *   infoFormat: "application/vnd.ogc.gml",
 *   i: event.offsetX,
 *   j: event.offsetY,
 * });
 * ```
 */
export function getFeatureInfoUrl(base: BaseUrl, options: GetFeatureInfoOptions): string {
  const { queryLayers = options.layers, infoFormat, i, j, featureCount } = options;
  const [x, y] = isOld(options) ? ["X", "Y"] : ["I", "J"];
  const query = {
    ...mapQuery(options),
    QUERY_LAYERS: list(notEmpty("queryLayers", queryLayers)),
    INFO_FORMAT: encoded(infoFormat),
    [x]: encoded(whole("i", Math.floor(i), 0, options.width - 1)),
    [y]: encoded(whole("j", Math.floor(j), 0, options.height - 1)),
    FEATURE_COUNT:
      featureCount === undefined ? undefined : encoded(whole("featureCount", featureCount, 1)),
  };
  return requestUrl(base, "GetFeatureInfo", query, options);
}
