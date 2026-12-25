import type * as Old from "@wms-ts/wms111";
import type { DCPType, Get, OperationType, WMSCapabilities } from "@wms-ts/wms130";

import type { Operation, OperationName } from "../types.js";

function operationType(
  { Capability }: WMSCapabilities,
  name: OperationName,
): OperationType | undefined {
  const { Request } = Capability;
  return name === "GetLegendGraphic" || name === "DescribeLayer"
    ? Request._ExtendedOperation?.find(({ kind }) => kind === name)
    : Request[name];
}

/** The first URL for `GET`. In WMS 1.1.1, `HTTP` has a list with those for `GET` and `POST`. */
function getUrl(platforms: readonly (DCPType | Old.DCPType)[]): string | undefined {
  const [first] = platforms.flatMap(({ HTTP }): readonly (Get | Old.Get | Old.Post)[] =>
    "items" in HTTP ? HTTP.items.filter(({ kind }) => kind === "Get") : [HTTP.Get],
  );
  return first?.OnlineResource.href;
}

/**
 * Finds where a server takes a request, and the formats that it answers with.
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
  capabilities: WMSCapabilities | Old.WMTMSCapabilities,
  name: OperationName,
): Operation | undefined {
  const operation =
    capabilities.kind === "WMS_Capabilities"
      ? operationType(capabilities, name)
      : capabilities.Capability.Request[name];
  const url = operation && getUrl(operation.DCPType);
  return operation === undefined || url === undefined
    ? undefined
    : { url, formats: operation.Format };
}
