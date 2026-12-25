import { describe, expect, expectTypeOf, it } from "vitest";

import {
  describeLayerUrl,
  getCapabilitiesUrl,
  type GetFeatureInfoOptions,
  getFeatureInfoUrl,
  getLegendGraphicUrl,
  getMapUrl,
  type GetMapOptions,
  type WmsVersion,
} from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const BASE = "http://example.com/wms";
const MAP: GetMapOptions = {
  layers: ["roads"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50],
  width: 600,
  height: 400,
  format: "image/png",
};
const INFO: GetFeatureInfoOptions = { ...MAP, infoFormat: "text/xml", i: 1.5, j: 2 };

it("the versions are those that the parser reads", () => {
  expectTypeOf<WmsVersion>().toEqualTypeOf<"1.1.0" | "1.1.1" | "1.3.0">();
  expectTypeOf<GetMapOptions["version"]>().toEqualTypeOf<WmsVersion | undefined>();
});

it("writes the same for 1.3.0 as without a version", () => {
  const version = "1.3.0";
  expect(getCapabilitiesUrl(BASE, { version })).toBe(getCapabilitiesUrl(BASE));
  expect(getMapUrl(BASE, { ...MAP, version })).toBe(getMapUrl(BASE, MAP));
  expect(getFeatureInfoUrl(BASE, { ...INFO, version })).toBe(getFeatureInfoUrl(BASE, INFO));
});

describe.each(["1.1.0", "1.1.1"] as const)("requests of %s", (version) => {
  const map = (options: Partial<GetMapOptions> = {}) =>
    queryOf(getMapUrl(BASE, { ...MAP, version, ...options }));

  it("GetCapabilities has the version", () => {
    expect(queryOf(getCapabilitiesUrl(BASE, { version }))).toEqual({
      SERVICE: "WMS",
      VERSION: version,
      REQUEST: "GetCapabilities",
    });
  });

  it("GetMap has an SRS, and x before y in the box", () => {
    expect(map()).toEqual({
      SERVICE: "WMS",
      VERSION: version,
      REQUEST: "GetMap",
      LAYERS: "roads",
      STYLES: "",
      SRS: "EPSG:4326",
      BBOX: "-10,40,5,50",
      WIDTH: "600",
      HEIGHT: "400",
      FORMAT: "image/png",
    });
  });

  it("GetMap needs no axis order, and does not use the one of 1.3.0", () => {
    expect(map({ crs: "ESRI:54030" })).toMatchObject({ SRS: "ESRI:54030", BBOX: "-10,40,5,50" });
    expect(map({ axisOrder: "north-east" }).BBOX).toBe("-10,40,5,50");
  });

  it("GetMap still refuses a box that makes no sense", () => {
    expect(() => map({ bbox: [170, -10, -170, 10] })).toThrow(RangeError);
  });

  it.each([
    ["XML", "application/vnd.ogc.se_xml"],
    ["INIMAGE", "application/vnd.ogc.se_inimage"],
    ["BLANK", "application/vnd.ogc.se_blank"],
    ["application/vnd.ogc.se_xml", "application/vnd.ogc.se_xml"],
    ["text/html", "text/html"],
  ])("exceptions as %s are written as %s", (exceptions, expected) => {
    expect(map({ exceptions }).EXCEPTIONS).toBe(expected);
    const legend = { layer: "roads", format: "image/png", version, exceptions };
    expect(queryOf(getLegendGraphicUrl(BASE, legend)).EXCEPTIONS).toBe(expected);
  });

  it("GetFeatureInfo has X and Y, and the map with an SRS", () => {
    const query = queryOf(getFeatureInfoUrl(BASE, { ...INFO, version }));
    expect(query).toMatchObject({ VERSION: version, SRS: "EPSG:4326", X: "1", Y: "2" });
    for (const name of ["I", "J", "CRS"]) {
      expect(query).not.toHaveProperty(name);
    }
  });

  it("the operations of SLD have no SLD_VERSION", () => {
    expect(queryOf(describeLayerUrl(BASE, { version, layers: ["roads"] }))).toEqual({
      SERVICE: "WMS",
      VERSION: version,
      REQUEST: "DescribeLayer",
      LAYERS: "roads",
    });
    const legend = { layer: "roads", format: "image/png", version };
    expect(queryOf(getLegendGraphicUrl(BASE, legend))).toEqual({
      SERVICE: "WMS",
      VERSION: version,
      REQUEST: "GetLegendGraphic",
      LAYER: "roads",
      FORMAT: "image/png",
    });
  });
});
