import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { downloadedSchema } from "../generate/downloaded-schemas.ts";
import { vendoredSchemaPath } from "../generate/vendored-schemas.ts";

const LOCATION = "https://example.com/wms/a.xsd";
const SCHEMA = "<schema/>\r\n";
const sha256 = createHash("sha256").update(SCHEMA).digest("hex");

let cacheDir: string;

beforeEach(async () => {
  cacheDir = await mkdtemp(path.join(tmpdir(), "wms-ts-schemas-"));
});

afterEach(async () => {
  await rm(cacheDir, { recursive: true, force: true });
});

/** A `fetch` that answers with `body`. */
function serve(body: string, status = 200) {
  return vi.fn<typeof fetch>(async () => new Response(body, { status }));
}

describe("downloadedSchema", () => {
  it("downloads a schema once and then reads the cached copy", async () => {
    const download = serve(SCHEMA);
    expect(await downloadedSchema(LOCATION, sha256, cacheDir, download)).toBe(SCHEMA);
    expect(await downloadedSchema(LOCATION, sha256, cacheDir, download)).toBe(SCHEMA);
    expect(download).toHaveBeenCalledTimes(1);
    expect(await readFile(vendoredSchemaPath(LOCATION, cacheDir), "utf8")).toBe(SCHEMA);
  });

  it("downloads again when the cached copy is not the expected one", async () => {
    const file = vendoredSchemaPath(LOCATION, cacheDir);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, "<sch");
    expect(await downloadedSchema(LOCATION, sha256, cacheDir, serve(SCHEMA))).toBe(SCHEMA);
    expect(await readFile(file, "utf8")).toBe(SCHEMA);
  });

  it("rejects a download that is not the expected file, and does not cache it", async () => {
    await expect(downloadedSchema(LOCATION, sha256, cacheDir, serve("<other/>"))).rejects.toThrow(
      /a\.xsd has changed: expected SHA-256 [0-9a-f]{64}, got [0-9a-f]{64}/,
    );
    await expect(readFile(vendoredSchemaPath(LOCATION, cacheDir))).rejects.toThrow(/ENOENT/);
  });

  it.each([
    ["the server is busy", async () => new Response("", { status: 503 })],
    ["there are too many requests", async () => new Response("", { status: 429 })],
    ["the connection fails", () => Promise.reject(new TypeError("fetch failed"))],
  ])("tries again when %s", async (_reason, fail) => {
    const download = serve(SCHEMA).mockImplementationOnce(fail).mockImplementationOnce(fail);
    expect(await downloadedSchema(LOCATION, sha256, cacheDir, download, [0, 0])).toBe(SCHEMA);
    expect(download).toHaveBeenCalledTimes(3);
  });

  it("does not try again when that cannot help", async () => {
    const missing = serve("", 404);
    await expect(downloadedSchema(LOCATION, sha256, cacheDir, missing, [0, 0])).rejects.toThrow(
      "HTTP 404",
    );
    expect(missing).toHaveBeenCalledTimes(1);
    const other = serve("<other/>");
    await expect(downloadedSchema(LOCATION, sha256, cacheDir, other, [0, 0])).rejects.toThrow(
      "has changed",
    );
    expect(other).toHaveBeenCalledTimes(1);
  });

  it("says which schema could not be downloaded, and why", async () => {
    const busy = serve("", 503);
    await expect(downloadedSchema(LOCATION, sha256, cacheDir, busy, [0, 0])).rejects.toThrow(
      /Could not download https:\/\/example\.com\/wms\/a\.xsd: HTTP 503/,
    );
    expect(busy).toHaveBeenCalledTimes(3);
    const offline = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(downloadedSchema(LOCATION, sha256, cacheDir, offline, [0, 0])).rejects.toThrow(
      /Could not download https:\/\/example\.com\/wms\/a\.xsd: fetch failed/,
    );
  });
});

describe("the committed schemas", () => {
  it("do not include one that reserves all rights", () => {
    const schemasDir = fileURLToPath(new URL("../../schemas/", import.meta.url));
    const files = globSync("**/*.xsd", { cwd: schemasDir });
    expect(files.length).toBeGreaterThan(0);
    const reserved = files.filter((file) =>
      /all rights reserved/i.test(readFileSync(path.join(schemasDir, file), "utf8")),
    );
    expect(reserved).toEqual([]);
  });
});
