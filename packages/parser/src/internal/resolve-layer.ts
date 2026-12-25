import type { Layer } from "@wms-ts/wms130";

import type { AnyLayer } from "../types.js";
import { picked } from "./picked.js";

/** What a layer inherits as it is, unless it has its own. */
const REPLACED = [
  "queryable",
  "cascaded",
  "opaque",
  "noSubsets",
  "fixedWidth",
  "fixedHeight",
  "EX_GeographicBoundingBox",
  "Attribution",
  "MinScaleDenominator",
  "MaxScaleDenominator",
  "ScaleHint",
] as const satisfies readonly (keyof AnyLayer)[];

/** The items of both lists, with those of `own` in the place of inherited ones with the same key. */
function merged<T>(
  inherited: readonly T[] | undefined,
  own: readonly T[] | undefined,
  keyOf: (item: T) => string,
): readonly T[] | undefined {
  if (inherited === undefined || own === undefined) {
    return own ?? inherited;
  }
  return [...new Map([...inherited, ...own].map((item) => [keyOf(item), item])).values()];
}

/** The lists of `layer`, with what they inherit from `parent`. */
function mergedLists(parent: Layer, layer: Layer): Partial<Layer> {
  const CRS = merged(parent.CRS, layer.CRS, (crs) => crs);
  const Style = merged(parent.Style, layer.Style, ({ Name }) => Name);
  const BoundingBox = merged(parent.BoundingBox, layer.BoundingBox, (box) => box.CRS);
  const Dimension = merged(parent.Dimension, layer.Dimension, ({ name }) => name.toLowerCase());
  const AuthorityURL = merged(parent.AuthorityURL, layer.AuthorityURL, ({ name }) => name);
  return {
    ...(CRS && { CRS }),
    ...(Style && { Style }),
    ...(BoundingBox && { BoundingBox }),
    ...(Dimension && { Dimension }),
    ...(AuthorityURL && { AuthorityURL }),
  };
}

/** `layer`, with what it inherits from `parent`, which is resolved. */
function inheriting(parent: AnyLayer, layer: AnyLayer): AnyLayer {
  return resolveAnyLayer({
    ...picked<AnyLayer>(parent, REPLACED),
    ...layer,
    ...mergedLists(parent, layer),
  });
}

/** What {@link resolveLayer} does, for a layer that can have the `ScaleHint` of 1.1.1. */
export function resolveAnyLayer(layer: AnyLayer): AnyLayer {
  return layer.Layer === undefined
    ? layer
    : { ...layer, Layer: layer.Layer.map((child) => inheriting(layer, child)) };
}

/**
 * Fills in what the layers in a layer inherit from the layers around them, by
 * the rules of WMS 1.3.0 (7.2.4.8). Give it the root layer of the capabilities:
 * the result is the same tree, in which each layer can be used on its own.
 *
 * - `CRS`, `Style` and `AuthorityURL` are added to those that are inherited.
 * - A `BoundingBox` replaces the inherited one of the same CRS, and a
 *   `Dimension` the one of the same name, whatever its case. The others are kept.
 * - `EX_GeographicBoundingBox`, `Attribution`, the scale denominators and the
 *   attributes, such as `queryable`, are inherited unless the layer has its own.
 * - The rest, such as `Name`, `Abstract` and `MetadataURL`, is not inherited.
 *
 * WMS does not allow a layer to redefine a style that it inherits. Where one
 * does, its own is used, and likewise for an authority. Defaults, such as
 * `false` for `queryable`, are not filled in.
 *
 * @param layer - The layer to start from. What it inherits itself is not known
 * here, so this is the root layer, or one that is already resolved.
 * @returns A new layer. The one that is given does not change.
 *
 * @example
 * ```ts
 * import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
 *
 * const { Layer: root } = parseCapabilities(xml, adapter).Capability;
 * const layers = root === undefined ? [] : (resolveLayer(root).Layer ?? []);
 * for (const { Title, CRS } of layers) {
 *   console.log(Title, CRS);
 * }
 * ```
 */
export function resolveLayer(layer: Layer): Layer {
  return resolveAnyLayer(layer);
}
