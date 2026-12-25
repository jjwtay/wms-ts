import { XmlDataError } from "@xmlez/adapter";

import type { LayerDescription, ParseOptions } from "../types.js";

/**
 * The service that `text` names, in upper or lower case: 1.1.1 has `WFS`, and SLD 1.1.0
 * `wfs`. QGIS Server leaves it empty for a layer that is in neither.
 */
export function dataService(
  text: string,
  path: string,
  name: string,
  { errors, onReport }: ParseOptions,
): LayerDescription["service"] {
  const service = text.trim().toLowerCase();
  if (service === "wfs" || service === "wcs" || service === "") {
    return service === "" ? undefined : service;
  }
  const error = new XmlDataError(path, `expected "wfs" or "wcs", got "${text}"`);
  if (errors === "throw") {
    throw error;
  }
  onReport?.({ reason: "invalid", path, name, message: error.reason, error });
  return undefined;
}
