import { definePlugin, type LayerPlugin, yieldToMessages } from "../../../src/plugin.js";
import type { SquareContract } from "./square-contract.js";

const busy = (ms: number): void => {
  const end = performance.now() + ms;
  while (performance.now() < end);
};

/** Fills its image with a color, in the ways that its options ask for. */
export default definePlugin<SquareContract>((host, options): LayerPlugin<SquareContract> => {
  const { name, crs = ["EPSG:3857"], behavior = "draw", half = false } = options;
  let { color } = options;
  let styles = ["day", "night"];
  let aborted = 0;
  const heard: string[] = [];
  return {
    layers: () => [
      {
        kind: "Layer",
        Name: name,
        Title: name,
        CRS: crs,
        Style: styles.map((style) => ({ kind: "Style", Name: style, Title: style })),
      },
    ],
    async render(request, signal) {
      if (behavior === "throw") throw new Error("no ink");
      if (behavior === "hang") {
        signal.addEventListener("abort", () => (aborted += 1));
        await new Promise(() => {});
      }
      if (behavior === "busy") busy(400);
      if (behavior === "chunks") {
        for (let i = 0; i < 400; i += 1) {
          busy(5);
          await yieldToMessages();
          if (signal.aborted) {
            aborted += 1;
            throw signal.reason;
          }
        }
      }
      const width = behavior === "wrong size" ? request.width + 1 : request.width;
      const canvas = new OffscreenCanvas(width, request.height);
      const context = canvas.getContext("2d");
      if (context === null) throw new Error("no context");
      context.fillStyle = request.style === "night" ? "#000000" : color;
      context.fillRect(0, 0, width, half ? request.height / 2 : request.height);
      return canvas;
    },
    onMessage(message) {
      heard.push(message.type);
      if (message.type === "square:color") {
        color = (message as SquareContract["messages"]).color;
        host.invalidate({ layer: name, crs: "EPSG:3857", bbox: [0, 0, 1, 1] });
        host.send({ type: "square:colored", color });
      }
      if (message.type === "square:throw") throw new Error("bad message");
    },
    onRequest(message) {
      switch (message.type) {
        case "square:heard":
          return { heard, aborted };
        case "square:styles":
          styles = [...message.styles];
          host.layersChanged();
          return { count: styles.length };
        case "square:uncloneable":
          return { value: () => 1 };
      }
    },
    dispose() {
      host.send({ type: "square:disposed", color });
    },
  };
});
