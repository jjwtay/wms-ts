import type * as Old from "@wms-ts/wms111";
import type { Dimension } from "@wms-ts/wms130";

/** The dimensions and extents that count for a layer, by their name in lower case. */
export interface OldDimensions {
  readonly declared: ReadonlyMap<string, Old.Dimension>;
  readonly extents: ReadonlyMap<string, Old.Extent>;
}

export const NO_DIMENSIONS: OldDimensions = { declared: new Map(), extents: new Map() };

function added<T extends { readonly name: string }>(
  inherited: ReadonlyMap<string, T>,
  own: readonly T[] = [],
): ReadonlyMap<string, T> {
  return new Map([...inherited, ...own.map((item) => [item.name.toLowerCase(), item] as const)]);
}

/** Those of `layer`, with the ones that it inherits. */
export function dimensionsIn(inherited: OldDimensions, layer: Old.Layer): OldDimensions {
  return {
    declared: added(inherited.declared, layer.Dimension),
    extents: added(inherited.extents, layer.Extent),
  };
}

/**
 * The dimensions as WMS 1.3.0 has them, which puts the values in the dimension. One
 * without an `Extent` has no values, and is left out. One that is not declared has no
 * units, which 1.3.0 writes as an empty text.
 */
export function mergedDimensions({ declared, extents }: OldDimensions): readonly Dimension[] {
  return [...extents].map(([key, extent]) => {
    const { name, units = "", unitSymbol } = declared.get(key) ?? { name: extent.name };
    return {
      ...extent,
      kind: "Dimension",
      name,
      units,
      ...(unitSymbol !== undefined && { unitSymbol }),
    };
  });
}
