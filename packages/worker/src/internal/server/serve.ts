/** The server in the worker: answers what the client asks. */
import type { LayerPlugin, PluginHost } from "../../plugin-types.js";
import type { OutdatedArea, PluginMessage } from "../../types.js";
import { asWorkerError, toData, WmsWorkerError } from "../error.js";
import type { Call, ToClient, ToServer } from "../protocol.js";
import { capabilitiesOf } from "./capabilities.js";
import { getFeatureInfo } from "./feature-info.js";
import { ImageStore } from "./image-store.js";
import { loadPlugin } from "./load-plugin.js";
import { MapServer } from "./map-server.js";
import { Registry } from "./registry.js";

/** What the server uses of the global scope of a worker. */
export interface ServerScope {
  readonly postMessage: (message: ToClient, transfer: Transferable[]) => void;
  readonly addEventListener: (
    type: "message",
    listener: (event: MessageEvent<ToServer>) => void,
  ) => void;
}

class Server {
  readonly #scope: ServerScope;
  readonly #registry = new Registry();
  readonly #store = new ImageStore((error) =>
    this.#post({ kind: "failure", error: toData(error) }),
  );
  readonly #maps = new MapServer(this.#registry, this.#store);
  readonly #running = new Map<number, AbortController>();
  #title = "";
  #updateSequence = 0;

  constructor(scope: ServerScope) {
    this.#scope = scope;
  }

  receive(data: ToServer): void {
    switch (data.kind) {
      case "start":
        this.#title = data.title;
        void this.#store.open(data.cache);
        this.#post({ kind: "ready" });
        break;
      case "abort":
        this.#running.get(data.id)?.abort();
        break;
      case "send":
        this.#deliver(data.plugin, data.message);
        break;
      default:
        void this.#answer(data.id, data);
    }
  }

  #post(message: ToClient, transfer: Transferable[] = []): void {
    this.#scope.postMessage(message, transfer);
  }

  async #answer(id: number, call: Call): Promise<void> {
    const abort = new AbortController();
    this.#running.set(id, abort);
    try {
      const value = await this.#handle(call, abort);
      const image =
        call.kind === "getMap" && value !== null && typeof value === "object" && "image" in value
          ? value.image
          : undefined;
      // Throws when a plugin answers with something that cannot be copied.
      this.#post({ kind: "answer", id, value }, image instanceof ImageBitmap ? [image] : []);
    } catch (error) {
      const known = asWorkerError(error, "PluginFailed", "The plugin failed");
      this.#post({ kind: "error", id, error: toData(known) });
    } finally {
      this.#running.delete(id);
    }
  }

  async #handle(call: Call, abort: AbortController): Promise<unknown> {
    switch (call.kind) {
      case "addLayer":
        return this.#add(call.plugin, call.url, call.options);
      case "removeLayer":
        return this.#remove(call.plugin);
      case "getCapabilities":
        return capabilitiesOf(
          this.#title,
          this.#updateSequence,
          this.#registry.layers(),
          this.#registry.infoFormats(),
        );
      case "getMap":
        return this.#maps.getMap(call.request, abort.signal);
      case "getFeatureInfo": {
        const only = call.plugin === undefined ? undefined : this.#pluginOf(call.plugin);
        return getFeatureInfo(this.#registry, call.request, only, abort.signal);
      }
      case "request": {
        const plugin = this.#pluginOf(call.plugin);
        if (plugin.onRequest === undefined) {
          throw new WmsWorkerError("PluginFailed", "The plugin does not answer requests");
        }
        // The server does not know the contract of a plugin, so it allows every message.
        return plugin.onRequest(call.message as PluginMessage & Record<string, unknown>);
      }
    }
  }

  #pluginOf(id: number): LayerPlugin {
    const plugin = this.#registry.plugin(id);
    if (plugin === undefined) {
      throw new WmsWorkerError("Closed", "The plugin was removed");
    }
    return plugin;
  }

  async #add(id: number, url: string, options: unknown): Promise<void> {
    const plugin = await loadPlugin(url, this.#hostOf(id), options);
    try {
      this.#changed(this.#registry.set(id, plugin));
    } catch (error) {
      plugin.dispose?.();
      throw asWorkerError(error, "PluginFailed", `The plugin ${url} has no layers to give`);
    }
  }

  #remove(id: number): void {
    const plugin = this.#registry.plugin(id);
    if (plugin !== undefined) {
      this.#changed(this.#registry.delete(id));
      plugin.dispose?.();
    }
  }

  /** Says that images are not right any more, once nothing gives them any more. */
  #invalidate(area: OutdatedArea): void {
    this.#maps.invalidate(area);
    this.#post({ kind: "outdated", area });
  }

  /** @param gone - The layers and styles that there were before. */
  #changed(gone: readonly OutdatedArea[]): void {
    for (const area of gone) {
      this.#invalidate(area);
    }
    this.#updateSequence += 1;
    this.#post({ kind: "capabilities", updateSequence: String(this.#updateSequence) });
  }

  #hostOf(id: number): PluginHost {
    return {
      invalidate: (area) => this.#invalidate(area),
      layersChanged: () => {
        const plugin = this.#registry.plugin(id);
        // While it is still loading, its layers have not been read yet.
        if (plugin !== undefined) {
          this.#changed(this.#registry.set(id, plugin));
        }
      },
      send: (message) => this.#post({ kind: "message", plugin: id, message }),
    };
  }

  /** Gives a message to one plugin, or to all. One that fails does not keep it from the others. */
  #deliver(id: number | undefined, message: PluginMessage): void {
    const one = id === undefined ? undefined : this.#registry.plugin(id);
    const plugins = id === undefined ? this.#registry.plugins() : one === undefined ? [] : [one];
    for (const plugin of plugins) {
      const deliver = async (): Promise<void> => plugin.onMessage?.(message);
      deliver().catch((error: unknown) => {
        const what = `A plugin failed on the message "${message.type}"`;
        this.#post({ kind: "failure", error: toData(asWorkerError(error, "PluginFailed", what)) });
      });
    }
  }
}

export function serve(scope: ServerScope): void {
  const server = new Server(scope);
  scope.addEventListener("message", ({ data }) => server.receive(data));
}
