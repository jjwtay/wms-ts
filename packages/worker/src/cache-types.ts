/** The types that an image cache is made of. */
import type { BoundingBox } from "@wms-ts/request";

/** A finished image, with what the server needs to know when it is not right any more. */
export interface CachedImage {
  /** The image. The cache owns it: nothing else closes it, apart from the server on `delete`. */
  readonly image: ImageBitmap | Blob;
  /** About how much memory it takes. */
  readonly bytes: number;
  /** The layers that are in it. Without a `style`, it is the default one. */
  readonly layers: readonly { readonly layer: string; readonly style?: string }[];
  /** The coordinate reference system of `bbox`. */
  readonly crs: string;
  /** What it shows, as `[west, south, east, north]`. */
  readonly bbox: BoundingBox;
}

/**
 * Keeps finished images. It decides how many, and for how long. The server decides which are
 * still right, and deletes the others. A `Map` is one that keeps everything.
 *
 * All of it answers at once: a promise is not an image. When any of it throws, the client gets
 * an `error` event, and the server goes on without the cache.
 */
export interface ImageCache {
  /** What takes time, such as opening a store. The cache is not used until it is done. */
  readonly init?: () => void | Promise<void>;
  /** The image that was kept with this key, if it still is. */
  readonly get: (key: string) => CachedImage | undefined;
  /**
   * Keeps an image, or does not. Close an `ImageBitmap` that you drop on your own, to free its
   * memory at once.
   */
  readonly set: (key: string, image: CachedImage) => unknown;
  /** Drops an image. The server closes it. */
  readonly delete: (key: string) => unknown;
  /** All that is kept, for the server to find what is not right any more. */
  readonly entries: () => Iterable<readonly [string, CachedImage]>;
}

/**
 * Makes a cache. The default export of the module of a cache is one, or a class whose constructor
 * takes the `options`.
 */
export type ImageCacheFactory<Options = unknown> = (
  options: Options,
) => ImageCache | Promise<ImageCache>;
