/**
 * Schemas that do not say that a copy may be kept in this repository. They are
 * downloaded from their publisher when the types are generated, and kept in a
 * cache that is not committed. The SHA-256 of each is pinned, so that the
 * generated code cannot change because the publisher changed the file.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout } from "node:timers/promises";

import { vendoredSchemaPath } from "./vendored-schemas.ts";

/** The SHA-256 of each downloaded schema, by its URL as a target or an import spells it. */
export const DOWNLOADED_SCHEMAS: Readonly<Record<string, string>> = {
  // XLink and the xml: attributes, of the W3C. The files state no terms.
  "http://www.w3.org/1999/xlink.xsd":
    "c3dbbaa28b884377ecd4a6c49d1f12566d8227cb0dce8ced10c0f66f8fa266e3",
  "http://www.w3.org/2001/xml.xsd":
    "61960fb3131e38022caad5360e2f33a3382578ab3c80cd58bd74320ede61b20c",
  // The DTDs of WMS 1.1.1 and 1.0.0, of OGC, which have no copyright notice.
  "http://schemas.opengis.net/wms/1.1.1/capabilities_1_1_1.dtd":
    "0535ffb520fe20b6e4b4400ee7093d18331f041df70d97dc9659bd38c0f30b10",
  "http://schemas.opengis.net/wms/1.0.0/capabilities_1_0_0.dtd":
    "aa02fc315bc76d505072f7138f27a2c7c84aa17487ab7cdb6f7340d61fef15ff",
};

const TIMEOUT_MS = 30_000;

/** How long to wait before each new try, in milliseconds. */
const WAITS: readonly number[] = [1000, 4000, 10_000];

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

/** An answer of the server that is not the file. */
class HttpError extends Error {
  /** Whether the server can give another answer soon. */
  readonly isTemporary: boolean;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.isTemporary = status === 429 || status >= 500;
  }
}

async function getOnce(location: string, download: typeof fetch): Promise<Buffer> {
  const response = await download(location, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    throw new HttpError(response.status);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** The file at `location`, with a new try after each of `waits`, unless there is no such file. */
export async function downloadFile(
  location: string,
  download: typeof fetch = fetch,
  waits: readonly number[] = WAITS,
): Promise<Buffer> {
  try {
    return await getOnce(location, download);
  } catch (error) {
    const [wait, ...others] = waits;
    if (wait !== undefined && !(error instanceof HttpError && !error.isTemporary)) {
      await setTimeout(wait);
      return downloadFile(location, download, others);
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not download ${location}: ${reason}`, { cause: error });
  }
}

/**
 * The schema at the URL `location`, from `cacheDir` when it is there and
 * otherwise downloaded into it, with a new try after each of `waits`. Throws when
 * the file does not have the hash `sha256`.
 */
export async function downloadedSchema(
  location: string,
  sha256: string,
  cacheDir: string,
  download: typeof fetch = fetch,
  waits: readonly number[] = WAITS,
): Promise<string> {
  const file = vendoredSchemaPath(location, cacheDir);
  const cached = await readIfPresent(file);
  if (cached !== undefined && hashOf(cached) === sha256) {
    return cached.toString("utf8");
  }
  const content = await downloadFile(location, download, waits);
  const actual = hashOf(content);
  if (actual !== sha256) {
    throw new Error(`${location} has changed: expected SHA-256 ${sha256}, got ${actual}`);
  }
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return content.toString("utf8");
}
