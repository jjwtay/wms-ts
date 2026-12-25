import type { ServiceExceptionReport } from "@wms-ts/wms130";
import {
  getChildren,
  getTagName,
  isXmlText,
  type XmlAdapter,
  type XmlElement,
} from "@xmlez/adapter";

import { parseServiceExceptionReport } from "../generated/exceptions.xml.js";
import type { ParseOptions } from "../types.js";
import { checkVersion } from "./check-version.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { readOptions } from "./read-options.js";

/** Exceptions of WMS 1.1 have no namespace, and some servers leave it out of those of 1.3.0. */
const NAMESPACE_ALIASES = { "": "http://www.opengis.net/ogc" } as const;

/** The exception of WMS 1.0.0, in the form of the later versions. */
function oldestReport(root: XmlElement): ServiceExceptionReport {
  const text = getChildren(root).map((node) => (isXmlText(node) ? node["#text"] : ""));
  return {
    kind: "ServiceExceptionReport",
    version: "1.0.0",
    ServiceException: [{ value: text.join("").trim() }],
  };
}

/**
 * Parses the service exceptions of a WMS 1.3.0 server, which it gives in place of
 * what was asked for, often with the HTTP status 200.
 *
 * Exceptions of WMS 1.1.0 and 1.1.1 are read too: they have the same elements, and
 * servers such as ArcGIS answer requests of version 1.3.0 with them. The
 * `<WMTException>` of 1.0.0 only has a text. It is given as the one exception of a report.
 *
 * @param xml - The `<ServiceExceptionReport>` document, or `<WMTException>`.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The `<ServiceExceptionReport>` root element, typed by `@wms-ts/wms130`.
 * The text of an exception is its `value`.
 * @throws {@link UnsupportedVersionError} when the document is capabilities of an older
 * version; `XmlDataError` from `@xmlez/adapter` when it is another document; and what the
 * adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseException } from "@wms-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * for (const { code, value } of parseException(xml, domParserAdapter).ServiceException ?? []) {
 *   console.error(code, value.trim());
 * }
 * ```
 */
export function parseException(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): ServiceExceptionReport {
  const document = adapter.parse(xml);
  checkVersion(document);
  const [root] = document;
  if (getTagName(root) === "WMTException") {
    return oldestReport(root);
  }
  return parseServiceExceptionReport(xml, parsedAdapter(adapter, document), {
    ...readOptions(options),
    namespaceAliases: NAMESPACE_ALIASES,
  });
}
