import type { CachedImage, ImageCache } from "../../../src/plugin.js";

/** A cache that is a class, and is only ready after `init`. */
export default class MapCache implements ImageCache {
  #images: Map<string, CachedImage> | undefined;

  async init(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 20));
    this.#images = new Map();
  }

  get(key: string): CachedImage | undefined {
    return this.#ready().get(key);
  }

  set(key: string, image: CachedImage): void {
    this.#ready().set(key, image);
  }

  delete(key: string): void {
    this.#ready().delete(key);
  }

  entries(): Iterable<readonly [string, CachedImage]> {
    return this.#ready().entries();
  }

  #ready(): Map<string, CachedImage> {
    if (this.#images === undefined) throw new Error("used before init");
    return this.#images;
  }
}
