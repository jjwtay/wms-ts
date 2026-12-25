/**
 * Adds to a DTD what servers use and it does not have. The DTD of WMS 1.0.0 lets each
 * server do so in its own document, and those additions are not in the generated types.
 */

/** Texts of a DTD, each with the one that takes its place. */
export type DtdChanges = readonly (readonly [text: string, replacement: string])[];

/** `dtd` with `changes`. Throws when one of the texts is not in it exactly once. */
export function changeDtd(dtd: string, changes: DtdChanges): string {
  let changed = dtd;
  for (const [text, replacement] of changes) {
    const parts = changed.split(text);
    if (parts.length !== 2) {
      throw new Error(
        `The DTD has to have this once, and has it ${parts.length - 1} times: ${text}`,
      );
    }
    changed = parts.join(replacement);
  }
  return changed;
}
