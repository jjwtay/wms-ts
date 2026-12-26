/** The plugins and their layers. */
import type { Layer } from "@wms-ts/wms130";

import type { LayerPlugin } from "../../plugin-types.js";
import { WmsWorkerError } from "../error.js";

/** A layer that can be asked for, with what it inherits. */
export interface NamedLayer {
  readonly plugin: LayerPlugin;
  readonly crs: ReadonlySet<string>;
  readonly styles: ReadonlySet<string>;
}

interface Entry {
  readonly plugin: LayerPlugin;
  readonly layers: readonly Layer[];
  readonly named: ReadonlyMap<string, NamedLayer>;
}

const NOTHING: ReadonlySet<string> = new Set();

/** Adds the layers that have a name to `named`, with the CRS and styles of those around them. */
function collect(
  plugin: LayerPlugin,
  layers: readonly Layer[],
  named: Map<string, NamedLayer>,
  outer: { readonly crs: ReadonlySet<string>; readonly styles: ReadonlySet<string> },
): void {
  for (const layer of layers) {
    const crs = new Set([...outer.crs, ...(layer.CRS ?? [])]);
    const styles = new Set([...outer.styles, ...(layer.Style ?? []).map(({ Name }) => Name)]);
    const name = layer.Name;
    if (name !== undefined) {
      if (crs.size === 0) {
        throw new WmsWorkerError("InvalidLayer", `The layer "${name}" has no CRS`, name);
      }
      if (named.has(name)) {
        throw duplicate(name);
      }
      named.set(name, { plugin, crs, styles });
    }
    collect(plugin, layer.Layer ?? [], named, { crs, styles });
  }
}

function duplicate(name: string): WmsWorkerError {
  return new WmsWorkerError("DuplicateLayer", `There is a layer "${name}" already`, name);
}

export class Registry {
  readonly #entries = new Map<number, Entry>();

  /** Reads the layers of a plugin, which is new or has others now. Changes nothing if it throws. */
  set(id: number, plugin: LayerPlugin): void {
    const layers = plugin.layers();
    const named = new Map<string, NamedLayer>();
    collect(plugin, layers, named, { crs: NOTHING, styles: NOTHING });
    for (const [other, entry] of this.#entries) {
      const taken =
        other === id ? undefined : [...named.keys()].find((name) => entry.named.has(name));
      if (taken !== undefined) {
        throw duplicate(taken);
      }
    }
    this.#entries.set(id, { plugin, layers, named });
  }

  delete(id: number): void {
    this.#entries.delete(id);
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
    const layer = [...this.#entries.values()]
      .map(({ named }) => named.get(name))
      .find((found) => found !== undefined);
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
