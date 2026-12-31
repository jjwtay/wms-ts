import type { WMSCapabilities } from "@wms-ts/wms130";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildWMSCapabilities } from "../generated/capabilities.xml.js";
import { SUPPORTED_VERSION } from "./unsupported-version.js";
import { vendorAdapter } from "./vendor-adapter.js";

/**
 * Writes capabilities as XML, with `version="1.3.0"` and with the elements of WMS
 * in the default namespace.
 *
 * @param capabilities - The `<WMS_Capabilities>` root element, typed by `@wms-ts/wms130`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 *
 * @example
 * ```ts
 * import { buildCapabilities } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const xml = `<?xml version="1.0"?>${buildCapabilities(capabilities, domParserAdapter)}`;
 * ```
 */
export function buildCapabilities(capabilities: WMSCapabilities, adapter: XmlAdapter): string {
  return buildWMSCapabilities(
    { ...capabilities, version: SUPPORTED_VERSION },
    vendorAdapter(adapter, capabilities),
    { prefixes: { "http://www.opengis.net/wms": "" } },
  );
}
