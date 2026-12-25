import type { Dimension } from "@wms-ts/wms130";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type TimeInterval, type TimeRange, timeRangeOf, timesOf } from "../src/index.js";

const dimension = (value: string, other: Partial<Dimension> = {}): Dimension => ({
  kind: "Dimension",
  name: "time",
  units: "ISO8601",
  value,
  ...other,
});

/** The range as text, or `undefined`. */
function range(value: string, other?: Partial<Dimension>): readonly string[] | undefined {
  const found = timeRangeOf(dimension(value, other));
  return found && [found.start.toISOString(), found.end.toISOString()];
}

const hour = (index: number): string => new Date(Date.UTC(2000, 0, 1, index)).toISOString();

const DAY = "2024-01-02T00:00:00.000Z";

describe("timeRangeOf", () => {
  it.each([
    ["an interval", "2024-01-01T00:00:00Z/2024-01-02T00:00:00Z/PT1H"],
    ["an interval without a period", "2024-01-01/2024-01-02"],
    ["a list", "2024-01-01,2024-01-01T12:00:00Z,2024-01-02"],
    ["a list that is not in order", "2024-01-02,2024-01-01"],
    ["a list with intervals", "2024-01-01T06:00Z/2024-01-02/PT6H,2024-01-01"],
    ["white space and an empty item", "\n  2024-01-01 ,\n 2024-01-02,\n"],
  ])("has the first and the last time of %s", (_name, value) => {
    expect(range(value)).toEqual(["2024-01-01T00:00:00.000Z", DAY]);
  });

  it("has one time twice", () => {
    expect(range("2024-01-02")).toEqual([DAY, DAY]);
  });

  it.each([
    ["2024", "2024-01-01T00:00:00.000Z"],
    ["2024-03", "2024-03-01T00:00:00.000Z"],
    ["2024-02-29", "2024-02-29T00:00:00.000Z"],
    ["2024-03-04T05Z", "2024-03-04T05:00:00.000Z"],
    ["2024-03-04T05:06Z", "2024-03-04T05:06:00.000Z"],
    ["2024-03-04T05:06:07Z", "2024-03-04T05:06:07.000Z"],
    ["2024-03-04T05:06:07.8Z", "2024-03-04T05:06:07.800Z"],
    ["2024-03-04T05:06:07.123456Z", "2024-03-04T05:06:07.123Z"],
    ["2024-03-04T05:06:07+02:00", "2024-03-04T03:06:07.000Z"],
    // Without a zone it is UTC, and not that of the computer.
    ["2024-03-04T05:06:07", "2024-03-04T05:06:07.000Z"],
    ["0099-01-01", "0099-01-01T00:00:00.000Z"],
  ])("reads %s from its first moment", (value, expected) => {
    expect(range(value)).toEqual([expected, expected]);
  });

  it.each([
    "",
    " , ",
    "current",
    "2024-01-01/current/P1D",
    "2024-01-01/PRESENT",
    "2024-01-01,yesterday",
    "2023-02-29",
    "2024-13-01",
    "2024-01-01T25:00Z",
    "M250",
    "20240101",
    "2024-01-01/2024-01-02/P1D/P2D",
    "/2024-01-02",
  ])("does not guess what %j is", (value) => {
    expect(range(value)).toBeUndefined();
  });

  it("knows a dimension of time by its units or its name", () => {
    expect(range("2024-01-02", { name: "reference_time", units: "iso8601" })).toEqual([DAY, DAY]);
    expect(range("2024-01-02", { name: "TIME", units: "" })).toEqual([DAY, DAY]);
    expect(range("1000/2000/100", { name: "elevation", units: "EPSG:5030" })).toBeUndefined();
  });

  it("reads long lists", () => {
    const value = Array.from({ length: 200_000 }, (_, index) => hour(index)).join(",");
    expect(range(value)).toEqual([hour(0), hour(199_999)]);
  });

  it("has types", () => {
    expectTypeOf(timeRangeOf).returns.toEqualTypeOf<TimeRange | undefined>();
    expectTypeOf<TimeRange>().toEqualTypeOf<{ readonly start: Date; readonly end: Date }>();
  });
});

const date = (text: string): Date => new Date(text);
const times = (value: string, other?: Partial<Dimension>) => timesOf(dimension(value, other));

describe("timesOf", () => {
  it("gives each time of a list, in its order", () => {
    expect(times("\n 2024-01-02, 2024-01-01T12:00:00Z,\n2025,")).toEqual([
      date("2024-01-02T00:00:00Z"),
      date("2024-01-01T12:00:00Z"),
      date("2025-01-01T00:00:00Z"),
    ]);
  });

  it("gives an interval with its period as written, and does not list its times", () => {
    expect(times("2024-01-01/2024-01-02/PT1H")).toStrictEqual([
      { start: date("2024-01-01"), end: date("2024-01-02"), period: "PT1H" },
    ]);
    expect(times("2023, 2024-01-01 / 2024-01-02 / P1D ")).toStrictEqual([
      date("2023-01-01"),
      { start: date("2024-01-01"), end: date("2024-01-02"), period: "P1D" },
    ]);
  });

  it.each(["2024-01-01/2024-01-02", "2024-01-01/2024-01-02/"])("has no period for %s", (value) => {
    expect(times(value)).toStrictEqual([{ start: date("2024-01-01"), end: date("2024-01-02") }]);
  });

  it.each(["", " , ", "current", "2024-01-01,yesterday", "2024-01-01/current/P1D", "a/b/c/d"])(
    "does not guess what %j is",
    (value) => {
      expect(times(value)).toBeUndefined();
    },
  );

  it("is only for a dimension of time", () => {
    expect(times("1000,2000", { name: "elevation", units: "EPSG:5030" })).toBeUndefined();
  });

  it("has types", () => {
    expectTypeOf(timesOf).returns.toEqualTypeOf<readonly (Date | TimeInterval)[] | undefined>();
    expectTypeOf<TimeInterval>().toEqualTypeOf<{
      readonly start: Date;
      readonly end: Date;
      readonly period?: string;
    }>();
  });
});
