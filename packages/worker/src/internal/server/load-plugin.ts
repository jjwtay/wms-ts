import type { LayerPlugin, PluginHost } from "../../plugin-types.js";
import { asWorkerError } from "../error.js";
import { makeInstance } from "./make-instance.js";

/** Loads the module at `url`, and makes an instance of its plugin. */
export async function loadPlugin(
  url: string,
  host: PluginHost,
  options: unknown,
): Promise<LayerPlugin> {
  try {
    // That it is a plugin can only be seen when it is used.
    return (await makeInstance(url, host, options)) as LayerPlugin;
  } catch (error) {
    throw asWorkerError(error, "PluginNotLoaded", `The plugin ${url} could not be loaded`);
  }
}
