/**
 * Public API entry point for @wms-ts/feature-info. Re-exports only.
 */
export { parseFeatureInfo } from "./internal/parse-feature-info.js";
export { UnsupportedFeatureInfoError } from "./internal/unsupported-feature-info.js";
export type { ParseFeatureInfoOptions } from "./types.js";
