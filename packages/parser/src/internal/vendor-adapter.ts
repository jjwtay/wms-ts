import type { Request, WMSCapabilities } from "@wms-ts/wms130";
import {
  createElement,
  getAttributes,
  getChildren,
  getTagName,
  type XmlAdapter,
} from "@xmlez/adapter";

type Kind = NonNullable<Request["_ExtendedOperation"]>[number]["kind"];

/** The part of a kind before its colon, which only the operations of servers have. */
type VendorPrefix<K extends string = Kind> = K extends `${infer Prefix}:${string}` ? Prefix : never;

/** The declaration of each namespace of a server. */
const DECLARATIONS: Readonly<Record<VendorPrefix, string>> = {
  ms: "xmlns:ms",
  esri_wms: "xmlns:esri_wms",
  qgs: "xmlns:qgs",
};

/**
 * An adapter that leaves out the namespaces of servers that have no operation in `capabilities`.
 * The generated builder declares all that it knows, in every document.
 */
export function vendorAdapter(adapter: XmlAdapter, { Capability }: WMSCapabilities): XmlAdapter {
  const operations = Capability.Request._ExtendedOperation ?? [];
  const unused = new Set(
    Object.entries(DECLARATIONS)
      .filter(([prefix]) => !operations.some(({ kind }) => kind.startsWith(`${prefix}:`)))
      .map(([, declaration]) => declaration),
  );
  return {
    parse: (xml) => adapter.parse(xml),
    serialize: ([root]) => {
      const attributes = Object.entries(getAttributes(root)).filter(([name]) => !unused.has(name));
      return adapter.serialize([
        createElement(getTagName(root), Object.fromEntries(attributes), getChildren(root)),
      ]);
    },
  };
}
