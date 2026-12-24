/**
 * The schemas are committed under `schemas/<host>/<path>`, unmodified: every
 * location a schema is loaded from, including the ones it imports by URL, is
 * read from that copy. The exceptions are in `downloaded-schemas.ts`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

/** The file under `schemasDir`, laid out by URL, holding the copy of the schema at the URL `location`. */
export function vendoredSchemaPath(location: string, schemasDir: string): string {
  if (!/^https?:\/\//.test(location)) {
    throw new Error(`Schema location "${location}" is not an http(s) URL`);
  }
  const url = new URL(location);
  return path.join(schemasDir, url.host, ...url.pathname.split("/"));
}

/** A `load` function for `@xmlez/xsd-codegen` that reads the vendored copies. */
export function vendoredSchemaLoader(schemasDir: string): (location: string) => Promise<string> {
  return (location) => readFile(vendoredSchemaPath(location, schemasDir), "utf8");
}
