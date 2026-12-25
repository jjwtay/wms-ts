import { describe, expect, expectTypeOf, it } from "vitest";

import { type GetMapOptions, getMapUrl, UnknownAxisOrderError } from "../src/index.js";
import { queryOf } from "./helpers/query.js";

const BASE = "http://example.com/wms";
const MAP: GetMapOptions = {
  layers: ["roads"],
  crs: "CRS:84",
  bbox: [-10, 40, 5, 50],
  width: 600,
  height: 400,
  format: "image/png",
};

const query = (options: Partial<GetMapOptions> = {}) =>
  queryOf(getMapUrl(BASE, { ...MAP, ...options }));

describe("getMapUrl", () => {
  it("has the parameters that WMS requires", () => {
    expectTypeOf(getMapUrl).returns.toEqualTypeOf<string>();
    expect(query()).toEqual({
      SERVICE: "WMS",
      VERSION: "1.3.0",
      REQUEST: "GetMap",
      LAYERS: "roads",
      STYLES: "",
      CRS: "CRS:84",
      BBOX: "-10,40,5,50",
      WIDTH: "600",
      HEIGHT: "400",
      FORMAT: "image/png",
    });
  });

  it.each([
    ["CRS:84", "-10,40,5,50"],
    ["EPSG:3857", "-10,40,5,50"],
    ["EPSG:4326", "40,-10,50,5"],
    ["urn:ogc:def:crs:EPSG::4326", "40,-10,50,5"],
  ])("writes the BBOX in the axis order of %s", (crs, bbox) => {
    expect(query({ crs })).toMatchObject({ CRS: crs, BBOX: bbox });
  });

  it("wants the axis order of a CRS that it does not know", () => {
    const run = () => query({ crs: "EPSG:99999" });
    expect(run).toThrow(UnknownAxisOrderError);
    expect(run).toThrow(`The axis order of "EPSG:99999" is not known: pass it as axisOrder`);
    expect(query({ crs: "EPSG:99999", axisOrder: "east-north" }).BBOX).toBe("-10,40,5,50");
    expect(query({ crs: "EPSG:99999", axisOrder: "north-east" }).BBOX).toBe("40,-10,50,5");
  });

  it("uses the axis order that it is given, also for a CRS that it knows", () => {
    expect(query({ crs: "EPSG:4326", axisOrder: "east-north" }).BBOX).toBe("-10,40,5,50");
  });

  it("separates layers and styles with commas, and escapes those in a name", () => {
    const url = getMapUrl(BASE, {
      ...MAP,
      layers: ["a,b", "c d", "é&"],
      styles: ["", "bold", ""],
    });
    expect(url).toContain("&LAYERS=a%2Cb,c%20d,%C3%A9%26&STYLES=,bold,&");
    expect(getMapUrl(BASE, { ...MAP, layers: ["a", "b"] })).toContain("&STYLES=,&");
  });

  it("has the optional parameters when they are given", () => {
    expect(query({ transparent: true, bgcolor: "#ffCC00", exceptions: "INIMAGE" })).toMatchObject({
      TRANSPARENT: "TRUE",
      BGCOLOR: "0xffCC00",
      EXCEPTIONS: "INIMAGE",
    });
    expect(query({ transparent: false, bgcolor: "0x000000" })).toMatchObject({
      TRANSPARENT: "FALSE",
      BGCOLOR: "0x000000",
    });
  });

  it.each([
    ["2020-01-01", "2020-01-01"],
    ["current", "current"],
    [new Date("2020-01-01T12:00:00Z"), "2020-01-01T12:00:00Z"],
    [new Date("2020-01-01T12:00:00.250Z"), "2020-01-01T12:00:00.250Z"],
    [["2020-01-01", new Date("2020-01-02T00:00:00Z")], "2020-01-01,2020-01-02T00:00:00Z"],
    [{ start: new Date("2020-01-01T00:00:00Z"), end: "current" }, "2020-01-01T00:00:00Z/current"],
  ] as const)("writes the time %j", (time, text) => {
    expect(query({ time }).TIME).toBe(text);
  });

  it("writes the elevation and other dimensions", () => {
    expect(
      query({ elevation: { start: 0, end: 100 }, dimensions: { wavelength: [4000, 5000] } }),
    ).toMatchObject({ ELEVATION: "0/100", DIM_WAVELENGTH: "4000,5000" });
    expect(query({ elevation: 0 }).ELEVATION).toBe("0");
  });

  it("has no prefix for time and elevation among the dimensions, as layers list them", () => {
    const { TIME, ELEVATION, ...rest } = query({ dimensions: { time: "2020", Elevation: 5 } });
    expect([TIME, ELEVATION]).toEqual(["2020", "5"]);
    expect(Object.keys(rest).filter((name) => name.startsWith("DIM_"))).toEqual([]);
  });

  it.each<[string, Partial<GetMapOptions>, RegExp]>([
    ["no layers", { layers: [] }, /layers/],
    ["not a style for each layer", { styles: ["a", "b"] }, /styles/],
    ["a box over the antimeridian", { bbox: [170, -10, -170, 10] }, /bbox/],
    ["a box without area", { bbox: [0, 0, 1, 0] }, /bbox/],
    ["a box that is not finite", { bbox: [0, 0, Number.NaN, 1] }, /bbox/],
    ["a width that is not whole", { width: 1.5 }, /width/],
    ["a height of nothing", { height: 0 }, /height/],
    ["a color by name", { bgcolor: "red" }, /bgcolor/],
    ["a date that is not one", { time: new Date("x") }, /date/i],
    ["an empty list of times", { time: [] }, /TIME/],
  ])("refuses %s", (_name, options, message) => {
    expect(() => query(options)).toThrow(RangeError);
    expect(() => query(options)).toThrow(message);
  });
});
