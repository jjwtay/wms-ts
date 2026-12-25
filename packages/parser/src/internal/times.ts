import type { Dimension } from "@wms-ts/wms130";

import type { TimeInterval } from "../types.js";
import { momentOf } from "./moment.js";

function isTime({ name, units }: Dimension): boolean {
  return units.toUpperCase() === "ISO8601" || name.toLowerCase() === "time";
}

/** One time or an interval, or `undefined` when a part of it is not a time. */
function timeOf(item: string): Date | TimeInterval | undefined {
  const [first = "", last, period = "", ...others] = item.split("/");
  const start = momentOf(first);
  const end = last === undefined ? start : momentOf(last);
  if (Number.isNaN(start) || Number.isNaN(end) || others.length > 0) {
    return undefined;
  }
  return last === undefined
    ? new Date(start)
    : {
        start: new Date(start),
        end: new Date(end),
        ...(period.trim() !== "" && { period: period.trim() }),
      };
}

/**
 * Gives the times of a dimension of time, for a slider or a list to choose from. Its text
 * can be one time, a list, or intervals such as `2024-01-01/2024-12-31/P1D`.
 *
 * An interval is given as it is, with its period as written. Its times are not listed,
 * since there can be millions.
 *
 * A time without a zone is taken as UTC. One that is shorter than a second stands for
 * its first moment. For a server that wants a time just as it writes it, take the text
 * from the `value` of the dimension.
 *
 * @param dimension - The dimension, from a layer that {@link resolveLayer} gives.
 * @returns The times and intervals, in the order of the server, or `undefined` when the
 * dimension is not one of time, has no times, or has something that is not a date, such as
 * `current`.
 *
 * @example
 * ```ts
 * import { timesOf } from "@wms-ts/parser";
 *
 * const time = layer.Dimension?.find(({ name }) => name === "time");
 * for (const item of (time && timesOf(time)) ?? []) {
 *   // Both can be the `time` of getMapUrl of @wms-ts/request.
 *   console.log(item instanceof Date ? item : [item.start, item.end, item.period]);
 * }
 * ```
 */
export function timesOf(dimension: Dimension): readonly (Date | TimeInterval)[] | undefined {
  if (!isTime(dimension)) {
    return undefined;
  }
  const times: (Date | TimeInterval)[] = [];
  for (const item of dimension.value.split(",")) {
    const time = item.trim() === "" ? undefined : timeOf(item);
    if (time !== undefined) {
      times.push(time);
    } else if (item.trim() !== "") {
      return undefined;
    }
  }
  return times.length === 0 ? undefined : times;
}
