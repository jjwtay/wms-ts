import { flatten, isTime, timeOf, rowOf } from "./shared.mjs";

const edges = (box) => box?.flat().map(Number);

export async function loadLoaders() {
  const wms = await import("@loaders.gl/ogc/wms/bundled");
  const sourceOf = (url) => new wms.WMSImageSource(url, {});
  return {
    capabilities(xml) {
      const options = { wms: { inheritedLayerProps: true } };
      const { layers, requests } = wms.WMSCapabilitiesLoader.parseTextSync(xml, options);
      return {
        layers: flatten(layers, (layer) => layer.layers).map((layer) => ({
          name: layer.name,
          title: layer.title,
          crs: layer.crs,
          geographic: edges(layer.geographicBoundingBox),
          boxes: Object.fromEntries(
            (layer.boundingBoxes ?? []).map(({ crs, boundingBox }) => [crs, edges(boundingBox)]),
          ),
          time: timeOf(layer.dimensions?.find(isTime)?.defaultValue),
          queryable: layer.queryable,
        })),
        infoFormats: requests.GetFeatureInfo?.mimeTypes,
      };
    },
    getCapabilities: ({ base }) => sourceOf(base).getCapabilitiesURL({ version: "1.3.0" }),
    getMap: ({ base, version = "1.3.0", ...options }) =>
      sourceOf(base).getMapURL({ version, ...options }),
    getFeatureInfo: ({ base, i, j, infoFormat, ...options }) =>
      sourceOf(base).getFeatureInfoURL({
        version: "1.3.0",
        ...options,
        x: i,
        y: j,
        info_format: infoFormat,
        query_layers: options.layers,
      }),
    getLegend: ({ base, ...options }) =>
      sourceOf(base).getLegendGraphicURL({ version: "1.3.0", ...options }),
    describeLayer: ({ base, layers }) =>
      sourceOf(base).describeLayerURL({ version: "1.3.0", layers }),
    async featureInfo(xml) {
      if (xml.includes("FeatureInfoResponse") || xml.includes("ServiceException")) {
        const { features } = wms["_WMSFeatureInfoLoader"].parseTextSync(xml);
        return features.map(({ attributes }) => rowOf({ properties: attributes }));
      }
      // It gives null for what it does not know, such as the format of MapServer.
      const found = await wms.GMLLoader.parseTextSync(xml, { gml: { shape: "geojson" } });
      return found?.features.map(rowOf);
    },
    exception: (xml) => String(wms.WMSErrorLoader.parseTextSync(xml)),
  };
}
