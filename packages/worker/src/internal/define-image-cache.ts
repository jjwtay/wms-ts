import type { ImageCacheFactory } from "../cache-types.js";

/**
 * Gives `factory` its types. Export the result as the default of the module of the cache, and
 * give the client its URL.
 *
 * @param factory - Makes the cache, with the options that the client was given for it.
 * @returns The same function.
 *
 * @example
 * ```ts
 * export default defineImageCache(() => new Map<string, CachedImage>());
 * ```
 */
export function defineImageCache<Options = unknown>(
  factory: ImageCacheFactory<Options>,
): ImageCacheFactory<Options> {
  return factory;
}
