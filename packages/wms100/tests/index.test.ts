import { describe, expectTypeOf, it } from "vitest";

import type { Format, Get, HTTP, Layer, Post, Request, WMTMSCapabilities } from "../src/index.js";

describe("@wms-ts/wms100", () => {
  it("types the root element of capabilities", () => {
    expectTypeOf<WMTMSCapabilities["kind"]>().toEqualTypeOf<"WMT_MS_Capabilities">();
    expectTypeOf<WMTMSCapabilities["Capability"]["Layer"]>().toEqualTypeOf<Layer | undefined>();
  });

  it("has numbers and booleans, which a DTD does not", () => {
    expectTypeOf<Layer["queryable"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<NonNullable<Layer["LatLonBoundingBox"]>["minx"]>().toEqualTypeOf<number>();
    expectTypeOf<NonNullable<Layer["ScaleHint"]>["max"]>().toEqualTypeOf<string>();
  });

  it("has a list of what a request can be, and of the URLs in their order", () => {
    expectTypeOf<HTTP["items"]>().toEqualTypeOf<readonly (Get | Post)[]>();
    expectTypeOf<Request["items"][number]["kind"]>().toEqualTypeOf<
      "Map" | "Capabilities" | "FeatureInfo" | "GetStyles"
    >();
  });

  it("has the formats of servers that the DTD does not have", () => {
    type Name = Format["items"][number]["kind"];
    expectTypeOf<"PNG" | "GML.1" | "WMS_XML">().toExtend<Name>();
    expectTypeOf<"SGI" | "BMP" | "PNG8" | "PNG24" | "PNG32" | "XML">().toExtend<Name>();
  });

  it("accepts a layer written as an object", () => {
    const layer: Layer = {
      kind: "Layer",
      Title: "World",
      SRS: "EPSG:4326 EPSG:3857",
      Layer: [{ kind: "Layer", Name: "roads", Title: "Roads", queryable: true }],
    };
    expectTypeOf(layer).toEqualTypeOf<Layer>();
  });
});
