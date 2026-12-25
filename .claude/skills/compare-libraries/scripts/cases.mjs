/**
 * The cases: what is asked of every library, and the right answer, worked out by hand from
 * the documents and from the texts of WMS 1.3.0, 1.1.1 and 1.0.0. Each `ask` gets the functions of a library, see
 * `tools.mjs`. A library that does not have the function, or gives `undefined`, does not have it.
 */
import * as documents from "./documents.mjs";

const layer =
  (name, pick, xml = documents.TREE) =>
  async (tool) => {
    const found = (await tool.capabilities(xml)).layers.find((one) => one.name === name);
    return found === undefined ? undefined : pick(found);
  };
const names = (xml) => async (tool) =>
  (await tool.capabilities(xml)).layers.map(({ name }) => name).filter(Boolean);

/** The parameters of a URL, with their names in capitals. */
function parametersOf(url) {
  const { origin, pathname, searchParams } = new URL(url);
  const entries = [...searchParams].map(([name, value]) => [name.toUpperCase(), value]);
  const all = Object.fromEntries(entries);
  return {
    ...all,
    address: origin + pathname,
    isRepeated: Object.keys(all).length < entries.length,
  };
}
/** Only the parameters in `wanted`, from a URL. */
const url = (method, options, wanted) => async (tool) => {
  const result = await tool[method]({ base: "https://example.com/wms", ...options });
  if (result === undefined || result === "by hand") {
    return result;
  }
  const parameters = parametersOf(result);
  return Object.fromEntries(wanted.map((name) => [name, parameters[name]]));
};
const MAP = {
  layers: ["a", "b"],
  crs: "EPSG:3857",
  bbox: [1, 2, 3, 4],
  width: 10,
  height: 20,
  format: "image/png",
};
/** What GetFeatureInfo asks, and the middle of the pixel: a library can take another map around it. */
const askedPoint = (version, more, column, row) => async (tool) => {
  const size = { height: 20, width: 20 };
  const options = { ...MAP, ...size, infoFormat: "text/xml", i: 3, j: 4, ...version };
  const wanted = ["REQUEST", "LAYERS", "QUERY_LAYERS", "INFO_FORMAT", ...more];
  const all = await url("getFeatureInfo", options, [
    ...wanted,
    "BBOX",
    "WIDTH",
    "HEIGHT",
    column,
    row,
  ])(tool);
  if (all === undefined) {
    return undefined;
  }
  const [west, south, east, north] = all.BBOX.split(",").map(Number);
  const x = west + ((Number(all[column]) + 0.5) * (east - west)) / Number(all.WIDTH);
  const y = north - ((Number(all[row]) + 0.5) * (north - south)) / Number(all.HEIGHT);
  const point = [x.toFixed(5), y.toFixed(5)];
  return { ...Object.fromEntries(wanted.map((name) => [name, all[name]])), point };
};
const boxOf = (crs, expected) => ({
  ask: url("getMap", { ...MAP, crs }, ["CRS", "BBOX"]),
  expected: { CRS: crs, BBOX: expected },
});

/** `error` when a function throws, with whether the message has the text of the server. */
async function errorOf(run) {
  try {
    await run();
  } catch (error) {
    return /No layer x/.test(String(error?.message ?? error)) ? "says why" : "throws";
  }
  return "silent";
}
const features = (xml) => async (tool) => tool.featureInfo(xml);
const point = { type: "Point", coordinates: [1, 2] };

