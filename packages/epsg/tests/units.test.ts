import { describe, expect, expectTypeOf, it } from "vitest";

import { metersPerUnitOf } from "../src/index.js";

/** A degree of the equator, on a sphere with the radius of WGS 84: what OGC takes for scales. */
const DEGREE = (Math.PI * 6378137) / 180;

describe("metersPerUnitOf", () => {
  it.each([
    ["EPSG:3857", 1],
    ["EPSG:900913", 1],
    ["urn:ogc:def:crs:EPSG:6.18:3:3857", 1],
    ["EPSG:25832", 1],
    ["EPSG:28992", 1],
    ["EPSG:3031", 1],
    ["EPSG:3413", 1],
    ["EPSG:4326", DEGREE],
    ["EPSG:4258", DEGREE],
    ["CRS:84", DEGREE],
    ["CRS:27", DEGREE],
    ["urn:ogc:def:crs:OGC:1.3:CRS84", DEGREE],
    // US survey feet in New York and California, and feet in Arizona.
    ["EPSG:2263", 1200 / 3937],
    ["EPSG:2227", 1200 / 3937],
    ["EPSG:2222", 0.3048],
    // Kilometers in Tunisia, and grads in France.
    ["EPSG:22300", 1000],
    ["EPSG:4807", (Math.PI * 6378137) / 200],
    // The order of the axes is not clear, but the unit is.
    ["EPSG:32661", 1],
    ["EPSG:2065", 1],
  ])("knows that of %s", (crs, meters) => {
    expect(metersPerUnitOf(crs)).toBeCloseTo(meters, 6);
  });

  it.each([
    "EPSG:4979",
    // A map with a height.
    "EPSG:9895",
    "EPSG:5773",
    "EPSG:0",
    "EPSG:99999",
    "CRS:1",
    "CRS:88",
    "AUTO2:42001,1,0,0",
    "IGNF:WGS84G",
    "",
  ])("does not guess that of %j", (crs) => {
    expect(metersPerUnitOf(crs)).toBeUndefined();
  });

  it("knows the codes of the EPSG dataset for maps", () => {
    const all = Array.from({ length: 100_000 }, (_, code) => metersPerUnitOf(`EPSG:${code}`));
    const count = (meters: number): number =>
      all.filter((one) => one !== undefined && Math.abs(one - meters) < 1e-9).length;
    expect(count(1)).toBe(5499);
    expect(count(0.3048)).toBe(858);
    expect(count(1200 / 3937)).toBe(840);
  });

  it("is a number, or not known", () => {
    expectTypeOf(metersPerUnitOf).returns.toEqualTypeOf<number | undefined>();
  });
});
