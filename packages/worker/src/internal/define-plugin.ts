import type { PluginFactory } from "../plugin-types.js";
import type { AnyContract, PluginContract } from "../types.js";

/**
 * Gives `factory` its types. Export the result as the default of the module of the plugin.
 *
 * @param factory - Makes an instance of the plugin, each time that it is added.
 * @returns The same function.
 *
 * @example
 * ```ts
 * export default definePlugin<KmlContract>((host, options) => ({
 *   layers: () => [{ kind: "Layer", Name: options.name, Title: "KML", CRS: ["EPSG:3857"] }],
 *   render: ({ width, height }) => new OffscreenCanvas(width, height),
 * }));
 * ```
 */
export function definePlugin<C extends PluginContract = AnyContract>(
  factory: PluginFactory<C>,
): PluginFactory<C> {
  return factory;
}
