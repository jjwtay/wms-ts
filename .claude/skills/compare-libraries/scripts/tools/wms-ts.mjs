import { flatten, legendsOf, isTime, timeOf, rowOf } from "./shared.mjs";

const edges = ({ minx, miny, maxx, maxy }) => [minx, miny, maxx, maxy];

export async function loadOurs() {
  const { featuresOf } = await import("@gml-ts/parser");
  const { toGeoJson } = await import("@gml-ts/geojson");
  const {
    buildAnyCapabilities,
    findOperation,
    parseAnyCapabilities,
    parseException,
    parseLayerDescriptions,
    rootLayerOf,
    timeRangeOf,
    timesOf,
    valuesOf,
  } = await import("@wms-ts/parser");
  const { parseFeatureInfo } = await import("@wms-ts/feature-info");
  const request = await import("@wms-ts/request");
  const { saxAdapter: adapter } = await import("@xmlez/adapter-sax");
  const map = ({ base, version, ...options }) => {
    // It throws for a system that it does not know, and then the caller has to say the order.
    return version === undefined && request.axisOrderOf(options.crs) === undefined
      ? "by hand"
      : request.getMapUrl(base, { ...options, ...(version && { version }) });
  };
  const intervalOf = (dimension) => {
    const range = dimension && timeRangeOf(dimension);
    return range && [range.start.getTime(), range.end.getTime()];
  };
  /** Each time of a list, or `undefined` when it has a period. */
  const datesOf = (dimension) => {
    const times = dimension && timesOf(dimension);
    return times?.every((one) => one instanceof Date)
      ? times.map((date) => date.getTime())
      : undefined;
  };
  return {
    capabilities(xml) {
      const result = parseAnyCapabilities(xml, adapter);
      const root = rootLayerOf(result);
      const url = (name) => findOperation(result.capabilities, name)?.url;
      return {
        layers: flatten(root && [root], (layer) => layer.Layer).map((layer) => {
          const box = layer.EX_GeographicBoundingBox;
          const elevation = layer.Dimension?.find(({ name }) => name === "elevation");
          return {
            name: layer.Name,
            title: layer.Title,
            crs: layer.CRS,
            styles: layer.Style?.map(({ Name }) => Name),
            legends: legendsOf(
              layer.Style?.map(({ Name, LegendURL }) => [
                Name,
                LegendURL?.[0]?.OnlineResource.href,
              ]),
            ),
            geographic: box && [
              box.westBoundLongitude,
              box.southBoundLatitude,
              box.eastBoundLongitude,
              box.northBoundLatitude,
            ],
            boxes: Object.fromEntries(
              (layer.BoundingBox ?? []).map((one) => [one.CRS, edges(one)]),
            ),
            time: timeOf(layer.Dimension?.find(isTime)?.default),
            times: datesOf(layer.Dimension?.find(isTime)),
            interval: intervalOf(layer.Dimension?.find(isTime)),
            elevations: elevation && valuesOf(elevation),
            queryable: layer.queryable,
            maxScale: layer.MaxScaleDenominator,
          };
        }),
        urls: { GetMap: url("GetMap"), GetLegendGraphic: url("GetLegendGraphic") },
        infoFormats: findOperation(result.capabilities, "GetFeatureInfo")?.formats,
      };
    },
    getCapabilities: ({ base }) => request.getCapabilitiesUrl(base),
    getMap: map,
    getFeatureInfo: ({ base, ...options }) => request.getFeatureInfoUrl(base, options),
    getLegend: ({ base, ...options }) => request.getLegendGraphicUrl(base, options),
    describeLayer: ({ base, ...options }) => request.describeLayerUrl(base, options),
    description(xml) {
      const [first] = parseLayerDescriptions(xml, adapter);
      return { type: first?.service, url: first?.url };
    },
    featureInfo(xml) {
      const document = parseFeatureInfo(xml, adapter);
      const { features } = toGeoJson(document, { reproject: false });
      const found = [...featuresOf(document)].length;
      return features.length === found ? features.map(rowOf) : `${features.length} of ${found}`;
    },
    exception: (xml) => JSON.stringify(parseException(xml, adapter)),
    rewrite: (xml) => buildAnyCapabilities(parseAnyCapabilities(xml, adapter), adapter),
  };
}
