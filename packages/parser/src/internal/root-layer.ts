import type { AnyCapabilities, AnyLayer } from "../types.js";
import { layerOfOld } from "./old-layer.js";
import { layerOfOldest } from "./oldest-layer.js";
import { resolveAnyLayer } from "./resolve-layer.js";

/** The root layer in the form of 1.3.0. Only its dimensions have what they inherit. */
function layerOf(any: AnyCapabilities): AnyLayer | undefined {
  if (any.version === "1.3.0") {
    return any.capabilities.Capability.Layer;
  }
  const layer =
    any.version === "1.0.0"
      ? any.capabilities.Capability.Layer && layerOfOldest(any.capabilities.Capability.Layer)
      : any.capabilities.Capability.Layer;
  return layer && layerOfOld(layer);
}

/**
 * Gives the layers of a server in the same form for every version, with what each layer
 * inherits. It is the form of WMS 1.3.0, so what takes a layer of 1.3.0 takes these too.
 *
 * For 1.3.0 it is what {@link resolveLayer} gives. For the older versions:
 *
 * - `SRS` is in `CRS`, with one code in each item.
 * - `LatLonBoundingBox` is in `EX_GeographicBoundingBox`.
 * - The values of an `Extent` are in the `Dimension` of the same name. A dimension without
 *   an `Extent` has no values, and is left out.
 * - `ScaleHint` has numbers. They are not made into scale denominators, since servers do
 *   not agree on what they are; see {@link ScaleHint}.
 * - What a layer inherits is by the rules of 1.1.1 (7.1.4.7). Those of 1.0.0 are the same.
 * - The `Keywords` of 1.0.0 are in `KeywordList`, a word in each item. Its links do not say
 *   their format, so the `Format` of a `DataURL` or `StyleURL` is empty.
 *
 * A `BoundingBox` is as the server writes it: in the older versions with x before y for every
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
  const root = layerOf(capabilities);
  return root && resolveAnyLayer(root);
}
