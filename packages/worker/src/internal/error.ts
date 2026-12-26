/**
 * What went wrong. The first six are codes of WMS 1.3.0.
 *
 * - `InvalidFormat`: the browser cannot write images of this format, or the plugin does not
 *   answer in it.
 * - `InvalidCRS`: the layer does not have this coordinate reference system.
 * - `LayerNotDefined`: no plugin has this layer.
 * - `StyleNotDefined`: the layer does not have this style.
 * - `LayerNotQueryable`: the layer cannot be asked what is at a pixel.
 * - `InvalidPoint`: the pixel is not in the map.
 * - `DuplicateLayer`: another plugin has a layer of this name.
 * - `InvalidLayer`: a layer of a plugin cannot be used, such as one without a CRS.
 * - `PluginNotLoaded`: the module of a plugin could not be loaded, or failed to start.
 * - `PluginFailed`: a plugin threw an error, or gave something that cannot be used.
 * - `CacheFailed`: the image cache could not be loaded or threw an error. Maps go on without it.
 * - `Timeout`: the request took longer than its `timeoutMs`.
 * - `WorkerFailed`: the worker could not be started, or had an error that nothing caught.
 * - `Closed`: the client was closed, or the plugin removed.
 */
export type WmsWorkerErrorCode =
  | "InvalidFormat"
  | "InvalidCRS"
  | "LayerNotDefined"
  | "StyleNotDefined"
  | "LayerNotQueryable"
  | "InvalidPoint"
  | "DuplicateLayer"
  | "InvalidLayer"
  | "PluginNotLoaded"
  | "PluginFailed"
  | "CacheFailed"
  | "Timeout"
  | "WorkerFailed"
  | "Closed";

/** An error as it is sent from the worker, which cannot send classes. */
export interface ErrorData {
  readonly code: WmsWorkerErrorCode;
  readonly message: string;
  readonly layer?: string | undefined;
}

/** Is thrown when the worker or a plugin cannot do what was asked. */
export class WmsWorkerError extends Error {
  override readonly name = "WmsWorkerError";
  /** What went wrong. */
  readonly code: WmsWorkerErrorCode;
  /** The `Name` of the layer, when it is about one. */
  readonly layer: string | undefined;

  /**
   * @param code - What went wrong.
   * @param message - The same, for people.
   * @param layer - The `Name` of the layer, when it is about one.
   */
  constructor(code: WmsWorkerErrorCode, message: string, layer?: string) {
    super(message);
    this.code = code;
    this.layer = layer;
  }
}

/** What to say about anything that was thrown. */
export function messageOf(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

/** `reason` as an error of ours: itself, or one with `code` that says what it says. */
export function asWorkerError(
  reason: unknown,
  code: WmsWorkerErrorCode,
  what: string,
  layer?: string,
): WmsWorkerError {
  return reason instanceof WmsWorkerError
    ? reason
    : new WmsWorkerError(code, `${what}: ${messageOf(reason)}`, layer);
}

export function toData({ code, message, layer }: WmsWorkerError): ErrorData {
  return { code, message, layer };
}

export function fromData({ code, message, layer }: ErrorData): WmsWorkerError {
  return new WmsWorkerError(code, message, layer);
}
