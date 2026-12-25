import type { AxisOrder } from "../types.js";

/** Codes that follow each other, all with the same order. */
export interface OrderRun {
  readonly first: number;
  readonly last: number;
  readonly order: AxisOrder;
}

/** The digit A is 65 in ASCII. Those of `north-east` begin 13 after it, with N. */
const FIRST_DIGIT = 65;
const BASE = 13;

/**
 * The runs of codes in `table`: how many codes are left out before each, and how
 * long it is. `scripts/generate/order-table.ts` writes it, and has the details.
 */
export function orderRunsOf(table: string): readonly OrderRun[] {
  let next = 0;
  return Array.from(
    table.matchAll(/([0-9a-z]*)([A-M]+|[N-Z]+)/g),
    ([, skipped = "", letters = ""]) => {
      const first = next + (skipped === "" ? 0 : Number.parseInt(skipped, 36));
      let length = 0;
      for (const letter of letters) {
        length = length * BASE + ((letter.charCodeAt(0) - FIRST_DIGIT) % BASE);
      }
      const last = first + length;
      next = last + 1;
      return { first, last, order: letters < "N" ? "east-north" : "north-east" };
    },
  );
}

/** The order that `runs` have for `code`. */
export function orderIn(runs: readonly OrderRun[], code: number): AxisOrder | undefined {
  return runs.find(({ first, last }) => code >= first && code <= last)?.order;
}
