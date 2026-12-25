import { readFileSync } from "node:fs";

import type { Layer } from "@wms-ts/wms130";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type AnyCapabilities,
  type AnyLayer,
  parseAnyCapabilities,
  resolveLayer,
  rootLayerOf,
  timeRangeOf,
} from "../src/index.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";
import { oldCapabilitiesXml } from "./helpers/old-capabilities-xml.js";
import { oldestCapabilitiesXml } from "./helpers/oldest-capabilities-xml.js";
import { xmldomAdapter } from "./helpers/xmldom-adapter.js";

const read = (xml: string): AnyCapabilities =>
  parseAnyCapabilities(xml, xmldomAdapter, { errors: "throw" });

/** The layers in the root layer of a document of 1.1.1. */
const oldLayers = (layers: string): readonly AnyLayer[] =>
  rootLayerOf(read(oldCapabilitiesXml(layers)))?.Layer ?? [];

const link = (path: string): string =>
  `<OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/${path}"/>`;
const resource = (path: string) =>
  ({ kind: "OnlineResource", type: "simple", href: `http://example.com/${path}` }) as const;

describe("rootLayerOf", () => {
  it("can be used where a layer of 1.3.0 can", () => {
    expectTypeOf(rootLayerOf).returns.toEqualTypeOf<AnyLayer | undefined>();
    expectTypeOf<AnyLayer>().toExtend<Layer>();
  });

  it("gives the resolved root layer of 1.3.0", () => {
    const result = read(capabilitiesXml("<Layer><Title>a</Title></Layer>"));
    const root = result.version === "1.3.0" ? result.capabilities.Capability.Layer : undefined;
    expect(root).toBeDefined();
    expect(rootLayerOf(result)).toEqual(root && resolveLayer(root));
    expect(rootLayerOf(result)?.Layer?.[0]?.CRS).toEqual(["EPSG:4326"]);
  });

  it("gives nothing for capabilities without a layer", () => {
    const xml = oldCapabilitiesXml("").replace(/<Layer>.*<\/Layer>/s, "");
    expect(rootLayerOf(read(xml))).toBeUndefined();
  });

  it("splits a list of SRS, and adds it to the inherited ones, each once", () => {
    const [child] = oldLayers(
      "<Layer><Title>a</Title><SRS>\n EPSG:3857  EPSG:28992 </SRS><SRS>EPSG:25832</SRS></Layer>",
    );
    expect(child?.CRS).toEqual(["EPSG:4326", "EPSG:3857", "EPSG:28992", "EPSG:25832"]);
  });

  it("leaves out an SRS without a code", () => {
    const xml = oldCapabilitiesXml("").replace(/<SRS>.*?<\/SRS>/, "<SRS> </SRS>");
    expect(rootLayerOf(read(xml))).toEqual({ kind: "Layer", Title: "World" });
  });

  it("gives all else that a layer has as 1.3.0 has it", () => {
    const [layer] = oldLayers(`<Layer queryable="1" cascaded="1" fixedWidth="5">
      <Name>roads</Name><Title>Roads</Title><Abstract>About</Abstract>
      <KeywordList><Keyword>a</Keyword><Keyword>b</Keyword></KeywordList>
      <LatLonBoundingBox minx="-10" miny="-5" maxx="10" maxy="5"/>
      <BoundingBox SRS="EPSG:4326" minx="-10" miny="-5" maxx="10" maxy="5" resx="1" resy="2"/>
      <Attribution><Title>Us</Title>${link("us")}<LogoURL width="1" height="2"><Format>image/png</Format>${link("logo")}</LogoURL></Attribution>
      <AuthorityURL name="x">${link("x")}</AuthorityURL>
      <Identifier authority="x">1</Identifier>
      <MetadataURL type="FGDC"><Format>text/xml</Format>${link("m")}</MetadataURL>
      <DataURL><Format>text/html</Format>${link("d")}</DataURL>
      <FeatureListURL><Format>text/html</Format>${link("f")}</FeatureListURL>
      <Style><Name>s</Name><Title>S</Title><Abstract>A</Abstract>
        <LegendURL width="3" height="4"><Format>image/gif</Format>${link("l")}</LegendURL>
        <StyleSheetURL><Format>text/css</Format>${link("sheet")}</StyleSheetURL>
        <StyleURL><Format>text/html</Format>${link("style")}</StyleURL></Style>
    </Layer>`);
    expect(layer).toStrictEqual({
      kind: "Layer",
      queryable: true,
      cascaded: 1,
      fixedWidth: 5,
      Name: "roads",
      Title: "Roads",
      Abstract: "About",
      KeywordList: {
        kind: "KeywordList",
        Keyword: [
          { kind: "Keyword", value: "a" },
          { kind: "Keyword", value: "b" },
        ],
      },
      CRS: ["EPSG:4326", "EPSG:3857"],
      EX_GeographicBoundingBox: {
        kind: "EX_GeographicBoundingBox",
        westBoundLongitude: -10,
        eastBoundLongitude: 10,
        southBoundLatitude: -5,
        northBoundLatitude: 5,
      },
      BoundingBox: [
        {
          kind: "BoundingBox",
          CRS: "EPSG:4326",
          minx: -10,
          miny: -5,
          maxx: 10,
          maxy: 5,
          resx: 1,
          resy: 2,
        },
      ],
      Attribution: {
        kind: "Attribution",
        Title: "Us",
        OnlineResource: resource("us"),
        LogoURL: {
          kind: "LogoURL",
          width: 1,
          height: 2,
          Format: "image/png",
          OnlineResource: resource("logo"),
        },
      },
      AuthorityURL: [{ kind: "AuthorityURL", name: "x", OnlineResource: resource("x") }],
      Identifier: [{ kind: "Identifier", authority: "x", value: "1" }],
      MetadataURL: [
        { kind: "MetadataURL", type: "FGDC", Format: "text/xml", OnlineResource: resource("m") },
      ],
      DataURL: [{ kind: "DataURL", Format: "text/html", OnlineResource: resource("d") }],
      FeatureListURL: [
        { kind: "FeatureListURL", Format: "text/html", OnlineResource: resource("f") },
      ],
      Style: [
        {
          kind: "Style",
          Name: "s",
          Title: "S",
          Abstract: "A",
          LegendURL: [
            {
              kind: "LegendURL",
              width: 3,
              height: 4,
              Format: "image/gif",
              OnlineResource: resource("l"),
            },
          ],
          StyleSheetURL: {
            kind: "StyleSheetURL",
            Format: "text/css",
            OnlineResource: resource("sheet"),
          },
          StyleURL: { kind: "StyleURL", Format: "text/html", OnlineResource: resource("style") },
        },
      ],
    });
  });

  it("inherits by table 7 of the standard of 1.1.1", () => {
    const parent = `<Layer queryable="1" opaque="1"><Name>p</Name><Title>p</Title><Abstract>p</Abstract>
      <LatLonBoundingBox minx="1" miny="1" maxx="2" maxy="2"/>
      <BoundingBox SRS="a" minx="1" miny="1" maxx="2" maxy="2"/><BoundingBox SRS="b" minx="1" miny="1" maxx="2" maxy="2"/>
      <Style><Name>s</Name><Title>S</Title></Style><ScaleHint min="1" max="2"/>
      <Layer opaque="0"><Title>c</Title><BoundingBox SRS="b" minx="0" miny="1" maxx="2" maxy="2"/>
        <Style><Name>t</Name><Title>T</Title></Style></Layer>
      <Layer><Title>d</Title><ScaleHint min="3" max="4"/></Layer></Layer>`;
    const [first, second] = oldLayers(parent)[0]?.Layer ?? [];
    expect(first).toMatchObject({
      queryable: true,
      opaque: false,
      EX_GeographicBoundingBox: { westBoundLongitude: 1 },
      BoundingBox: [
        { CRS: "a", minx: 1 },
        { CRS: "b", minx: 0 },
      ],
      Style: [{ Name: "s" }, { Name: "t" }],
      ScaleHint: { min: 1, max: 2 },
    });
    expect(first).not.toHaveProperty("Name");
    expect(first).not.toHaveProperty("Abstract");
    expect(second?.ScaleHint).toEqual({ min: 3, max: 4 });
  });
});

