/**
 * Entry point `@wms-ts/feature-info/gml2`: reads feature info as GML 2.1.2 only.
 * Re-exports only.
 */
export { featureInfoFormat } from "./internal/format.js";
export { parseFeatureInfo } from "./internal/parse-feature-info-gml2.js";
export { UnsupportedFeatureInfoError } from "./internal/unsupported-feature-info.js";
export type { ParseFeatureInfoVersionOptions } from "./types.js";
