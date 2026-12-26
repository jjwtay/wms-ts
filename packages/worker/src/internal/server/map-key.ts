import type { MapRequest } from "../protocol.js";

/** The size of a pixel as a power of two, which the noise in it does not change. */
function exponentOf(size: number): number {
  return Math.round(Math.log2(size)) - 7;
}

/**
 * A text that is the same for requests that have the same image. The box is rounded to about
 * a hundredth of a pixel, so that the noise of floating point does not make another one.
 */
export function mapKey(request: MapRequest): string {
  const { layers, styles, crs, bbox, width, height, pixelRatio } = request;
  const { transparent, bgcolor, format, flipY = false, time, elevation, dimensions } = request;
  const [west, south, east, north] = bbox;
  const x = exponentOf((east - west) / width);
  const y = exponentOf((north - south) / height);
  const box = [
    ...[west, east].map((value) => Math.round(value / 2 ** x)),
    ...[south, north].map((value) => Math.round(value / 2 ** y)),
  ];
  return JSON.stringify([
    layers,
    styles ?? layers.map(() => ""),
    crs,
    [x, y, ...box],
    [width, height, pixelRatio],
    transparent ? null : bgcolor,
    format ?? null,
    flipY,
    [time ?? null, elevation ?? null, dimensions ?? null],
  ]);
}
