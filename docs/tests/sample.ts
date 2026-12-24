/** The fixture package the API reference tests read, and how they look into it. */
import { fileURLToPath } from "node:url";

import { type ApiExport, type ApiPackage, extractApi } from "../scripts/api.ts";

export const ROOT: string = fileURLToPath(new URL("../../", import.meta.url));
export const REPOSITORY = "https://github.com/jjwtay/wms-ts";

const SAMPLE = {
  name: "@example/sample",
  slug: "sample",
  dir: "docs/tests/fixtures/sample",
} as const;

/** Extracts the API of the fixture package. */
export function extractSample(): ApiPackage {
  const [extracted] = extractApi([SAMPLE], { root: ROOT });
  if (extracted === undefined) {
    throw new Error("no package extracted");
  }
  return extracted;
}

/** The export of `pkg` called `name`. */
export function exportOf(pkg: ApiPackage, name: string): ApiExport {
  const found = pkg.exports.find((entry) => entry.name === name);
  if (found === undefined) {
    throw new Error(`${name} is not exported`);
  }
  return found;
}
