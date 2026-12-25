import type { BaseUrl, GetLegendGraphicOptions } from "../types.js";
import { whole } from "./checks.js";
import { encoded, optional, requestUrl } from "./url.js";
import { exceptionsText, sldVersion } from "./versions.js";

function sizeText(name: string, size: number | undefined): string | undefined {
  return size === undefined ? undefined : encoded(whole(name, size, 1));
}

/**
 * The URL of a picture of the legend of a layer. The operation is of SLD, and
 * a server that has it lists it in its capabilities. Where those have a
 * `LegendURL` for the style, that is the URL to use.
 *
 * The SLD standard prints `VERSION=1.1.0` for this operation. This writes
 * `VERSION=1.3.0` with `SLD_VERSION=1.1.0`, as MapServer and QGIS Server do in
 * their capabilities. With an older `version` there is no `SLD_VERSION`. Pass `params: { VERSION: "1.1.0" }` for a server that wants
 * the other.
 *
 * @param base - The URL of the operation, as the capabilities have it. Parameters in
 * it are kept, unless the request has them too.
 * @param options - The layer and the picture; see {@link GetLegendGraphicOptions}.
 * @returns The URL, for `fetch` or an `<img>`.
 * @throws `RangeError` when a size or the scale makes no sense.
 *
 * @example
 * ```ts
 * import { getLegendGraphicUrl } from "@wms-ts/request";
 *
 * getLegendGraphicUrl("https://example.com/wms", { layer: "roads", format: "image/png" });
 * ```
 */
export function getLegendGraphicUrl(base: BaseUrl, options: GetLegendGraphicOptions): string {
  const { layer, format, style, rule, scale, width, height } = options;
  if (scale !== undefined && !(Number.isFinite(scale) && scale > 0)) {
    throw new RangeError(`scale has to be a number above 0, got ${scale}`);
  }
  const query = {
    SLD_VERSION: sldVersion(options),
    LAYER: encoded(layer),
    FORMAT: encoded(format),
    STYLE: optional(style),
    RULE: optional(rule),
    SCALE: optional(scale),
    WIDTH: sizeText("width", width),
    HEIGHT: sizeText("height", height),
    EXCEPTIONS: exceptionsText(options),
  };
  return requestUrl(base, "GetLegendGraphic", query, options);
}
