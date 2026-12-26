/** The messages between the client and the server. They are not public, and change together. */
import type { FeatureInfoAnswer, GetMapOptions, OutdatedArea, PluginMessage } from "../types.js";
import type { ErrorData } from "./error.js";

/** What GetMap does when a layer fails. */
export type OnLayerError = "fail" | "draw-rest";

/** Where finished images are kept, with all defaults filled in. */
export type CacheConfig =
  | false
  | { readonly maxBytes: number }
  | { readonly url: string; readonly options: unknown };

export interface MapRequest extends Omit<GetMapOptions, "signal" | "timeoutMs"> {
  readonly onLayerError: OnLayerError;
  /** When it has to be done, in milliseconds since 1970: threads do not share another clock. */
  readonly deadline?: number | undefined;
}

/** The map that is shown, and what to ask about it. */
export interface InfoCall extends MapRequest {
  readonly queryLayers?: readonly string[] | undefined;
  readonly infoFormat: string;
  readonly i: number;
  readonly j: number;
  readonly featureCount: number;
}

export interface InfoAnswer {
  readonly answers: readonly FeatureInfoAnswer<unknown>[];
  readonly failed: readonly ErrorData[];
}

export interface MapAnswer {
  readonly image: ImageBitmap | Blob;
  readonly failed: readonly ErrorData[];
}

/** What the client asks, and has an answer to. `plugin` is a number that the client gives it. */
export type Call =
  | {
      readonly kind: "addLayer";
      readonly plugin: number;
      readonly url: string;
      readonly options: unknown;
    }
  | { readonly kind: "removeLayer"; readonly plugin: number }
  | { readonly kind: "getCapabilities" }
  | { readonly kind: "getMap"; readonly request: MapRequest }
  /** Without `plugin`, of all of them. */
  | {
      readonly kind: "getFeatureInfo";
      readonly plugin?: number | undefined;
      readonly request: InfoCall;
    }
  | { readonly kind: "request"; readonly plugin: number; readonly message: PluginMessage };

export type ToServer =
  | { readonly kind: "start"; readonly title: string; readonly cache: CacheConfig }
  | (Call & { readonly id: number })
  | { readonly kind: "abort"; readonly id: number }
  /** Without `plugin`, to every one of them. */
  | {
      readonly kind: "send";
      readonly plugin?: number | undefined;
      readonly message: PluginMessage;
    };

/** What the server says without being asked. */
export type ServerEvent =
  | { readonly kind: "message"; readonly plugin: number; readonly message: PluginMessage }
  | { readonly kind: "outdated"; readonly area: OutdatedArea }
  | { readonly kind: "capabilities"; readonly updateSequence: string }
  | { readonly kind: "failure"; readonly error: ErrorData };

export type ToClient =
  | { readonly kind: "ready" }
  | { readonly kind: "answer"; readonly id: number; readonly value: unknown }
  | { readonly kind: "error"; readonly id: number; readonly error: ErrorData }
  | ServerEvent;
