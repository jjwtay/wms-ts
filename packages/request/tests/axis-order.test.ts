import { describe, expect, expectTypeOf, it } from "vitest";

import { type AxisOrder, axisOrderOf } from "../src/index.js";

describe("axisOrderOf", () => {
  // From the axes of the EPSG dataset, as spatialreference.org publishes them.
  it.each([
    ["CRS:84", "east-north"],
    ["CRS:83", "east-north"],
    ["CRS:27", "east-north"],
    ["CRS:1", "east-north"],
    ["AUTO2:42003,1,-100,45", "east-north"],
    ["EPSG:3857", "east-north"],
    ["EPSG:102100", "east-north"],
    ["EPSG:32601", "east-north"],
    ["EPSG:32660", "east-north"],
    ["EPSG:32701", "east-north"],
    ["EPSG:32760", "east-north"],
    ["EPSG:25828", "east-north"],
    ["EPSG:25837", "east-north"],
    ["EPSG:2154", "east-north"],
    ["EPSG:3067", "east-north"],
    ["EPSG:3031", "east-north"],
    ["EPSG:4326", "north-east"],
    ["epsg:4326", "north-east"],
    ["EPSG:4258", "north-east"],
    ["EPSG:3035", "north-east"],
    ["EPSG:3006", "north-east"],
    ["EPSG:2180", "north-east"],
    ["EPSG:31467", "north-east"],
    ["EPSG:2193", "north-east"],
  ] as const)("knows that of %s", (crs, order) => {
    expect(axisOrderOf(crs)).toBe(order);
  });

  it.each(["EPSG:2065", "EPSG:32661", "EPSG:32600", "EPSG:99999", "AUTO2:1", "CRS:88", "4326", ""])(
    "does not guess that of %j",
    (crs) => {
      expect(axisOrderOf(crs)).toBeUndefined();
    },
  );

  it("is one of two, or not known", () => {
    expectTypeOf(axisOrderOf).returns.toEqualTypeOf<AxisOrder | undefined>();
    expectTypeOf<AxisOrder>().toEqualTypeOf<"east-north" | "north-east">();
  });
});
