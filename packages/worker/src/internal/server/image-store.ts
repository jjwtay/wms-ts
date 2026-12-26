import type { CachedImage, ImageCache, ImageCacheFactory } from "../../cache-types.js";
import { asWorkerError, type WmsWorkerError } from "../error.js";
import type { CacheConfig } from "../protocol.js";
import { importFactory } from "./import-factory.js";
import { free, lruCache } from "./lru-cache.js";

/**
 * The cache as the server uses it. One that fails cannot be trusted to have dropped what is not
 * right any more, so it is reported once, and then not used again.
 */
export class ImageStore {
  readonly #onFailure: (error: WmsWorkerError) => void;
  #cache: ImageCache | undefined;

  constructor(onFailure: (error: WmsWorkerError) => void) {
    this.#onFailure = onFailure;
  }

  /** Until a cache of one's own is loaded, there is none: no map waits for it. */
  async open(config: CacheConfig): Promise<void> {
    if (config === false) {
      return;
    }
    if ("maxBytes" in config) {
      this.#cache = lruCache(config.maxBytes);
      return;
    }
    try {
      // That the function makes a cache can only be seen when it is used.
      const factory = (await importFactory(config.url)) as ImageCacheFactory;
      this.#cache = await factory(config.options);
    } catch (error) {
      this.#fail(error);
    }
  }

  /** The image that is kept, which stays in the cache: only send a copy away. */
  find(key: string): ImageBitmap | Blob | undefined {
    return this.#guard((cache) => cache.get(key))?.image;
  }

  /** A copy of what `find` gave, or nothing when the cache has closed it. */
  async copy(image: ImageBitmap | Blob): Promise<ImageBitmap | Blob | undefined> {
    try {
      return image instanceof ImageBitmap ? await createImageBitmap(image) : image;
    } catch (error) {
      this.#fail(error);
      return undefined;
    }
  }

  /** Whether there is a cache to keep anything in. */
  get isOpen(): boolean {
    return this.#cache !== undefined;
  }

  /** Keeps an image, which belongs to the cache from now on. */
  write(key: string, image: CachedImage): void {
    this.#guard((cache) => cache.set(key, image));
  }

  deleteWhere(matches: (image: CachedImage) => boolean): void {
    this.#guard((cache) => {
      // Collected first, since a cache is not changed while it is read.
      for (const [key, image] of [...cache.entries()].filter(([, entry]) => matches(entry))) {
        cache.delete(key);
        free(image);
      }
    });
  }

  #guard<T>(use: (cache: ImageCache) => T): T | undefined {
    try {
      return this.#cache === undefined ? undefined : use(this.#cache);
    } catch (error) {
      this.#fail(error);
      return undefined;
    }
  }

  #fail(error: unknown): void {
    this.#cache = undefined;
    const what = "The image cache failed, and is not used any more";
    this.#onFailure(asWorkerError(error, "CacheFailed", what));
  }
}
