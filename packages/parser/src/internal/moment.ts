/** A time of ISO 8601 as WMS has it, from a year to a part of a second. */
const TIME =
  /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:T(\d\d)(?::(\d\d)(?::(\d\d)(?:\.(\d+))?)?)?(Z|[+-]\d\d:\d\d)?)?)?)?$/;

/** The first moment of `text` in milliseconds, or `NaN` when it is not a time. */
export function momentOf(text: string): number {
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
