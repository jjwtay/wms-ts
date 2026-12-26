/**
 * The units that are committed, in `data/epsg/units.txt`: a line with their source, one with
 * the meters of each unit, and one for each run of codes with the same unit.
 */
import { extractText, readExtract, readRuns } from "./code-runs.ts";

export interface Units {
  /** How many meters each unit has, by its name. */
  readonly meters: ReadonlyMap<string, number>;
  /** The name of the unit of each code. */
  readonly codes: ReadonlyMap<number, string>;
}

/** The text of the extract. */
export function unitExtract({ meters, codes }: Units, source: string): string {
  return extractText(
    source,
    Array.from(meters, ([name, size]) => `${name} = ${size}`),
    codes,
  );
}

/** What {@link unitExtract} has written. */
export function readUnitExtract(text: string): Units & { readonly source: string } {
  const { source, comments, lines, firstLine } = readExtract(text, "the units");
  const meters = new Map<string, number>();
  for (const [index, comment] of comments.entries()) {
    const [, name, size] = /^(.+) = ([0-9.e+-]+)$/.exec(comment) ?? [];
    if (name === undefined || !(Number(size) > 0)) {
      throw new Error(`Line ${index + 2} is not one of a unit: "${comment}"`);
    }
    meters.set(name, Number(size));
  }
  const isUnit = (value: string): value is string => meters.has(value);
  return { source, meters, codes: readRuns(lines, firstLine, isUnit) };
}
