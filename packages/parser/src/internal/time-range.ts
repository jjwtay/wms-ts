import type { Dimension } from "@wms-ts/wms130";

import type { TimeRange } from "../types.js";
import { timesOf } from "./times.js";

/**
 * Finds the first and the last time of a dimension of time, for a calendar or the ends
 * of a slider. {@link timesOf} gives each of them. Its text can be one time, a list, or intervals such as
 * `2024-01-01/2024-12-31/P1D`.
 *
 * A time without a zone is taken as UTC. One that is shorter than a second stands for
 * its first moment: the `end` of `2023/2024/P1Y` is the start of 2024.
 *
 * @param dimension - The dimension, from a layer that {@link resolveLayer} gives.
 * @returns The range, or `undefined` when the dimension is not one of time, or has
 * something that is not a date, such as `current`.
 *
 * @example
 * ```ts
 * import { timeRangeOf } from "@wms-ts/parser";
 *
 * const time = layer.Dimension?.find(({ name }) => name === "time");
 * const range = time && timeRangeOf(time);
 * range?.start; // a Date, as getMapUrl of @wms-ts/request takes it
 * ```
 */
export function timeRangeOf(dimension: Dimension): TimeRange | undefined {
  const times = timesOf(dimension);
  if (times === undefined) {
    return undefined;
  }
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const time of times) {
    const [first, last] = time instanceof Date ? [time, time] : [time.start, time.end];
    start = Math.min(start, first.getTime(), last.getTime());
    end = Math.max(end, first.getTime(), last.getTime());
  }
  return { start: new Date(start), end: new Date(end) };
}
