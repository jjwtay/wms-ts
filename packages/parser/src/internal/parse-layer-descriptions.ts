import { XmlDataError, type XmlAdapter } from "@xmlez/adapter";

import type { LayerDescription, ParseOptions } from "../types.js";
import { rootOf } from "./named-element.js";
import { OLD_ROOT, oldDescriptions } from "./old-descriptions.js";
import { refuseException } from "./refuse-exception.js";
import { SLD_ROOT, sldDescriptions } from "./sld-descriptions.js";

/**
 * Parses the answer to a DescribeLayer request, which says at which WFS or WCS the data
 * of layers is, and what it is called there.
 *
 * It reads the document of SLD 1.1.0, as MapServer and QGIS Server give, and that of WMS
 * 1.1.1, which GeoServer gives for every version. Only the second has the names of the
 * layers. A server can give several descriptions for one layer, such as for a group.
 *
 * @param xml - The answer.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The descriptions, in the order of the document.
 * @throws {@link ServerExceptionError} when the server answers with a service exception;
 * {@link UnsupportedVersionError} when it is capabilities of an older version; `XmlDataError` from
 * `@xmlez/adapter` when it is another document, and with `errors: "throw"` also for a
 * service that is neither WFS nor WCS; and what the adapter throws when `xml` is not
 * well-formed.
 *
 * @example
 * ```ts
 * import { parseLayerDescriptions } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * for (const { service, url, typeNames } of parseLayerDescriptions(xml, domParserAdapter)) {
 *   console.log(service, url, typeNames); // "wfs", "https://example.com/wfs?", ["topp:states"]
 * }
 * ```
 */
export function parseLayerDescriptions(
  xml: string,
  adapter: XmlAdapter,
  options: ParseOptions = {},
): readonly LayerDescription[] {
  const document = adapter.parse(xml);
  refuseException(document, adapter);
  const root = rootOf(document);
  if (root.name === OLD_ROOT) {
    return oldDescriptions(root, options);
  }
  if (root.name === SLD_ROOT) {
    return sldDescriptions(root, options);
  }
  throw new XmlDataError("/", `expected root <${SLD_ROOT}> or <${OLD_ROOT}>, got <${root.name}>`);
}
