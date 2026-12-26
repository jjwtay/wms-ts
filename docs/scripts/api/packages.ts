/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order: every package that is published. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@wms-ts/epsg", slug: "epsg", dir: "packages/epsg" },
  { name: "@wms-ts/feature-info", slug: "feature-info", dir: "packages/feature-info" },
  { name: "@wms-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@wms-ts/request", slug: "request", dir: "packages/request" },
  { name: "@wms-ts/wms100", slug: "wms100", dir: "packages/wms100" },
  { name: "@wms-ts/wms111", slug: "wms111", dir: "packages/wms111" },
  { name: "@wms-ts/wms130", slug: "wms130", dir: "packages/wms130" },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/wms-ts";
