/**
 * Writes units as a short text, which `unitRunsOf` of `@wms-ts/epsg` reads.
 *
 * Each run of codes that follow each other and have the same unit is the number of codes
 * that are left out before it, in base 36 and lowercase, or nothing for none, and then the
 * letter of the unit: A for the first. For more than one code, its length less one
 * follows in base 36, with a period.
 */
import { codeRunsOf } from "./code-runs.ts";
import type { Units } from "./unit-extract.ts";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The table of `units`, and the meters of each letter. */
export function unitTableOf({ meters, codes }: Units): {
  readonly meters: readonly number[];
  readonly runs: string;
} {
  if (meters.size > LETTERS.length) {
    throw new Error(`There are ${meters.size} units, and only letters for ${LETTERS.length}`);
  }
  const names = [...meters.keys()];
  let next = 0;
  const runs = codeRunsOf(codes).map(({ first, last, value }) => {
    const skipped = first === next ? "" : (first - next).toString(36);
    next = last + 1;
    const length = first === last ? "" : `${(last - first).toString(36)}.`;
    return `${skipped}${LETTERS.charAt(names.indexOf(value))}${length}`;
  });
  return { meters: [...meters.values()], runs: runs.join("") };
}
