import { readFileSync } from "node:fs";

import { toGeoJson } from "@gml-ts/geojson";
import {
  featuresOf,
  type GmlDocument,
  type GmlReadReport,
  ServiceExceptionError,
} from "@gml-ts/parser";
import { XmlParseError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  parseFeatureInfo,
  type ParseFeatureInfoOptions,
  UnsupportedFeatureInfoError,
} from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const GML = `xmlns:gml="http://www.opengis.net/gml"`;

const point = (coordinates: string): string =>
  `<geom><gml:Point srsName="EPSG:4326"><gml:coordinates>${coordinates}</gml:coordinates></gml:Point></geom>`;

/** Two layers, with two features and one, as MapServer writes them. */
const MAPSERVER = `<?xml version="1.0" encoding="UTF-8"?>
<msGMLOutput ${GML}>
  <gml:description>About the map</gml:description>
  <cities_layer>
    <gml:name>World cities</gml:name>
    <cities_feature>${point("-0.1,51.5")}<NAME>London</NAME></cities_feature>
    <cities_feature>${point("2.3,48.8")}<NAME>Paris</NAME></cities_feature>
  </cities_layer>
  <rivers_layer>
    <rivers_feature><NAME>Thames</NAME></rivers_feature>
  </rivers_layer>
</msGMLOutput>`;

const QGIS = `<wfs:FeatureCollection ${GML} xmlns:wfs="http://www.opengis.net/wfs" xmlns:qgs="http://qgis.org/gml">
  <gml:featureMember>
    <qgs:cities fid="cities.2">
      <gml:boundedBy><gml:Box srsName="EPSG:4326"><gml:coordinates cs="," ts=" ">-0.1,51.5 -0.1,51.5</gml:coordinates></gml:Box></gml:boundedBy>
      <qgs:name>London</qgs:name>
    </qgs:cities>
  </gml:featureMember>
</wfs:FeatureCollection>`;

/** The name of each feature, after those of the elements it is in. */
function pathsOf(document: GmlDocument): readonly string[] {
  return [...featuresOf(document)].map(({ feature, parents }) =>
    [...parents, feature].map(({ name }) => name).join("/"),
  );
}

