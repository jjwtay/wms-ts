import type { LayerDescription, ParseOptions } from "../types.js";
import { dataService } from "./data-service.js";
import { knownElements } from "./known-elements.js";
import { layerDescription } from "./layer-description.js";
import { attributesOf, type NamedElement } from "./named-element.js";

/** The root element of the answer in WMS 1.1.1. */
export const OLD_ROOT = "WMS_DescribeLayerResponse";

function described(layer: NamedElement, options: ParseOptions): LayerDescription {
  const known = { elements: ["Query"], attributes: ["name", "wfs", "owsType", "owsURL"] };
  const tell = options.onReport ?? (() => {});
  const queries = knownElements(layer, known, tell);
  for (const query of queries) {
    knownElements(query, { attributes: ["typeName"] }, tell);
  }
  const attributes = attributesOf(layer);
  const wfs = attributes.get("wfs");
  const type = attributes.get("owsType") ?? (wfs ? "wfs" : "");
  return layerDescription(
    attributes.get("name"),
    dataService(type, `${layer.path}/@owsType`, "owsType", options),
    attributes.get("owsURL") ?? wfs,
    queries.map((query) => attributesOf(query).get("typeName")),
  );
}

/**
 * Reads the `<WMS_DescribeLayerResponse>` of WMS 1.1.1, which GeoServer gives for every
 * version.
 */
export function oldDescriptions(
  root: NamedElement,
  options: ParseOptions,
): readonly LayerDescription[] {
  const known = { elements: ["LayerDescription"], attributes: ["version"] };
  return knownElements(root, known, options.onReport ?? (() => {})).map((layer) =>
    described(layer, options),
  );
}
