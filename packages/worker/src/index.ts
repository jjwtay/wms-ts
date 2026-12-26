/**
 * Public API entry point for @wms-ts/worker. Re-exports only.
 */
export { WmsWorkerClient } from "./internal/client.js";
export { WmsWorkerError } from "./internal/error.js";
export type {
  AddLayerOptions,
  ClientEvents,
  ClientPlugin,
  ImageCacheOptions,
  WmsWorkerClientOptions,
} from "./internal/client.js";
export type { WmsWorkerErrorCode } from "./internal/error.js";
export type { LayerHandle } from "./internal/layer-handle.js";
export type {
  AnyContract,
  GetMapOptions,
  MapResult,
  OutdatedArea,
  PluginContract,
  PluginMessage,
  RequestAnswer,
  RequestMessage,
  RequestType,
} from "./types.js";
