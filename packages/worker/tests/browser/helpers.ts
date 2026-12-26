import { onTestFinished } from "vitest";

import {
  type GetMapOptions,
  type LayerHandle,
  WmsWorkerClient,
  type WmsWorkerClientOptions,
} from "../../src/index.js";
import type { SquareContract } from "./plugins/square-contract.js";

/** Not written in one go, because Vite would replace a URL that it recognizes. */
const here = import.meta.url;

export const pluginUrl = (name: string): string => new URL(`./plugins/${name}.ts`, here).href;

/** A client that is closed when the test ends. */
export function start(options?: WmsWorkerClientOptions): WmsWorkerClient {
  const client = new WmsWorkerClient(options);
  onTestFinished(() => client.close());
  return client;
}

export const addSquare = (
  client: WmsWorkerClient,
  options: SquareContract["options"],
): Promise<LayerHandle<SquareContract>> =>
  client.addLayer<SquareContract>({ url: pluginUrl("square"), options });

export const map = (...layers: string[]): GetMapOptions & { readonly format?: never } => ({
  layers,
  crs: "EPSG:3857",
  bbox: [0, 0, 100, 100],
  width: 10,
  height: 10,
});

/** The color of a pixel, as red, green, blue and alpha. */
export async function pixel(image: ImageBitmap | Blob, x = 1, y = 1): Promise<readonly number[]> {
  const bitmap = image instanceof Blob ? await createImageBitmap(image) : image;
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  if (context === null) throw new Error("no context");
  context.drawImage(bitmap, 0, 0);
  return [...context.getImageData(x, y, 1, 1).data];
}

export const RED = [255, 0, 0, 255];
export const BLUE = [0, 0, 255, 255];
export const WHITE = [255, 255, 255, 255];
export const CLEAR = [0, 0, 0, 0];
