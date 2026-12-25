import type { BaseUrl, DescribeLayerOptions } from "../types.js";
import { notEmpty } from "./checks.js";
import { list, requestUrl } from "./url.js";
import { sldVersion } from "./versions.js";

/**
 * The URL that asks which feature types or coverages layers are made of, and at
 * which WFS or WCS they are. The operation is of SLD, and a server that has
 * it lists it in its capabilities.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in
 * it are kept, unless the request has them too.
 * @param options - The layers; see {@link DescribeLayerOptions}.
 * @returns The URL, for `fetch`.
 * @throws `RangeError` when there are no layers.
 *
 * @example
 * ```ts
 * import { describeLayerUrl } from "@wms-ts/request";
 *
 * describeLayerUrl("https://example.com/wms", { layers: ["roads", "rivers"] });
 * ```
 */
export function describeLayerUrl(base: BaseUrl, options: DescribeLayerOptions): string {
  const query = {
    SLD_VERSION: sldVersion(options),
    LAYERS: list(notEmpty("layers", options.layers)),
  };
  return requestUrl(base, "DescribeLayer", query, options);
}
