/** Writes the reference under `docs/api/`. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { extractApi } from "./extract.ts";
import type { ApiPackage, ApiPackageEntry } from "./model.ts";
import { API_PACKAGES, REPOSITORY } from "./packages.ts";
import { renderApiPage } from "./render.ts";
import { undocumented } from "./undocumented.ts";

/** Writes `docs/api/<slug>.md` for every package and an index page. */
export async function writeApiDocs(
  root: string,
  entries: readonly ApiPackageEntry[] = API_PACKAGES,
): Promise<{ readonly packages: readonly ApiPackage[]; readonly missing: readonly string[] }> {
  const packages = extractApi(entries, { root });
  const out = path.join(root, "docs/api");
  await mkdir(out, { recursive: true });
  for (const pkg of packages) {
    await writeFile(
      path.join(out, `${pkg.slug}.md`),
      renderApiPage(pkg, packages, { repository: REPOSITORY }),
    );
  }
  const intro = await readFile(path.join(root, "docs/scripts/api-index.md"), "utf8");
  const list = packages
    .map((pkg) => `- [\`${pkg.name}\`](./${pkg.slug}): ${pkg.description}`)
    .join("\n");
  await writeFile(path.join(out, "index.md"), `${intro.trimEnd()}\n\n${list}\n`);
  const missing = packages.flatMap((pkg) =>
    undocumented(pkg).map((name) => `${pkg.name}: ${name}`),
  );
  return { packages, missing };
}