export const CASES = {
  capabilities: {
    "names of the layers": { ask: names(documents.TREE), expected: ["child", "own", "007"] },
    "a title with an entity": { ask: layer("child", (l) => l.title), expected: "Rivers & lakes" },
    "a title in CDATA": { ask: layer("own", (l) => l.title), expected: "Own <things>" },
    "CRS that is inherited": {
      ask: layer("child", (l) => l.crs),
      expected: ["EPSG:3857", "EPSG:4326"],
    },
    "CRS that is added": {
      ask: layer("own", (l) => l.crs),
      expected: ["EPSG:25832", "EPSG:3857", "EPSG:4326"],
    },
    "style that is inherited": { ask: layer("child", (l) => l.styles), expected: ["shared"] },
    "style that is added": {
      ask: layer("own", (l) => l.styles),
      expected: ["shared", "special"],
    },
    "URL of a legend": {
      ask: layer("own", (l) => l.legends?.special),
      expected: "https://example.com/legend?a=1&s=special",
    },
    "geographic box that is inherited": {
      ask: layer("child", (l) => l.geographic),
      expected: [5, 47, 15, 55],
    },
    "geographic box of its own": {
      ask: layer("own", (l) => l.geographic),
      expected: [6, 48, 7, 49],
    },
    "one of two boxes replaced": {
      ask: layer("own", (l) => l.boxes),
      expected: { "EPSG:3857": [5, 6, 7, 8], "EPSG:4326": [47, 5, 55, 15] },
    },
    "time that is inherited": {
      ask: layer("child", (l) => l.time),
      expected: Date.UTC(2024, 0, 2),
    },
    "time that is replaced": { ask: layer("own", (l) => l.time), expected: Date.UTC(2020, 0, 1) },
    "start and end of the times, as dates": {
      ask: layer("child", (l) => l.interval),
      expected: [Date.UTC(2024, 0, 1), Date.UTC(2024, 0, 2)],
    },
    "a list of times, as dates": {
      ask: layer("child", (l) => l.times, documents.TIMES),
      expected: [Date.UTC(2024, 0, 1), Date.UTC(2024, 0, 2), Date.UTC(2024, 1, 1)],
    },
    "a list of elevations, as numbers": {
      ask: layer("child", (l) => l.elevations, documents.ELEVATIONS),
      expected: [0, 100, 250.5],
    },
    "queryable that is inherited": { ask: layer("child", (l) => l.queryable), expected: true },
    "queryable that is turned off": { ask: layer("own", (l) => l.queryable), expected: false },
    "scale that is inherited": { ask: layer("child", (l) => l.maxScale), expected: 50_000 },
    "URL of GetMap": {
      ask: async (tool) => (await tool.capabilities(documents.TREE)).urls?.GetMap,
      expected: "https://example.com/wms?map=a&op=GetMap&",
    },
    "URL of GetLegendGraphic": {
      ask: async (tool) => (await tool.capabilities(documents.TREE)).urls?.GetLegendGraphic,
      expected: "https://example.com/wms?map=a&op=sld:GetLegendGraphic&",
    },
    "formats of GetFeatureInfo": {
      ask: async (tool) => (await tool.capabilities(documents.TREE)).infoFormats,
      expected: ["application/vnd.ogc.gml", "text/html"],
    },
    "elements with a prefix": { ask: names(documents.PREFIXED), expected: ["child", "own", "007"] },
    "layers beside an invalid one": {
      ask: async (tool) => (await names(documents.INVALID)(tool)).includes("good"),
      expected: true,
    },
    "WMS 1.1.1": { ask: names(documents.OLD), expected: ["roads"] },
    "WMS 1.1.1, a list of codes in one SRS": {
      ask: layer("child", (l) => l.crs, documents.OLD_TREE),
      expected: ["EPSG:3857", "EPSG:4326"],
    },
    "WMS 1.1.1, SRS that is added": {
      ask: layer("own", (l) => l.crs, documents.OLD_TREE),
      expected: ["EPSG:25832", "EPSG:3857", "EPSG:4326"],
    },
    "WMS 1.1.1, geographic box that is inherited": {
      ask: layer("child", (l) => l.geographic, documents.OLD_TREE),
      expected: [5, 47, 15, 55],
    },
    "WMS 1.1.1, time that is inherited": {
      ask: layer("child", (l) => l.time, documents.OLD_TREE),
      expected: Date.UTC(2024, 0, 2),
    },
    "WMS 1.1.1, time that is replaced": {
      ask: layer("own", (l) => l.time, documents.OLD_TREE),
      expected: Date.UTC(2020, 0, 1),
    },
    "WMS 1.1.1, URL of GetMap after that for POST": {
      ask: async (tool) => (await tool.capabilities(documents.OLD_TREE)).urls?.GetMap,
      expected: "https://example.com/wms?map=a&op=GetMap&",
    },
    "WMS 1.0.0": { ask: names(documents.OLDEST), expected: ["roads"] },
    "WMS 1.0.0, a list of codes in one SRS": {
      ask: layer("roads", (l) => l.crs, documents.OLDEST),
      expected: ["EPSG:3857", "EPSG:4326"],
    },
    "WMS 1.0.0, URL of GetMap": {
      ask: async (tool) => (await tool.capabilities(documents.OLDEST)).urls?.GetMap,
      expected: "https://example.com/wms?map=a&op=Map&",
    },
  },
  requests: {
    // VERSION is optional in this request only.
    "GetCapabilities with a query in the URL": {
      ask: url("getCapabilities", { base: "https://example.com/wms?map=a&service=WMS" }, [
        "SERVICE",
        "REQUEST",
        "MAP",
        "isRepeated",
      ]),
      expected: { SERVICE: "WMS", REQUEST: "GetCapabilities", MAP: "a", isRepeated: false },
    },
    GetMap: {
      ask: url("getMap", MAP, ["address", "REQUEST", "LAYERS", "WIDTH", "HEIGHT", "FORMAT"]),
      expected: {
        address: "https://example.com/wms",
        REQUEST: "GetMap",
        LAYERS: "a,b",
        WIDTH: "10",
        HEIGHT: "20",
        FORMAT: "image/png",
      },
    },
    "GetMap has STYLES, which is mandatory": {
      ask: async (tool) => {
        const styles = await url("getMap", MAP, ["STYLES"])(tool);
        return styles && styles.STYLES !== undefined;
      },
      expected: true,
    },
    "a layer with & in its name": {
      ask: url("getMap", { ...MAP, layers: ["a&b c"] }, ["LAYERS"]),
      expected: { LAYERS: "a&b c" },
    },
    "box in EPSG:3857": boxOf("EPSG:3857", "1,2,3,4"),
    "box in CRS:84": boxOf("CRS:84", "1,2,3,4"),
    "box in EPSG:4326": boxOf("EPSG:4326", "2,1,4,3"),
    "box in EPSG:4258": boxOf("EPSG:4258", "2,1,4,3"),
    "box in EPSG:3035": boxOf("EPSG:3035", "2,1,4,3"),
    "box in EPSG:31467": boxOf("EPSG:31467", "2,1,4,3"),
    "box in EPSG:2443, of Japan": boxOf("EPSG:2443", "2,1,4,3"),
    "box in EPSG:25832": boxOf("EPSG:25832", "1,2,3,4"),
    "box in EPSG:4326, written as a URN": {
      ask: url("getMap", { ...MAP, crs: "urn:ogc:def:crs:EPSG::4326" }, ["BBOX"]),
      expected: { BBOX: "2,1,4,3" },
    },
    "a time": {
      ask: url("getMap", { ...MAP, time: "2024-01-01T00:00:00.000Z" }, ["TIME"]),
      expected: { TIME: "2024-01-01T00:00:00.000Z" },
    },
    GetFeatureInfo: {
      ask: askedPoint({}, [], "I", "J"),
      expected: {
        REQUEST: "GetFeatureInfo",
        LAYERS: "a,b",
        QUERY_LAYERS: "a,b",
        INFO_FORMAT: "text/xml",
        point: ["1.35000", "3.55000"],
      },
    },
    GetLegendGraphic: {
      ask: url("getLegend", { layer: "a", format: "image/png" }, ["REQUEST", "LAYER", "FORMAT"]),
      expected: { REQUEST: "GetLegendGraphic", LAYER: "a", FORMAT: "image/png" },
    },
    DescribeLayer: {
      ask: url("describeLayer", { layers: ["a"] }, ["REQUEST", "LAYERS", "SLD_VERSION"]),
      expected: { REQUEST: "DescribeLayer", LAYERS: "a", SLD_VERSION: "1.1.0" },
    },
    "the answer to DescribeLayer": {
      ask: (tool) => tool.description(documents.DESCRIPTION),
      expected: { type: "wfs", url: "https://example.com/wfs?" },
    },
    "GetMap of WMS 1.1.1": {
      ask: url("getMap", { ...MAP, crs: "EPSG:4326", version: "1.1.1" }, [
        "VERSION",
        "SRS",
        "BBOX",
      ]),
      expected: { VERSION: "1.1.1", SRS: "EPSG:4326", BBOX: "1,2,3,4" },
    },
    "GetMap of WMS 1.0.0": {
      ask: url("getMap", { ...MAP, crs: "EPSG:4326", version: "1.0.0" }, [
        "WMTVER",
        "REQUEST",
        "SRS",
        "BBOX",
      ]),
      expected: { WMTVER: "1.0.0", REQUEST: "map", SRS: "EPSG:4326", BBOX: "1,2,3,4" },
    },
    "GetFeatureInfo of WMS 1.1.1": {
      ask: askedPoint({ version: "1.1.1" }, ["VERSION", "SRS"], "X", "Y"),
      expected: {
        REQUEST: "GetFeatureInfo",
        LAYERS: "a,b",
        QUERY_LAYERS: "a,b",
        INFO_FORMAT: "text/xml",
        VERSION: "1.1.1",
        SRS: "EPSG:3857",
        point: ["1.35000", "3.55000"],
      },
    },
  },
  "feature info": {
    "MapServer, three features": {
      ask: features(documents.MAPSERVER),
      expected: [{ NAME: "A" }, { NAME: "B" }, { NAME: "C" }].map((text) => ({ text })),
    },
    "MapServer, two layers": {
      ask: features(documents.MAPSERVER_LAYERS),
      expected: [{ NAME: "A" }, { NAME: "R1" }, { NAME: "R2" }].map((text) => ({ text })),
    },
    "MapServer, a geometry": {
      ask: features(documents.MAPSERVER_POINT),
      expected: [{ text: { NAME: "A" }, geometry: point }],
    },
    "MapServer, nothing there": { ask: features(documents.MAPSERVER_EMPTY), expected: [] },
    "GeoServer, GML 2": {
      ask: features(documents.GEOSERVER_2),
      expected: [{ text: { NAME: "A" }, geometry: point }],
    },
    "GeoServer, GML 3.1": {
      ask: features(documents.GEOSERVER_31),
      expected: [{ text: { NAME: "A" }, geometry: point }, { text: { NAME: "B" } }],
    },
    "MapServer, GML 3.2": {
      ask: features(documents.MAPSERVER_32),
      expected: [{ text: { NAME: "A" }, geometry: point }],
    },
    "ArcGIS, FIELDS": {
      ask: features(documents.ARCGIS),
      expected: [{ text: { NAME: "A", OBJECTID: "1" } }, { text: { NAME: "B", OBJECTID: "2" } }],
    },
    "an exception in its place": {
      ask: async (tool) => tool.featureInfo && errorOf(() => tool.featureInfo(documents.EXCEPTION)),
      expected: "says why",
    },
  },
  errors: {
    "text of an exception": {
      ask: async (tool) => /No layer x/.test(await tool.exception(documents.EXCEPTION)),
      expected: true,
    },
    "text without a code": {
      ask: async (tool) =>
        /No layer x/.test(await tool.exception(documents.EXCEPTION_WITHOUT_CODE)),
      expected: true,
    },
    "code of an exception": {
      ask: async (tool) => /LayerNotDefined/.test(await tool.exception(documents.EXCEPTION)),
      expected: true,
    },
    "both of two exceptions": {
      ask: async (tool) =>
        /No layer x[^]*Try later/.test(await tool.exception(documents.TWO_EXCEPTIONS)),
      expected: true,
    },
    "an exception of WMS 1.1.1": {
      ask: async (tool) => /No layer x/.test(await tool.exception(documents.OLD_EXCEPTION)),
      expected: true,
    },
    "an exception of WMS 1.0.0": {
      ask: async (tool) => /No layer x/.test(await tool.exception(documents.OLDEST_EXCEPTION)),
      expected: true,
    },
    "an exception in place of capabilities": {
      ask: (tool) => errorOf(() => tool.capabilities(documents.EXCEPTION)),
      expected: "says why",
    },
    "a web page in place of capabilities": {
      ask: (tool) => errorOf(() => tool.capabilities(documents.HTML)),
      expected: "throws",
    },
  },
};
