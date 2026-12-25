/**
 * Public API entry point for @wms-ts/request. Re-exports only.
 */
export { axisOrderOf } from "./internal/axis-order.js";
export { describeLayerUrl } from "./internal/describe-layer.js";
export { getCapabilitiesUrl } from "./internal/get-capabilities.js";
export { getFeatureInfoUrl } from "./internal/get-feature-info.js";
export { getLegendGraphicUrl } from "./internal/get-legend-graphic.js";
export { getMapUrl } from "./internal/get-map.js";
export { UnknownAxisOrderError } from "./internal/unknown-axis-order.js";
export type {
  AxisOrder,
  BaseUrl,
  BoundingBox,
  DescribeLayerOptions,
  DimensionInterval,
  DimensionValue,
  GetCapabilitiesOptions,
  GetFeatureInfoOptions,
  GetLegendGraphicOptions,
  GetMapOptions,
  RequestOptions,
  WmsVersion,
} from "./types.js";
