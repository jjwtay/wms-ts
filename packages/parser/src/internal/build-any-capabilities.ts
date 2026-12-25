import type { XmlAdapter } from "@xmlez/adapter";

import { buildWMTMSCapabilities as buildOldest } from "../generated/capabilities-1-0-0.xml.js";
import { buildWMTMSCapabilities } from "../generated/capabilities-1-1-1.xml.js";
import type { AnyCapabilities } from "../types.js";
import { buildCapabilities } from "./build-capabilities.js";
import { digitsAdapter } from "./digits-adapter.js";

/**
 * Writes capabilities as XML, in the version that they have.
 *
 * @param capabilities - The version and the root element, as {@link parseAnyCapabilities}
 * gives them.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration. For the versions before 1.3.0 it has no
 * DOCTYPE either.
 *
 * @example
 * ```ts
 * import { buildAnyCapabilities } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const xml = buildAnyCapabilities({ version: "1.1.1", capabilities }, domParserAdapter);
 * ```
 */
export function buildAnyCapabilities(capabilities: AnyCapabilities, adapter: XmlAdapter): string {
  const { version } = capabilities;
  switch (version) {
    case "1.3.0":
      return buildCapabilities(capabilities.capabilities, adapter);
    case "1.0.0":
      return buildOldest({ ...capabilities.capabilities, version }, digitsAdapter(adapter));
    default:
      return buildWMTMSCapabilities(
        { ...capabilities.capabilities, version },
        digitsAdapter(adapter),
      );
  }
}
