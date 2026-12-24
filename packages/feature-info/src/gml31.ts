/**
 * Entry point `@wms-ts/feature-info/gml31`: reads feature info as GML 3.1.1 only.
 * Re-exports only.
 */
export { featureInfoFormat } from "./internal/format.js";
export { parseFeatureInfo } from "./internal/parse-feature-info-gml31.js";
export { UnsupportedFeatureInfoError } from "./internal/unsupported-feature-info.js";
export type { ParseFeatureInfoVersionOptions } from "./types.js";
