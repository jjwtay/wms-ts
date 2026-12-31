import type { Dimension } from "@wms-ts/wms130";

import type { TimeInterval } from "../types.js";
import { momentOf } from "./moment.js";
import { timeItems } from "./time-items.js";

/**
 * Gives the times of a dimension of time, for a slider or a list to choose from. Its text
 * can be one time, a list, or intervals such as `2024-01-01/2024-12-31/P1D`. For another
 * dimension, such as the elevation, use {@link valuesOf}.
 *
 * An interval is given as it is, with its period as written. Its times are not listed,
 * since there can be millions.
 *
 * A time without a zone is taken as UTC. One that is shorter than a second stands for
 * its first moment. For the time of a map, use the texts of {@link listedTimesOf}: some
 * servers want a time just as they write it, and draw another map for a `Date`.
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
 *   console.log(item instanceof Date ? item : [item.start, item.end, item.period]);
 * }
 * ```
 */
export function timesOf(dimension: Dimension): readonly (Date | TimeInterval)[] | undefined {
  return timeItems(dimension, momentOf)?.map(({ time }) => time);
}
