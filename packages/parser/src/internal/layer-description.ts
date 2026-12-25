import type { LayerDescription } from "../types.js";

/** A description without the members that the server leaves empty. */
export function layerDescription(
  name: string | undefined,
  service: LayerDescription["service"],
  url: string | undefined,
  typeNames: readonly (string | undefined)[],
): LayerDescription {
  return {
    ...(name ? { name } : {}),
    ...(service ? { service } : {}),
    ...(url ? { url } : {}),
    typeNames: typeNames.filter((typeName): typeName is string => Boolean(typeName)),
  };
}
