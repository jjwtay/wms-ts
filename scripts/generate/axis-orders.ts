/**
 * Reads the axis order of each EPSG code from the SQL files of PROJ, which have
 * the EPSG dataset.
 */
import { type Axis, mapSystemsOf } from "./proj-sql.ts";

export type AxisOrder = "east-north" | "north-east";

const EAST = /^(?:easting|geodetic longitude)$/i;
const NORTH = /^(?:northing|geodetic latitude)$/i;

/**
 * The order of `axes`, or `undefined` when there are not two of them, one to the
 * east and one to the north. On a polar map both point north, or south. Then it is
 * the name that counts, and with the northing first it is left out: servers do not
 * agree on what that means for a box.
 */
function orderOf(axes: readonly Axis[]): AxisOrder | undefined {
  const [first, second] = axes;
  if (first === undefined || second === undefined || axes.length !== 2) {
    return undefined;
  }
  if (EAST.test(first.name) && NORTH.test(second.name)) {
    return "east-north";
  }
  const isUsual = first.direction === "north" && second.direction === "east";
  return isUsual && NORTH.test(first.name) && EAST.test(second.name) ? "north-east" : undefined;
}

/** The axis order of each EPSG code of a map, where it is clear. */
export function axisOrdersOf(sql: string): Map<number, AxisOrder> {
  const orders = new Map<number, AxisOrder>();
  for (const { code, axes } of mapSystemsOf(sql)) {
    const order = orderOf(axes);
    if (order !== undefined) {
      orders.set(code, order);
    }
  }
  return orders;
}