describe("the ScaleHint", () => {
  it.each([
    [`min="0" max="Infinity"`, { min: 0, max: Number.POSITIVE_INFINITY }],
    [`min="72000.0" max="3.6E7"`, { min: 72_000, max: 36_000_000 }],
    [`min="" max="10"`, { max: 10 }],
    [`min="1" max="big"`, { min: 1 }],
    [`min=" " max=""`, undefined],
  ])("%s has its numbers as written", (attributes, expected) => {
    const [layer] = oldLayers(`<Layer><Title>a</Title><ScaleHint ${attributes}/></Layer>`);
    expect(layer?.ScaleHint).toEqual(expected);
    expect(layer).not.toHaveProperty("MinScaleDenominator");
    expect(layer).not.toHaveProperty("MaxScaleDenominator");
  });
});

describe("dimensions of 1.1.1", () => {
  const time = `<Dimension name="time" units="ISO8601" unitSymbol="t"/>`;

  it("have the values of the Extent of the same name, whatever its case", () => {
    const [layer] = oldLayers(
      `<Layer><Title>a</Title>${time}<Extent name="TIME" default="2001" nearestValue="1" current="0">2000/2002/P1Y</Extent></Layer>`,
    );
    expect(layer?.Dimension).toStrictEqual([
      {
        kind: "Dimension",
        name: "time",
        units: "ISO8601",
        unitSymbol: "t",
        default: "2001",
        nearestValue: true,
        current: false,
        value: "2000/2002/P1Y",
      },
    ]);
    const [dimension] = layer?.Dimension ?? [];
    expect(dimension && timeRangeOf(dimension)).toEqual({
      start: new Date("2000-01-01"),
      end: new Date("2002-01-01"),
    });
  });

  it("can be declared in one layer, and have their values in the layers in it", () => {
    const [parent] = oldLayers(
      `<Layer><Title>p</Title>${time}
        <Layer><Title>a</Title><Extent name="time">2000</Extent>
          <Layer><Title>b</Title></Layer>
          <Layer><Title>c</Title><Extent name="time">2001</Extent></Layer></Layer>
        <Layer><Title>d</Title></Layer></Layer>`,
    );
    expect(parent).not.toHaveProperty("Dimension");
    const [a, d] = parent?.Layer ?? [];
    expect(d).not.toHaveProperty("Dimension");
    expect([a, ...(a?.Layer ?? [])].map((layer) => layer?.Dimension?.map((x) => x.value))).toEqual([
      ["2000"],
      ["2000"],
      ["2001"],
    ]);
    expect(a?.Layer?.[1]?.Dimension?.[0]?.units).toBe("ISO8601");
  });

  it("have no units when only the Extent is there", () => {
    const [layer] = oldLayers(`<Layer><Title>a</Title><Extent name="band">1,2</Extent></Layer>`);
    expect(layer?.Dimension).toEqual([
      { kind: "Dimension", name: "band", units: "", value: "1,2" },
    ]);
  });
});

