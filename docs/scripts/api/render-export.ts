/** One export of a page of the reference, in VitePress Markdown. */
import type { ApiExport, ApiMember, ApiTag } from "./model.ts";

/** The Markdown blocks of an export: its heading, documentation, signature and members. */
export function renderExport(
  entry: ApiExport,
  link: (text: string) => string,
  source: string,
): string[] {
  // VitePress slugifies headings and link hashes alike, so `#Name` links find `### Name`.
  const parts: string[] = [`### ${entry.name}`];
  const tags = (name: string): ApiTag[] => entry.doc.tags.filter((tag) => tag.name === name);
  if (entry.doc.summary !== "") {
    parts.push(link(entry.doc.summary));
  }
  for (const remark of tags("remarks")) {
    parts.push(link(remark.text));
  }
  for (const deprecated of tags("deprecated")) {
    parts.push(`::: warning Deprecated\n${link(deprecated.text)}\n:::`);
  }
  parts.push(fence(entry.signature));
  const parameters = [...tags("typeParam"), ...tags("param")];
  if (parameters.length > 0) {
    const rows = parameters.map((tag) => {
      const [, name = "", description = ""] = /^(\S+)\s*(?:-\s*)?([\s\S]*)$/.exec(tag.text) ?? [];
      return `| \`${name}\` | ${tableCell(link(description))} |`;
    });
    parts.push(
      ["**Parameters:**", "", "| Parameter | Description |", "| --- | --- |", ...rows].join("\n"),
    );
  }
  for (const returns of tags("returns")) {
    parts.push(`**Returns:** ${link(returns.text)}`);
  }
  for (const throws of tags("throws")) {
    parts.push(`**Throws:** ${link(throws.text)}`);
  }
  if (entry.members.length > 0) {
    const title = entry.kind === "class" ? "**Members:**" : "**Properties:**";
    parts.push(
      [title, "", ...entry.members.map((member) => renderMember(member, link))].join("\n"),
    );
  }
  for (const example of tags("example")) {
    const code = example.text.startsWith("```") ? example.text : fence(example.text);
    parts.push(`**Example:**\n\n${code}`);
  }
  const see = tags("see").map((tag) => link(tag.text));
  if (see.length > 0) {
    parts.push(`**See also:** ${see.join(", ")}`);
  }
  parts.push(`[Source](${source})`);
  return parts;
}

function renderMember(member: ApiMember, link: (text: string) => string): string {
  const defaults = member.doc.tags.filter(
    (tag) => tag.name === "defaultValue" || tag.name === "default",
  );
  const text = [
    member.doc.summary,
    ...defaults.map((tag) => `Default: ${tag.text.replace(/\.$/, "")}.`),
  ]
    .filter((part) => part !== "")
    .join(" ");
  const item = `- \`${member.signature}\``;
  return text === "" ? item : `${item}: ${link(text).replace(/\n/g, "\n  ")}`;
}

function fence(code: string): string {
  return `\`\`\`ts\n${code}\n\`\`\``;
}

function tableCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n+/g, " ");
}
