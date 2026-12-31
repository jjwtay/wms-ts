import { type GmlDocument, ServiceExceptionError } from "@gml-ts/parser";
import type { XmlAdapter, XmlReadReport } from "@xmlez/adapter";
import { beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import * as main from "../src/index.js";
import * as lazy from "../src/lazy.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { xmldomAdapter } from "./helpers/xmldom-adapter.js";

const GML = "http://www.opengis.net/gml";
const collection = (namespace: string, geometry: string): string =>
  `<c:FeatureCollection xmlns:c="http://example.com/" xmlns:gml="${namespace}"><gml:featureMember><c:town gml:id="t.1"><c:geom>${geometry}</c:geom></c:town></gml:featureMember></c:FeatureCollection>`;
const position = (srsName = "EPSG:3857"): string =>
  `<gml:Point gml:id="p.1" srsName="${srsName}"><gml:pos>1 2</gml:pos></gml:Point>`;

const GML2 = collection(
  GML,
  `<gml:Point srsName="EPSG:3857"><gml:coordinates>1,2</gml:coordinates></gml:Point>`,
).replace("gml:id", "fid");
const GML31 = collection(GML, position());
const GML32 = collection(`${GML}/3.2`, position());
const MAPSERVER = `<msGMLOutput xmlns:gml="${GML}"><a_layer><a_feature><id>1</id></a_feature></a_layer></msGMLOutput>`;
const ARCGIS = `<FeatureInfoResponse xmlns="http://www.esri.com/wms"><FIELDS NAME="a" POP="1"/></FeatureInfoResponse>`;
const WMTS = `<w:FeatureInfoResponse xmlns:w="http://www.opengis.net/wmts/1.0">${GML32}</w:FeatureInfoResponse>`;

describe.each(ADAPTERS)("parseFeatureInfo of the lazy entry point, with %s", (_name, adapter) => {
  it.each([
    ["GML 2", GML2],
    ["GML 3.1", GML31],
    ["GML 3.2", GML32],
    ["the output of MapServer", MAPSERVER],
    ["the XML of ArcGIS Server", ARCGIS],
    ["GML in the answer of a WMTS", WMTS],
  ])("reads %s as the main one does", async (_format, xml) => {
    expect(await lazy.parseFeatureInfo(xml, adapter)).toEqual(main.parseFeatureInfo(xml, adapter));
  });

  it("takes the same options", async () => {
    const renamed = MAPSERVER.replaceAll("msGMLOutput", "x");
    const options = { mapServerRoot: "x", version: "3.2" } as const;
    const document = await lazy.parseFeatureInfo(renamed, adapter, options);
    expect(document.version).toBe("3.2");
    expect(document).toEqual(main.parseFeatureInfo(renamed, adapter, options));
  });

  it("reports what the main one does", async () => {
    const xml = GML31.replace("1 2", "a b");
    const [expected, reports]: XmlReadReport[][] = [[], []];
    main.parseFeatureInfo(xml, adapter, { errors: "report", onReport: (r) => expected?.push(r) });
    await lazy.parseFeatureInfo(xml, adapter, {
      errors: "report",
      onReport: (report) => reports?.push(report),
    });
    expect(reports).not.toHaveLength(0);
    expect(reports).toEqual(expected);
  });

  it.each([
    ["another document", "<a/>", main.UnsupportedFeatureInfoError],
    [
      "an exception of the server",
      "<ServiceExceptionReport><ServiceException>No</ServiceException></ServiceExceptionReport>",
      ServiceExceptionError,
    ],
    ["a text", "no results", Error],
  ])("rejects the promise for %s, and does not throw", async (_what, xml, error) => {
    const answer = lazy.parseFeatureInfo(xml, adapter);
    await expect(answer).rejects.toBeInstanceOf(error);
  });
});

describe("the lazy entry point", () => {
  /** The versions of GML whose readers were loaded. */
  const loaded: string[] = [];
  const watch = (version: string) => (original: () => Promise<object>) => {
    loaded.push(version);
    return original();
  };

  beforeEach(() => {
    loaded.length = 0;
    vi.resetModules();
    vi.doMock("../src/internal/parse-feature-info-gml2.js", watch("2"));
    vi.doMock("../src/internal/parse-feature-info-gml31.js", watch("3.1"));
    vi.doMock("../src/internal/parse-feature-info-gml32.js", watch("3.2"));
  });

  it.each([
    ["2", GML2],
    ["3.1", GML31],
    ["3.2", GML32],
  ])("loads only the reader of GML %s for such an answer", async (version, xml) => {
    const { parseFeatureInfo } = await import("../src/lazy.js");
    expect(loaded).toEqual([]);
    await parseFeatureInfo(xml, xmldomAdapter);
    await parseFeatureInfo(xml, xmldomAdapter);
    expect(loaded).toEqual([version]);
  });

  it("loads the reader of the version that is asked for", async () => {
    const { parseFeatureInfo } = await import("../src/lazy.js");
    await parseFeatureInfo(MAPSERVER, xmldomAdapter, { version: "3.1" });
    expect(loaded).toEqual(["3.1"]);
  });

  it("parses the XML once", async () => {
    const parse = vi.fn(xmldomAdapter.parse);
    const adapter: XmlAdapter = { ...xmldomAdapter, parse };
    await lazy.parseFeatureInfo(GML31, adapter);
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it("has the options and the other exports of the main one, and gives a promise", () => {
    expectTypeOf(lazy.parseFeatureInfo).returns.toEqualTypeOf<Promise<GmlDocument>>();
    expectTypeOf(lazy.parseFeatureInfo).parameters.toEqualTypeOf<
      Parameters<typeof main.parseFeatureInfo>
    >();
    expect(Object.keys(lazy).toSorted()).toEqual(Object.keys(main).toSorted());
  });
});
