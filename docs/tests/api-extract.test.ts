import { beforeAll, describe, expect, it } from "vitest";

import type { ApiExport, ApiPackage } from "../scripts/api.ts";
import { exportOf, extractSample } from "./sample.ts";

let sample: ApiPackage;
const exported = (name: string): ApiExport => exportOf(sample, name);

beforeAll(() => {
  sample = extractSample();
}, 60_000);

describe("extractApi", () => {
  it("reads the package's name and description from package.json", () => {
    expect(sample).toMatchObject({
      name: "@example/sample",
      slug: "sample",
      description: "A sample package for the API reference tests.",
    });
  });

  it("lists what the entry point exports, in order, through re-exports", () => {
    expect(sample.exports.map((entry) => [entry.name, entry.kind])).toEqual([
      ["add", "function"],
      ["greet", "function"],
      ["DEFAULT_GREETING", "variable"],
      ["SampleError", "class"],
      ["Options", "interface"],
      ["Shape", "type"],
      ["Tagged", "interface"],
      ["Undocumented", "interface"],
    ]);
  });

  it("gives function signatures without bodies", () => {
    expect(exported("add").signature).toBe("function add(a: number, b: number): number");
    expect(exported("greet").signature).toBe(
      "function greet(name: string, options: Options = {}): string",
    );
  });

  it("gives a variable's declared or inferred type", () => {
    expect(exported("DEFAULT_GREETING").signature).toBe('const DEFAULT_GREETING: "Hello"');
  });

  it("gives types without their doc comments", () => {
    expect(exported("Shape").signature).toBe(
      [
        "type Shape =",
        '  | { readonly kind: "circle"; readonly radius: number }',
        '  | { readonly kind: "square"; readonly side: number };',
      ].join("\n"),
    );
    expect(exported("Options").signature).toBe(
      [
        "interface Options {",
        "  readonly greeting?: string;",
        "  readonly loud?: boolean;",
        "}",
      ].join("\n"),
    );
    expect(exported("SampleError").signature).toBe("class SampleError extends Error");
  });

  it("keeps doc comments as written, tags apart", () => {
    expect(exported("add").doc).toEqual({
      summary: "Adds two numbers.",
      tags: [
        { name: "param", text: "a - The first number." },
        { name: "param", text: "b - The second number." },
        { name: "returns", text: "Their sum." },
        { name: "example", text: "```ts\nadd(1, 2); // 3\n```" },
      ],
    });
    expect(exported("greet").doc.summary).toBe(
      "Greets someone, with {@link DEFAULT_GREETING} unless `options` say otherwise.",
    );
  });

  it("lists members with their own docs", () => {
    expect(exported("Options").members).toEqual([
      {
        name: "greeting",
        signature: "readonly greeting?: string",
        doc: {
          summary: "The word to greet with.",
          tags: [{ name: "defaultValue", text: '`"Hello"`' }],
        },
      },
      { name: "loud", signature: "readonly loud?: boolean", doc: { summary: "", tags: [] } },
    ]);
    expect(exported("SampleError").members.map((member) => member.signature)).toEqual([
      "readonly who: string",
      "constructor(who: string)",
    ]);
  });

  it("splits tags that start mid-line, as TypeScript does, but not inside code", () => {
    expect(exported("Tagged").members.map((member) => member.doc)).toEqual([
      { summary: "Only in version 2.", tags: [{ name: "deprecated", text: "" }] },
      { summary: "Written as `@_name`, or mail user@example.com.", tags: [] },
    ]);
  });

  it("records where each export is declared", () => {
    expect(exported("add").source).toEqual({
      file: "docs/tests/fixtures/sample/src/internal/functions.ts",
      line: 17,
    });
  });
});
