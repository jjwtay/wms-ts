import type { WMSCapabilities } from "@wms-ts/wms130";

import type {
  AnyContract,
  FeatureInfoResult,
  GetFeatureInfoOptions,
  GetMapOptions,
  MapResult,
  OutdatedArea,
  PluginContract,
  PluginMessage,
} from "../types.js";
import { type CallLimits, Connection } from "./connection.js";
import { defaultWorker } from "./default-worker.js";
import { Emitter } from "./emitter.js";
import { fromData, WmsWorkerError } from "./error.js";
import { type LayerHandle, type OpenHandle, openHandle } from "./layer-handle.js";
import { checkedTimeout, infoCall, mapRequest } from "./map-request.js";
import type { CacheConfig, InfoAnswer, MapAnswer, OnLayerError, ServerEvent } from "./protocol.js";

/** Where a client keeps finished images: in the cache of this package, or in one of your own. */
export type ImageCacheOptions =
  | {
      /**
       * How much memory the images can take. When it is full, those are dropped that were used
       * longest ago. An image takes 4 bytes for each pixel, or its size as a `Blob`.
       *
       * @defaultValue 256 MiB: about 1000 images of 256 × 256, or 32 of 1920 × 1080.
       */
      readonly maxBytes?: number;
    }
  | {
      /**
       * The URL of a module whose default export is a class that implements `ImageCache` of
       * `@wms-ts/worker/plugin`, or a function that makes one. It is relative to the page, and runs with its rights.
       */
      readonly url: string | URL;
      /** What it gets as its options. It is copied to the worker. */
      readonly options?: unknown;
    };

const DEFAULT_MAX_BYTES = 256 * 1024 * 1024;

function cacheConfig(cache: ImageCacheOptions | false): CacheConfig {
  if (cache === false) {
    return false;
  }
  if ("url" in cache) {
    return { url: pageUrl(cache.url), options: cache.options };
  }
  const { maxBytes = DEFAULT_MAX_BYTES } = cache;
  if (!(maxBytes >= 0)) {
    throw new RangeError(`maxBytes has to be a number from 0, got ${maxBytes}`);
  }
  return { maxBytes };
}

/** A URL of the page for the worker, whose own base is another one. */
function pageUrl(url: string | URL): string {
  return new URL(url, document.baseURI).href;
}

/** The options of a {@link WmsWorkerClient}. */
export interface WmsWorkerClientOptions {
  /**
   * A worker that runs `@wms-ts/worker/server`, for a setup in which the client does not find
   * that file. It belongs to you: closing the client does not end it.
   *
   * @defaultValue A new worker, which ends when the client is closed.
   */
  readonly worker?: Worker;
  /**
   * What `getMap` does when a layer fails or takes too long: `"fail"` rejects the request, and
   * `"draw-rest"` gives an image without the layer, and says why.
   *
   * @defaultValue `"fail"`
   */
  readonly onLayerError?: OnLayerError;
  /**
   * How long a WMS request such as `getMap` can take, in milliseconds. It does not apply to
   * loading plugins, or to messages. With `onLayerError: "draw-rest"`, the image of the layers
   * that are done can come later, when a plugin keeps the worker busy.
   *
   * @defaultValue None: there is no limit.
   */
  readonly timeoutMs?: number;
  /**
   * Where finished images are kept, or `false` to keep none.
   *
   * @defaultValue The cache of this package, with its defaults.
   */
  readonly cache?: ImageCacheOptions | false;
  /**
   * The title of the service in the capabilities.
   *
   * @defaultValue `"WMS in a web worker"`
   */
  readonly title?: string;
}

/** What to load with `addLayer`. */
export interface AddLayerOptions<C extends PluginContract = AnyContract> {
  /**
   * The URL of the module of the plugin, whose default export is the plugin. It is relative to
   * the page. The module runs with the rights of the page, so only load one that you trust.
   */
  readonly url: string | URL;
  /** What the plugin gets as its options. It is copied to the worker. */
  readonly options?: C["options"];
}

