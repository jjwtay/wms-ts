/** Checks a map before it is sent, as `@wms-ts/request` does for a URL. */
import type { GetMapOptions } from "../types.js";
import type { MapRequest, OnLayerError } from "./protocol.js";

function check(valid: boolean, message: string): void {
  if (!valid) {
    throw new RangeError(message);
  }
}

/** `timeoutMs`, when it can be one. */
export function checkedTimeout(timeoutMs: number | undefined): number | undefined {
  check(
    timeoutMs === undefined || timeoutMs >= 0,
    `timeoutMs has to be a number from 0, got ${timeoutMs}`,
  );
  return timeoutMs;
}

/** `color` as CSS has it: `#RRGGBB`. */
function cssColor(color: string): string {
  const digits = /^(?:#|0x)([0-9a-f]{6})$/i.exec(color)?.[1];
  if (digits === undefined) {
    throw new RangeError(`bgcolor has to be #RRGGBB or 0xRRGGBB, got "${color}"`);
  }
  return `#${digits}`;
}

/** The request for the server: checked, with its defaults, and without what cannot be sent. */
export function mapRequest(options: GetMapOptions, onLayerError: OnLayerError): MapRequest {
  const { signal: _signal, timeoutMs: _timeoutMs, ...rest } = options;
  const { layers, styles, bbox, width, height, pixelRatio = 1, bgcolor } = rest;
  const [west, south, east, north] = bbox;
  check(layers.length > 0, "layers has to have at least one item");
  check(
    styles === undefined || styles.length === layers.length,
    `styles has to have an item for each of the ${layers.length} layers, got ${styles?.length}`,
  );
  check(
    bbox.every(Number.isFinite) && west < east && south < north,
    `bbox has to be [west, south, east, north] with west < east and south < north, got [${bbox.join(", ")}]`,
  );
  for (const [name, value] of Object.entries({ width, height })) {
    check(
      Number.isInteger(value) && value > 0,
      `${name} has to be a whole number from 1, got ${value}`,
    );
  }
  check(
    Number.isFinite(pixelRatio) && pixelRatio > 0,
    `pixelRatio has to be more than 0, got ${pixelRatio}`,
  );
  return {
    ...rest,
    pixelRatio,
    transparent: rest.transparent ?? bgcolor === undefined,
    bgcolor: bgcolor === undefined ? "#ffffff" : cssColor(bgcolor),
    onLayerError,
  };
}
