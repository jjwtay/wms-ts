import type { CachedImage, ImageCacheFactory } from "../../../src/plugin.js";

type Fault = "load" | "get" | "set" | "entries";

/** A `Map` is a cache as it is. `fault` says what of it throws. */
const mapCache: ImageCacheFactory<{ readonly fault?: Fault } | undefined> = (options) => {
  const fail = (at: Fault): void => {
    if (options?.fault === at) throw new Error(`broken ${at}`);
  };
  fail("load");
  const images = new Map<string, CachedImage>();
  return {
    get(key) {
      fail("get");
      return images.get(key);
    },
    set(key, image) {
      fail("set");
      images.set(key, image);
    },
    delete: (key) => images.delete(key),
    entries() {
      fail("entries");
      return images.entries();
    },
  };
};

export default mapCache;
