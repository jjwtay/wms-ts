/** A package's page of the reference, in VitePress Markdown. */
import { linkify } from "./linkify.ts";
import type { ApiExport, ApiExportKind, ApiPackage, RenderApiOptions } from "./model.ts";
import { plainText } from "./plain-text.ts";
import { renderExport } from "./render-export.ts";
import { isGenerated } from "./undocumented.ts";

const KIND_SECTIONS: readonly (readonly [ApiExportKind, string])[] = [
  ["function", "Functions"],
  ["class", "Classes"],
  ["variable", "Constants"],
  ["interface", "Interfaces"],
  ["type", "Types"],
];

/** Writes a package's API reference page, in VitePress Markdown. */
export function renderApiPage(
  pkg: ApiPackage,
  all: readonly ApiPackage[],
  options: RenderApiOptions,
): string {
  const owners = new Map<string, ApiPackage>();
  for (const other of all) {
    for (const entry of other.exports) {
      if (!owners.has(entry.name) || other === pkg) {
        owners.set(entry.name, other);
      }
    }
  }
  const link = (text: string): string => linkify(text, pkg, owners);
  const sourceUrl = (source: ApiExport["source"]): string =>
    `${options.repository}/blob/${options.branch ?? "main"}/${source.file}#L${source.line}`;

  const sections: string[] = [`# ${pkg.name}`, pkg.description];
  const groups: (readonly [string, readonly ApiExport[]])[] = KIND_SECTIONS.map(
    ([kind, title]) =>
      [
        title,
        pkg.exports.filter((entry) => entry.category === undefined && entry.kind === kind),
      ] as const,
  );
  const categories = [
    ...new Set(
      pkg.exports.flatMap((entry) => (entry.category === undefined ? [] : [entry.category])),
    ),
  ];
  for (const category of categories) {
    groups.push([category, pkg.exports.filter((entry) => entry.category === category)]);
  }
  for (const [title, entries] of groups) {
    if (entries.length === 0) {
      continue;
    }
    sections.push(`## ${title}`);
    for (const entry of entries) {
      const text = isGenerated(entry) ? (doc: string): string => link(plainText(doc)) : link;
      sections.push(...renderExport(entry, text, sourceUrl(entry.source)));
    }
  }
  return `${sections.filter((section) => section !== "").join("\n\n")}\n`;
}
