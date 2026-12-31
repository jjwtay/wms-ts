import { momentOf } from "./moment.js";

/** A date of the basic format of ISO 8601, which has no separators, with or without a time. */
const BASIC =
  /^(\d{4})(\d\d)(\d\d)(?:(T\d\d)(?:(\d\d)(?:(\d\d(?:\.\d+)?))?)?(?:(Z)|([+-]\d\d)(\d\d))?)?$/;

/** As `momentOf`, and also for the basic format: `19181231`, `19181231T0930Z`. */
export function anyMomentOf(text: string): number {
  const match = BASIC.exec(text.trim());
  if (match === null) {
    return momentOf(text);
  }
  const [, year, month, day, hour = "", minute, second, utc = "", zoneHour, zoneMinute] = match;
  const time = [hour, minute, second].filter((part) => part !== undefined).join(":");
  const zone = zoneHour === undefined ? utc : `${zoneHour}:${zoneMinute}`;
  return momentOf(`${year}-${month}-${day}${time}${zone}`);
}
