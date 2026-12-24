import { describe, expect, it } from "vitest";

import { type ApiExport, type ApiPackage, renderApiPage } from "../scripts/api.ts";
import { plainText } from "../scripts/api/plain-text.ts";
import { REPOSITORY } from "./sample.ts";

function page(entry: ApiExport): string {
  const pkg: ApiPackage = {
    name: "@wms-ts/wms130",
    slug: "wms130",
    description: "",
    exports: [entry],
  };
  return renderApiPage(pkg, [pkg], { repository: REPOSITORY });
}

describe("plainText", () => {
  it("escapes what Markdown and Vue would read as markup", () => {
    expect(plainText("<Layer> is the root element.")).toBe("&lt;Layer> is the root element.");
    expect(plainText("a {{ b }} c")).toBe("a &#123;&#123; b }} c");
    expect(plainText("Tom & Jerry")).toBe("Tom &amp; Jerry");
  });
});

describe("renderApiPage", () => {
  const layer: ApiExport = {
    name: "Layer",
    kind: "interface",
    signature: "interface Layer {}",
    doc: { summary: "<Layer> is the root element.", tags: [] },
    members: [
      {
        name: "hint",
        signature: "readonly hint?: string",
        doc: { summary: "A <hint>.", tags: [] },
      },
    ],
    source: { file: "packages/wms130/src/generated/wms130.ts", line: 1 },
  };
  it("writes the documentation of generated exports, which comes from a schema, as text", () => {
    expect(page(layer)).toContain("\n&lt;Layer> is the root element.\n");
    expect(page(layer)).toContain("- `readonly hint?: string`: A &lt;hint>.");
  });

  it("writes the documentation of hand-written exports as the Markdown it is", () => {
    const written = { ...layer, source: { file: "packages/wms130/src/types.ts", line: 1 } };
    expect(page(written)).toContain("\n<Layer> is the root element.\n");
  });
});
