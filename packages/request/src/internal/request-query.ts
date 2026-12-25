import type { RequestOptions } from "../types.js";

/** The names of the operations in 1.0.0. It has none of SLD, and those keep their names. */
const OPERATIONS_1_0_0: ReadonlyMap<string, string> = new Map([
  ["GetCapabilities", "capabilities"],
  ["GetMap", "map"],
  ["GetFeatureInfo", "feature_info"],
]);

/** The parameters that say what is asked for, and in which version. */
export function requestQuery(
  request: string,
  { version = "1.3.0" }: RequestOptions,
): Readonly<Record<string, string>> {
  const oldest = version === "1.0.0" ? OPERATIONS_1_0_0.get(request) : undefined;
  return oldest === undefined
    ? { SERVICE: "WMS", VERSION: version, REQUEST: request }
    : { SERVICE: "WMS", WMTVER: version, REQUEST: oldest };
}
