import { describe, expect, it } from "vitest";

import { usePackageImport } from "../generate/package-import.ts";

describe("usePackageImport", () => {
  it("replaces the relative import of the types module with the package name", () => {
    const code =
      'import type * as $wms130 from "../../../wms130/src/generated/wms130.js";\nexport {};\n';
    expect(
      usePackageImport(code, "../../../wms130/src/generated/wms130.js", "@wms-ts/wms130"),
    ).toBe('import type * as $wms130 from "@wms-ts/wms130";\nexport {};\n');
  });

  it("throws when the import is missing", () => {
    expect(() => usePackageImport("export {};\n", "./types.js", "@wms-ts/wms130")).toThrow(
      /expected exactly one import of "\.\/types\.js", found 0/,
    );
  });

  it("throws when the import appears more than once", () => {
    const line = 'import type * as $a from "./types.js";\n';
    expect(() => usePackageImport(line + line, "./types.js", "@wms-ts/wms130")).toThrow(/found 2/);
  });
});
