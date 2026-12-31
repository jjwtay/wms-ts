import type { Format, MapElement, WMTMSCapabilities } from "@wms-ts/wms100";

import type { Operation, OperationName } from "../types.js";

type RequestName = "Map" | "Capabilities" | "FeatureInfo" | "GetStyles";

/** The names of the operations in WMS 1.0.0. `GetStyles` is of ArcGIS Server, and it has none of SLD. */
const NAMES: ReadonlyMap<OperationName, RequestName> = new Map([
  ["GetCapabilities", "Capabilities"],
  ["GetMap", "Map"],
  ["GetFeatureInfo", "FeatureInfo"],
  ["GetStyles", "GetStyles"],
]);

/** The media types of images. ArcGIS lists `<PNG/>`, and only takes `FORMAT=image/png`. */
const IMAGES: ReadonlyMap<Format["items"][number]["kind"], string> = new Map([
  ["GIF", "image/gif"],
  ["JPEG", "image/jpeg"],
  ["PNG", "image/png"],
  ["PNG8", "image/png8"],
  ["PNG24", "image/png24"],
  ["PNG32", "image/png32"],
  ["BMP", "image/bmp"],
  ["TIFF", "image/tiff"],
  ["SVG", "image/svg+xml"],
  ["WBMP", "image/vnd.wap.wbmp"],
]);

/** An operation of WMS 1.0.0, with the first URL for `GET`. */
export function oldestOperation(
  { Capability }: WMTMSCapabilities,
  name: OperationName,
): Operation | undefined {
  const kind = NAMES.get(name);
  // The four kinds have the same content.
  const found = Capability.Request.items.find((item) => item.kind === kind) as
    | Omit<MapElement, "kind">
    | undefined;
  const get = found?.DCPType.flatMap(({ HTTP }) => HTTP.items).find((item) => item.kind === "Get");
  if (found === undefined || get === undefined) {
    return undefined;
  }
  // The demo of BKG has <MIME/> twice.
  const formats = new Set(found.Format.items.map((item) => IMAGES.get(item.kind) ?? item.kind));
  return { url: get.onlineResource, formats: [...formats] };
}