it.each(["geoserver", "mapserver"])("the layers of %s have what a map needs", (server) => {
  const file = new URL(`./fixtures/third-party/owslib/${server}-1.1.1.xml`, import.meta.url);
  const result = read(readFileSync(file, "utf8"));
  const before = structuredClone(result);
  const layers = rootLayerOf(result)?.Layer ?? [];
  expect(layers.length).toBeGreaterThan(0);
  for (const layer of layers) {
    expect(layer.CRS).toContain("EPSG:4326");
    expect(layer.EX_GeographicBoundingBox).toBeDefined();
  }
  expect(result).toEqual(before);
});

/** The layers in the root layer of a document of 1.0.0. */
const oldestLayers = (layers: string): readonly AnyLayer[] =>
  rootLayerOf(read(oldestCapabilitiesXml(layers)))?.Layer ?? [];

describe("rootLayerOf in WMS 1.0.0", () => {
  it("gives a layer as 1.3.0 has it, with what it inherits", () => {
    const [layer] = oldestLayers(`<Layer>
      <Name>roads</Name><Title>Roads</Title><Abstract>About</Abstract><Keywords> a  b </Keywords><SRS>EPSG:28992</SRS>
      <LatLonBoundingBox minx="-10" miny="-5" maxx="10" maxy="5"/>
      <BoundingBox SRS="EPSG:4326" minx="-10" miny="-5" maxx="10" maxy="5"/>
      <DataURL>http://example.com/d</DataURL>
      <Style><Name>s</Name><Title>S</Title><Abstract>A</Abstract><StyleURL>http://example.com/style</StyleURL></Style>
      <ScaleHint min="1" max="2"/></Layer>`);
    expect(layer).toStrictEqual({
      kind: "Layer",
      queryable: true,
      Name: "roads",
      Title: "Roads",
      Abstract: "About",
      KeywordList: {
        kind: "KeywordList",
        Keyword: [
          { kind: "Keyword", value: "a" },
          { kind: "Keyword", value: "b" },
        ],
      },
      CRS: ["EPSG:4326", "EPSG:3857", "EPSG:28992"],
      EX_GeographicBoundingBox: {
        kind: "EX_GeographicBoundingBox",
        westBoundLongitude: -10,
        eastBoundLongitude: 10,
        southBoundLatitude: -5,
        northBoundLatitude: 5,
      },
      BoundingBox: [
        { kind: "BoundingBox", CRS: "EPSG:4326", minx: -10, miny: -5, maxx: 10, maxy: 5 },
      ],
      DataURL: [
        {
          kind: "DataURL",
          Format: "",
          OnlineResource: { kind: "OnlineResource", href: "http://example.com/d" },
        },
      ],
      Style: [
        {
          kind: "Style",
          Name: "s",
          Title: "S",
          Abstract: "A",
          StyleURL: {
            kind: "StyleURL",
            Format: "",
            OnlineResource: { kind: "OnlineResource", href: "http://example.com/style" },
          },
        },
      ],
      ScaleHint: { min: 1, max: 2 },
    });
  });

  it("leaves out keywords and a link that have no text, as ArcGIS writes them", () => {
    const [layer] = oldestLayers("<Layer><Title>a</Title><Keywords/><DataURL/></Layer>");
    expect(layer).toEqual({
      kind: "Layer",
      queryable: true,
      Title: "a",
      CRS: ["EPSG:4326", "EPSG:3857"],
    });
  });

  it("inherits by the table in the DTD", () => {
    const [parent] = oldestLayers(`<Layer queryable="0"><Name>p</Name><Title>p</Title>
      <LatLonBoundingBox minx="1" miny="1" maxx="2" maxy="2"/><Style><Name>s</Name><Title>S</Title></Style><ScaleHint min="1" max="2"/>
      <Layer><Title>c</Title><Style><Name>t</Name><Title>T</Title></Style></Layer></Layer>`);
    const [child] = parent?.Layer ?? [];
    expect(child).toMatchObject({
      queryable: false,
      EX_GeographicBoundingBox: { westBoundLongitude: 1 },
      Style: [{ Name: "s" }, { Name: "t" }],
      ScaleHint: { min: 1, max: 2 },
    });
    expect(child).not.toHaveProperty("Name");
  });
});
