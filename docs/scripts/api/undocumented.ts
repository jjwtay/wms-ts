/** The rule that every export has a doc comment, and its one exception. */
import type { ApiExport, ApiPackage } from "./model.ts";

/**
 * Whether an export is declared in a generated module (`src/generated/`).
 * Those are written by `@xmlez/xsd-codegen` from schemas that document only
 * some of their components, so they are listed without a description.
 */
export function isGenerated(entry: ApiExport): boolean {
  return entry.source.file.includes("/src/generated/");
}

/** The names of hand-written exports that have no doc comment. */
export function undocumented(pkg: ApiPackage): string[] {
  return pkg.exports
    .filter((entry) => entry.doc.summary === "" && !isGenerated(entry))
    .map((entry) => entry.name);
}
