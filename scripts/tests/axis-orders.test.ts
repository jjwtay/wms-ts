import { describe, expect, it } from "vitest";

import { orderIn, orderRunsOf } from "../../packages/request/src/internal/order-table.ts";
import { axisOrdersOf } from "../generate/axis-orders.ts";
import { orderTableOf } from "../generate/order-table.ts";

const axis = (system: number, position: number, name: string, direction: string) =>
  `INSERT INTO "axis" VALUES('EPSG','${system}${position}','${name}','X','${direction}','EPSG','${system}',${position},'EPSG','9001');`;
const projected = (code: number, system: number, name = "A map") =>
  `INSERT INTO "projected_crs" VALUES('EPSG','${code}','${name}',NULL,'EPSG','${system}','EPSG','4326','EPSG','1',NULL,0);`;
const geodetic = (code: number, system: number, kind: string) =>
  `INSERT INTO "geodetic_crs" VALUES('EPSG','${code}','A globe','','${kind}','EPSG','${system}','EPSG','6326',NULL,0);`;

const AXES = [
  axis(1, 1, "Easting", "east"),
  axis(1, 2, "Northing", "north"),
  // The order of the lines is not that of the axes.
  axis(2, 2, "Easting", "east"),
  axis(2, 1, "Northing", "north"),
  axis(3, 1, "Southing", "south"),
  axis(3, 2, "Westing", "west"),
  axis(4, 1, "Easting", "South along 90°E"),
  axis(4, 2, "Northing", "South along 180°E"),
  axis(5, 1, "Northing", "South along 180°E"),
  axis(5, 2, "Easting", "South along 90°E"),
  axis(6, 1, "Geodetic latitude", "north"),
  axis(6, 2, "Geodetic longitude", "east"),
  axis(7, 1, "Geodetic latitude", "north"),
  axis(7, 2, "Geodetic longitude", "east"),
  axis(7, 3, "Ellipsoidal height", "up"),
];

const ordersOf = (...systems: readonly string[]) =>
  Object.fromEntries(axisOrdersOf([...AXES, ...systems].join("\n")));

describe("axisOrdersOf", () => {
  it("has the order of the axes, by their names", () => {
    expect(
      ordersOf(
        projected(20, 1),
        projected(21, 2),
        projected(22, 4),
        geodetic(23, 6, "geographic 2D"),
      ),
    ).toEqual({ 20: "east-north", 21: "north-east", 22: "east-north", 23: "north-east" });
  });

  it("leaves out what is not clear, or not for a map", () => {
    expect(ordersOf(projected(20, 3), projected(21, 5), geodetic(22, 7, "geographic 3D"))).toEqual(
      {},
    );
  });

  it("reads names with quotes, commas and brackets", () => {
    expect(ordersOf(projected(20, 1, "Côte d''Ivoire, (a, ''b'')"))).toEqual({ 20: "east-north" });
  });

  it("does not take another statement for a system", () => {
    const usage = `INSERT INTO "usage" VALUES('EPSG','20','projected_crs','EPSG','2000','EPSG','1','EPSG','2');`;
    expect(ordersOf(usage)).toEqual({});
  });

  it("rejects a system without its axes", () => {
    expect(() => ordersOf(projected(20, 9))).toThrow(
      "EPSG:20 has the coordinate system 9, which has no axes",
    );
  });
});

describe("orderTableOf", () => {
  it("is read back by the package, with nothing for other codes", () => {
    const orders = new Map<number, "east-north" | "north-east">([
      [2003, "east-north"],
      [2000, "east-north"],
      [2001, "north-east"],
      [32766, "north-east"],
    ]);
    // Long runs, whose length has more than one letter.
    for (let code = 5000; code < 5400; code += 1) {
      orders.set(code, code < 5200 ? "east-north" : "north-east");
    }
    const runs = orderRunsOf(orderTableOf(orders));
    for (let code = 0; code < 40_000; code += 1) {
      expect(orderIn(runs, code)).toBe(orders.get(code));
    }
  });
});
