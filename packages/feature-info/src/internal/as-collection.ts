import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlNode,
} from "@xmlez/adapter";

const MEMBER = "gml:featureMember";

/** Whether `node` is of the application schema. The prefix `gml` is always that of GML here. */
function isOwn(node: XmlNode): node is XmlElement {
  return !isXmlText(node) && !getTagName(node).startsWith("gml:");
}

/**
 * `element` with each child that is not of GML in a `<gml:featureMember>`. It has an
 * empty one when there are none, which makes it a collection without features.
 */
export function asCollection(
  element: XmlElement,
  member: (child: XmlElement) => XmlElement,
): XmlElement {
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
