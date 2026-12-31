/**
 * Public API entry point for @wms-ts/request. Re-exports only.
 */
export { type AxisOrder, axisOrderOf, UnknownAxisOrderError } from "@wms-ts/epsg";
export { describeLayerUrl } from "./internal/describe-layer.js";
export { getCapabilitiesUrl } from "./internal/get-capabilities.js";
export { getFeatureInfoUrl } from "./internal/get-feature-info.js";
export { getLegendGraphicUrl } from "./internal/get-legend-graphic.js";
export { getMapUrl } from "./internal/get-map.js";
export { getStylesUrl } from "./internal/get-styles.js";
export type {
  BaseUrl,
  BoundingBox,
  DescribeLayerOptions,
  DimensionInterval,
  DimensionValue,
  GetCapabilitiesOptions,
  GetFeatureInfoOptions,
  GetLegendGraphicOptions,
  GetMapOptions,
  GetStylesOptions,
  RequestOptions,
  WmsVersion,
} from "./types.js";
