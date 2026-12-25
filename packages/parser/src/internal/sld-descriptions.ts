import type { LayerDescription, ParseOptions } from "../types.js";
import { dataService } from "./data-service.js";
import { knownElements } from "./known-elements.js";
import { layerDescription } from "./layer-description.js";
import { attributesOf, type NamedElement, trimmedText } from "./named-element.js";

const SLD = "{http://www.opengis.net/sld}";
const SE = "{http://www.opengis.net/se}";
const XLINK = "{http://www.w3.org/1999/xlink}";

/** The attributes of a link: only `href` says something. */
const LINK = [`${XLINK}type`, `${XLINK}href`];

/** The root element of the answer in SLD 1.1.0. */
export const SLD_ROOT = `${SLD}DescribeLayerResponse`;

/** The schema has `CoverageName`. MapServer and QGIS Server write `CoverageTypeName`. */
const TYPE_NAMES = [`${SE}FeatureTypeName`, `${SE}CoverageName`, `${SE}CoverageTypeName`];

function described(layer: NamedElement, options: ParseOptions): LayerDescription {
  const tell = options.onReport ?? (() => {});
  const known = { single: [`${SLD}owsType`, `${SE}OnlineResource`], elements: [`${SLD}TypeName`] };
  const parts = knownElements(layer, known, tell);
  const type = parts.find(({ name }) => name === `${SLD}owsType`);
  const resource = parts.find(({ name }) => name === `${SE}OnlineResource`);
  if (resource !== undefined) {
    knownElements(resource, { attributes: LINK }, tell);
  }
  const service = type && dataService(trimmedText(type), type.path, type.name, options);
  const typeNames = parts
    .filter(({ name }) => name === `${SLD}TypeName`)
    .flatMap((part) => knownElements(part, { elements: TYPE_NAMES }, tell).map(trimmedText));
  const url = resource && attributesOf(resource).get(`${XLINK}href`);
  return layerDescription(undefined, service, url, typeNames);
}

/** Reads the `<DescribeLayerResponse>` of SLD 1.1.0, which MapServer and QGIS Server give. */
export function sldDescriptions(
  root: NamedElement,
  options: ParseOptions,
): readonly LayerDescription[] {
  const elements = [`${SLD}Version`, `${SLD}LayerDescription`];
  return knownElements(root, { elements }, options.onReport ?? (() => {}))
    .filter(({ name }) => name === `${SLD}LayerDescription`)
    .map((layer) => described(layer, options));
}
