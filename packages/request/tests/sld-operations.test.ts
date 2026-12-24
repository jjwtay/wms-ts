import { describe, expect, it } from "vitest";

import { describeLayerUrl, getLegendGraphicUrl } from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const BASE = "http://example.com/wms";

describe("getLegendGraphicUrl", () => {
  it("has the parameters that are required", () => {
    expect(queryOf(getLegendGraphicUrl(BASE, { layer: "a,b", format: "image/png" }))).toEqual({
      SERVICE: "WMS",
      VERSION: "1.3.0",
      REQUEST: "GetLegendGraphic",
      SLD_VERSION: "1.1.0",
      LAYER: "a,b",
      FORMAT: "image/png",
    });
  });

  it("has the optional parameters when they are given", () => {
    const url = getLegendGraphicUrl(BASE, {
      layer: "roads",
      format: "image/png",
      style: "bold",
      rule: "highways",
      scale: 25_000,
      width: 16,
      height: 20,
      exceptions: "BLANK",
      params: { LEGEND_OPTIONS: "dpi:180" },
    });
    expect(queryOf(url)).toMatchObject({
      STYLE: "bold",
      RULE: "highways",
      SCALE: "25000",
      WIDTH: "16",
      HEIGHT: "20",
      EXCEPTIONS: "BLANK",
      LEGEND_OPTIONS: "dpi:180",
    });
  });

  it("refuses a size or scale that is not one", () => {
    const options = { layer: "roads", format: "image/png" };
    expect(() => getLegendGraphicUrl(BASE, { ...options, width: 0 })).toThrow(/width/);
    expect(() => getLegendGraphicUrl(BASE, { ...options, scale: -1 })).toThrow(/scale/);
  });
});

describe("describeLayerUrl", () => {
  it("asks for one or more layers", () => {
    const url = describeLayerUrl(BASE, { layers: ["roads", "a,b"] });
    expect(url).toContain("&LAYERS=roads,a%2Cb");
    expect(queryOf(url)).toEqual({
      SERVICE: "WMS",
      VERSION: "1.3.0",
      REQUEST: "DescribeLayer",
      SLD_VERSION: "1.1.0",
      LAYERS: "roads,a,b",
    });
    expect(() => describeLayerUrl(BASE, { layers: [] })).toThrow(/layers/);
  });
});
