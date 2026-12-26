import type { LayerPlugin, RenderRequest } from "../../plugin-types.js";
import type { MapRequest } from "../protocol.js";
import type { Registry } from "./registry.js";

/** One layer of a map, and who draws it. */
export interface LayerPart {
  readonly plugin: LayerPlugin;
  readonly queryable: boolean;
  readonly part: RenderRequest;
}

/** Finds each layer first, so that a request that is wrong does not reach a plugin. */
export function findLayers(
  registry: Registry,
  request: Omit<MapRequest, "onLayerError">,
): readonly LayerPart[] {
  const { layers, styles, crs, bbox, width, height, pixelRatio = 1 } = request;
  const { time, elevation, dimensions } = request;
  return layers.map((layer, index) => {
    const style = styles?.[index] ?? "";
    const { plugin, queryable } = registry.find(layer, style, crs);
    const part: RenderRequest = {
      layer,
      ...(style !== "" && { style }),
      crs,
      bbox,
      width,
      height,
      pixelRatio,
      ...(time !== undefined && { time }),
      ...(elevation !== undefined && { elevation }),
      ...(dimensions !== undefined && { dimensions }),
    };
    return { plugin, queryable, part };
  });
}
