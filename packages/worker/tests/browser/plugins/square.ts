import type { Layer } from "@wms-ts/wms130";

import {
  type LayerPlugin,
  type PluginHost,
  type PluginImage,
  type PluginMessage,
  type RenderRequest,
  type RequestAnswer,
  type RequestMessage,
  type RequestType,
  yieldToMessages,
} from "../../../src/plugin.js";
import type { SquareContract } from "./square-contract.js";

const busy = (ms: number): void => {
  const end = performance.now() + ms;
  while (performance.now() < end);
};

type Requests = RequestType<SquareContract>;

/** Fills its image with a color, in the ways that its options ask for. */
export default class SquarePlugin implements LayerPlugin<SquareContract> {
  readonly #host: PluginHost<SquareContract>;
  readonly #options: SquareContract["options"];
  readonly #heard: string[] = [];
  #color: string;
  #styles: readonly string[] = ["day", "night"];
  #aborted = 0;
  #drawn = 0;

  constructor(host: PluginHost<SquareContract>, options: SquareContract["options"]) {
    this.#host = host;
    this.#options = options;
    this.#color = options.color;
  }

  layers(): readonly Layer[] {
    const { name, crs = ["EPSG:3857"], children = [] } = this.#options;
    return [
      {
        kind: "Layer",
        Name: name,
        Title: name,
        CRS: crs,
        ...(children.length > 0 && {
          Layer: children.map((child) => ({ kind: "Layer", Name: child, Title: child })),
        }),
        Style: this.#styles.map((style) => ({ kind: "Style", Name: style, Title: style })),
      },
    ];
  }

  async render(request: RenderRequest, signal: AbortSignal): Promise<PluginImage> {
    const { behavior = "draw", half = false } = this.#options;
    this.#drawn += 1;
    signal.addEventListener("abort", () => (this.#aborted += 1));
    if (behavior === "throw") throw new Error("no ink");
    if (behavior === "hang") await new Promise(() => {});
    if (behavior === "later") await new Promise((resolve) => setTimeout(resolve, 150));
    if (behavior === "busy") busy(400);
    if (behavior === "chunks") {
      for (let i = 0; i < 400; i += 1) {
        busy(5);
        await yieldToMessages();
        signal.throwIfAborted();
      }
    }
    const width = behavior === "wrong size" ? request.width + 1 : request.width;
    const canvas = new OffscreenCanvas(width, request.height);
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("no context");
    context.fillStyle = request.style === "night" ? "#000000" : this.#color;
    context.fillRect(0, 0, width, half ? request.height / 2 : request.height);
    return canvas;
  }

  onMessage(message: PluginMessage): void {
    this.#heard.push(message.type);
    if (message.type === "square:color") {
      const { color } = message as Extract<SquareContract["messages"], { type: "square:color" }>;
      this.#color = color;
      this.#host.invalidate({ layer: this.#options.name, crs: "EPSG:3857", bbox: [0, 0, 1, 1] });
      this.#host.send({ type: "square:colored", color });
    }
    if (message.type === "square:invalidate") {
      const { area } = message as Extract<
        SquareContract["messages"],
        { type: "square:invalidate" }
      >;
      this.#host.invalidate(area);
    }
    if (message.type === "square:throw") throw new Error("bad message");
  }

  onRequest(
    message: RequestMessage<SquareContract, Requests>,
  ): RequestAnswer<SquareContract, Requests> {
    switch (message.type) {
      case "square:heard":
        return { heard: this.#heard, aborted: this.#aborted, drawn: this.#drawn };
      case "square:styles":
        this.#styles = [...message.styles];
        this.#host.layersChanged();
        return { count: this.#styles.length };
      case "square:uncloneable":
        return { value: () => 1 };
    }
  }

  dispose(): void {
    this.#host.send({ type: "square:disposed", color: this.#color });
  }
}
