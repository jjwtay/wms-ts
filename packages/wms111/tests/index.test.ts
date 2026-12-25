import { describe, expectTypeOf, it } from "vitest";

import type { Extent, Get, HTTP, Layer, Post, ScaleHint, WMTMSCapabilities } from "../src/index.js";

describe("@wms-ts/wms111", () => {
  it("types the root element of capabilities", () => {
    expectTypeOf<WMTMSCapabilities["kind"]>().toEqualTypeOf<"WMT_MS_Capabilities">();
    expectTypeOf<WMTMSCapabilities["Capability"]["Layer"]>().toEqualTypeOf<Layer | undefined>();
    expectTypeOf<WMTMSCapabilities["version"]>().toEqualTypeOf<string | undefined>();
  });

  it("has numbers and booleans, which a DTD does not", () => {
    expectTypeOf<Layer["queryable"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<Layer["cascaded"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Extent["nearestValue"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<NonNullable<Layer["LatLonBoundingBox"]>["minx"]>().toEqualTypeOf<number>();
  });

  it("keeps ScaleHint as text, since servers write Infinity", () => {
    expectTypeOf<ScaleHint["max"]>().toEqualTypeOf<string>();
  });

  it("has the URLs of an operation in their order", () => {
    expectTypeOf<HTTP["items"]>().toEqualTypeOf<readonly (Get | Post)[]>();
  });

  it("accepts a layer written as an object", () => {
    const layer: Layer = {
      kind: "Layer",
      Title: "World",
      SRS: ["EPSG:4326"],
      Layer: [{ kind: "Layer", Name: "roads", Title: "Roads", queryable: true }],
    };
    expectTypeOf(layer).toEqualTypeOf<Layer>();
  });
});
