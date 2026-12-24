/** Reads the exports of each package's entry point with the TypeScript API. */
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Node, SourceFile } from "typescript/ast";
import { API, type Checker, type Project, SymbolFlags } from "typescript/sync";

import { docOf } from "./doc-comment.ts";
import { membersOf } from "./members.ts";
import type { ApiExport, ApiPackage, ApiPackageEntry, ExtractApiOptions } from "./model.ts";
import { kindOf, signatureOf, statementOf } from "./signature.ts";

/**
 * Reads the exports of each package's `src/index.ts`, with one TypeScript
 * program for all of them.
 */
export function extractApi(
  entries: readonly ApiPackageEntry[],
  options: ExtractApiOptions,
): ApiPackage[] {
  const api = new API({ cwd: options.root });
  try {
    const config = api.parseConfigFile(path.join(options.root, "tsconfig.json"));
    const indexFiles = entries.map((entry) => path.join(options.root, entry.dir, "src/index.ts"));
    const program = api.createProgram(indexFiles, config.options);
    const project = program.getProject();
    return entries.map((entry, index) => {
      const file = indexFiles[index] ?? "";
      const sourceFile = program.getSourceFile(file);
      if (sourceFile === undefined) {
        throw new Error(`${file} is not in the program`);
      }
      return {
        name: entry.name,
        slug: entry.slug,
        description: packageDescription(path.join(options.root, entry.dir)),
        exports: exportsOf(sourceFile, project, entry, options.root),
      };
    });
  } finally {
    api.close();
  }
}

function packageDescription(dir: string): string {
  const json: unknown = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const description: unknown =
    typeof json === "object" && json !== null ? Reflect.get(json, "description") : undefined;
  return typeof description === "string" ? description : "";
}

function exportsOf(
  sourceFile: SourceFile,
  project: Project,
  entry: ApiPackageEntry,
  root: string,
): ApiExport[] {
  const checker: Checker = project.checker;
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (moduleSymbol === undefined) {
    return [];
  }
  const categories = new Map(
    Object.entries(entry.categories ?? {}).map(([file, name]) => [
      path.join(root, entry.dir, file),
      name,
    ]),
  );
  const result: ApiExport[] = [];
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const target =
      (symbol.flags & SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol);
    const declarations = target.declarations.flatMap((handle): Node[] => {
      const node = handle.resolve(project);
      return node === undefined ? [] : [node];
    });
    const first = declarations[0];
    if (first === undefined) {
      continue;
    }
    const file = first.getSourceFile();
    const statement = statementOf(first);
    const category = categories.get(file.fileName);
    result.push({
      name: symbol.name,
      kind: kindOf(first),
      ...(category === undefined ? {} : { category }),
      signature: signatureOf(declarations, file, checker, target),
      doc: docOf(declarations.map(statementOf), file),
      members: membersOf(first, file),
      source: {
        file: path.relative(root, file.fileName).split(path.sep).join("/"),
        line: file.getLineAndCharacterOfPosition(statement.getStart(file)).line + 1,
      },
    });
  }
  return result;
}
