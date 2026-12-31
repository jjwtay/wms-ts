import type { ListedTime } from "../types.js";
import { anyMomentOf } from "./any-moment.js";

/** The zone at the end of a time. A date alone never ends like this. */
const ZONE = /(?:Z|([+-])(\d\d):?(\d\d))$/;

/**
 * Writes a date in the form that the server uses for a listed time, to ask for the map of a
 * time in an interval: `1960` for `1952/2026/P1Y`, `19601231` for `19521231/20101231/P1Y`.
 * Some servers draw another map for `1960-01-01T00:00:00Z`, without an error.
 *
 * What the form has no place for is left out: a day in June of 1960 is `1960` too. The date
 * is written in the zone of the form, and in UTC when it has none. When the start and the end
 * of an interval have different forms, it is that of the start.
 *
 * It does not check that the server has the time. In an interval with a period, that is the
 * start and each time that is a number of periods after it.
 *
 * @param time - The date to write.
 * @param listed - The time or interval whose form it gets, from {@link listedTimesOf}.
 * @returns The text, for the `time` of getMapUrl of `@wms-ts/request`.
 * @throws `RangeError` when `time` is not valid or not in the years 0 to 9999, or when the
 * text of `listed` is not a time.
 *
 * @example
 * ```ts
 * import { listedTimesOf, timeTextOf } from "@wms-ts/parser";
 *
 * const [years] = listedTimesOf(dimension) ?? []; // "1952/2026/P1Y"
 * const time = years && timeTextOf(new Date("1960-06-15"), years); // "1960"
 * ```
 */
export function timeTextOf(time: Date, listed: ListedTime): string {
  const [start = ""] = listed.text.split("/");
  const form = start.trim();
  if (Number.isNaN(anyMomentOf(form))) {
    throw new RangeError(`"${listed.text}" is not the text of a time`);
  }
  const [zone = "", sign = "+", hours = "0", minutes = "0"] = ZONE.exec(form) ?? [];
  const offset = Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes));
  const local = new Date(time.getTime() + offset * 60_000);
  const year = local.getUTCFullYear();
  if (!(year >= 0 && year <= 9999)) {
    throw new RangeError("The time has to be a valid Date in the years 0 to 9999");
  }
  // From the year to the milliseconds, in the order in which every form has them.
  const digits = local.toISOString().replace(/\D/g, "");
  let index = 0;
  const text = form.slice(0, form.length - zone.length);
  return text.replace(/\d/g, () => digits[index++] ?? "0") + zone;
}
