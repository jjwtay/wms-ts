/** The drawing of one map, which any number of requests can wait for. */
import type { LayerPlugin, PluginImage, RenderRequest } from "../../plugin-types.js";
import { asWorkerError } from "../error.js";

export interface LayerPart {
  readonly plugin: LayerPlugin;
  readonly part: RenderRequest;
}

async function draw({ plugin, part }: LayerPart, signal: AbortSignal): Promise<PluginImage> {
  const { layer, width, height } = part;
  try {
    const image = await plugin.render(part, signal);
    if (image.width !== width || image.height !== height) {
      const size = `${image.width}×${image.height}, and not ${width}×${height}`;
      throw new Error(`its image is ${size}`);
    }
    return image;
  } catch (error) {
    throw asWorkerError(error, "PluginFailed", `The layer "${layer}" could not be drawn`, layer);
  }
}

export class Drawing {
  readonly #parts: readonly LayerPart[];
  readonly #finish: (images: readonly PluginImage[]) => Promise<ImageBitmap | Blob>;
  readonly #abort = new AbortController();
  #waiting = 0;
  #isFinished = false;
  #layers: readonly Promise<PluginImage>[] = [];
  #complete: Promise<ImageBitmap | Blob> | undefined;
  /** The finished image, until it is given away. */
  #image: ImageBitmap | Blob | undefined;

  /** @param finish - Makes the image of the map from those of its layers. */
  constructor(
    parts: readonly LayerPart[],
    finish: (images: readonly PluginImage[]) => Promise<ImageBitmap | Blob>,
  ) {
    this.#parts = parts;
    this.#finish = finish;
  }

  /** Waits for the drawing, and starts it for the first that does. Call `leave` after it. */
  join(): void {
    this.#waiting += 1;
    if (this.#complete === undefined) {
      this.#layers = this.#parts.map((part) => draw(part, this.#abort.signal));
      this.#complete = this.#run();
      // Those that wait can be gone before these are rejected.
      for (const promise of [...this.#layers, this.#complete]) {
        promise.catch(() => {});
      }
    }
  }

  /** The image of each layer. */
  get layers(): readonly Promise<PluginImage>[] {
    return this.#layers;
  }

  /** Resolves when the image is finished. It is rejected as soon as a layer fails. */
  async finished(): Promise<void> {
    await this.#complete;
  }

  /** The finished image: a copy, unless nobody else waits for it. */
  async take(): Promise<ImageBitmap | Blob> {
    const image = this.#image;
    if (image === undefined) {
      throw new Error("The image is not finished");
    }
    if (image instanceof ImageBitmap) {
      if (this.#waiting > 1) {
        return createImageBitmap(image);
      }
      this.#image = undefined;
    }
    return image;
  }

  /** Stops the drawing when nobody waits for it any more. */
  leave(): void {
    this.#waiting -= 1;
    if (this.#waiting === 0) {
      if (!this.#isFinished) {
        this.#abort.abort();
      }
      if (this.#image instanceof ImageBitmap) {
        this.#image.close();
      }
      this.#image = undefined;
    }
  }

  get isAbandoned(): boolean {
    return this.#waiting === 0;
  }

  async #run(): Promise<ImageBitmap | Blob> {
    const image = await this.#finish(await Promise.all(this.#layers));
    this.#image = image;
    this.#isFinished = true;
    return image;
  }
}
