import type { Dimension } from "@wms-ts/wms130";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type ValueInterval, valuesOf } from "../src/index.js";

const values = (value: string, other: Partial<Dimension> = {}) =>
  valuesOf({ kind: "Dimension", name: "elevation", units: "CRS:88", value, ...other });

describe("valuesOf", () => {
  it.each([
    ["0,100,250.5", [0, 100, 250.5]],
    ["\n  500 ,\n 490,\n", [500, 490]],
    ["-10,+5,.5,1e3,2.50", [-10, 5, 0.5, 1000, 2.5]],
    ["0", [0]],
  ])("gives the numbers of %j in their order", (value, expected) => {
    expect(values(value)).toEqual(expected);
  });

  it.each([
    ["0/1000/100", [{ start: 0, end: 1000, resolution: 100 }]],
    ["0/1000/0", [{ start: 0, end: 1000, resolution: 0 }]],
    ["0/1000", [{ start: 0, end: 1000 }]],
    ["0/1000/", [{ start: 0, end: 1000 }]],
    [" -5 / 5 / 0.5 , 10", [{ start: -5, end: 5, resolution: 0.5 }, 10]],
  ])("gives the interval of %j, and does not list its values", (value, expected) => {
    expect(values(value)).toStrictEqual(expected);
  });

  it.each([
    ["surface, 850hPa", ["surface", "850hPa"]],
    ["surface,100", ["surface", 100]],
    ["a/b", ["a/b"]],
    ["0/10/PT1H", ["0/10/PT1H"]],
    ["0/10/1/2", ["0/10/1/2"]],
    ["/10", ["/10"]],
    ["0x10,Infinity,NaN,1e999", ["0x10", "Infinity", "NaN", "1e999"]],
  ])("keeps what is not a number in %j as text", (value, expected) => {
    expect(values(value)).toEqual(expected);
  });

  // The server knows 06, and not 6.
  it.each([
    ["00,06,12", ["00", "06", "12"]],
    ["00/18/06", ["00/18/06"]],
  ])("keeps all of %j as text, since its zeros are a part of codes", (value, expected) => {
    expect(values(value)).toEqual(expected);
  });

  it("has nothing for a dimension without values, or one of time", () => {
    expect(values("")).toBeUndefined();
    expect(values(" , ")).toBeUndefined();
    expect(values("2020,2021", { name: "Time", units: "" })).toBeUndefined();
    expect(values("2020,2021", { name: "run", units: "iso8601" })).toBeUndefined();
  });

  it("has types", () => {
    expectTypeOf(valuesOf).returns.toEqualTypeOf<
      readonly (number | string | ValueInterval)[] | undefined
    >();
    expectTypeOf<ValueInterval>().toEqualTypeOf<{
      readonly start: number;
      readonly end: number;
      readonly resolution?: number;
    }>();
  });
});
