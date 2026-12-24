/** Links between the pages of the reference, from `{@link}` tags. */
import type { ApiPackage } from "./model.ts";

/** Turns `{@link Name}`, `{@link Name.member}` and `{@link Name | label}` into links. */
export function linkify(
  text: string,
  pkg: ApiPackage,
  owners: ReadonlyMap<string, ApiPackage>,
): string {
  return text.replace(
    /\{@link(?:code|plain)?\s+([^\s|}]+)(?:\s*\|\s*([^}]+)|\s+([^}]+))?\}/g,
    (_match, target: string, piped: string | undefined, spaced: string | undefined) => {
      const label = (piped ?? spaced)?.trim();
      if (/^https?:\/\//.test(target)) {
        return `[${label ?? target}](${target})`;
      }
      const owner = owners.get(target.split(".")[0] ?? target);
      const rendered = label ?? `\`${target}\``;
      if (owner === undefined) {
        return rendered;
      }
      const anchor = target.split(".")[0] ?? target;
      return owner === pkg
        ? `[${rendered}](#${anchor})`
        : `[${rendered}](/api/${owner.slug}#${anchor})`;
    },
  );
}
