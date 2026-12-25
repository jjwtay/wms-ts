import type { XmlAdapter } from "@xmlez/adapter";

import { parseWMTMSCapabilities } from "../generated/capabilities-1-1-1.xml.js";
import { parseWMSCapabilities } from "../generated/capabilities.xml.js";
import type { AnyCapabilities, ParseOptions } from "../types.js";
import { findVersion } from "./find-version.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { readOptions } from "./read-options.js";
import { throwException } from "./refuse-exception.js";

/**
 * Parses the capabilities of a WMS server of version 1.3.0, 1.1.1 or 1.1.0, and says
 * which it is. For servers that are known to have 1.3.0, {@link parseCapabilities} is
 * smaller: it does not bring in the parser of the older versions.
 *
 * The version is the one that the document says it has, which can be another than the
 * request asked for. The older versions have the types of `@wms-ts/wms111`, where some
 * elements have another name or form: `SRS` and not `CRS`, for example.
 *
 * @param xml - The capabilities document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The version, and the root element with the types of that version.
 * @throws {@link UnsupportedVersionError} when the document is of version 1.0.0 or another
 * one, or is of an older version and does not say which; {@link ServerExceptionError}
 * when it is a service exception, with what the server says; and the other errors of
 * {@link parseCapabilities}.
 *
 * @example
 * ```ts
 * import { parseAnyCapabilities } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const result = parseAnyCapabilities(xml, domParserAdapter);
 * if (result.version === "1.3.0") {
 *   result.capabilities.Capability.Layer?.CRS; // ["EPSG:4326", "EPSG:3857"]
 * } else {
 *   result.capabilities.Capability.Layer?.SRS; // ["EPSG:4326", "EPSG:3857"]
 * }
 * ```
 */
export function parseAnyCapabilities(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): AnyCapabilities {
  const document = adapter.parse(xml);
  const version = findVersion(document);
  throwException(document, adapter);
  const parsed = parsedAdapter(adapter, document);
  return version === "1.3.0"
    ? { version, capabilities: parseWMSCapabilities(xml, parsed, readOptions(options)) }
    : { version, capabilities: parseWMTMSCapabilities(xml, parsed, readOptions(options)) };
}
