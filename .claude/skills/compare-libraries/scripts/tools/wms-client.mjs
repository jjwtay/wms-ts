import { flatten, legendsOf, isTime, timeOf } from "./shared.mjs";

const mapOf = ({ layers, crs, bbox: [minX, minY, maxX, maxY], width, height, format, time }) => ({
  layers: layers.map((layer) => ({ layer })),
  crs,
  bounds: { minX, minY, maxX, maxY },
  width,
  height,
  format,
  ...(time && { time }),
});

/** Since version 1.0.0 it has functions that need no client, for those who fetch themselves. */
export async function loadWmsClient() {
  const {
    getCapabilitiesUrl,
    getFeatureInfoUrl,
    getMapUrl,
    isNorthFirst,
    readCapabilities,
    readExceptions,
  } = await import("@alxcube/wms-client");
  /** It always has the easting first in a box, as its README says. The cases have what is written. */
  const asWritten = ({ crs, minX, minY, maxX, maxY }) =>
    isNorthFirst(crs) ? [minY, minX, maxY, maxX] : [minX, minY, maxX, maxY];
  return {
    capabilities(xml) {
      const { request, layers } = readCapabilities(xml).capability;
      return {
        layers: flatten(layers, (layer) => layer.layers).map((layer) => {
          const box = layer.geographicBounds;
          return {
            name: layer.name,
            title: layer.title,
            crs: layer.crs,
            styles: layer.styles?.map(({ name }) => name),
            legends: legendsOf(
              layer.styles?.map(({ name, legendUrls }) => [name, legendUrls?.[0]?.url]),
            ),
            geographic: box && [box.west, box.south, box.east, box.north],
            boxes: Object.fromEntries(
              (layer.boundingBoxes ?? []).map((one) => [one.crs, asWritten(one)]),
            ),
            time: timeOf(layer.dimensions?.find(isTime)?.default),
            queryable: layer.queryable,
            maxScale: layer.maxScaleDenominator,
          };
        }),
        urls: { GetMap: request.getMap?.httpGetUrl },
        infoFormats: request.getFeatureInfo?.responseFormats,
      };
    },
    getMap: ({ base, version = "1.3.0", ...options }) => getMapUrl(base, version, mapOf(options)),
    getCapabilities: ({ base }) => getCapabilitiesUrl(base, "1.3.0"),
    getFeatureInfo: ({ base, i, j, infoFormat, version = "1.3.0", ...options }) =>
      getFeatureInfoUrl(base, version, {
        ...mapOf(options),
        queryLayers: options.layers,
        infoFormat,
        x: i,
        y: j,
      }),
    exception: (xml) => JSON.stringify(readExceptions(xml) ?? ""),
  };
}
