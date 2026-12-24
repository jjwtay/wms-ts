/**
 * `@xmlez/xml-docs` imports the annotated types by a path relative to the
 * module it writes. The parsers live in another package than their types, so
 * that import is rewritten to the types package's name.
 */

/** `code` with its one import of `relativeSpecifier` importing `packageName` instead. */
export function usePackageImport(
  code: string,
  relativeSpecifier: string,
  packageName: string,
): string {
  const quoted = `from "${relativeSpecifier}"`;
  const count = code.split(quoted).length - 1;
  if (count !== 1) {
    throw new Error(`expected exactly one import of "${relativeSpecifier}", found ${count}`);
  }
  return code.replace(quoted, `from "${packageName}"`);
}
