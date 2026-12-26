/** The types that a plugin is made of. */
import type { Layer } from "@wms-ts/wms130";

import type {
  AnyContract,
  GetMapOptions,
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

/** The half of a plugin that runs in the worker. */
export interface LayerPlugin<C extends PluginContract = AnyContract> {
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

/** Makes an instance of a plugin. The default export of the module of a plugin is one. */
export type PluginFactory<C extends PluginContract = AnyContract> = (
  host: PluginHost<C>,
  options: C["options"],
) => LayerPlugin<C> | Promise<LayerPlugin<C>>;