describe.each(ADAPTERS)("parseFeatureInfo with %s", (_name, adapter) => {
  it("reads every feature of every layer of MapServer", () => {
    const document = parseFeatureInfo(MAPSERVER, adapter);
    expectTypeOf(document).toEqualTypeOf<GmlDocument>();
    expect(document.version).toBe("2");
    expect(pathsOf(document)).toEqual([
      "msGMLOutput/cities_layer/cities_feature",
      "msGMLOutput/cities_layer/cities_feature",
      "msGMLOutput/rivers_layer/rivers_feature",
    ]);
  });

  it("keeps the title of a layer and the description of the map", () => {
    const { content } = parseFeatureInfo(MAPSERVER, adapter);
    expect(content).toMatchObject({
      properties: [{ name: "description", text: "About the map" }],
      members: [{ properties: [{ name: "name", text: "World cities" }] }, {}],
    });
  });

  it("gives features that @gml-ts/geojson converts", () => {
    expect(toGeoJson(parseFeatureInfo(MAPSERVER, adapter))).toEqual({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [-0.1, 51.5] },
          properties: { "@type": "cities_feature", NAME: "London" },
        },
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [2.3, 48.8] },
          properties: { "@type": "cities_feature", NAME: "Paris" },
        },
        {
          type: "Feature",
          geometry: null,
          properties: { "@type": "rivers_feature", NAME: "Thames" },
        },
      ],
    });
  });

  it("reads the answer of a real MapServer without losing anything", () => {
    const xml = readFileSync(
      new URL("fixtures/third-party/openlayers/mapserver.xml", import.meta.url),
      "utf8",
    );
    const reports: GmlReadReport[] = [];
    const document = parseFeatureInfo(xml, adapter, { onReport: (report) => reports.push(report) });
    expect(reports).toEqual([]);
    const features = [...featuresOf(document)].map(({ feature }) => feature);
    expect(features.map(({ properties }) => properties[0])).toMatchObject([
      { name: "FID", text: "1071" },
      { name: "FID", text: "22431" },
      { name: "FID", text: "22432" },
    ]);
    expect(features.every(({ boundedBy }) => boundedBy !== undefined)).toBe(true);
  });

  // MapServer has the metadata gml_layername, gml_featurename and gml_uri for these.
  it("reads layers and features whatever their names and namespace are", () => {
    const xml = `<msGMLOutput xmlns="http://example.com/ns" ${GML}><Towns><gml:name>T</gml:name><Town><NAME>a</NAME></Town><Town><NAME>b</NAME></Town></Towns></msGMLOutput>`;
    const document = parseFeatureInfo(xml, adapter);
    expect(pathsOf(document)).toEqual(["msGMLOutput/Towns/Town", "msGMLOutput/Towns/Town"]);
    expect(document.content).toMatchObject({ namespace: "http://example.com/ns" });
  });

  it("reads a root element that the option mapServerRoot names", () => {
    const xml = MAPSERVER.replaceAll("msGMLOutput", "Answer");
    expect(pathsOf(parseFeatureInfo(xml, adapter, { mapServerRoot: "Answer" }))).toHaveLength(3);
    expect(() => parseFeatureInfo(xml, adapter)).toThrow(UnsupportedFeatureInfoError);
  });

  it("reads layers and features of MapServer that are in a featureMember already", () => {
    const xml = `<msGMLOutput ${GML}><gml:featureMember><a_layer><gml:name>A</gml:name><gml:featureMember><a_feature><id>1</id></a_feature></gml:featureMember><gml:featureMember><a_feature><id>2</id></a_feature></gml:featureMember></a_layer></gml:featureMember></msGMLOutput>`;
    expect(pathsOf(parseFeatureInfo(xml, adapter))).toEqual([
      "msGMLOutput/a_layer/a_feature",
      "msGMLOutput/a_layer/a_feature",
    ]);
  });

  it.each([
    ["MapServer", `<msGMLOutput ${GML}>\n</msGMLOutput>`],
    ["a layer of MapServer", `<msGMLOutput ${GML}><a_layer>\n</a_layer></msGMLOutput>`],
    [
      "a layer of MapServer with a title",
      `<msGMLOutput ${GML}><a_layer><gml:name>A</gml:name></a_layer></msGMLOutput>`,
    ],
    [
      "WFS 1.0",
      `<wfs:FeatureCollection ${GML} xmlns:wfs="http://www.opengis.net/wfs"><gml:boundedBy><gml:null>unknown</gml:null></gml:boundedBy></wfs:FeatureCollection>`,
    ],
  ])("has no features when nothing is there: %s", (_case, xml) => {
    const document = parseFeatureInfo(xml, adapter);
    expect(document.content.kind).toBe("FeatureCollection");
    expect(pathsOf(document)).toEqual([]);
    expect(toGeoJson(document)).toEqual({ type: "FeatureCollection", features: [] });
  });

  it("reads a GML feature collection, as QGIS Server and GeoServer give", () => {
    const document = parseFeatureInfo(QGIS, adapter);
    expect(pathsOf(document)).toEqual(["FeatureCollection/cities"]);
    expect([...featuresOf(document)][0]?.feature).toMatchObject({
      id: "cities.2",
      namespace: "http://qgis.org/gml",
      properties: [{ name: "name", text: "London" }],
    });
  });

  it("passes the options on to parseGml", () => {
    const xml = MAPSERVER.replace("-0.1,51.5</gml:coordinates>", "0</gml:coordinates><gml:x/>");
    const reports: GmlReadReport[] = [];
    const document = parseFeatureInfo(xml, adapter, {
      version: "2",
      errors: "report",
      onReport: (report) => reports.push(report),
    });
    expect(pathsOf(document)).toHaveLength(3);
    expect(reports.some(({ name }) => name === "{http://www.opengis.net/gml}x")).toBe(true);
    expectTypeOf<ParseFeatureInfoOptions>().not.toHaveProperty("serviceExceptions");
  });

  it.each([
    ["1.3.0", `version="1.3.0" xmlns="http://www.opengis.net/ogc"`],
    ["1.1.1", `version="1.1.1"`],
  ])("throws the exceptions of a server, of version %s", (_version, attributes) => {
    const xml = `<ServiceExceptionReport ${attributes}><ServiceException code="LayerNotQueryable">Not this one</ServiceException></ServiceExceptionReport>`;
    expect(() => parseFeatureInfo(xml, adapter)).toThrow(ServiceExceptionError);
    expect(() => parseFeatureInfo(xml, adapter)).toThrow("Not this one");
  });

  it.each([
    [
      "GetFeatureInfoResponse",
      `<GetFeatureInfoResponse><Layer name="a"><Feature id="2"/></Layer></GetFeatureInfoResponse>`,
    ],
    [
      "FeatureInfoResponse",
      `<FeatureInfoResponse xmlns="http://www.esri.com/wms"><FIELDS NAME="a"/></FeatureInfoResponse>`,
    ],
    ["gml:Point", `<gml:Point ${GML}><gml:coordinates>1,2</gml:coordinates></gml:Point>`],
  ])("refuses <%s>, which is not a collection of features", (root, xml) => {
    const read = (): GmlDocument => parseFeatureInfo(xml, adapter);
    expect(read).toThrow(UnsupportedFeatureInfoError);
    expect(read).toThrow(
      `<${root}> is not feature info that can be read: ask for GML, such as application/vnd.ogc.gml`,
    );
    expect(read).toThrow(expect.objectContaining({ root, name: "UnsupportedFeatureInfoError" }));
  });

  it("throws on what is not XML", () => {
    expect(() => parseFeatureInfo("Search returned no results.", adapter)).toThrow(XmlParseError);
  });
});
