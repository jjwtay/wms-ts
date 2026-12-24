import {
  createElement,
  createText,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlDocument,
  type XmlElement,
} from "@xmlez/adapter";

import { asCollection } from "./as-collection.js";

const GML = "http://www.opengis.net/gml";

function localName(element: XmlElement): string {
  return getTagName(element).replace(/^.*:/, "");
}

function elementsOf(element: XmlElement): readonly XmlElement[] {
  return getChildren(element).filter((child): child is XmlElement => !isXmlText(child));
}

function textOf(element: XmlElement | undefined): string {
  return (element === undefined ? [] : getChildren(element))
    .map((child) => (isXmlText(child) ? child["#text"] : ""))
    .join("");
}

/** `<FIELDS NAME="a"/>` as `<FIELDS><NAME>a</NAME></FIELDS>`. */
function withProperties(fields: XmlElement): XmlElement {
  const properties = Object.entries(getAttributes(fields))
    .filter(([name]) => !/^xmlns(?::|$)/.test(name))
    .map(([name, value]) => createElement(name, {}, [createText(value)]));
  return createElement(getTagName(fields), {}, properties);
}

/**
 * `<Field>` with a `<FieldName>` and a `<FieldValue>` as an element with that name. What
 * else is in it, such as a `<FieldGeometry>`, is kept after the value.
 */
function asProperty(field: XmlElement): XmlElement {
  const parts = elementsOf(field);
  const name = textOf(parts.find((part) => localName(part) === "FieldName")).trim();
  if (localName(field) !== "Field" || name === "") {
    return field;
  }
  const value = textOf(parts.find((part) => localName(part) === "FieldValue"));
  const others = parts.filter((part) => !["FieldName", "FieldValue"].includes(localName(part)));
  return createElement(name, {}, [createText(value), ...others]);
}

function asFeature(info: XmlElement): XmlElement {
  return createElement(getTagName(info), getAttributes(info), elementsOf(info).map(asProperty));
}

/** Whether `root` is the element in which ArcGIS Server gives feature info. */
export function isArcGis(root: XmlElement): boolean {
  return localName(root) === "FeatureInfoResponse";
}

/**
 * The document that ArcGIS Server would write if it gave GML. It has two forms: a
 * `<FIELDS>` for each feature, with its properties as attributes, or a
 * `<FeatureInfoCollection>` for each layer, with a `<FeatureInfo>` for each feature.
 */
export function fromArcGis([root]: XmlDocument): XmlDocument {
  const collection = asCollection(root, (child) =>
    localName(child) === "FeatureInfoCollection"
      ? asCollection(child, asFeature)
      : withProperties(child),
  );
  const attributes = { ...getAttributes(root), "xmlns:gml": GML };
  return [createElement(getTagName(root), attributes, getChildren(collection))];
}
