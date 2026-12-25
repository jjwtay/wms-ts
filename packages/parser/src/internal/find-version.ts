import { getAttributes, getTagName, type XmlDocument } from "@xmlez/adapter";

import type { AnyCapabilities } from "../types.js";
import { SUPPORTED_VERSION, UnsupportedVersionError } from "./unsupported-version.js";

const OLD_VERSIONS = ["1.0.0", "1.1.0", "1.1.1"] as const;

/**
 * The version of the capabilities in `document`. Throws an `UnsupportedVersionError` when
 * it is not one that can be read. For a root element that is not of capabilities it is
 * 1.3.0, and the generated parser says what it expects.
 */
export function findVersion([root]: XmlDocument): AnyCapabilities["version"] {
  const name = getTagName(root).replace(/^.*:/, "");
  const version = getAttributes(root)["version"];
  const isOld = name === "WMT_MS_Capabilities";
  const old = isOld ? OLD_VERSIONS.find((one) => one === version) : undefined;
  if (old !== undefined) {
    return old;
  }
  const isOther =
    name === "WMS_Capabilities" && version !== undefined && version !== SUPPORTED_VERSION;
  if (isOld || isOther) {
    throw new UnsupportedVersionError(version, `1.0.0, 1.1.0, 1.1.1 and ${SUPPORTED_VERSION}`);
  }
  return SUPPORTED_VERSION;
}
