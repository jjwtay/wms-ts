import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const packagesDir = fileURLToPath(new URL("../../packages/", import.meta.url));

interface Manifest {
  readonly name: string;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly peerDependencies?: Readonly<Record<string, string>>;
}

const packages = globSync("*/package.json", { cwd: packagesDir }).map((file) => ({
  dir: path.join(packagesDir, path.dirname(file)),
  manifest: JSON.parse(readFileSync(path.join(packagesDir, file), "utf8")) as Manifest,
}));

/** The npm packages that the modules under `dir` import, types included. */
function importedPackages(dir: string): string[] {
  const names = globSync("src/**/*.ts", { cwd: dir }).flatMap((file) =>
    [
      ...readFileSync(path.join(dir, file), "utf8").matchAll(
        /^(?:import|export|\}) [^;]*?from "((?:@[^/"]+\/)?[^./"][^/"]*)[^"]*";/gm,
      ),
    ].map((match) => match[1] ?? ""),
  );
  return [...new Set(names)].filter((name) => !name.startsWith("node:")).toSorted();
}

describe("the packages", () => {
  it("are found, with their imports", () => {
    expect(packages).toHaveLength(6);
    const parser = packages.find(({ manifest }) => manifest.name === "@wms-ts/parser");
    expect(importedPackages(parser?.dir ?? "")).toEqual([
      "@wms-ts/wms100",
      "@wms-ts/wms111",
      "@wms-ts/wms130",
      "@xmlez/adapter",
    ]);
  });

  // The type declarations keep type-only imports, so those have to be installed too.
  it.each(packages.map(({ dir, manifest }) => [manifest.name, dir, manifest] as const))(
    "%s declares every package it imports",
    (_, dir, manifest) => {
      const declared = { ...manifest.dependencies, ...manifest.peerDependencies };
      // The types of a package can be a package of their own, such as `@types/geojson`.
      const isDeclared = (name: string) => name in declared || `@types/${name}` in declared;
      expect(importedPackages(dir).filter((name) => !isDeclared(name))).toEqual([]);
    },
  );
});
