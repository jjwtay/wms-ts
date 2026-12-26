/** The types that a plugin is made of. */
import type { Layer } from "@wms-ts/wms130";

import type {
  AnyContract,
  GetMapOptions,
  InfoContent,
  InfoFormat,
  OutdatedArea,
  PluginContract,
  PluginMessage,
  RequestAnswer,
  RequestMessage,
  RequestType,
} from "./types.js";

/** What a plugin has to draw: one layer of a map. */
export interface RenderRequest extends Pick<
  GetMapOptions,
  "crs" | "bbox" | "width" | "height" | "time" | "elevation" | "dimensions"
> {
  /** The `Name` of the layer. */
  readonly layer: string;
  /** The `Name` of the style. Without it, the default style. */
  readonly style?: string;
  /** How much larger than usual to draw icons and lines. */
  readonly pixelRatio: number;
}

/** What a plugin is asked about a pixel of a map: one layer of it. */
export interface InfoRequest<Format extends string = string> extends RenderRequest {
  /** The format to answer in: one of the `infoFormats` of the plugin. */
  readonly infoFormat: Format;
  /** The column of the pixel, from 0 at the left. */
  readonly i: number;
  /** The row of the pixel, from 0 at the top. */
  readonly j: number;
  /** How many features to give at most. */
  readonly featureCount: number;
}

/** What a plugin draws on. */
export type PluginImage = ImageBitmap | OffscreenCanvas;

/** What a plugin can do with the server that it runs in. */
export interface PluginHost<C extends PluginContract = AnyContract> {
  /**
   * Says that images of a layer are not right any more. For something that has moved, do so for
   * the area where it was and the one where it is, with room for its icon.
   */
  readonly invalidate: (area: OutdatedArea) => void;
  /**
   * Says that `layers` gives something else than before. When that cannot be used, such as a
   * name that is taken, this throws a {@link WmsWorkerError} and the layers stay as they were.
   */
  readonly layersChanged: () => void;
  /** Sends a message to all that listen on the main thread. */
  readonly send: (message: C["events"]) => void;
}

/**
 * The half of a plugin that runs in the worker. The default export of its module is a class that
 * implements this, whose constructor takes a {@link PluginHost} and the options of the contract.
 * It can also be a {@link PluginFactory}.
 *
 * @example
 * ```ts
 * export default class KmlPlugin implements LayerPlugin<KmlContract> {
 *   readonly #name: string;
 *
 *   constructor(host: PluginHost<KmlContract>, options: KmlContract["options"]) {
 *     this.#name = options.name;
 *   }
 *
 *   layers(): readonly Layer[] {
 *     return [{ kind: "Layer", Name: this.#name, Title: "KML", CRS: ["EPSG:3857"] }];
 *   }
 *
 *   render({ width, height }: RenderRequest): PluginImage {
 *     return new OffscreenCanvas(width, height);
 *   }
 * }
 * ```
 */
export interface LayerPlugin<C extends PluginContract = AnyContract> {
  /**
   * What takes time before there are layers, such as loading data, since a constructor cannot
   * wait. The layers are read once it is done. When it fails, the plugin is not added.
   */
  readonly init?: () => void | Promise<void>;
  /**
   * The layers, as the capabilities have them. Each that has a `Name` needs a `CRS`, its own or
   * one of a layer that it is in, and can be drawn in no others.
   */
  readonly layers: () => readonly Layer[];
  /**
   * Draws a layer, on an image of just the `width` and `height` of the request. The image stays
   * yours: it is only copied, so you can keep it to give it again. Consider what is just outside
   * of the box as well, whose icon or outline can reach into it.
   *
   * `signal` is aborted when nobody waits for the image any more. That is only noticed between
   * chunks of work: see {@link yieldToMessages}.
   */
  readonly render: (
    request: RenderRequest,
    signal: AbortSignal,
  ) => PluginImage | Promise<PluginImage>;
  /** The formats in which `featureInfo` answers. The capabilities have those of all plugins. */
  readonly infoFormats?: readonly InfoFormat<C>[];
  /**
   * Says what is at a pixel, for a layer that is `queryable`. It is up to you what that is, how
   * near to the pixel it has to be, and that it fits the format. Give `undefined` when there is
   * nothing. An icon can reach into the box from just outside of it, as for `render`.
   *
   * `signal` is aborted when nobody waits for the answer any more.
   */
  readonly featureInfo?: (
    request: InfoRequest<InfoFormat<C>>,
    signal: AbortSignal,
  ) =>
    | InfoContent<C, InfoFormat<C>>
    | undefined
    | Promise<InfoContent<C, InfoFormat<C>> | undefined>;
  /**
   * Gets each message that is sent to all plugins or to this one, so look at its `type` first.
   * All plugins get the same object: do not change it.
   */
  readonly onMessage?: (message: PluginMessage) => void | Promise<void>;
  /** Answers a request to this plugin. */
  readonly onRequest?: (
    message: RequestMessage<C, RequestType<C>>,
  ) => RequestAnswer<C, RequestType<C>> | Promise<RequestAnswer<C, RequestType<C>>>;
  /** Is called when the plugin is removed. */
  readonly dispose?: () => void;
}

/**
 * Makes an instance of a plugin, for those who prefer a closure to a class. It can be the default
 * export of the module of a plugin. It can be async, so it does not need `init`.
 */
export type PluginFactory<C extends PluginContract = AnyContract> = (
  host: PluginHost<C>,
  options: C["options"],
) => LayerPlugin<C> | Promise<LayerPlugin<C>>;
