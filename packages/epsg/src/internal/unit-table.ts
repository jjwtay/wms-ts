/** Codes that follow each other, all with the same unit. */
export interface UnitRun {
  readonly first: number;
  readonly last: number;
  /** Which of the units it is, from 0. */
  readonly unit: number;
}

const FIRST_UNIT = 65;

/**
 * The runs of codes in `table`: how many codes are left out before each, a letter for its unit,
 * and how long it is. `scripts/generate/unit-table.ts` writes it, and has the details.
 */
export function unitRunsOf(table: string): readonly UnitRun[] {
  let next = 0;
  return Array.from(
    table.matchAll(/([0-9a-z]*)([A-Z])(?:([0-9a-z]+)\.)?/g),
    ([, skipped = "", letter = "", length = "0"]) => {
      const first = next + (skipped === "" ? 0 : Number.parseInt(skipped, 36));
      const last = first + Number.parseInt(length, 36);
      next = last + 1;
      return { first, last, unit: letter.charCodeAt(0) - FIRST_UNIT };
    },
  );
}

/** The size that `runs` have for the unit of `code`, of those in `meters`. */
export function unitIn(
  runs: readonly UnitRun[],
  meters: readonly number[],
  code: number,
): number | undefined {
  const run = runs.find(({ first, last }) => code >= first && code <= last);
  return run === undefined ? undefined : meters[run.unit];
}
