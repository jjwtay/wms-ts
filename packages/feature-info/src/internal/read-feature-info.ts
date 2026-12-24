import type { GmlDocument, ParseGmlVersionOptions } from "@gml-ts/parser";
import { getTagName, type XmlAdapter } from "@xmlez/adapter";

import { withFeatureMembers } from "./mapserver.js";
import { UnsupportedFeatureInfoError } from "./unsupported-feature-info.js";

/** The `parseGml` of `@gml-ts/parser`, or of its entry point for one version. */
type ParseGml<O, D> = (xml: string, adapter: XmlAdapter, options: O) => D;

/**
 * Reads feature info with a `parseGml` that it is given, so that the entry points for
 * one version of GML do not have the code for the others.
 */
export function readFeatureInfo<O extends ParseGmlVersionOptions, D extends GmlDocument>(
  parseGml: ParseGml<O, D>,
  xml: string,
  adapter: XmlAdapter,
  options: O,
  mapServerRoot = "msGMLOutput",
): D {
  const document = adapter.parse(xml);
  const root = getTagName(document[0]);
  const collection = root === mapServerRoot ? withFeatureMembers(document) : document;
  // parseGml parses the XML itself; with this adapter it gets what is parsed already.
  const parsed: XmlAdapter = {
    parse: () => collection,
    serialize: (serialized) => adapter.serialize(serialized),
  };
  const result = parseGml(xml, parsed, { ...options, serviceExceptions: "throw" });
  if (result.content.kind !== "FeatureCollection") {
    throw new UnsupportedFeatureInfoError(root);
  }
  return result;
}