/** The events of a {@link WmsWorkerClient}. */
export interface ClientEvents {
  /** A message of any plugin. */
  readonly message: { readonly from: LayerHandle<AnyContract>; readonly message: PluginMessage };
  /** Images of this area are not right any more: ask for them again. */
  readonly outdated: OutdatedArea;
  /** The layers or their styles have changed: `getCapabilities` gives something new. */
  readonly capabilities: { readonly updateSequence: string };
  /** A plugin failed outside of a request, or the worker had an error that nothing caught. */
  readonly error: WmsWorkerError;
}

/** The half of a plugin on the main thread: adds the other half, and gives an API for it. */
export type ClientPlugin<T> = (client: WmsWorkerClient) => T | Promise<T>;

/**
 * The client of a WMS server that runs in a web worker, with layers that plugins draw.
 *
 * @example
 * ```ts
 * const client = new WmsWorkerClient();
 * await client.addLayer({ url: "/plugins/kml.js", options: { name: "my-kml" } });
 * const { image } = await client.getMap({
 *   layers: ["my-kml"],
 *   crs: "EPSG:3857",
 *   bbox: [0, 0, 1_000_000, 1_000_000],
 *   width: 256,
 *   height: 256,
 * });
 * ```
 */
export class WmsWorkerClient {
  readonly #connection: Connection;
  readonly #ownWorker: Worker | undefined;
  readonly #hasCache: boolean;
  readonly #onLayerError: OnLayerError;
  readonly #timeoutMs: number | undefined;
  readonly #events = new Emitter<ClientEvents>();
  readonly #plugins = new Map<number, OpenHandle<AnyContract>>();
  #nextPlugin = 1;

  /**
   * @param options - How to start the worker, and defaults for its requests.
   * @throws Error when the browser has no `OffscreenCanvas`.
   */
  constructor(options: WmsWorkerClientOptions = {}) {
    if (typeof OffscreenCanvas === "undefined") {
      throw new Error("@wms-ts/worker needs a browser with OffscreenCanvas");
    }
    const { worker, onLayerError = "fail", timeoutMs, title = "WMS in a web worker" } = options;
    const cache = cacheConfig(options.cache ?? {});
    this.#hasCache = cache !== false;
    this.#timeoutMs = checkedTimeout(timeoutMs);
    this.#onLayerError = onLayerError;
    const running = worker ?? defaultWorker();
    this.#ownWorker = worker === undefined ? running : undefined;
    this.#connection = new Connection(running, { title, cache }, (event) => this.#receive(event));
  }

  /**
   * Loads a plugin into the worker, and adds its layers. Each call makes an instance of its own.
   *
   * @param plugin - Where the plugin is, and its options.
   * @returns What to send messages to the plugin with, and to remove it.
   * @throws {@link WmsWorkerError} when it cannot be loaded, or has a layer whose name is taken.
   */
  async addLayer<C extends PluginContract = AnyContract>({
    url,
    options,
  }: AddLayerOptions<C>): Promise<LayerHandle<C>> {
    const plugin = this.#nextPlugin;
    this.#nextPlugin += 1;
    const forget = (): void => void this.#plugins.delete(plugin);
    const opened = openHandle<C>(
      this.#connection,
      plugin,
      (info, id) => this.#featureInfo(info, id),
      forget,
    );
    // Listeners to all plugins do not know the contract of each.
    this.#plugins.set(plugin, opened as unknown as OpenHandle<AnyContract>);
    try {
      await this.#connection.call({ kind: "addLayer", plugin, url: pageUrl(url), options });
    } catch (error) {
      forget();
      throw error;
    }
    return opened.handle;
  }

  /**
   * Adds a plugin that has a half on the main thread.
   *
   * @param plugin - That half, which adds the other one.
   * @returns The API of the plugin.
   */
  async use<T>(plugin: ClientPlugin<T>): Promise<T> {
    return plugin(this);
  }

