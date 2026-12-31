import { describe, expect, expectTypeOf, it } from "vitest";

import { type ListedTime, listedTimesOf, timeTextOf } from "../src/index.js";

/** The first item of a dimension of time with the text `value`. */
function listed(value: string): ListedTime {
  const [item] = listedTimesOf({ kind: "Dimension", name: "time", units: "ISO8601", value }) ?? [];
  if (item === undefined) {
    throw new Error(`${value} is not a time`);
  }
  return item;
}

const DATE = new Date("1960-06-15T13:45:30.678Z");

describe("timeTextOf", () => {
  it.each([
    ["1952/2026/P1Y", "1960"],
    ["1870/1949", "1960"],
    ["1952-01/2026-01/P1M", "1960-06"],
    ["1952-01-01/2026-01-01/P1D", "1960-06-15"],
    ["19521231/20101231/P1Y", "19600615"],
    ["1952-01-01T00Z/2026-01-01T00Z/PT1H", "1960-06-15T13Z"],
    ["1952-01-01T00:00Z/2026-01-01T00:00Z/PT1M", "1960-06-15T13:45Z"],
    ["1952-01-01T00:00:00Z/2026-01-01T00:00:00Z/PT1S", "1960-06-15T13:45:30Z"],
    ["1952-01-01T00:00:00.000Z/2026-01-01T00:00:00.000Z/PT1S", "1960-06-15T13:45:30.678Z"],
    ["19520101T0000Z/20260101T0000Z/PT1M", "19600615T1345Z"],
    ["19520101T000000Z/20260101T000000Z/PT1S", "19600615T134530Z"],
  ])("writes a date in the form of %s, and leaves out what the form has not", (value, expected) => {
    expect(timeTextOf(DATE, listed(value))).toBe(expected);
  });

  it("has as many digits of a second as the form", () => {
    expect(timeTextOf(DATE, listed("2024-01-01T00:00:00.0Z"))).toBe("1960-06-15T13:45:30.6Z");
    expect(timeTextOf(DATE, listed("2024-01-01T00:00:00.000000Z"))).toBe(
      "1960-06-15T13:45:30.678000Z",
    );
  });

  it("writes the same moment in the zone of the form", () => {
    expect(timeTextOf(DATE, listed("2024-01-01T00:00:00+02:00"))).toBe("1960-06-15T15:45:30+02:00");
    expect(timeTextOf(DATE, listed("20240101T0000-1530"))).toBe("19600614T2215-1530");
    // Without a zone it is UTC, as listedTimesOf reads it.
    expect(timeTextOf(DATE, listed("2024-01-01T00:00"))).toBe("1960-06-15T13:45");
  });

  it("takes the form of the start when that of the end is another one", () => {
    expect(timeTextOf(DATE, listed("2024-01-01/2024-02-01T12:00Z/PT1H"))).toBe("1960-06-15");
  });

  it("takes the form of a time that is not an interval too", () => {
    expect(timeTextOf(DATE, listed("2004,2005"))).toBe("1960");
  });

  it.each([
    "0099",
    "2024-02",
    "2024-02-29",
    "19181231",
    "2024-03-04T05Z",
    "2024-03-04T05:06:07.8Z",
    "2024-03-04T05:06:07+02:00",
    "20240304T050607-0330",
    "9999-12-31T23:59:59.999Z",
  ])("gives %s back for its own date", (text) => {
    const item = listed(text);
    expect(item.time instanceof Date && timeTextOf(item.time, item)).toBe(text);
  });

  it("does not check that the time is in the interval", () => {
    expect(timeTextOf(new Date("1800-01-01T00:00:00Z"), listed("1952/2026/P1Y"))).toBe("1800");
  });

  // With `undefined`, getMapUrl would ask for the default time.
  it("throws for a date that cannot be written", () => {
    const year = listed("1952/2026/P1Y");
    expect(() => timeTextOf(new Date(Number.NaN), year)).toThrow(RangeError);
    expect(() => timeTextOf(new Date("+010000-01-01T00:00:00Z"), year)).toThrow(RangeError);
    expect(() => timeTextOf(new Date("-000001-01-01T00:00:00Z"), year)).toThrow(RangeError);
    expect(() =>
      timeTextOf(new Date("9999-12-31T23:00:00Z"), listed("2024-01-01T00:00+02:00")),
    ).toThrow(RangeError);
  });

  it("throws for a text that is not a time", () => {
    expect(() => timeTextOf(DATE, { text: "current", time: DATE })).toThrow(
      new RangeError(`"current" is not the text of a time`),
    );
  });

  it("has types", () => {
    expectTypeOf(timeTextOf).parameters.toEqualTypeOf<[time: Date, listed: ListedTime]>();
    expectTypeOf(timeTextOf).returns.toEqualTypeOf<string>();
  });
});
