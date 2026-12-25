import type { AnyCapabilities, AnyLayer } from "../types.js";
import { layerOfOld } from "./old-layer.js";
import { resolveAnyLayer } from "./resolve-layer.js";

/**
 * Gives the layers of a server in the same form for every version, with what each layer
 * inherits. It is the form of WMS 1.3.0, so what takes a layer of 1.3.0 takes these too.
 *
 * For 1.3.0 it is what {@link resolveLayer} gives. For 1.1.1 and 1.1.0:
 *
 * - `SRS` is in `CRS`, with one code in each item.
 * - `LatLonBoundingBox` is in `EX_GeographicBoundingBox`.
 * - The values of an `Extent` are in the `Dimension` of the same name. A dimension without
 *   an `Extent` has no values, and is left out.
 * - `ScaleHint` has numbers. They are not made into scale denominators, since servers do
 *   not agree on what they are; see {@link ScaleHint}.
 * - What a layer inherits is by the rules of 1.1.1 (7.1.4.7).
 *
 * A `BoundingBox` is as the server writes it: in 1.1.1 and 1.1.0 with x before y for every
 * CRS, and in 1.3.0 in the axis order of the CRS. To place a layer on a map, use its
 * `EX_GeographicBoundingBox`, which has no order.
 *
 * @param capabilities - The version and the capabilities, as {@link parseAnyCapabilities}
 * gives them.
 * @returns The root layer, or `undefined` when the server has none.
 *
 * @example
 * ```ts
 * import { parseAnyCapabilities, rootLayerOf } from "@wms-ts/parser";
 *
 * const root = rootLayerOf(parseAnyCapabilities(xml, adapter));
 * for (const { Title, CRS, EX_GeographicBoundingBox } of root?.Layer ?? []) {
 *   console.log(Title, CRS, EX_GeographicBoundingBox?.westBoundLongitude);
 * }
 * ```
 */
export function rootLayerOf(capabilities: AnyCapabilities): AnyLayer | undefined {
  const root =
    capabilities.version === "1.3.0"
      ? capabilities.capabilities.Capability.Layer
      : capabilities.capabilities.Capability.Layer &&
        layerOfOld(capabilities.capabilities.Capability.Layer);
  return root && resolveAnyLayer(root);
}
