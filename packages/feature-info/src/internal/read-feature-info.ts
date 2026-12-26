import type { GmlDocument, ParseGmlVersionOptions } from "@gml-ts/parser";
import { getTagName, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

import { fromArcGis, isArcGis } from "./arcgis.js";
import { withFeatureMembers } from "./mapserver.js";
import { UnsupportedFeatureInfoError } from "./unsupported-feature-info.js";
import { withoutWmts } from "./wmts.js";

/** The `parseGml` of `@gml-ts/parser`, or of its entry point for one version. */
type ParseGml<O, D> = (xml: string, adapter: XmlAdapter, options: O) => D;

/** `document` as a collection of GML, when it is of a server with a format of its own. */
function asGml(document: XmlDocument, mapServerRoot: string): XmlDocument {
  if (getTagName(document[0]) === mapServerRoot) {
    return withFeatureMembers(document);
  }
  return isArcGis(document[0]) ? fromArcGis(document) : document;
}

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
  const document = withoutWmts(adapter.parse(xml));
  const collection = asGml(document, mapServerRoot);
  // parseGml parses the XML itself; with this adapter it gets what is parsed already.
  const parsed: XmlAdapter = {
    parse: () => collection,
    serialize: (serialized) => adapter.serialize(serialized),
  };
  const result = parseGml(xml, parsed, { ...options, serviceExceptions: "throw" });
  if (result.content.kind !== "FeatureCollection") {
    throw new UnsupportedFeatureInfoError(getTagName(document[0]));
  }
  return result;
}
