/**
 * Writes axis orders as a short text, which `orderRunsOf` of `@wms-ts/epsg` reads.
 *
 * Each run of codes that follow each other and have the same order is the number
 * of codes that are left out before it, in base 36 and lowercase, or nothing for
 * none, and then its length less one, in base 13: with the digits A to M for
 * `east-north`, and N to Z for `north-east`.
 */
import type { AxisOrder } from "./axis-orders.ts";
import { codeRunsOf } from "./code-runs.ts";

const DIGITS: Readonly<Record<AxisOrder, string>> = {
  "east-north": "ABCDEFGHIJKLM",
  "north-east": "NOPQRSTUVWXYZ",
};

function lettersOf(value: number, digits: string): string {
  const rest = Math.floor(value / digits.length);
  return (rest === 0 ? "" : lettersOf(rest, digits)) + digits.charAt(value % digits.length);
}

/** The table of `orders`. */
export function orderTableOf(orders: ReadonlyMap<number, AxisOrder>): string {
  let next = 0;
  return codeRunsOf(orders)
    .map(({ first, last, value }) => {
      const skipped = first === next ? "" : (first - next).toString(36);
      next = last + 1;
      return skipped + lettersOf(last - first, DIGITS[value]);
    })
    .join("");
}
