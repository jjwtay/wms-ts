/**
 * Entry point `@wms-ts/feature-info/gml32`: reads feature info as GML 3.2.1 only.
 * Re-exports only.
 */
export { featureInfoFormat } from "./internal/format.js";
export { parseFeatureInfo } from "./internal/parse-feature-info-gml32.js";
export { UnsupportedFeatureInfoError } from "./internal/unsupported-feature-info.js";
export type { ParseFeatureInfoVersionOptions } from "./types.js";
