import type { PluginImage, RenderRequest } from "../../plugin-types.js";
import { asWorkerError, toData, WmsWorkerError } from "../error.js";
import type { MapAnswer, MapRequest } from "../protocol.js";
import type { Registry } from "./registry.js";
import { stack } from "./stack.js";

/** Rejects with the reason of `signal`, for a plugin that does not look at it. */
function aborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

/** Finds each layer first, so that a request that is wrong draws nothing. */
function findLayers(registry: Registry, request: MapRequest) {
  const { layers, styles, crs, bbox, width, height, pixelRatio = 1 } = request;
  const { time, elevation, dimensions } = request;
  return layers.map((layer, index) => {
    const style = styles?.[index] ?? "";
    const { plugin } = registry.find(layer, style, crs);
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
    return { plugin, part };
  });
}

/** Draws a map. `abort` ends it from outside, and is used here when it is over early. */
export async function getMap(
  registry: Registry,
  request: MapRequest,
  abort: AbortController,
): Promise<MapAnswer> {
  const { onLayerError, deadline } = request;
  const { signal } = abort;
  const found = findLayers(registry, request);
  const stopped = aborted(signal);
  // With no layers left to wait for, nobody else handles this.
  stopped.catch(() => {});

  const draw = async ({ plugin, part }: (typeof found)[number]): Promise<PluginImage> => {
    const { layer, width, height } = part;
    try {
      const image = await Promise.race([plugin.render(part, signal), stopped]);
      if (image.width !== width || image.height !== height) {
        const size = `${image.width}×${image.height}, and not ${width}×${height}`;
        throw new Error(`its image is ${size}`);
      }
      return image;
    } catch (error) {
      if (signal.aborted && signal.reason instanceof WmsWorkerError) {
        throw new WmsWorkerError(signal.reason.code, signal.reason.message, layer);
      }
      throw asWorkerError(error, "PluginFailed", `The layer "${layer}" could not be drawn`, layer);
    }
  };

  const timer =
    deadline === undefined
      ? undefined
      : setTimeout(
          () => abort.abort(new WmsWorkerError("Timeout", "The layer was not done in time")),
          Math.max(0, deadline - performance.timeOrigin - performance.now()),
        );
  try {
    const drawing = found.map(draw);
    if (onLayerError === "fail") {
      return { image: await stack(await Promise.all(drawing), request), failed: [] };
    }
    const results = await Promise.allSettled(drawing);
    const images = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );
    const failed = results.flatMap((result, index) =>
      result.status === "rejected"
        ? [toData(asWorkerError(result.reason, "PluginFailed", "Not drawn", request.layers[index]))]
        : [],
    );
    return { image: await stack(images, request), failed };
  } catch (error) {
    // The other layers are drawn for nothing now.
    abort.abort(error);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
