import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlDocument,
  type XmlElement,
  type XmlNode,
} from "@xmlez/adapter";

const MEMBER = "gml:featureMember";

/** Whether `node` is of the application schema. MapServer always writes the prefix `gml` for GML. */
function isOwn(node: XmlNode): node is XmlElement {
  return !isXmlText(node) && !getTagName(node).startsWith("gml:");
}

/**
 * `element` with each child that is not of GML in a `<gml:featureMember>`. It has an
 * empty one when there are none, which makes it a collection without features.
 */
function asCollection(element: XmlElement, member: (child: XmlElement) => XmlElement): XmlElement {
  const children = getChildren(element).map((child) =>
    isOwn(child) ? createElement(MEMBER, {}, [member(child)]) : child,
  );
  const hasMembers = children.some((child) => !isXmlText(child) && getTagName(child) === MEMBER);
  return createElement(
    getTagName(element),
    getAttributes(element),
    hasMembers ? children : [...children, createElement(MEMBER)],
  );
}

/**
 * The document that MapServer would write if it had the elements of GML for
 * collections. It writes the layers right in the root element, and the features
 * right in their layer. Both are told by their place: their names end in `_layer` and
 * `_feature`, unless the metadata of the server give others.
 */
export function withFeatureMembers([root]: XmlDocument): XmlDocument {
  return [asCollection(root, (layer) => asCollection(layer, (feature) => feature))];
}
