import { getAttributes, getTagName, type XmlDocument } from "@xmlez/adapter";

import { SUPPORTED_VERSION, UnsupportedVersionError } from "./unsupported-version.js";

/** The root elements that only versions before 1.3.0 have. */
const OLD_ROOTS: readonly string[] = ["WMT_MS_Capabilities", "WMTException"];

/**
 * Throws an `UnsupportedVersionError` when the root element of `document` is one
 * of an older version, or is `<rootName>` with another version than 1.3.0. Any
 * other root element is left to the generated parser, which says what it expects.
 */
export function checkVersion(document: XmlDocument, rootName: string): void {
  const [root] = document;
  const name = getTagName(root).replace(/^.*:/, "");
  const version = getAttributes(root)["version"];
  const isOther = name === rootName && version !== undefined && version !== SUPPORTED_VERSION;
  if (OLD_ROOTS.includes(name) || isOther) {
    throw new UnsupportedVersionError(version);
  }
}
