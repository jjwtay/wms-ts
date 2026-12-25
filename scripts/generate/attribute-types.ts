/**
 * Changes the types of attributes in a schema that was made from a DTD. A DTD
 * has no numbers or booleans, so all of its attributes are text.
 */
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlElement,
  type XmlNode,
} from "@xmlez/adapter";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

/** The new types, such as `xs:boolean`, by the name of an element and then of its attribute. */
export type AttributeTypes = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** `attribute` with `type`, without its values and the value that it is fixed to. */
function withType(attribute: XmlElement, type: string): XmlElement {
  const { name = "", type: _type, fixed: _fixed, ...others } = getAttributes(attribute);
  return createElement("xs:attribute", { name, type, ...others }, []);
}

/**
 * The schema `xsd` with the types of `types`. An attribute stays required or
 * optional. Throws when the schema does not have one of the attributes, so that
 * a type is not lost when the DTD or its converter changes.
 */
export function changeAttributeTypes(xsd: string, types: AttributeTypes): string {
  const missing = new Set(
    Object.entries(types).flatMap(([element, attributes]) =>
      Object.keys(attributes).map((attribute) => `${element}/@${attribute}`),
    ),
  );

  const change = (node: XmlNode, element: string): XmlNode => {
    if (isXmlText(node)) {
      return node;
    }
    const tag = getTagName(node);
    const { name = "" } = getAttributes(node);
    const type = tag === "xs:attribute" ? types[element]?.[name] : undefined;
    if (type !== undefined) {
      missing.delete(`${element}/@${name}`);
      return withType(node, type);
    }
    const inside = tag === "xs:element" && name !== "" ? name : element;
    const children = getChildren(node).map((child) => change(child, inside));
    return createElement(tag, getAttributes(node), children);
  };

  const [root] = fastXmlParserAdapter.parse(xsd);
  const children = getChildren(root).map((child) => change(child, ""));
  if (missing.size > 0) {
    throw new Error(`The schema does not have ${[...missing].join(", ")}`);
  }
  return fastXmlParserAdapter.serialize([
    createElement(getTagName(root), getAttributes(root), children),
  ]);
}
