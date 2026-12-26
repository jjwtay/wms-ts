import type { CachedImage, ImageCache } from "../../cache-types.js";

/** Frees the memory of an image now, and not when it is collected. */
export function free({ image }: CachedImage): void {
  if (image instanceof ImageBitmap) {
    image.close();
  }
}

/** Keeps images up to `maxBytes`, and drops what was used longest ago. */
export function lruCache(maxBytes: number): ImageCache {
  // A Map has the order in which its keys were added, so the first was used longest ago.
  const images = new Map<string, CachedImage>();
  let bytes = 0;
  const remove = (key: string): CachedImage | undefined => {
    const image = images.get(key);
    if (image !== undefined) {
      images.delete(key);
      bytes -= image.bytes;
    }
    return image;
  };
  const drop = (key: string): void => {
    const image = remove(key);
    if (image !== undefined) {
      free(image);
    }
  };
  return {
    get(key) {
      const image = images.get(key);
      if (image !== undefined) {
        images.delete(key);
        images.set(key, image);
      }
      return image;
    },
    set(key, image) {
      drop(key);
      if (image.bytes > maxBytes) {
        free(image);
        return;
      }
      images.set(key, image);
      bytes += image.bytes;
      for (const oldest of images.keys()) {
        if (bytes <= maxBytes) {
          break;
        }
        drop(oldest);
      }
    },
    delete: remove,
    entries: () => images.entries(),
  };
}
