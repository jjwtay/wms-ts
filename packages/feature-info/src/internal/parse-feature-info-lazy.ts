import { detectGmlVersion, type GmlDocument, type GmlVersion } from "@gml-ts/parser";
import type { XmlAdapter } from "@xmlez/adapter";

import type { ParseFeatureInfoOptions, ParseFeatureInfoVersionOptions } from "../types.js";
import { gmlOf } from "./read-feature-info.js";

type Parse = (
  xml: string,
  adapter: XmlAdapter,
  options: ParseFeatureInfoVersionOptions,
) => GmlDocument;

/**
 * Loads the `parseFeatureInfo` for one version. These are modules of this package, and not the
 * entry points of `@gml-ts/parser`: some bundlers keep all that a module exports when it is
 * loaded like this, and those export the reader of every element of GML.
 */
const PARSERS: Readonly<Record<GmlVersion, () => Promise<{ readonly parseFeatureInfo: Parse }>>> = {
  "2": () => import("./parse-feature-info-gml2.js"),
  "3.1": () => import("./parse-feature-info-gml31.js"),
  "3.2": () => import("./parse-feature-info-gml32.js"),
};

/**
 * Parses the answer to a GetFeatureInfo request as the `parseFeatureInfo` of
 * `@wms-ts/feature-info` does, with a promise of the same result. The code for a version of
 * GML is loaded with the first answer in it, so that a page starts without.
 *
 * It takes a bundler that splits code, as Vite does.
 *
 * @param xml - The answer.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - How it is read; see {@link ParseFeatureInfoOptions}.
 * @returns A promise of the document. It is rejected with what the `parseFeatureInfo` of
 * `@wms-ts/feature-info` throws, and when the code cannot be loaded.
 *
 * @example
 * ```ts
 * import { featuresOf } from "@gml-ts/parser";
 * import { parseFeatureInfo } from "@wms-ts/feature-info/lazy";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const document = await parseFeatureInfo(xml, domParserAdapter);
 * console.log([...featuresOf(document)].length);
 * ```
 */
export async function parseFeatureInfo(
  xml: string,
  adapter: XmlAdapter,
  options: ParseFeatureInfoOptions = {},
): Promise<GmlDocument> {
  const { version: asked, ...others } = options;
  const document = adapter.parse(xml);
  // What is parsed already is not parsed again.
  const parsed = (one: typeof document): XmlAdapter => ({
    parse: () => one,
    serialize: (serialized) => adapter.serialize(serialized),
  });
  const version = asked ?? detectGmlVersion(xml, parsed(gmlOf(document, options.mapServerRoot)));
  const parser = await PARSERS[version]();
  return parser.parseFeatureInfo(xml, parsed(document), others);
}
