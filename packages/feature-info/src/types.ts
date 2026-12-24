/** Shared public types of @wms-ts/feature-info. */
import type { ParseGmlOptions, ParseGmlVersionOptions } from "@gml-ts/parser";

interface MapServerOptions {
  /**
   * The name of the root element that MapServer writes, for a server that sets
   * another one with the metadata `gml_rootname`.
   *
   * @defaultValue `"msGMLOutput"`
   */
  readonly mapServerRoot?: string;
}

/**
 * Options of {@link parseFeatureInfo}: those of `parseGml` of `@gml-ts/parser`,
 * apart from `serviceExceptions`, since exceptions are always thrown.
 */
export interface ParseFeatureInfoOptions
  extends Omit<ParseGmlOptions, "serviceExceptions">, MapServerOptions {}

/** Options of the `parseFeatureInfo` of the entry point of one version of GML. */
export interface ParseFeatureInfoVersionOptions
  extends Omit<ParseGmlVersionOptions, "serviceExceptions">, MapServerOptions {}
