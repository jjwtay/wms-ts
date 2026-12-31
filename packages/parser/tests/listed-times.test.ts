import type { Dimension } from "@wms-ts/wms130";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type ListedTime,
  listedTimesOf,
  type TimeInterval,
  timeRangeOf,
  timesOf,
} from "../src/index.js";

const dimension = (value: string, other: Partial<Dimension> = {}): Dimension => ({
  kind: "Dimension",
  name: "time",
  units: "ISO8601",
  value,
  ...other,
});

const date = (text: string): Date => new Date(text);
const listed = (value: string, other?: Partial<Dimension>) =>
  listedTimesOf(dimension(value, other));

describe("listedTimesOf", () => {
  it("gives each time with the text of the server, in its order", () => {
    expect(listed("2004,1949-06, 2024-01-02T03:04Z")).toStrictEqual([
      { text: "2004", time: date("2004-01-01T00:00:00Z") },
      { text: "1949-06", time: date("1949-06-01T00:00:00Z") },
      { text: "2024-01-02T03:04Z", time: date("2024-01-02T03:04:00Z") },
    ]);
  });

  it("gives an interval as one, with its whole text", () => {
    expect(listed("1870/1949,1952/2026/P1Y")).toStrictEqual([
      { text: "1870/1949", time: { start: date("1870-01-01"), end: date("1949-01-01") } },
      {
        text: "1952/2026/P1Y",
        time: { start: date("1952-01-01"), end: date("2026-01-01"), period: "P1Y" },
      },
    ]);
  });

  it("leaves out empty items, and the white space around a text", () => {
    expect(listed("\n  2004 ,,\n 2005,\n")?.map(({ text }) => text)).toEqual(["2004", "2005"]);
  });

  // As swisstopo lists them.
  it.each([
    ["19181231", "1918-12-31T00:00:00.000Z"],
    ["99991231", "9999-12-31T00:00:00.000Z"],
    ["20240304T05Z", "2024-03-04T05:00:00.000Z"],
    ["20240304T0506Z", "2024-03-04T05:06:00.000Z"],
    ["20240304T050607Z", "2024-03-04T05:06:07.000Z"],
    ["20240304T050607.8Z", "2024-03-04T05:06:07.800Z"],
    ["20240304T050607+0200", "2024-03-04T03:06:07.000Z"],
    ["20240304T050607", "2024-03-04T05:06:07.000Z"],
  ])("reads %s, of the basic format of ISO 8601", (text, expected) => {
    expect(listed(text)).toStrictEqual([{ text, time: date(expected) }]);
  });

  it("reads an interval of the basic format", () => {
    expect(listed("19521231/20101231/P1Y,99991231")).toStrictEqual([
      {
        text: "19521231/20101231/P1Y",
        time: { start: date("1952-12-31"), end: date("2010-12-31"), period: "P1Y" },
      },
      { text: "99991231", time: date("9999-12-31") },
    ]);
  });

  it.each([
    "",
    " , ",
    "current",
    "2024-01-01,yesterday",
    "2024-01-01/current/P1D",
    "2023-02-29",
    "20230229",
    "20241301",
    "20240101T2500Z",
    // Not a form of ISO 8601: it could be a year and a month, or a day of 2020.
    "201812",
    "2018123",
    "201812311",
    "a/b/c/d",
  ])("does not guess what %j is", (value) => {
    expect(listed(value)).toBeUndefined();
  });

  it("is only for a dimension of time", () => {
    expect(listed("1000,2000", { name: "elevation", units: "EPSG:5030" })).toBeUndefined();
    expect(listed("1000", { name: "run", units: "iso8601" })).toHaveLength(1);
  });

  it("has the dates of timesOf", () => {
    const value = "2023,2024-01-01/2024-01-02/P1D,2024-03-04T05:06:07+02:00";
    expect(listed(value)?.map(({ time }) => time)).toEqual(timesOf(dimension(value)));
  });

  // Without the text beside it, its date would be written in a form that such a server refuses.
  it("leaves timesOf and timeRangeOf without the basic format", () => {
    expect(timesOf(dimension("19181231"))).toBeUndefined();
    expect(timeRangeOf(dimension("19181231"))).toBeUndefined();
  });

  it("has types", () => {
    expectTypeOf(listedTimesOf).returns.toEqualTypeOf<readonly ListedTime[] | undefined>();
    expectTypeOf<ListedTime>().toEqualTypeOf<{
      readonly text: string;
      readonly time: Date | TimeInterval;
    }>();
  });
});
