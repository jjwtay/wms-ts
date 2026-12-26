import type { DCPType, Layer, WMSCapabilities } from "@wms-ts/wms130";

/** WMS has to have a URL for each operation. There is none, so they are empty. */
const NO_URL: DCPType = {
  kind: "DCPType",
  HTTP: {
    kind: "HTTP",
    Get: { kind: "Get", OnlineResource: { kind: "OnlineResource", href: "" } },
  },
};

export function capabilitiesOf(
  title: string,
  updateSequence: number,
  layers: readonly Layer[],
  infoFormats: readonly string[],
): WMSCapabilities {
  return {
    kind: "WMS_Capabilities",
    version: "1.3.0",
    updateSequence: String(updateSequence),
    Service: {
      kind: "Service",
      Name: "WMS",
      Title: title,
      OnlineResource: { kind: "OnlineResource", href: "" },
    },
    Capability: {
      kind: "Capability",
      Request: {
        kind: "Request",
        GetCapabilities: { Format: ["text/xml"], DCPType: [NO_URL] },
        GetMap: { Format: ["image/png"], DCPType: [NO_URL] },
        ...(infoFormats.length > 0 && {
          GetFeatureInfo: { Format: infoFormats, DCPType: [NO_URL] },
        }),
      },
      Exception: { kind: "Exception", Format: ["XML"] },
      Layer: {
        kind: "Layer",
        Title: title,
        ...(layers.length > 0 && { Layer: layers }),
      },
    },
  };
}
