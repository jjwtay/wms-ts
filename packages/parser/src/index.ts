/**
 * Public API entry point for @wms-ts/parser. Re-exports only.
 */
export { buildCapabilities } from "./internal/build-capabilities.js";
export { parseCapabilities } from "./internal/parse-capabilities.js";
export { parseException } from "./internal/parse-exception.js";
export { resolveLayer } from "./internal/resolve-layer.js";
export { UnsupportedVersionError } from "./internal/unsupported-version.js";
export type { ParseOptions } from "./types.js";