  /** The capabilities of the server, with the layers that it has now. */
  async getCapabilities(): Promise<WMSCapabilities> {
    // The server always answers this call with capabilities.
    return (await this.#connection.call({ kind: "getCapabilities" })) as WMSCapabilities;
  }

  /**
   * Draws a map.
   *
   * @param options - What to draw. With a `format`, the image is a `Blob`.
   * @returns The image, and with `onLayerError: "draw-rest"` the layers that are missing in it.
   * @throws RangeError when an option cannot be right, such as a `width` of 0.
   * @throws {@link WmsWorkerError} when the server cannot draw it.
   */
  async getMap(options: GetMapOptions & { readonly format: string }): Promise<MapResult<Blob>>;
  async getMap(options: GetMapOptions & { readonly format?: never }): Promise<MapResult>;
  async getMap(options: GetMapOptions): Promise<MapResult<ImageBitmap | Blob>>;
  async getMap(options: GetMapOptions): Promise<MapResult<ImageBitmap | Blob>> {
    const request = { ...mapRequest(options, this.#onLayerError), ...this.#deadline(options) };
    const answer = await this.#connection.call(
      { kind: "getMap", request: { ...request, cache: options.cache ?? this.#hasCache } },
      this.#limits(options),
    );
    // The server always answers this call with a map.
    const { image, failed } = answer as MapAnswer;
    return { image, failed: failed.map(fromData) };
  }

  /**
   * Asks what is at a pixel of a map, whatever plugins its layers are of. WMS leaves it open what
   * that is, so it is `unknown` here. For the layers of one plugin, use `getFeatureInfo` of what
   * {@link WmsWorkerClient.addLayer} gives, which has its types.
   *
   * @param options - The options of the map that is shown, with the pixel and a format.
   * @returns What each layer has there, the topmost first, without those that have nothing.
   * With `onLayerError: "draw-rest"` also the layers that could not answer.
   * @throws RangeError when an option cannot be right, such as a `featureCount` of 0.
   * @throws {@link WmsWorkerError} when a layer cannot be queried, or cannot answer.
   */
  async getFeatureInfo(options: GetFeatureInfoOptions): Promise<FeatureInfoResult<unknown>> {
    return this.#featureInfo(options);
  }

  /**
   * Sends a message to every plugin, without an answer.
   *
   * @param message - The message. It is copied to the worker.
   */
  send<M extends PluginMessage>(message: M): void {
    this.#connection.post({ kind: "send", message });
  }

  /**
   * Listens to the server and its plugins.
   *
   * @param type - What to listen to.
   * @param listener - Is called with each event.
   * @returns A function that stops listening.
   */
  on<K extends keyof ClientEvents>(
    type: K,
    listener: (event: ClientEvents[K]) => void,
  ): () => void {
    return this.#events.on(type, listener);
  }

  /** Ends the worker, unless it was passed in, and rejects what is still pending. */
  close(): void {
    this.#connection.end(new WmsWorkerError("Closed", "The client is closed"));
    this.#ownWorker?.terminate();
    this.#plugins.clear();
  }

  async #featureInfo(
    options: GetFeatureInfoOptions,
    plugin?: number,
  ): Promise<FeatureInfoResult<unknown>> {
    const request = { ...infoCall(options, this.#onLayerError), ...this.#deadline(options) };
    const answer = await this.#connection.call(
      { kind: "getFeatureInfo", plugin, request },
      this.#limits(options),
    );
    // The server always answers this call so.
    const { answers, failed } = answer as InfoAnswer;
    return { answers, failed: failed.map(fromData) };
  }

  #timeoutOf(options: GetMapOptions): number | undefined {
    return checkedTimeout(options.timeoutMs) ?? this.#timeoutMs;
  }

  #deadline(options: GetMapOptions): { readonly deadline?: number } {
    const timeoutMs = this.#timeoutOf(options);
    return timeoutMs === undefined
      ? {}
      : { deadline: performance.timeOrigin + performance.now() + timeoutMs };
  }

  /** Only the worker has the layers that are done, so with "draw-rest" it keeps the time. */
  #limits(options: GetMapOptions): CallLimits {
    return {
      signal: options.signal,
      timeoutMs: this.#onLayerError === "fail" ? this.#timeoutOf(options) : undefined,
    };
  }

  #receive(event: ServerEvent): void {
    switch (event.kind) {
      case "message": {
        const plugin = this.#plugins.get(event.plugin);
        if (plugin !== undefined) {
          plugin.receive(event.message);
          this.#events.emit("message", { from: plugin.handle, message: event.message });
        }
        break;
      }
      case "outdated":
        this.#events.emit("outdated", event.area);
        break;
      case "capabilities":
        this.#events.emit("capabilities", { updateSequence: event.updateSequence });
        break;
      case "failure":
        this.#events.emit("error", fromData(event.error));
        break;
    }
  }
}
