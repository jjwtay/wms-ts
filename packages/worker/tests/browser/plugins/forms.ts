import type { Layer } from "@wms-ts/wms130";

import type { LayerPlugin, PluginFactory, PluginHost, PluginImage } from "../../../src/plugin.js";
import type { FormsContract } from "./forms-contract.js";

/** Its layer has the name that `init` finds, when there is one. */
class Plugin implements LayerPlugin<FormsContract> {
  protected name: string;

  constructor(_host: PluginHost<FormsContract>, { name }: FormsContract["options"]) {
    this.name = name;
  }

  layers(): readonly Layer[] {
    return [{ kind: "Layer", Name: this.name, Title: this.name, CRS: ["EPSG:3857"] }];
  }

  render({ width, height }: { readonly width: number; readonly height: number }): PluginImage {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d");
    return canvas;
  }
}

class WithInit extends Plugin {
  async init(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 20));
    this.name = `${this.name} after init`;
  }
}

class WithInitThatFails extends Plugin {
  init(): Promise<void> {
    return Promise.reject(new Error("no data"));
  }
}

const closure: PluginFactory<FormsContract> = (host, options) => {
  const plugin = new Plugin(host, options);
  return { layers: () => plugin.layers(), render: (request) => plugin.render(request) };
};

const asyncClosure: PluginFactory<FormsContract> = async (host, options) => {
  await new Promise((resolve) => setTimeout(resolve, 20));
  return closure(host, options);
};

function plain(host: PluginHost<FormsContract>, options: FormsContract["options"]) {
  return closure(host, options);
}

const FORMS: Readonly<Record<string, unknown>> = {
  class: Plugin,
  init: WithInit,
  "init fails": WithInitThatFails,
  closure,
  "async closure": asyncClosure,
  function: plain,
};

/** The form that the URL of the module asks for. */
export default FORMS[new URL(import.meta.url).searchParams.get("form") ?? ""];
