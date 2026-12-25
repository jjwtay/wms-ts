import { describe, expect, it } from "vitest";

import { axisOrderExtract, readAxisOrderExtract } from "../generate/axis-order-extract.ts";
import type { AxisOrder } from "../generate/axis-orders.ts";

const ORDERS: ReadonlyMap<number, AxisOrder> = new Map([
  [2003, "north-east"],
  [2000, "east-north"],
  [2001, "east-north"],
  [2002, "east-north"],
  [32766, "east-north"],
]);
const TEXT = `# Source: EPSG v1 of PROJ 2
2000-2002 east-north
2003 north-east
32766 east-north
`;

describe("the extract of the axis orders", () => {
  it("has a line for the codes that follow each other", () => {
    expect(axisOrderExtract(ORDERS, "EPSG v1 of PROJ 2")).toBe(TEXT);
  });

  it("is read back, with its source", () => {
    const { source, orders } = readAxisOrderExtract(TEXT);
    expect(source).toBe("EPSG v1 of PROJ 2");
    expect(orders).toEqual(new Map([...ORDERS].toSorted(([a], [b]) => a - b)));
  });

  it.each([
    ["without a source", "2000 east-north\n", "has no source"],
    ["with another order", "# Source: a\n2000 east\n", 'Line 2 is not one of codes: "2000 east"'],
    ["with a range that ends first", "# Source: a\n5-4 east-north\n", "Line 2 is not"],
    ["that is not sorted", "# Source: a\n5 east-north\n5 north-east\n", "Line 3 is not"],
  ])("is refused %s", (_name, text, message) => {
    expect(() => readAxisOrderExtract(text)).toThrow(message);
  });
});
