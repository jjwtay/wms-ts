import { describe, expect, it } from "vitest";

import { type GetFeatureInfoOptions, getFeatureInfoUrl } from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const INFO: GetFeatureInfoOptions = {
  layers: ["roads", "rivers"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50],
  width: 600,
  height: 400,
  format: "image/png",
  infoFormat: "text/xml",
  i: 0,
  j: 399,
};

const query = (options: Partial<GetFeatureInfoOptions> = {}) =>
  queryOf(getFeatureInfoUrl("http://example.com/wms", { ...INFO, ...options }));

describe("getFeatureInfoUrl", () => {
  it("has the parameters of the map, and asks about all its layers", () => {
    expect(query()).toEqual({
      SERVICE: "WMS",
      VERSION: "1.3.0",
      REQUEST: "GetFeatureInfo",
      LAYERS: "roads,rivers",
      STYLES: ",",
      CRS: "EPSG:4326",
      BBOX: "40,-10,50,5",
      WIDTH: "600",
      HEIGHT: "400",
      FORMAT: "image/png",
      QUERY_LAYERS: "roads,rivers",
      INFO_FORMAT: "text/xml",
      I: "0",
      J: "399",
    });
  });

  it("asks about some of the layers, for more features, at the time of the map", () => {
    expect(query({ queryLayers: ["roads"], featureCount: 10, time: "2020" })).toMatchObject({
      QUERY_LAYERS: "roads",
      FEATURE_COUNT: "10",
      TIME: "2020",
    });
  });

  it("takes the pixel that a position is in, since pointer events can be between two", () => {
    expect(query({ i: 40.203125, j: 399.9 })).toMatchObject({ I: "40", J: "399" });
  });

  it.each<[string, Partial<GetFeatureInfoOptions>, RegExp]>([
    ["a pixel right of the map", { i: 600 }, /\bi\b/],
    ["a pixel above the map", { j: -1 }, /\bj\b/],
    ["a position left of the map", { i: -0.5 }, /\bi\b/],
    ["a position on the edge of the map", { i: 600 }, /\bi\b/],
    ["a pixel that is not a number", { j: Number.NaN }, /\bj\b/],
    ["no layers to ask about", { queryLayers: [] }, /queryLayers/],
    ["no features", { featureCount: 0 }, /featureCount/],
  ])("refuses %s", (_name, options, message) => {
    expect(() => query(options)).toThrow(RangeError);
    expect(() => query(options)).toThrow(message);
  });
});
