/** The public members of an exported interface or class. */
import type { Node, SourceFile } from "typescript/ast";
import { getCombinedModifierFlags, ModifierFlags } from "typescript/ast";
import {
  isClassDeclaration,
  isConstructorDeclaration,
  isInterfaceDeclaration,
  isMethodDeclaration,
} from "typescript/ast/is";

import { docOf, stripDocComments } from "./doc-comment.ts";
import type { ApiMember } from "./model.ts";
import { sourceText } from "./signature.ts";

export function membersOf(node: Node, file: SourceFile): ApiMember[] {
  if (!isInterfaceDeclaration(node) && !isClassDeclaration(node)) {
    return [];
  }
  const members: ApiMember[] = [];
  for (const member of node.members) {
    const flags = getCombinedModifierFlags(member);
    if ((flags & (ModifierFlags.Private | ModifierFlags.Protected)) !== 0) {
      continue;
    }
    const name = isConstructorDeclaration(member) ? "constructor" : memberName(member, file);
    if (name.startsWith("#")) {
      continue;
    }
    const body =
      isConstructorDeclaration(member) || isMethodDeclaration(member) ? member.body : undefined;
    const text = sourceText(member, file, body === undefined ? member.end : body.pos);
    members.push({
      name,
      signature: stripDocComments(text).trim().replace(/[;,]$/, "").replace(/\s+/g, " "),
      doc: docOf([member], file),
    });
  }
  return members;
}

/** A member's name as written, from the text between its modifiers and its type. */
function memberName(member: Node, file: SourceFile): string {
  const text = stripDocComments(sourceText(member, file));
  const match =
    /^(?:(?:readonly|static|public|abstract|declare|override|accessor|get|set|async)\s+)*(\[[^\]]*\]|#?[\w$]+|"[^"]*"|'[^']*')/.exec(
      text.trim(),
    );
  return match?.[1] ?? "";
}
