import { fromOpenLayers } from "./shared.mjs";

export async function loadWmsCapabilities() {
  const { DOMParser } = await import("@xmldom/xmldom");
  const { default: loaded } = await import("wms-capabilities");
  const Reader = loaded.default ?? loaded;
  return { capabilities: (xml) => fromOpenLayers(new Reader(xml, DOMParser).toJSON()) };
}
