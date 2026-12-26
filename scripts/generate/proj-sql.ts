/** Reads the SQL files of PROJ, which have the EPSG dataset. */

export interface Axis {
  readonly name: string;
  readonly direction: string;
  /** The code of its unit. */
  readonly unit: string;
}

/** A coordinate reference system for maps: a projected or a geographic 2D one. */
export interface MapSystem {
  readonly code: number;
  readonly axes: readonly Axis[];
}

/** The values of each `INSERT` into `table`. `NULL` is an empty text. */
export function* rowsOf(sql: string, table: string): Generator<readonly string[]> {
  const start = `INSERT INTO "${table}" VALUES(`;
  for (const line of sql.split("\n")) {
    if (line.startsWith(start)) {
      const values = line
        .slice(start.length)
        .matchAll(/'((?:[^']|'')*)'|NULL|-?[0-9.]+(?:e[-+]?[0-9]+)?/gi);
      yield Array.from(values, ([value, text]) =>
        value === "NULL" ? "" : (text?.replaceAll("''", "'") ?? value),
      );
    }
  }
}

/** The axes of each coordinate system of EPSG, by its code. */
function axesOf(sql: string): Map<string, Axis[]> {
  const systems = new Map<string, Axis[]>();
  for (const row of rowsOf(sql, "axis")) {
    const [authority, , name = "", , direction = "", , system = "", position, , unit = ""] = row;
    if (authority === "EPSG") {
      const axes = systems.get(system) ?? [];
      axes[Number(position) - 1] = { name, direction, unit };
      systems.set(system, axes);
    }
  }
  return systems;
}

/** The systems of EPSG for maps, first the projected ones. */
export function* mapSystemsOf(sql: string): Generator<MapSystem> {
  const systems = axesOf(sql);
  const systemOf = (code: string, system: string): MapSystem => {
    const axes = systems.get(system);
    if (axes === undefined) {
      throw new Error(`EPSG:${code} has the coordinate system ${system}, which has no axes`);
    }
    return { code: Number(code), axes };
  };
  for (const [authority, code = "", , , , system = ""] of rowsOf(sql, "projected_crs")) {
    if (authority === "EPSG") {
      yield systemOf(code, system);
    }
  }
  for (const [authority, code = "", , , kind, , system = ""] of rowsOf(sql, "geodetic_crs")) {
    if (authority === "EPSG" && kind === "geographic 2D") {
      yield systemOf(code, system);
    }
  }
}
