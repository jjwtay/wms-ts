/** Generates a target's parse and build functions from its types with `@xmlez/xml-docs`. */
import path from "node:path";

import { generate } from "@xmlez/xml-docs";

import { usePackageImport } from "./package-import.ts";
import { type GenerateTarget, TYPES_PACKAGE } from "./targets.ts";

/**
 * The parser module of `target`, read from its types module on disk. Throws
 * when the annotations of the types have errors.
 */
export function generateParserModule(target: GenerateTarget, root: string): string {
  const { code, diagnostics } = generate({
    cwd: root,
    files: [path.join(root, target.types)],
    outFile: path.join(root, target.parser),
  });
  if (diagnostics.length > 0) {
    const messages = diagnostics.map(
      (diagnostic) =>
        `${diagnostic.file}:${diagnostic.line}:${diagnostic.column} ${diagnostic.message}`,
    );
    throw new Error(`${target.types} has annotation errors:\n  ${messages.join("\n  ")}`);
  }
  const relative = path.posix.relative(path.posix.dirname(target.parser), target.types);
  return usePackageImport(code, relative.replace(/\.ts$/, ".js"), TYPES_PACKAGE);
}
