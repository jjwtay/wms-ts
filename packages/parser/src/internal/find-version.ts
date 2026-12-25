import { getAttributes, getTagName, type XmlDocument } from "@xmlez/adapter";

import type { AnyCapabilities } from "../types.js";
import { SUPPORTED_VERSION, UnsupportedVersionError } from "./unsupported-version.js";

/**
 * The version of the capabilities in `document`. Throws an `UnsupportedVersionError` when
 * it is not one that can be read. For a root element that is not of capabilities it is
 * 1.3.0, and the generated parser says what it expects.
 */
export function findVersion([root]: XmlDocument): AnyCapabilities["version"] {
  const name = getTagName(root).replace(/^.*:/, "");
  const version = getAttributes(root)["version"];
  if (name === "WMT_MS_Capabilities" && (version === "1.1.0" || version === "1.1.1")) {
    return version;
  }
  const isOld = name === "WMT_MS_Capabilities" || name === "WMTException";
  const isOther =
    name === "WMS_Capabilities" && version !== undefined && version !== SUPPORTED_VERSION;
  if (isOld || isOther) {
    throw new UnsupportedVersionError(version, `1.1.0, 1.1.1 and ${SUPPORTED_VERSION}`);
  }
  return SUPPORTED_VERSION;
}
