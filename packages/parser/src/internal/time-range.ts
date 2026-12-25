import type { Dimension } from "@wms-ts/wms130";

import type { TimeRange } from "../types.js";

/** A time of ISO 8601 as WMS has it, from a year to a part of a second. */
const TIME =
  /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:T(\d\d)(?::(\d\d)(?::(\d\d)(?:\.(\d+))?)?)?(Z|[+-]\d\d:\d\d)?)?)?)?$/;

/** The first moment of `text` in milliseconds, or `NaN` when it is not a time. */
function momentOf(text: string): number {
  const match = TIME.exec(text.trim());
  if (match === null) {
    return Number.NaN;
  }
  const [, year = "", month = "01", day = "01", hour = "00", minute = "00", second = "00"] = match;
  const [fraction = "", zone = "Z"] = match.slice(7);
  // A `Date` takes February 30 as March 1.
  const midnight = new Date(`${year}-${month}-${day}T00:00:00Z`);
  if (Number.isNaN(midnight.getTime()) || midnight.getUTCDate() !== Number(day)) {
    return Number.NaN;
  }
  const milliseconds = fraction.slice(0, 3).padEnd(3, "0");
  return Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}.${milliseconds}${zone}`);
}

/** The moments of an item: one time, or the start and the end of an interval. */
function momentsOf(item: string): readonly number[] {
  const parts = item.split("/");
  return parts.length > 3 ? [Number.NaN] : parts.slice(0, 2).map(momentOf);
}

function isTime({ name, units }: Dimension): boolean {
  return units.toUpperCase() === "ISO8601" || name.toLowerCase() === "time";
}

/**
 * Finds the first and the last time of a dimension of time, for a slider or a
 * calendar. Its text can be one time, a list, or intervals such as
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
  if (!isTime(dimension)) {
    return undefined;
  }
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const item of dimension.value.split(",")) {
    for (const moment of item.trim() === "" ? [] : momentsOf(item)) {
      if (Number.isNaN(moment)) {
        return undefined;
      }
      start = Math.min(start, moment);
      end = Math.max(end, moment);
    }
  }
  return start > end ? undefined : { start: new Date(start), end: new Date(end) };
}
