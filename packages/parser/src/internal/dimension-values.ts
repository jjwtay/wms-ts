import type { Dimension } from "@wms-ts/wms130";

import type { ValueInterval } from "../types.js";
import { isTime } from "./is-time.js";

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** A number that begins with a zero too many, as in the codes `00`, `06` and `12`. */
const CODE = /^[+-]?0\d/;

/** The number that `text` is, or `undefined`. */
function numberOf(text: string): number | undefined {
  const number = NUMBER.test(text) ? Number(text) : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
}

/** An interval of numbers, or `undefined` when `item` is something else. */
function intervalOf(item: string): ValueInterval | undefined {
  const [first = "", last = "", step = "", ...others] = item.split("/").map((part) => part.trim());
  const start = numberOf(first);
  const end = numberOf(last);
  const resolution = numberOf(step);
  const isOther = others.length > 0 || (step !== "" && resolution === undefined);
  return start === undefined || end === undefined || isOther
    ? undefined
    : { start, end, ...(resolution !== undefined && { resolution }) };
}

/**
 * Gives the values of a dimension that is not one of time, such as the elevation: a number
 * for each that is one, `{ start, end, resolution }` for an interval of numbers such as
 * `0/1000/100`, and the text as written for anything else. For times, use {@link timesOf}.
 *
 * The values in an interval are not listed. When a value begins with a zero too many, as in
 * `00,06,12`, the values are codes, and all of them stay text.
 *
 * @param dimension - The dimension, from a layer that {@link resolveLayer} gives.
 * @returns The values and intervals, in the order of the server, or `undefined` when the
 * dimension is one of time, or has no values.
 *
 * @example
 * ```ts
 * import { valuesOf } from "@wms-ts/parser";
 *
 * const elevation = layer.Dimension?.find(({ name }) => name === "elevation");
 * const values = elevation && valuesOf(elevation); // [0, 100, 250.5], for "0,100,250.5"
 * // Each can be the `elevation` of getMapUrl of @wms-ts/request.
 * ```
 */
export function valuesOf(
  dimension: Dimension,
): readonly (number | string | ValueInterval)[] | undefined {
  const items = dimension.value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
  if (isTime(dimension) || items.length === 0) {
    return undefined;
  }
  return items.some((item) => CODE.test(item))
    ? items
    : items.map((item) => numberOf(item) ?? intervalOf(item) ?? item);
}
