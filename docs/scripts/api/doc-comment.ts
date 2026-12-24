/** Reading doc comments as written: the summary, and each block tag. */
import type { Node, SourceFile } from "typescript/ast";

import type { ApiDoc } from "./model.ts";

/** `text` without the doc comments inside it. */
export function stripDocComments(text: string): string {
  return text
    .replace(/^[ \t]*\/\*\*[\s\S]*?\*\/[ \t]*\r?\n/gm, "")
    .replace(/\/\*\*[\s\S]*?\*\/[ \t]*/g, "");
}

/** The last doc comment before the first of `nodes` that has one. */
export function docOf(nodes: readonly Node[], file: SourceFile): ApiDoc {
  for (const node of nodes) {
    const leading = file.text.slice(node.pos, node.getStart(file));
    const comments = [...leading.matchAll(/\/\*\*([\s\S]*?)\*\//g)];
    const last = comments.at(-1)?.[1];
    if (last !== undefined) {
      return parseDocComment(last);
    }
  }
  return { summary: "", tags: [] };
}

/** Splits the inside of a `/** … *\/` comment into its summary and block tags. */
function parseDocComment(body: string): ApiDoc {
  const lines = body.split(/\r?\n/).map((line) => line.replace(/^\s*\* ?/, ""));
  const summary: string[] = [];
  const tags: { name: string; lines: string[] }[] = [];
  let fenced = false;
  for (const line of lines) {
    const [before, ...starts] = fenced ? [line] : splitTags(line);
    (tags.at(-1)?.lines ?? summary).push(before ?? "");
    for (const start of starts) {
      tags.push({ name: start.name, lines: [start.text] });
    }
    if (line.trim().startsWith("```")) {
      fenced = !fenced;
    }
  }
  return {
    summary: summary.join("\n").trim(),
    tags: tags.map((tag) => ({ name: tag.name, text: tag.lines.join("\n").trim() })),
  };
}

/**
 * Splits a comment line where block tags start: an `@name` at the start of
 * the line or after whitespace, outside inline code, as TypeScript reads them.
 * Returns the text before the first tag, then each tag with its text.
 */
function splitTags(line: string): [string, ...{ readonly name: string; readonly text: string }[]] {
  const starts: { index: number; name: string; end: number }[] = [];
  let inCode = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === "`") {
      inCode = !inCode;
    } else if (char === "@" && !inCode && (index === 0 || /\s/.test(line[index - 1] ?? ""))) {
      const name = /^@([A-Za-z]\w*)/.exec(line.slice(index))?.[1];
      if (name !== undefined) {
        starts.push({ index, name, end: index + 1 + name.length });
      }
    }
  }
  const first = starts[0];
  const before = first === undefined ? line : line.slice(0, first.index).trimEnd();
  return [
    before,
    ...starts.map((start, i) => ({
      name: start.name,
      text: line.slice(start.end, starts[i + 1]?.index ?? line.length).trim(),
    })),
  ];
}
