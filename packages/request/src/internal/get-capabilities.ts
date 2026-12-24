import type { BaseUrl, GetCapabilitiesOptions } from "../types.js";
import { optional, requestUrl } from "./url.js";

/**
 * The URL that asks a server for its capabilities.
 *
 * @param base - The URL of the server. Parameters in it are kept, unless the
 * request has them too.
 * @param options - See {@link GetCapabilitiesOptions}.
 * @returns The URL, for `fetch`.
 *
 * @example
 * ```ts
 * import { getCapabilitiesUrl } from "@wms-ts/request";
 *
 * getCapabilitiesUrl("https://example.com/wms");
 * // "https://example.com/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities"
 * ```
 */
export function getCapabilitiesUrl(base: BaseUrl, options: GetCapabilitiesOptions = {}): string {
  const { format, updateSequence } = options;
  const query = { FORMAT: optional(format), UPDATESEQUENCE: optional(updateSequence) };
  return requestUrl(base, "GetCapabilities", query, options);
}
