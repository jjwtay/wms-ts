/**
 * Warnings of `@xmlez/xsd-codegen` say what the types cannot represent. Those
 * that are known and accepted are listed with their target; any other stops
 * the generation.
 */

/** A warning, as `@xmlez/xsd-codegen` gives it. */
export interface SchemaWarning {
  readonly location?: string | undefined;
  readonly message: string;
}

/**
 * Throws when `warnings` has one whose message is not in `known`, or when one
 * of `known` is not among them, so that the list does not outlive its reason.
 */
export function checkWarnings(
  schema: string,
  warnings: readonly SchemaWarning[],
  known: readonly string[],
): void {
  const unknown = warnings.filter(({ message }) => !known.includes(message));
  if (unknown.length > 0) {
    const lines = unknown.map(({ location, message }) => `${location ?? schema}: ${message}`);
    throw new Error(`${schema} has warnings:\n  ${lines.join("\n  ")}`);
  }
  const gone = known.filter((text) => !warnings.some(({ message }) => message === text));
  if (gone.length > 0) {
    throw new Error(`${schema} no longer has the warning, remove it: ${gone.join("; ")}`);
  }
}
