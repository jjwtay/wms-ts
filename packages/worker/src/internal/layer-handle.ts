import type {
  FeatureInfoResult,
  GetFeatureInfoOptions,
  InfoContent,
  InfoFormat,
  PluginContract,
  PluginMessage,
  RequestAnswer,
  RequestMessage,
  RequestType,
} from "../types.js";
import type { Connection } from "./connection.js";
import { Emitter } from "./emitter.js";

/** A plugin that was added, with its layers. */
export interface LayerHandle<C extends PluginContract> {
  /** Sends a message to this plugin only, without an answer. */
  readonly send: (message: C["messages"]) => void;
  /**
   * Sends a message to this plugin only, and resolves with its answer. When the plugin fails,
   * it is rejected with a {@link WmsWorkerError} that has the code `PluginFailed`.
   */
  readonly request: <T extends RequestType<C>>(
    message: RequestMessage<C, T>,
  ) => Promise<RequestAnswer<C, T>>;
  /**
   * Asks the layers of this plugin what is at a pixel, with the types of its contract. The
   * `layers` can be those of the whole map that is shown: those of other plugins are left out.
   */
  readonly getFeatureInfo: <F extends InfoFormat<C>>(
    options: GetFeatureInfoOptions<F>,
  ) => Promise<FeatureInfoResult<InfoContent<C, F>>>;
  /** Listens to the messages of this plugin. Gives a function that stops it. */
  readonly on: (type: "message", listener: (message: C["events"]) => void) => () => void;
  /** Removes the plugin, with its layers. */
  readonly remove: () => Promise<void>;
}

/** A handle, and what gives it the messages of its plugin. */
export interface OpenHandle<C extends PluginContract> {
  readonly handle: LayerHandle<C>;
  readonly receive: (message: PluginMessage) => void;
}

/** Asks one plugin what is at a pixel. */
export type AskPlugin = (
  options: GetFeatureInfoOptions,
  plugin: number,
) => Promise<FeatureInfoResult<unknown>>;

export function openHandle<C extends PluginContract>(
  connection: Connection,
  plugin: number,
  ask: AskPlugin,
  onRemoved: () => void,
): OpenHandle<C> {
  const events = new Emitter<{ message: C["events"] }>();
  return {
    receive: (message) => events.emit("message", message),
    handle: {
      send: (message) => connection.post({ kind: "send", plugin, message }),
      request: async <T extends RequestType<C>>(message: RequestMessage<C, T>) =>
        // The plugin promises this type with its contract. It cannot be checked here.
        (await connection.call({ kind: "request", plugin, message })) as RequestAnswer<C, T>,
      getFeatureInfo: async <F extends InfoFormat<C>>(options: GetFeatureInfoOptions<F>) =>
        // Likewise for what it gives for a format.
        (await ask(options, plugin)) as FeatureInfoResult<InfoContent<C, F>>,
      on: (type, listener) => events.on(type, listener),
      remove: async () => {
        await connection.call({ kind: "removeLayer", plugin });
        onRemoved();
      },
    },
  };
}
