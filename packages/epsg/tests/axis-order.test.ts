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
    // Less common: Japan, New Zealand, Alaska, and one of the newest.
    ["EPSG:2443", "north-east"],
    ["EPSG:27200", "east-north"],
    ["EPSG:3338", "east-north"],
    ["EPSG:23084", "north-east"],
    // Polar, with x first though both axes point south.
    ["EPSG:3408", "east-north"],
    // Longitude and latitude in this order, for France.
    ["EPSG:7084", "east-north"],
    // The names of OGC for the same systems.
    ["urn:ogc:def:crs:EPSG::4326", "north-east"],
    ["urn:ogc:def:crs:EPSG:6.9:4326", "north-east"],
    ["urn:x-ogc:def:crs:EPSG:4326", "north-east"],
    ["URN:OGC:DEF:CRS:EPSG::3857", "east-north"],
    ["http://www.opengis.net/def/crs/EPSG/0/4326", "north-east"],
    ["https://www.opengis.net/def/crs/EPSG/9.9.1/25832", "east-north"],
    ["urn:ogc:def:crs:OGC:1.3:CRS84", "east-north"],
    ["urn:ogc:def:crs:OGC::CRS84", "east-north"],
    ["http://www.opengis.net/def/crs/OGC/1.3/CRS83", "east-north"],
    // As NASA writes it, with one more part, and the box of WGS 84 in OWS.
    ["urn:ogc:def:crs:EPSG:6.18:3:3857", "east-north"],
    ["urn:ogc:def:crs:OGC:2:84", "east-north"],
  ] as const)("knows that of %s", (crs, order) => {
    expect(axisOrderOf(crs)).toBe(order);
  });

  it.each([
    // Axes to the south or the west.
    "EPSG:2065",
    "EPSG:5513",
    "EPSG:2046",
    "EPSG:2218",
    // Polar, with y first: servers do not agree.
    "EPSG:32661",
    "EPSG:32761",
    // Three axes, or only a height.
    "EPSG:4978",
    "EPSG:4979",
    "EPSG:5773",
    // Not in the dataset.
    "EPSG:0",
    "EPSG:1999",
    "EPSG:32699",
    "EPSG:99999",
    "AUTO2:1",
    "CRS:88",
    "4326",
    "urn:ogc:def:crs:EPSG::2065",
    "urn:ogc:def:crs:EPSG::",
    "urn:ogc:def:crs:OGC:1.3:CRS88",
    "urn:ogc:def:crs,crs:EPSG::4326,crs:EPSG::5773",
    "http://www.opengis.net/def/crs/EPSG/0/4326/a",
    // Servers mostly have x first with this one, whatever the system says.
    "http://www.opengis.net/gml/srs/epsg.xml#4326",
    "",
  ])("does not guess that of %j", (crs) => {
    expect(axisOrderOf(crs)).toBeUndefined();
  });

  it("knows all the codes of the EPSG dataset for maps", () => {
    const orders = Array.from({ length: 100_000 }, (_, code) => axisOrderOf(`EPSG:${code}`));
    expect(orders.filter((order) => order === "east-north")).toHaveLength(4205);
    expect(orders.filter((order) => order === "north-east")).toHaveLength(3691);
  });

  it("is one of two, or not known", () => {
    expectTypeOf(axisOrderOf).returns.toEqualTypeOf<AxisOrder | undefined>();
    expectTypeOf<AxisOrder>().toEqualTypeOf<"east-north" | "north-east">();
  });
});
