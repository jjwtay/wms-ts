import { isNorthFirst, rowOf, fromOpenLayers } from "./shared.mjs";

const load = async (path) => (await import(`ol/${path}.js`)).default;
const paramsOf = ({ layers, format, time, version }) => ({
  LAYERS: layers.join(","),
  STYLES: "",
  FORMAT: format,
  ...(time && { TIME: time }),
  VERSION: version ?? "1.3.0",
});

async function useDom() {
  const { JSDOM } = await import("jsdom");
  const { window } = new JSDOM("");
  for (const name of ["DOMParser", "XMLSerializer", "Node", "Document", "Element"]) {
    globalThis[name] = window[name];
  }
  globalThis.document = window.document;
}

export async function loadOpenLayers() {
  await useDom();
  const [WMSCapabilities, WMSGetFeatureInfo, WFS, GML32, GeoJSON] = await Promise.all(
    ["WMSCapabilities", "WMSGetFeatureInfo", "WFS", "GML32", "GeoJSON"].map((name) =>
      load(`format/${name}`),
    ),
  );
  const { get } = await import("ol/proj.js");
  // `getRequestUrl` is what its layers and `createLoader` use, without fetching the picture.
  const { getFeatureInfoUrl, getLegendUrl, getRequestUrl } = await import("ol/source/wms.js");
  const readers = (xml) => {
    if (xml.includes("gml/3.2")) {
      return new GML32();
    }
    // Its reader of feature info has GML 2 only: for GML 3 somebody who knows it takes that of WFS.
    return xml.includes("featureMembers") ? new WFS() : new WMSGetFeatureInfo();
  };
  return {
    capabilities: (xml) => fromOpenLayers(new WMSCapabilities().read(xml)),
    getMap({ base, crs, bbox, width, height, ...options }) {
      // The caller can give the parameters WMTVER and REQUEST of this version.
      if (options.version === "1.0.0") {
        return "by hand";
      }
      const projection = get(crs);
      if (projection === null) {
        // It knows no others without proj4, and a definition that has the axes.
        return isNorthFirst(crs) || crs === "EPSG:25832" ? "by hand" : undefined;
      }
      return getRequestUrl(base, bbox, [width, height], projection, {
        SERVICE: "WMS",
        REQUEST: "GetMap",
        ...paramsOf(options),
      });
    },
    getFeatureInfo({ base, crs, bbox, width, i, j, infoFormat, ...options }) {
      // It takes a coordinate, and centers a map of its own size on it: the box differs.
      const resolution = (bbox[2] - bbox[0]) / width;
      const coordinate = [bbox[0] + (i + 0.5) * resolution, bbox[3] - (j + 0.5) * resolution];
      const params = { ...paramsOf(options), INFO_FORMAT: infoFormat };
      return getFeatureInfoUrl({ url: base, params, projection: crs }, coordinate, resolution);
    },
    getLegend: ({ base, layer }) => getLegendUrl({ url: base, params: { LAYER: layer } }),
    featureInfo(xml) {
      const found = readers(xml).readFeatures(xml);
      return new GeoJSON().writeFeaturesObject(found).features.map(rowOf);
    },
  };
}
