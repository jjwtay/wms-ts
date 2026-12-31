import type { GmlDocument, ParseGmlVersionOptions } from "@gml-ts/parser";
import { getTagName, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

import { fromArcGis, isArcGis } from "./arcgis.js";
import { withFeatureMembers } from "./mapserver.js";
import { UnsupportedFeatureInfoError } from "./unsupported-feature-info.js";
import { withoutWmts } from "./wmts.js";

/** The `parseGml` of `@gml-ts/parser`, or of its entry point for one version. */
type ParseGml<O, D> = (xml: string, adapter: XmlAdapter, options: O) => D;

/**
 * The GML of an answer: what is in the `<FeatureInfoResponse>` of WMTS, and as a collection of
 * GML when the server has a format of its own.
 */
export function gmlOf(answer: XmlDocument, mapServerRoot = "msGMLOutput"): XmlDocument {
  const document = withoutWmts(answer);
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
  mapServerRoot?: string,
): D {
  const answer = adapter.parse(xml);
  const collection = gmlOf(answer, mapServerRoot);
  // parseGml parses the XML itself; with this adapter it gets what is parsed already.
  const parsed: XmlAdapter = {
    parse: () => collection,
    serialize: (serialized) => adapter.serialize(serialized),
  };
  const result = parseGml(xml, parsed, { ...options, serviceExceptions: "throw" });
  if (result.content.kind !== "FeatureCollection") {
    throw new UnsupportedFeatureInfoError(getTagName(withoutWmts(answer)[0]));
  }
  return result;
}
