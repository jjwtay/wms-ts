import type { PluginFactory, PluginHost, LayerPlugin } from "../../plugin-types.js";
import { asWorkerError } from "../error.js";

function isFactory(value: unknown): value is PluginFactory {
  return typeof value === "function";
}

/** Loads the module at `url`, and makes an instance of its plugin. */
export async function loadPlugin(
  url: string,
  host: PluginHost,
  options: unknown,
): Promise<LayerPlugin> {
  try {
    // The URL is only known now, so a bundler has to leave this import as it is.
    const module: unknown = await import(/* @vite-ignore */ /* webpackIgnore: true */ url);
    const factory =
      typeof module === "object" && module !== null && "default" in module
        ? module.default
        : undefined;
    if (!isFactory(factory)) {
      throw new Error("its default export is not a plugin");
    }
    return await factory(host, options);
  } catch (error) {
    throw asWorkerError(error, "PluginNotLoaded", `The plugin ${url} could not be loaded`);
  }
}
