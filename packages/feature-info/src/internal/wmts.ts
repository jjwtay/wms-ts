import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlDocument,
  type XmlElement,
} from "@xmlez/adapter";

const NAMESPACE = "http://www.opengis.net/wmts/1.0";

/** Whether `root` is the `<FeatureInfoResponse>` of WMTS. ArcGIS Server has one of its own. */
function isWmts(root: XmlElement): boolean {
  const [, prefix, name] = /^(?:(.*):)?(.*)$/.exec(getTagName(root)) ?? [];
  const declaration = prefix === undefined ? "xmlns" : `xmlns:${prefix}`;
  return name === "FeatureInfoResponse" && getAttributes(root)[declaration] === NAMESPACE;
}

/**
 * The document that is in the `<FeatureInfoResponse>` of WMTS, with the namespaces that are
 * declared around it. Any other document, and one with nothing in it, is given back.
 */
export function withoutWmts(document: XmlDocument): XmlDocument {
  const [root] = document;
  const content = isWmts(root)
    ? getChildren(root).find((child): child is XmlElement => !isXmlText(child))
    : undefined;
  if (content === undefined) {
    return document;
  }
  const namespaces = Object.entries(getAttributes(root)).filter(([name]) =>
    /^xmlns(?::|$)/.test(name),
  );
  const attributes = { ...Object.fromEntries(namespaces), ...getAttributes(content) };
  return [createElement(getTagName(content), attributes, getChildren(content))];
}
