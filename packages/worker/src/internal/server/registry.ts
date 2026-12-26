/** The plugins and their layers. */
import type { Layer } from "@wms-ts/wms130";

import type { LayerPlugin } from "../../plugin-types.js";
import type { OutdatedArea } from "../../types.js";
import { WmsWorkerError } from "../error.js";

/** A layer that can be asked for, with what it inherits. */
export interface NamedLayer {
  readonly plugin: LayerPlugin;
  readonly crs: ReadonlySet<string>;
  readonly styles: ReadonlySet<string>;
  readonly queryable: boolean;
  /** Its own name, and those of the layers inside of it. */
  readonly within: ReadonlySet<string>;
}

interface Entry {
  readonly plugin: LayerPlugin;
  readonly layers: readonly Layer[];
  readonly named: ReadonlyMap<string, NamedLayer>;
}

const NOTHING: ReadonlySet<string> = new Set();

/** The names of `layers`, and of those inside of them. */
function namesIn(layers: readonly Layer[]): readonly string[] {
  return layers.flatMap(({ Name, Layer = [] }) => [
    ...(Name === undefined ? [] : [Name]),
    ...namesIn(Layer),
  ]);
}

/** Adds the layers that have a name to `named`, with the CRS and styles of those around them. */
function collect(
  plugin: LayerPlugin,
  layers: readonly Layer[],
  named: Map<string, NamedLayer>,
  outer: Pick<NamedLayer, "crs" | "styles" | "queryable">,
): void {
  for (const layer of layers) {
    const crs = new Set([...outer.crs, ...(layer.CRS ?? [])]);
    const styles = new Set([...outer.styles, ...(layer.Style ?? []).map(({ Name }) => Name)]);
    const queryable = layer.queryable ?? outer.queryable;
    const name = layer.Name;
    if (name !== undefined) {
      if (crs.size === 0) {
        throw new WmsWorkerError("InvalidLayer", `The layer "${name}" has no CRS`, name);
      }
      if (queryable && (plugin.featureInfo === undefined || !plugin.infoFormats?.length)) {
        const message = `The layer "${name}" is queryable, but its plugin has no featureInfo or no infoFormats`;
        throw new WmsWorkerError("InvalidLayer", message, name);
      }
      if (named.has(name)) {
        throw duplicate(name);
      }
      named.set(name, { plugin, crs, styles, queryable, within: new Set(namesIn([layer])) });
    }
    collect(plugin, layer.Layer ?? [], named, { crs, styles, queryable });
  }
}

function duplicate(name: string): WmsWorkerError {
  return new WmsWorkerError("DuplicateLayer", `There is a layer "${name}" already`, name);
}

export class Registry {
  readonly #entries = new Map<number, Entry>();

  /**
   * Reads the layers of a plugin, which is new or has others now. Changes nothing if it throws.
   * Gives the layers and styles that are gone.
   */
  set(id: number, plugin: LayerPlugin): readonly OutdatedArea[] {
    const layers = plugin.layers();
    const named = new Map<string, NamedLayer>();
    collect(plugin, layers, named, { crs: NOTHING, styles: NOTHING, queryable: false });
    for (const [other, entry] of this.#entries) {
      const taken =
        other === id ? undefined : [...named.keys()].find((name) => entry.named.has(name));
      if (taken !== undefined) {
        throw duplicate(taken);
      }
    }
    const before = this.#entries.get(id)?.named ?? new Map<string, NamedLayer>();
    this.#entries.set(id, { plugin, layers, named });
    return [...before].flatMap(([layer, { styles }]): readonly OutdatedArea[] => {
      const now = named.get(layer);
      return now === undefined
        ? [{ layer }]
        : [...styles].filter((style) => !now.styles.has(style)).map((style) => ({ layer, style }));
    });
  }

  /** Gives the layers that are gone. */
  delete(id: number): readonly OutdatedArea[] {
    const named = this.#entries.get(id)?.named ?? new Map<string, NamedLayer>();
    this.#entries.delete(id);
    return [...named.keys()].map((layer) => ({ layer }));
  }

  /** The name of a layer and those inside of it, or only the name when there is no such layer. */
  within(name: string): ReadonlySet<string> {
    return this.#named(name)?.within ?? new Set([name]);
  }

  #named(name: string): NamedLayer | undefined {
    return [...this.#entries.values()]
      .map(({ named }) => named.get(name))
      .find((found) => found !== undefined);
  }

  /** The plugin that has the layer. */
  owner(name: string): LayerPlugin | undefined {
    return this.#named(name)?.plugin;
  }

  /** The formats of what is at a pixel, of all plugins. */
  infoFormats(): readonly string[] {
    return [...new Set(this.plugins().flatMap(({ infoFormats = [] }) => infoFormats))];
  }

  plugin(id: number): LayerPlugin | undefined {
    return this.#entries.get(id)?.plugin;
  }

  plugins(): readonly LayerPlugin[] {
    return [...this.#entries.values()].map(({ plugin }) => plugin);
  }

  layers(): readonly Layer[] {
    return [...this.#entries.values()].flatMap(({ layers }) => layers);
  }

  /** The layer, when it has this style and CRS. */
  find(name: string, style: string, crs: string): NamedLayer {
    const layer = this.#named(name);
    if (layer === undefined) {
      throw new WmsWorkerError("LayerNotDefined", `There is no layer "${name}"`, name);
    }
    if (style !== "" && !layer.styles.has(style)) {
      const message = `The layer "${name}" has no style "${style}"`;
      throw new WmsWorkerError("StyleNotDefined", message, name);
    }
    if (!layer.crs.has(crs)) {
      const message = `The layer "${name}" has ${[...layer.crs].join(", ")}, and not "${crs}"`;
      throw new WmsWorkerError("InvalidCRS", message, name);
    }
    return layer;
  }
}
