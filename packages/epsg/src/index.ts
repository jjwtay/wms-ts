/**
 * Public API entry point for @wms-ts/epsg. Re-exports only.
 */
export { axisOrderOf } from "./internal/axis-order.js";
export { crsNameOf } from "./internal/crs-name.js";
export { metersPerUnitOf } from "./internal/units.js";
export { UnknownAxisOrderError } from "./internal/unknown-axis-order.js";
export type { AxisOrder } from "./types.js";
