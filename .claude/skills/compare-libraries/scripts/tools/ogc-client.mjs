import { flatten, legendsOf, intervalOf, timeOf, isNorthFirst } from "./shared.mjs";

const withoutServer = (url) => url.replace(/server\d+\.example/, "example");
const urlOf = (endpoint, name) => endpoint.getOperationUrl(name) ?? undefined;

/** The times of a list. It has another form for a period. */
const datesOf = (values) =>
  Array.isArray(values) && values.every((one) => one instanceof Date)
    ? values.map((date) => date.getTime())
    : undefined;

export async function loadOgcClient() {
  const { enableFallbackWithoutWorker, WmsEndpoint } = await import("@camptocamp/ogc-client");
  enableFallbackWithoutWorker();
  let count = 0;
  let fetched = "";
  /** It remembers what it fetched, so each document gets a server of its own. */
  async function endpointOf(xml, base = "https://example.com/wms") {
    count += 1;
    globalThis.fetch = async (url) => {
      fetched = String(url);
      return new Response(xml, { status: 200, headers: { "content-type": "text/xml" } });
    };
    return new WmsEndpoint(base.replace("example", `server${count}.example`)).isReady();
  }
  return {
    async capabilities(xml) {
      const endpoint = await endpointOf(xml);
      const layers = flatten(endpoint.getLayers(), ({ children }) => children);
      return {
        layers: layers
          .map(({ name }) => {
            const layer = name === undefined ? undefined : endpoint.getLayerByName(name);
            return (
              layer && {
                name: layer.name,
                title: layer.title,
                crs: layer.availableCrs,
                styles: layer.styles?.map((style) => style.name),
                legends: legendsOf(layer.styles?.map((style) => [style.name, style.legendUrl])),
                // It has the geographic box in there too, in place of the one in EPSG:4326.
                geographic: layer.boundingBoxes?.["EPSG:4326"]?.map(Number),
                boxes: Object.fromEntries(
                  Object.entries(layer.boundingBoxes ?? {}).map(([crs, box]) => [
                    crs,
                    box.map(Number),
                  ]),
                ),
                time: timeOf(layer.timeDimension?.defaultValue),
                elevations: layer.elevationDimension?.values,
                times: datesOf(layer.timeDimension?.values),
                interval: intervalOf(layer.timeDimension?.values),
                queryable: layer.queryable,
                maxScale: layer.maxScaleDenominator,
              }
            );
          })
          .filter(Boolean),
        urls: {
          GetMap: urlOf(endpoint, "GetMap"),
          GetLegendGraphic: urlOf(endpoint, "GetLegendGraphic"),
        },
        infoFormats: endpoint.getServiceInfo().infoFormats,
      };
    },
    names: async (xml) => (await endpointOf(xml)).getFlattenedLayers().map(({ name }) => name),
    async description(xml) {
      const { TREE } = await import("../documents.mjs");
      const endpoint = await endpointOf(TREE.replaceAll("GetLegendGraphic", "DescribeLayer"));
      globalThis.fetch = async () => new Response(xml, { status: 200 });
      const { owsType, owsUrl } = await endpoint.describeLayer("a");
      return { type: owsType, url: owsUrl };
    },
    async getCapabilities({ base }) {
      const { TREE } = await import("../documents.mjs");
      await endpointOf(TREE, base);
      return withoutServer(fetched);
    },
    async describeLayer({ layers }) {
      const { TREE } = await import("../documents.mjs");
      const endpoint = await endpointOf(TREE.replaceAll("GetLegendGraphic", "DescribeLayer"));
      await endpoint.describeLayer(layers.join(",")).catch(() => {});
      return withoutServer(fetched);
    },
    async getMap({ base, layers, crs, bbox, width, height, format, time, version }) {
      // Its `extent` is in the order of the CRS, which the caller has to know.
      if (isNorthFirst(crs) && version === undefined) {
        return "by hand";
      }
      // It has the version from the capabilities, and asks for 1.3.0 when it does not know it.
      if (version === "1.0.0") {
        return undefined;
      }
      const { document130, OLD } = await import("../documents.mjs");
      const xml = version === "1.1.1" ? OLD : document130("");
      const endpoint = await endpointOf(
        xml.replaceAll(/https:\/\/example\.com\/wms\?map=a&amp;op=[\w:]+&amp;/g, base),
      );
      return endpoint.getMapUrl(layers, {
        widthPx: width,
        heightPx: height,
        crs,
        extent: bbox,
        outputFormat: format,
        ...(time && { time: new Date(time) }),
      });
    },
    async exception(xml) {
      try {
        await endpointOf(xml);
      } catch (error) {
        return `${error.code} ${error.message}`;
      }
      return "";
    },
  };
}
