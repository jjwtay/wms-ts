import type * as Oldest from "@wms-ts/wms100";
import type * as Old from "@wms-ts/wms111";
import type { DCPType, Get, OperationType, WMSCapabilities } from "@wms-ts/wms130";

import type { Operation, OperationName } from "../types.js";
import { oldestOperation } from "./oldest-operation.js";

function operationType(
  { Capability }: WMSCapabilities,
  name: OperationName,
): OperationType | undefined {
  const { Request } = Capability;
  return name === "GetCapabilities" || name === "GetMap" || name === "GetFeatureInfo"
    ? Request[name]
    : // Servers have GetStyles in a namespace of their own, whose prefix is in its kind.
      Request._ExtendedOperation?.find(({ kind }) => kind === name || kind.endsWith(`:${name}`));
}

/** The first URL for `GET`. In WMS 1.1.1, `HTTP` has a list with those for `GET` and `POST`. */
function getUrl(platforms: readonly (DCPType | Old.DCPType)[]): string | undefined {
  const [first] = platforms.flatMap(({ HTTP }): readonly (Get | Old.Get | Old.Post)[] =>
    "items" in HTTP ? HTTP.items.filter(({ kind }) => kind === "Get") : [HTTP.Get],
  );
  return first?.OnlineResource.href;
}

/** Only version 1.0.0 has a list of operations. The version itself can be left out. */
function isOldest(
  capabilities: WMSCapabilities | Old.WMTMSCapabilities | Oldest.WMTMSCapabilities,
): capabilities is Oldest.WMTMSCapabilities {
  return "items" in capabilities.Capability.Request;
}

/**
 * Finds where a server takes a request, and the formats that it answers with.
 *
 * Version 1.0.0 has elements such as `<PNG/>` for the formats. Those of images are given as
 * media types, such as `image/png`, which is what servers of today take. The others are
 * the name of the element, such as `GML.1`.
 *
 * @param capabilities - The capabilities, as {@link parseCapabilities} gives them, or those
 * in the result of {@link parseAnyCapabilities}.
 * @param name - The name of the request, such as `"GetMap"`.
 * @returns The first URL for `GET` and the formats, or `undefined` when the server does
 * not have the request.
 *
 * @example
 * ```ts
 * import { findOperation } from "@wms-ts/parser";
 *
 * const map = findOperation(capabilities, "GetMap");
 * map?.url; // "https://example.com/wms?", for getMapUrl of @wms-ts/request
 * map?.formats; // ["image/png", "image/jpeg"]
 * ```
 */
export function findOperation(
  capabilities: WMSCapabilities | Old.WMTMSCapabilities | Oldest.WMTMSCapabilities,
  name: OperationName,
): Operation | undefined {
  if (isOldest(capabilities)) {
    return oldestOperation(capabilities, name);
  }
  const operation =
    capabilities.kind === "WMS_Capabilities"
      ? operationType(capabilities, name)
      : capabilities.Capability.Request[name];
  const url = operation && getUrl(operation.DCPType);
  return operation === undefined || url === undefined
    ? undefined
    : { url, formats: operation.Format };
}
