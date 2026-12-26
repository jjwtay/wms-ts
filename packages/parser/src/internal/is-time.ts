import type { Dimension } from "@wms-ts/wms130";

/** Whether the values of a dimension are times, by its units or its name. */
export function isTime({ name, units }: Dimension): boolean {
  return units.toUpperCase() === "ISO8601" || name.toLowerCase() === "time";
}
