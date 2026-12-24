import type { WMSCapabilities } from "@wms-ts/wms130";
import { getTagName, type XmlAdapter } from "@xmlez/adapter";

import { parseWMSCapabilities } from "../generated/capabilities.xml.js";
import type { ParseOptions } from "../types.js";
import { checkVersion } from "./check-version.js";
import { parseException } from "./parse-exception.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { readOptions } from "./read-options.js";
import { ServerExceptionError } from "./server-exception.js";

/**
 * Parses the capabilities of a WMS 1.3.0 server, which it gives in response to
 * a GetCapabilities request.
 *
 * The result has what the document has. What a layer inherits from the layers
 * around it is not filled in: {@link resolveLayer} does that.
 *
 * @param xml - The capabilities document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The `<WMS_Capabilities>` root element, typed by `@wms-ts/wms130`.
 * @throws {@link UnsupportedVersionError} when the document is of another version
 * of WMS; {@link ServerExceptionError} when it is a service exception, with what the
 * server says; `XmlDataError` from `@xmlez/adapter` when it is another document, or
 * lacks something that the root element needs, and with `errors: "throw"` also when other content does not fit the types; and what
 * the adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseCapabilities } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const { Service, Capability } = parseCapabilities(xml, domParserAdapter, {
 *   onReport: ({ message, name, path }) => console.warn(message, name, path),
 * });
 * ```
 */
export function parseCapabilities(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): WMSCapabilities {
  const document = adapter.parse(xml);
  const parsed = parsedAdapter(adapter, document);
  checkVersion(document);
  if (getTagName(document[0]).replace(/^.*:/, "") === "ServiceExceptionReport") {
    throw new ServerExceptionError(parseException(xml, parsed));
  }
  return parseWMSCapabilities(xml, parsed, readOptions(options));
}
