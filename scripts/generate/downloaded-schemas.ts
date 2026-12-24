/**
 * Schemas that do not say that a copy may be kept in this repository. They are
 * downloaded from their publisher when the types are generated, and kept in a
 * cache that is not committed. The SHA-256 of each is pinned, so that the
 * generated code cannot change because the publisher changed the file.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { vendoredSchemaPath } from "./vendored-schemas.ts";

/** The SHA-256 of each downloaded schema, by its URL as a target or an import spells it. */
export const DOWNLOADED_SCHEMAS: Readonly<Record<string, string>> = {
  // XLink and the xml: attributes, of the W3C. The files state no terms.
  "http://www.w3.org/1999/xlink.xsd":
    "c3dbbaa28b884377ecd4a6c49d1f12566d8227cb0dce8ced10c0f66f8fa266e3",
  "http://www.w3.org/2001/xml.xsd":
    "61960fb3131e38022caad5360e2f33a3382578ab3c80cd58bd74320ede61b20c",
};

const TIMEOUT_MS = 30_000;

function hashOf(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

async function readIfPresent(file: string): Promise<Buffer | undefined> {
  try {
    return await readFile(file);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

async function get(location: string, download: typeof fetch): Promise<Buffer> {
  try {
    const response = await download(location, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not download ${location}: ${reason}`, { cause: error });
  }
}

/**
 * The schema at the URL `location`, from `cacheDir` when it is there and
 * otherwise downloaded into it. Throws when the file does not have the hash
 * `sha256`.
 */
export async function downloadedSchema(
  location: string,
  sha256: string,
  cacheDir: string,
  download: typeof fetch = fetch,
): Promise<string> {
  const file = vendoredSchemaPath(location, cacheDir);
  const cached = await readIfPresent(file);
  if (cached !== undefined && hashOf(cached) === sha256) {
    return cached.toString("utf8");
  }
  const content = await get(location, download);
  const actual = hashOf(content);
  if (actual !== sha256) {
    throw new Error(`${location} has changed: expected SHA-256 ${sha256}, got ${actual}`);
  }
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return content.toString("utf8");
}
