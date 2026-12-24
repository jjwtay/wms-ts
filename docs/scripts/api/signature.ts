/** The declaration of an export as the reference shows it: without body or doc comments. */
import type { Node, SourceFile } from "typescript/ast";
import {
  isClassDeclaration,
  isFunctionDeclaration,
  isInterfaceDeclaration,
  isVariableDeclaration,
} from "typescript/ast/is";
import type { Checker, Symbol as TsSymbol } from "typescript/sync";

import { stripDocComments } from "./doc-comment.ts";
import type { ApiExportKind } from "./model.ts";

export function kindOf(node: Node): ApiExportKind {
  if (isFunctionDeclaration(node)) {
    return "function";
  }
  if (isClassDeclaration(node)) {
    return "class";
  }
  if (isVariableDeclaration(node)) {
    return "variable";
  }
  if (isInterfaceDeclaration(node)) {
    return "interface";
  }
  return "type";
}

/** The node a declaration's doc comment is attached to: a variable's statement. */
export function statementOf(node: Node): Node {
  return isVariableDeclaration(node) ? (node.parent.parent ?? node) : node;
}

export function sourceText(node: Node, file: SourceFile, end: number = node.end): string {
  return file.text.slice(node.getStart(file), end);
}

/** Drops `export`, `default` and `declare`, and the doc comments inside. */
function cleanDeclaration(text: string): string {
  return stripDocComments(text.replace(/^(?:(?:export|default|declare)\s+)+/, "")).trim();
}

export function signatureOf(
  declarations: readonly Node[],
  file: SourceFile,
  checker: Checker,
  symbol: TsSymbol,
): string {
  const first = declarations[0];
  if (first === undefined) {
    return "";
  }
  if (isFunctionDeclaration(first)) {
    const overloads = declarations.filter(
      (node) => isFunctionDeclaration(node) && node.body === undefined,
    );
    return (overloads.length > 0 ? overloads : [first])
      .map((node) =>
        cleanDeclaration(
          isFunctionDeclaration(node) && node.body !== undefined
            ? sourceText(node, file, node.body.pos)
            : sourceText(node, file),
        ).replace(/;$/, ""),
      )
      .join("\n");
  }
  if (isVariableDeclaration(first)) {
    const type =
      first.type === undefined
        ? checker.typeToString(checker.getTypeOfSymbol(symbol))
        : sourceText(first.type, file);
    return `const ${first.name.getText(file)}: ${type}`;
  }
  if (isClassDeclaration(first)) {
    const text = sourceText(first, file);
    const open = first.members.pos - first.getStart(file);
    return cleanDeclaration(text.slice(0, open).replace(/\{\s*$/, ""));
  }
  return cleanDeclaration(sourceText(first, file));
}
