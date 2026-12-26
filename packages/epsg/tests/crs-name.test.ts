import { describe, expect, expectTypeOf, it } from "vitest";

import { crsNameOf } from "../src/index.js";

describe("crsNameOf", () => {
  it.each([
    ["EPSG:3857", "EPSG:3857"],
    ["epsg:25832", "EPSG:25832"],
    ["urn:ogc:def:crs:EPSG::3857", "EPSG:3857"],
    ["urn:ogc:def:crs:EPSG:3857", "EPSG:3857"],
    ["urn:ogc:def:crs:EPSG:6.18.3:3857", "EPSG:3857"],
    ["urn:ogc:def:crs:EPSG:6.18:3:3857", "EPSG:3857"],
    ["http://www.opengis.net/def/crs/EPSG/0/4326", "EPSG:4326"],
    // The codes of Google and Esri for web mercator.
    ["EPSG:900913", "EPSG:3857"],
    ["urn:ogc:def:crs:EPSG::900913", "EPSG:3857"],
    ["EPSG:102100", "EPSG:3857"],
    ["CRS:84", "CRS:84"],
    ["crs:84", "CRS:84"],
    ["urn:ogc:def:crs:OGC:1.3:CRS84", "CRS:84"],
    ["urn:ogc:def:crs:OGC:2:84", "CRS:84"],
    // Others stay as they are, since nothing is known of them.
    ["IGNF:WGS84G", "IGNF:WGS84G"],
    ["AUTO2:42003,1,-100,45", "AUTO2:42003,1,-100,45"],
    [
      "urn:ogc:def:crs,crs:EPSG::4326,crs:EPSG::5773",
      "urn:ogc:def:crs,crs:EPSG::4326,crs:EPSG::5773",
    ],
    [
      "http://www.opengis.net/gml/srs/epsg.xml#4326",
      "http://www.opengis.net/gml/srs/epsg.xml#4326",
    ],
    ["", ""],
  ])("shortens %j to %j", (crs, name) => {
    expect(crsNameOf(crs)).toBe(name);
  });

  it("gives a text", () => {
    expectTypeOf(crsNameOf).returns.toEqualTypeOf<string>();
  });
});
