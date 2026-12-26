/** Answers GetMap, from the cache or by drawing. */
import type { PluginImage, RenderRequest } from "../../plugin-types.js";
import type { OutdatedArea } from "../../types.js";
import { asWorkerError, toData, WmsWorkerError } from "../error.js";
import type { MapAnswer, MapRequest } from "../protocol.js";
import { Drawing, type LayerPart } from "./drawing.js";
import type { ImageStore } from "./image-store.js";
import { Limit } from "./limit.js";
import { mapKey } from "./map-key.js";
import { isOutdated, type Shown } from "./outdated.js";
import type { Registry } from "./registry.js";
import { stack } from "./stack.js";

/** Finds each layer first, so that a request that is wrong draws nothing. */
function findLayers(registry: Registry, request: MapRequest): readonly LayerPart[] {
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

/** The image without the layers that failed or are not done, and why they are missing. */
async function drawRest(drawing: Drawing, limit: Limit, request: MapRequest): Promise<MapAnswer> {
  const results = await Promise.allSettled(drawing.layers.map((layer) => limit.race(layer)));
  const images: PluginImage[] = [];
  const failed: WmsWorkerError[] = [];
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      images.push(result.value);
    } else {
      const layer = request.layers[index];
      const error = asWorkerError(result.reason, "PluginFailed", "Not drawn", layer);
      failed.push(new WmsWorkerError(error.code, error.message, layer));
    }
  }
  return { image: await stack(images, request), failed: failed.map(toData) };
}

interface Current {
  readonly drawing: Drawing;
  readonly shown: Shown;
}

export class MapServer {
  readonly #registry: Registry;
  readonly #store: ImageStore;
  /** The drawings that a request can still join, by their key. */
  readonly #current = new Map<string, Current>();

  constructor(registry: Registry, store: ImageStore) {
    this.#registry = registry;
    this.#store = store;
  }

  async getMap(request: MapRequest, client: AbortSignal): Promise<MapAnswer> {
    const parts = findLayers(this.#registry, request);
    const key = request.cache === false ? undefined : mapKey(request);
    const running = key === undefined ? undefined : this.#current.get(key)?.drawing;
    const kept = key === undefined || running !== undefined ? undefined : this.#store.find(key);
    if (kept !== undefined) {
      const image = await this.#store.copy(kept);
      // Without a copy, the cache has failed and is not asked again. The layers can have
      // changed in the meantime, so start over.
      return image === undefined ? this.getMap(request, client) : { image, failed: [] };
    }
    const drawing = running ?? this.#start(key, parts, request);
    drawing.join();
    if (key !== undefined) {
      // A layer that failed is tried again by the next request, while others are still drawn.
      drawing.finished().catch(() => this.#forget(key, drawing));
    }
    const limit = new Limit(client, request.deadline);
    try {
      await limit.race(drawing.finished());
      return { image: await drawing.take(), failed: [] };
    } catch (error) {
      if (client.aborted || request.onLayerError === "fail") {
        throw error;
      }
      return await drawRest(drawing, limit, request);
    } finally {
      limit.end();
      drawing.leave();
      if (key !== undefined && drawing.isAbandoned) {
        this.#forget(key, drawing);
      }
    }
  }

  /** Drops the images that are not right any more, and keeps those out that are being drawn. */
  invalidate(area: OutdatedArea): void {
    const names = this.#registry.within(area.layer);
    for (const [key, { shown }] of this.#current) {
      if (isOutdated(shown, area, names)) {
        this.#current.delete(key);
      }
    }
    this.#store.deleteWhere((image) => isOutdated(image, area, names));
  }

  #start(key: string | undefined, parts: readonly LayerPart[], request: MapRequest): Drawing {
    if (key === undefined) {
      return new Drawing(parts, (images) => stack(images, request));
    }
    const { crs, bbox } = request;
    const shown: Shown = {
      layers: parts.flatMap(({ part: { layer, style } }) => [
        { layer, ...(style !== undefined && { style }) },
        // Which style those inside of it have is up to the plugin.
        ...[...this.#registry.within(layer)]
          .filter((name) => name !== layer)
          .map((name) => ({ layer: name })),
      ]),
      crs,
      bbox,
    };
    const drawing: Drawing = new Drawing(parts, async (images) => {
      const image = await stack(images, request);
      await this.#keep(key, drawing, image, shown);
      return image;
    });
    this.#current.set(key, { drawing, shown });
    return drawing;
  }

  /** Puts a copy in the cache, unless the drawing was invalidated in the meantime. */
  async #keep(
    key: string,
    drawing: Drawing,
    image: ImageBitmap | Blob,
    shown: Shown,
  ): Promise<void> {
    if (this.#store.isOpen && this.#isCurrent(key, drawing)) {
      const isBitmap = image instanceof ImageBitmap;
      const copy = isBitmap ? await createImageBitmap(image) : image;
      if (this.#isCurrent(key, drawing)) {
        const bytes = isBitmap ? image.width * image.height * 4 : image.size;
        this.#store.write(key, { image: copy, bytes, ...shown });
      } else if (copy instanceof ImageBitmap) {
        copy.close();
      }
    }
    this.#forget(key, drawing);
  }

  #isCurrent(key: string, drawing: Drawing): boolean {
    return this.#current.get(key)?.drawing === drawing;
  }

  #forget(key: string, drawing: Drawing): void {
    if (this.#isCurrent(key, drawing)) {
      this.#current.delete(key);
    }
  }
}
