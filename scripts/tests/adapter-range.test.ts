import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

const PACKAGES = fileURLToPath(new URL("../../packages/", import.meta.url));

const ranges = globSync("*/package.json", { cwd: PACKAGES }).flatMap((file) => {
  const { name, dependencies }: { name: string; dependencies?: Record<string, string> } =
    JSON.parse(readFileSync(PACKAGES + file, "utf8"));
  const range = dependencies?.["@xmlez/adapter"];
  return range === undefined ? [] : [[name, range] as const];
});

it("three packages use @xmlez/adapter", () => {
  expect(ranges).toHaveLength(3);
});

// With a range of one minor version, the next adapters of xmlez bring a second
// copy of it, and `error instanceof XmlParseError` is false for the user.
it.each(ranges)("%s takes later 0.x versions of @xmlez/adapter", (_name, range) => {
  expect(range).toMatch(/^>=0\.\d+\.0 <1\.0\.0$/);
});
