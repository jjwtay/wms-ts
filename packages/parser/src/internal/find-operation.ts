import type { OperationType, WMSCapabilities } from "@wms-ts/wms130";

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

/**
 * Finds where a server takes a request, and the formats that it answers with.
 *
 * @param capabilities - The capabilities, as {@link parseCapabilities} gives them.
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
  capabilities: WMSCapabilities,
  name: OperationName,
): Operation | undefined {
  const operation = operationType(capabilities, name);
  const url = operation?.DCPType[0]?.HTTP.Get.OnlineResource.href;
  return operation === undefined || url === undefined
    ? undefined
    : { url, formats: operation.Format };
}
