/** Shared public types of @wms-ts/worker. */
import type { BoundingBox, GetMapOptions as UrlOptions } from "@wms-ts/request";

import type { WmsWorkerError } from "./internal/error.js";

/** A message between the client and a plugin. Give `type` a prefix, such as `kml:add`. */
export interface PluginMessage {
  readonly type: string;
}

/**
 * What a plugin and the main thread say to each other. An interface of your own that has
 * these properties makes both sides typed. All of it is sent to or from a worker, so it can
 * only have what the structured clone algorithm copies: no functions, and no methods of classes.
 *
 * @example
 * ```ts
 * interface KmlContract {
 *   options: { name: string };
 *   messages: { type: "kml:highlight"; id: string };
 *   requests: { "kml:add": { message: { kml: Kml }; answer: { count: number } } };
 *   events: { type: "kml:added"; count: number };
 *   info: { "text/html": string; "application/geo+json": FeatureCollection };
 * }
 * ```
 */
export interface PluginContract {
  /** The options that the plugin is made with. */
  readonly options: unknown;
  /** The messages to the plugin that have no answer. A union, when there are several. */
  readonly messages: PluginMessage;
  /** By `type`, the messages to the plugin that have an answer. */
  readonly requests: object;
  /** The messages from the plugin. A union, when there are several. */
  readonly events: PluginMessage;
  /**
   * By format, what the plugin gives for `getFeatureInfo`. WMS leaves that open, so it can be
   * anything, under any name of a format. One that others know, such as `text/html` or
   * `application/geo+json`, lets an application use the layer without knowing the plugin.
   */
  readonly info?: object;
}

/** The contract of a plugin that has none: every message is allowed. */
export interface AnyContract extends PluginContract {
  readonly requests: Readonly<
    Record<string, { readonly message: object; readonly answer: unknown }>
  >;
  readonly info: Readonly<Record<string, unknown>>;
}

/** The `type`s of the requests of a contract. */
export type RequestType<C extends PluginContract> = keyof C["requests"] & string;

/** The message of a request, with its `type`. */
export type RequestMessage<C extends PluginContract, T extends RequestType<C>> = {
  readonly [K in T]: { readonly type: K } & (C["requests"][K] extends { readonly message: infer M }
    ? M
    : unknown);
}[T];

/** The answer to a request. */
export type RequestAnswer<
  C extends PluginContract,
  T extends RequestType<C>,
> = C["requests"][T] extends { readonly answer: infer A } ? A : unknown;

/** The formats in which a plugin says what is at a pixel. */
export type InfoFormat<C extends PluginContract> = C extends { readonly info: infer I }
  ? keyof I & string
  : never;

/** What a plugin gives for a format. */
export type InfoContent<C extends PluginContract, F extends InfoFormat<C>> = C extends {
  readonly info: infer I;
}
  ? I[F & keyof I]
  : never;

/** The options of `getMap`: those of WMS, and what a worker can do besides. */
export interface GetMapOptions extends Pick<
  UrlOptions,
  "layers" | "styles" | "crs" | "bbox" | "time" | "elevation" | "dimensions"
> {
  /** The width of the image, in pixels of the image. */
  readonly width: number;
  /** The height of the image, in pixels of the image. */
  readonly height: number;
  /**
   * How many pixels of the image there are for one of the page. It does not change the size of
   * the image: plugins draw icons and lines this much larger.
   *
   * @defaultValue `1`
   */
  readonly pixelRatio?: number;
  /**
   * Whether the background is transparent.
   *
   * @defaultValue `true`, unless there is a `bgcolor`. A WMS server on the web has `false`.
   */
  readonly transparent?: boolean;
  /**
   * The color of the background, as `#RRGGBB` or `0xRRGGBB`.
   *
   * @defaultValue White, when `transparent` is `false`.
   */
  readonly bgcolor?: string;
  /**
   * The format of the image, such as `image/png`, to get a `Blob`.
   *
   * @defaultValue None: an `ImageBitmap`, which is faster.
   */
  readonly format?: string;
  /**
   * Whether the image is upside down, as WebGL wants a texture.
   *
   * @defaultValue `false`
   */
  readonly flipY?: boolean;
  /**
   * Whether the image can come from the cache and be kept there, and whether the same request
   * at the same time shares one drawing. Without it, this request always draws its own.
   *
   * @defaultValue `true`, unless the client has no cache.
   */
  readonly cache?: boolean;
  /**
   * How long the request can take, in milliseconds.
   *
   * @defaultValue That of the client.
   */
  readonly timeoutMs?: number;
  /** Aborts the request. The promise is rejected with the reason of the signal. */
  readonly signal?: AbortSignal;
}

/** The answer of `getMap`. */
export interface MapResult<Image extends ImageBitmap | Blob = ImageBitmap> {
  /** The image. Close an `ImageBitmap` when it is not needed any more. */
  readonly image: Image;
  /** Why layers are missing in the image: only when `onLayerError` is `"draw-rest"`. */
  readonly failed: readonly WmsWorkerError[];
}

/**
 * The options of `getFeatureInfo`: those of the map that is shown, and what to ask about it.
 * What only matters for the image, such as `format`, can stay in it, and is not used.
 */
export interface GetFeatureInfoOptions<Format extends string = string> extends GetMapOptions {
  /**
   * The layers to ask, which have to be in `layers`. One that cannot be queried is an error.
   *
   * @defaultValue All `layers` that can be queried.
   */
  readonly queryLayers?: readonly string[];
  /** The format of the answers: one that the plugins of the layers have. */
  readonly infoFormat: Format;
  /**
   * The column of the pixel, from 0 at the left. A position between two, as pointer events have,
   * is rounded down.
   */
  readonly i: number;
  /** The row of the pixel, from 0 at the top. It is rounded down as well. */
  readonly j: number;
  /**
   * How many features each layer should give at most. It is passed on to the plugins, and what
   * they give is not counted.
   *
   * @defaultValue `1`, as WMS has it.
   */
  readonly featureCount?: number;
}

/** What one layer has at a pixel. */
export interface FeatureInfoAnswer<Content> {
  /** The `Name` of the layer. */
  readonly layer: string;
  /** The format of `content`. */
  readonly infoFormat: string;
  /** What the plugin gives for this format. */
  readonly content: Content;
}

/** The answer of `getFeatureInfo`. */
export interface FeatureInfoResult<Content> {
  /** The layers that have something at the pixel, the topmost first. */
  readonly answers: readonly FeatureInfoAnswer<Content>[];
  /** Why layers could not answer: only when `onLayerError` is `"draw-rest"`. */
  readonly failed: readonly WmsWorkerError[];
}

/** An area of a layer whose images are not right any more. */
export interface OutdatedArea {
  /** The `Name` of the layer. */
  readonly layer: string;
  /** The `Name` of the only style that has changed. Without it, all have. */
  readonly style?: string;
  /** The coordinate reference system of `bbox`. */
  readonly crs?: string;
  /** The area, as `[west, south, east, north]`. Without it, the whole layer. */
  readonly bbox?: BoundingBox;
}
