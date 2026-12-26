import type { LayerPlugin, PluginFactory, PluginHost } from "../../plugin-types.js";
import { asWorkerError } from "../error.js";
import { importFactory } from "./import-factory.js";

/** Loads the module at `url`, and makes an instance of its plugin. */
export async function loadPlugin(
  url: string,
  host: PluginHost,
  options: unknown,
): Promise<LayerPlugin> {
  try {
    // That the function makes a plugin can only be seen when it is used.
    const factory = (await importFactory(url)) as PluginFactory;
    return await factory(host, options);
  } catch (error) {
    throw asWorkerError(error, "PluginNotLoaded", `The plugin ${url} could not be loaded`);
  }
}
