import { type GmlDocument, parseGml } from "@gml-ts/parser";
import type { XmlAdapter } from "@xmlez/adapter";

import type { ParseFeatureInfoOptions } from "../types.js";
import { readFeatureInfo } from "./read-feature-info.js";

/**
 * Parses the answer to a GetFeatureInfo request: a GML feature collection, as
 * GeoServer and QGIS Server give, the `<msGMLOutput>` of MapServer, or the
 * `<FeatureInfoResponse>` of ArcGIS Server. That of MapServer is read as a collection of
 * layers, each a collection of features. GML can also be in the `<FeatureInfoResponse>`
 * of WMTS.
 *
 * @param xml - The answer.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - How it is read; see {@link ParseFeatureInfoOptions}.
 * @returns The document of `@gml-ts/parser`, for its `featuresOf` or for `toGeoJson` of
 * `@gml-ts/geojson`. It has no features when there is nothing at the pixel.
 * @throws `ServiceExceptionError` of `@gml-ts/parser` when the server answers with an
 * exception; {@link UnsupportedFeatureInfoError} when the document is not a collection
 * of features; `XmlDataError` from `@xmlez/adapter` when a geometry is not valid; and
 * what the adapter throws when `xml` is not XML, such as an answer in plain text.
 *
 * @example
 * ```ts
 * import { featuresOf } from "@gml-ts/parser";
 * import { parseFeatureInfo } from "@wms-ts/feature-info";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * for (const { feature, parents } of featuresOf(parseFeatureInfo(xml, domParserAdapter))) {
 *   console.log(parents.at(-1)?.name, feature.properties);
 * }
 * ```
 */
export function parseFeatureInfo(
  xml: string,
  adapter: XmlAdapter,
  options: ParseFeatureInfoOptions = {},
): GmlDocument {
  const { mapServerRoot, ...gmlOptions } = options;
  return readFeatureInfo(parseGml, xml, adapter, gmlOptions, mapServerRoot);
}
