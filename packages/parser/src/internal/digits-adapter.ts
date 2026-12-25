import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlAdapter,
  type XmlNode,
} from "@xmlez/adapter";

/** The attributes of WMS 1.1.1, and of the versions before it, that are `0` or `1`, by their element. */
const DIGITS: ReadonlyMap<string, readonly string[]> = new Map([
  ["UserDefinedSymbolization", ["SupportSLD", "UserLayer", "UserStyle", "RemoteWFS"]],
  ["Layer", ["queryable", "opaque", "noSubsets"]],
  ["Extent", ["nearestValue", "multipleValues", "current"]],
]);

function withDigits(node: XmlNode): XmlNode {
  // The names of what a server adds are its own.
  if (isXmlText(node) || getTagName(node) === "VendorSpecificCapabilities") {
    return node;
  }
  const names = DIGITS.get(getTagName(node)) ?? [];
  const attributes = Object.entries(getAttributes(node)).map(([name, value]) => [
    name,
    names.includes(name) ? String(Number(value === "true")) : value,
  ]);
  return createElement(
    getTagName(node),
    Object.fromEntries(attributes),
    getChildren(node).map(withDigits),
  );
}

/**
 * An adapter that writes the booleans of the versions before 1.3.0 as `0` and `1`. The generated builder
 * writes `true` and `false`, which XML Schema allows and their DTDs do not.
 */
export function digitsAdapter(adapter: XmlAdapter): XmlAdapter {
  return {
    parse: (xml) => adapter.parse(xml),
    serialize: ([root]) =>
      adapter.serialize([
        createElement(getTagName(root), getAttributes(root), getChildren(root).map(withDigits)),
      ]),
  };
}
