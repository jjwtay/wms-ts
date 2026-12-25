import { getAttributes, getTagName, type XmlDocument } from "@xmlez/adapter";

import { SUPPORTED_VERSION, UnsupportedVersionError } from "./unsupported-version.js";

/**
 * Throws an `UnsupportedVersionError` when the root element of `document` is that
 * of the capabilities of older versions, or is capabilities of another version than 1.3.0.
 * Any other root element is left to the generated parser, which says what it
 * expects. Exceptions of another version are not refused: 1.3.0 servers send them.
 */
export function checkVersion(document: XmlDocument): void {
  const [root] = document;
  const name = getTagName(root).replace(/^.*:/, "");
  const version = getAttributes(root)["version"];
  const isOther =
    name === "WMS_Capabilities" && version !== undefined && version !== SUPPORTED_VERSION;
  if (name === "WMT_MS_Capabilities" || isOther) {
    throw new UnsupportedVersionError(version);
  }
}
