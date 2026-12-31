import type { Dimension } from "@wms-ts/wms130";

import type { ListedTime, TimeInterval } from "../types.js";
import { isTime } from "./is-time.js";

/** Reads a text as its first moment in milliseconds, or as `NaN` when it is not a time. */
type ReadMoment = (text: string) => number;

/** One time or an interval, or `undefined` when a part of it is not a time. */
function timeOf(item: string, momentOf: ReadMoment): Date | TimeInterval | undefined {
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
 * The times and intervals of a dimension with their texts, or `undefined` when it is not one
 * of time, has no times, or has something that `momentOf` cannot read.
 */
export function timeItems(
  dimension: Dimension,
  momentOf: ReadMoment,
): readonly ListedTime[] | undefined {
  if (!isTime(dimension)) {
    return undefined;
  }
  const items: ListedTime[] = [];
  for (const item of dimension.value.split(",")) {
    const text = item.trim();
    if (text === "") {
      continue;
    }
    const time = timeOf(text, momentOf);
    if (time === undefined) {
      return undefined;
    }
    items.push({ text, time });
  }
  return items.length === 0 ? undefined : items;
}
