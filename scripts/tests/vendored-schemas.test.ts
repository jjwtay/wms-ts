import path from "node:path";

import { describe, expect, it } from "vitest";

import { vendoredSchemaPath } from "../generate/vendored-schemas.ts";

describe("vendoredSchemaPath", () => {
  it("maps a schema URL to the file of the same host and path", () => {
    expect(
      vendoredSchemaPath(
        "http://schemas.opengis.net/wms/1.3.0/exceptions_1_3_0.xsd",
        "/repo/schemas",
      ),
    ).toBe(path.join("/repo/schemas", "schemas.opengis.net/wms/1.3.0/exceptions_1_3_0.xsd"));
  });

  it("treats http and https alike", () => {
    expect(vendoredSchemaPath("https://www.w3.org/1999/xlink.xsd", "/s")).toBe(
      vendoredSchemaPath("http://www.w3.org/1999/xlink.xsd", "/s"),
    );
  });

  it("rejects a location that is not an http(s) URL", () => {
    expect(() => vendoredSchemaPath("schemas/local.xsd", "/s")).toThrow(/not an http\(s\) URL/);
  });
});
