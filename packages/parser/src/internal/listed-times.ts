import type { Dimension } from "@wms-ts/wms130";

import type { ListedTime } from "../types.js";
import { anyMomentOf } from "./any-moment.js";
import { timeItems } from "./time-items.js";

/**
 * Gives the times of a dimension of time as {@link timesOf} does, each with its text as the
 * server wrote it. Show the date, and ask for the map with the text: some servers draw
 * another map, or none, for `2004-01-01T00:00:00Z` when they list `2004`.
 *
 * The text of an interval is for its form, and not for a map: a server can answer it with
 * the map of its default time. For a time in the interval, write a text in the same form,
 * such as `1960` for `1952/2026/P1Y`.
 *
 * It also reads the basic format of ISO 8601, such as `19181231`, for which `timesOf` gives
 * `undefined`. The dates are as those of `timesOf`: UTC without a zone, and the first moment
 * of a time that is shorter than a second.
 *
 * @param dimension - The dimension, from a layer that {@link resolveLayer} gives.
 * @returns The times and intervals, in the order of the server, or `undefined` when the
 * dimension is not one of time, has no times, or has something that is not a date, such as
 * `current`.
 *
 * @example
 * ```ts
 * import { listedTimesOf } from "@wms-ts/parser";
 *
 * const dimension = layer.Dimension?.find(({ name }) => name === "time");
 * for (const { text, time } of (dimension && listedTimesOf(dimension)) ?? []) {
 *   if (time instanceof Date) {
 *     // Show `time`, and pass `text` as the `time` of getMapUrl of @wms-ts/request.
 *     console.log(time.getUTCFullYear(), text);
 *   }
 * }
 * ```
 */
export function listedTimesOf(dimension: Dimension): readonly ListedTime[] | undefined {
  return timeItems(dimension, anyMomentOf);
}
