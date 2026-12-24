import type { Gml31Document } from "@gml-ts/parser";
import { parseGml } from "@gml-ts/parser/gml31";
import type { XmlAdapter } from "@xmlez/adapter";

import type { ParseFeatureInfoVersionOptions } from "../types.js";
import { readFeatureInfo } from "./read-feature-info.js";

/**
 * Parses the answer to a GetFeatureInfo request as GML 3.1.1, whatever version it is,
 * and without the code for the other versions. It is otherwise the `parseFeatureInfo` of
 * `@wms-ts/feature-info`.
 *
 * @param xml - The answer.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - How it is read; see {@link ParseFeatureInfoVersionOptions}.
 * @returns The document; its geometries are typed by `@gml-ts/gml31`.
 * @throws What the `parseFeatureInfo` of `@wms-ts/feature-info` throws. A geometry of another
 * version of GML can throw an `XmlDataError` too, or is kept as XML: ask the server for a
 * format of this one.
 */
export function parseFeatureInfo(
  xml: string,
  adapter: XmlAdapter,
  options: ParseFeatureInfoVersionOptions = {},
): Gml31Document {
  const { mapServerRoot, ...gmlOptions } = options;
  return readFeatureInfo(parseGml, xml, adapter, gmlOptions, mapServerRoot);
}
