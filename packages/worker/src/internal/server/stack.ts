/** Puts the images of layers together. */
import type { PluginImage } from "../../plugin-types.js";
import { WmsWorkerError } from "../error.js";
import type { MapRequest } from "../protocol.js";

/** The images on one, the first at the bottom. Theirs are only read, since plugins keep them. */
export async function stack(
  images: readonly PluginImage[],
  request: MapRequest,
): Promise<ImageBitmap | Blob> {
  const { width, height, transparent, bgcolor = "#ffffff", flipY = false, format } = request;
  const [only] = images;
  // Stacking takes most of the time that the library adds, so skip it when a copy will do.
  if (only !== undefined && images.length === 1 && transparent && !flipY && format === undefined) {
    return createImageBitmap(only);
  }
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new WmsWorkerError("WorkerFailed", "The browser gives no canvas to draw on");
  }
  if (!transparent) {
    context.fillStyle = bgcolor;
    context.fillRect(0, 0, width, height);
  }
  if (flipY) {
    context.setTransform(1, 0, 0, -1, 0, height);
  }
  for (const image of images) {
    context.drawImage(image, 0, 0);
  }
  if (format === undefined) {
    return canvas.transferToImageBitmap();
  }
  const blob = await canvas.convertToBlob({ type: format });
  // A browser gives a PNG for a format that it does not have.
  if (blob.type !== format) {
    throw new WmsWorkerError("InvalidFormat", `The browser cannot write "${format}"`);
  }
  return blob;
}
