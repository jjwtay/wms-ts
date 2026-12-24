import { describe, expect, it } from "vitest";

import { checkWarnings } from "../generate/warnings.ts";

const MIXED = { location: "http://example.com/a.xsd", message: "mixed content is not supported" };
const OTHER = { location: "http://example.com/b.xsd", message: "unresolved reference" };

describe("checkWarnings", () => {
  it("accepts a schema without warnings, and one with the known warnings only", () => {
    expect(() => checkWarnings("a", [], [])).not.toThrow();
    expect(() => checkWarnings("a", [MIXED], [MIXED.message])).not.toThrow();
  });

  it("throws on a warning that is not known", () => {
    expect(() => checkWarnings("a", [MIXED, OTHER], [MIXED.message])).toThrow(
      /a has warnings:\n {2}http:\/\/example\.com\/b\.xsd: unresolved reference$/,
    );
  });

  it("throws when a known warning is no longer given, so that the list stays true", () => {
    expect(() => checkWarnings("a", [], [MIXED.message])).toThrow(/no longer has the warning/);
  });
});
