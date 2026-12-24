import { flatten, legendsOf, isTime, timeOf, isNorthFirst } from "./shared.mjs";

const mapOf = ({ layers, crs, bbox: [minX, minY, maxX, maxY], width, height, format, time }) => ({
  layers: layers.map((layer) => ({ layer })),
  crs,
  bounds: { minX, minY, maxX, maxY },
  width,
  height,
  format,
  ...(time && { time }),
});

export async function loadWmsClient() {
  const { createClient, negotiate } = await import("@alxcube/wms-client");
  const { default: axios } = await import("axios");
  const base = "https://example.com/wms";
  /** Answers every request with `xml`, in the type that is asked for. */
  let fetched = "";
  const httpOf = (xml) =>
    axios.create({
      adapter: async (config) => {
        fetched = config.url;
        return {
          config,
          data: config.responseType === "arraybuffer" ? new TextEncoder().encode(xml).buffer : xml,
          headers: { "content-type": "text/xml" },
          status: 200,
          statusText: "OK",
        };
      },
    });
  const readWith = async (xml) => {
    const httpClient = httpOf(xml);
    const client = xml.includes("WMT_MS_Capabilities")
      ? await negotiate(base, { httpClient })
      : createClient(base, "1.3.0", { httpClient });
    return client.getCapabilities();
  };
  return {
    async capabilities(xml) {
      const { request, layers } = (await readWith(xml)).capability;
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
              (layer.boundingBoxes ?? []).map((one) => [
                one.crs,
                [one.minX, one.minY, one.maxX, one.maxY],
              ]),
            ),
            time: timeOf(layer.dimensions?.find(isTime)?.default),
            queryable: layer.queryable,
            maxScale: layer.maxScaleDenominator,
          };
        }),
        urls: { GetMap: request.getMap?.httpGetUrl ?? request.getMap?.httpUrls?.get },
        infoFormats: request.getFeatureInfo?.responseFormats,
      };
    },
    getMap({ base: url, version = "1.3.0", ...options }) {
      // `bounds` is written as it is: x is the first axis of the CRS, as in its README.
      return isNorthFirst(options.crs) && version === "1.3.0"
        ? "by hand"
        : createClient(url, version).getMapUrl(mapOf(options));
    },
    async getCapabilities({ base: url }) {
      await createClient(url, "1.3.0", { httpClient: httpOf("<a/>") })
        .getCapabilities()
        .catch(() => {});
      return fetched;
    },
    async getFeatureInfo({ base: url, i, j, infoFormat, ...options }) {
      const client = createClient(url, "1.3.0", { httpClient: httpOf("<a/>") });
      const params = { queryLayers: options.layers, infoFormat, x: i, y: j };
      await client.getFeatureInfo({ ...mapOf(options), ...params }).catch(() => {});
      return fetched;
    },
    async exception(xml) {
      try {
        await readWith(xml);
      } catch (error) {
        const all = error.exceptions ?? [error];
        return all.map(({ code, message }) => `${code} ${message}`).join(" ");
      }
      return "";
    },
  };
}
