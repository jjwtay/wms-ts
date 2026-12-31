/**
 * Entry point `@wms-ts/feature-info/lazy`: reads feature info of every version of GML, and
 * loads the code for a version when there is an answer in it. Re-exports only.
 */
export { featureInfoFormat } from "./internal/format.js";
export { parseFeatureInfo } from "./internal/parse-feature-info-lazy.js";
export { UnsupportedFeatureInfoError } from "./internal/unsupported-feature-info.js";
export type { ParseFeatureInfoOptions } from "./types.js";
