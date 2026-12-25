/**
 * Reads the axis order of each EPSG code from the SQL files of PROJ, which have
 * the EPSG dataset.
 */
export type AxisOrder = "east-north" | "north-east";

const EAST = /^(?:easting|geodetic longitude)$/i;
const NORTH = /^(?:northing|geodetic latitude)$/i;

interface Axis {
  readonly name: string;
  readonly direction: string;
}

/** The values of each `INSERT` into `table`. `NULL` is an empty text. */
function* rowsOf(sql: string, table: string): Generator<readonly string[]> {
  const start = `INSERT INTO "${table}" VALUES(`;
  for (const line of sql.split("\n")) {
    if (line.startsWith(start)) {
      const values = line.slice(start.length).matchAll(/'((?:[^']|'')*)'|NULL|-?[0-9.]+/g);
      yield Array.from(values, ([value, text]) => text?.replaceAll("''", "'") ?? value);
    }
  }
}

/** The axes of each coordinate system of EPSG, by its code. */
function axesOf(sql: string): Map<string, Axis[]> {
  const systems = new Map<string, Axis[]>();
  for (const row of rowsOf(sql, "axis")) {
    const [authority, , name = "", , direction = "", , system = "", position] = row;
    if (authority === "EPSG") {
      const axes = systems.get(system) ?? [];
      axes[Number(position) - 1] = { name, direction };
      systems.set(system, axes);
    }
  }
  return systems;
}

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
  const systems = axesOf(sql);
  const orders = new Map<number, AxisOrder>();
  const add = (code: string, system: string): void => {
    const axes = systems.get(system);
    if (axes === undefined) {
      throw new Error(`EPSG:${code} has the coordinate system ${system}, which has no axes`);
    }
    const order = orderOf(axes);
    if (order !== undefined) {
      orders.set(Number(code), order);
    }
  };
  for (const [authority, code = "", , , , system = ""] of rowsOf(sql, "projected_crs")) {
    if (authority === "EPSG") {
      add(code, system);
    }
  }
  for (const [authority, code = "", , , kind, , system = ""] of rowsOf(sql, "geodetic_crs")) {
    if (authority === "EPSG" && kind === "geographic 2D") {
      add(code, system);
    }
  }
  return orders;
}
