import { readFileSync } from "node:fs";

import type * as Oldest from "@wms-ts/wms100";
import type { WMTMSCapabilities } from "@wms-ts/wms111";
import type { WMSCapabilities } from "@wms-ts/wms130";
import type { XmlReadReport } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type AnyCapabilities,
  buildAnyCapabilities,
  parseAnyCapabilities,
  parseCapabilities,
  ServerExceptionError,
  UnsupportedVersionError,
} from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";
import { oldCapabilitiesXml } from "./helpers/old-capabilities-xml.js";
import { oldestCapabilitiesXml } from "./helpers/oldest-capabilities-xml.js";
import { xmldomAdapter } from "./helpers/xmldom-adapter.js";

const LAYER = `<Layer queryable="1" opaque="0" noSubsets="true" cascaded="2" fixedWidth="0">
  <Name>roads</Name>
  <Title>Roads</Title>
  <LatLonBoundingBox minx="-180" miny="-90.5" maxx="180" maxy="90"/>
  <BoundingBox SRS="EPSG:4326" minx="-180" miny="-90" maxx="180" maxy="90" resx="0.5"/>
  <Dimension name="time" units="ISO8601"/>
  <Extent name="time" default="2000" nearestValue="1" multipleValues="0">2000/2005/P1Y</Extent>
  <MetadataURL type="ISO19115:2003"><Format>text/xml</Format>
    <OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/m"/>
  </MetadataURL>
  <Style><Name>s</Name><Title>S</Title><LegendURL width="20" height="10"><Format>image/png</Format>
    <OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/l"/>
  </LegendURL></Style>
  <ScaleHint min="0" max="Infinity"/>
</Layer>`;

function old(xml: string, adapter = xmldomAdapter): WMTMSCapabilities {
  const result = parseAnyCapabilities(xml, adapter, { errors: "throw" });
  if (result.version === "1.3.0" || result.version === "1.0.0") {
    throw new Error("expected an older version");
  }
  return result.capabilities;
}

it("the version narrows the type of the capabilities", () => {
  type Of<Version> = Extract<AnyCapabilities, { readonly version: Version }>["capabilities"];
  expectTypeOf<AnyCapabilities["version"]>().toEqualTypeOf<"1.0.0" | "1.1.0" | "1.1.1" | "1.3.0">();
  expectTypeOf<Of<"1.3.0">>().toEqualTypeOf<WMSCapabilities>();
  expectTypeOf<Of<"1.0.0">>().toEqualTypeOf<Oldest.WMTMSCapabilities>();
  expectTypeOf<
    Exclude<AnyCapabilities, { readonly version: "1.3.0" | "1.0.0" }>["capabilities"]
  >().toEqualTypeOf<WMTMSCapabilities>();
});

describe.each(ADAPTERS)("parseAnyCapabilities with %s", (_name, adapter) => {
  it("reads 1.3.0 as parseCapabilities does", () => {
    const xml = capabilitiesXml("<Layer><Title>a</Title></Layer>");
    expect(parseAnyCapabilities(xml, adapter)).toEqual({
      version: "1.3.0",
      capabilities: parseCapabilities(xml, adapter),
    });
  });

  it.each(["1.1.0", "1.1.1"])("finds version %s, which the document says", (version) => {
    const xml = oldCapabilitiesXml("", `version="${version}"`);
    const result = parseAnyCapabilities(xml, adapter, { errors: "throw" });
    expect(result.version).toBe(version);
    expect(result.capabilities.Service.Title).toBe("Example");
    expect(result.capabilities.version).toBe(version);
  });

  it("gives numbers and booleans, and keeps the ScaleHint as text", () => {
    const { Capability } = old(oldCapabilitiesXml(LAYER), adapter);
    expect(Capability.UserDefinedSymbolization).toMatchObject({
      SupportSLD: true,
      UserLayer: false,
      UserStyle: true,
      RemoteWFS: false,
    });
    expect(Capability.Layer?.SRS).toEqual(["EPSG:4326 EPSG:3857"]);
    expect(Capability.Layer?.Layer?.[0]).toMatchObject({
      queryable: true,
      opaque: false,
      noSubsets: true,
      cascaded: 2,
      fixedWidth: 0,
      LatLonBoundingBox: { minx: -180, miny: -90.5, maxx: 180, maxy: 90 },
      BoundingBox: [{ SRS: "EPSG:4326", minx: -180, miny: -90, maxx: 180, maxy: 90, resx: 0.5 }],
      Extent: [{ name: "time", nearestValue: true, multipleValues: false }],
      MetadataURL: [{ type: "ISO19115:2003" }],
      Style: [{ LegendURL: [{ width: 20, height: 10 }] }],
      ScaleHint: { min: "0", max: "Infinity" },
    });
  });

  it("reports what it leaves out", () => {
    const reports: XmlReadReport[] = [];
    const xml = oldCapabilitiesXml(
      `<Layer queryable="maybe"><Title>a</Title><Other/><LatLonBoundingBox minx="" miny="0" maxx="1" maxy="1"/></Layer>`,
    );
    const { capabilities } = parseAnyCapabilities(xml, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(capabilities.Capability.Layer?.Layer).toEqual([{ kind: "Layer", Title: "a" }]);
    expect(reports.map(({ name }) => name).toSorted()).toEqual([
      "LatLonBoundingBox",
      "Other",
      "queryable",
    ]);
  });
});

describe("what parseAnyCapabilities refuses", () => {
  it.each([
    ["1.0.7", `<WMT_MS_Capabilities version="1.0.7"/>`, "1.0.7"],
    ["an old one that does not say its version", `<WMT_MS_Capabilities/>`, undefined],
    ["1.4.0", `<WMS_Capabilities version="1.4.0"/>`, "1.4.0"],
  ])("%s", (_name, xml, version) => {
    const read = (): unknown => parseAnyCapabilities(xml, xmldomAdapter);
    expect(read).toThrow(UnsupportedVersionError);
    expect(read).toThrow(expect.objectContaining({ version }));
    expect(read).toThrow(/is not supported, only WMS 1\.0\.0, 1\.1\.0, 1\.1\.1 and 1\.3\.0$/);
  });

  it("a service exception, with what the server says", () => {
    const xml = `<ServiceExceptionReport version="1.1.1"><ServiceException code="a">b</ServiceException></ServiceExceptionReport>`;
    expect(() => parseAnyCapabilities(xml, xmldomAdapter)).toThrow(ServerExceptionError);
    expect(() => parseAnyCapabilities(xml, xmldomAdapter)).toThrow("a: b");
  });

  it("an exception of 1.0.0, with what the server says", () => {
    const xml = `<WMTException version="1.0.0">\n No layer x\n</WMTException>`;
    expect(() => parseAnyCapabilities(xml, xmldomAdapter)).toThrow(ServerExceptionError);
    expect(() => parseAnyCapabilities(xml, xmldomAdapter)).toThrow(/reports an error: No layer x$/);
    expect(() => parseCapabilities(xml, xmldomAdapter)).toThrow(/reports an error: No layer x$/);
  });

  it("another document", () => {
    expect(() => parseAnyCapabilities("<html/>", xmldomAdapter)).toThrow(/expected root/);
  });
});

it("parseCapabilities still refuses the older versions", () => {
  expect(() => parseCapabilities(oldCapabilitiesXml(""), xmldomAdapter)).toThrow(
    "WMS 1.1.1 is not supported, only WMS 1.3.0",
  );
});

describe.each(ADAPTERS)("buildAnyCapabilities with %s", (_name, adapter) => {
  it.each(["1.1.0", "1.1.1"])("writes version %s as its DTD wants it", (version) => {
    const result = parseAnyCapabilities(oldCapabilitiesXml(LAYER, `version="${version}"`), adapter);
    const xml = buildAnyCapabilities(result, adapter);
    expect(xml).toMatch(new RegExp(`^<WMT_MS_Capabilities [^>]*version="${version}"`));
    expect(xml).toMatch(/<Layer [^>]*queryable="1"/);
    expect(xml).toMatch(/<Layer [^>]*opaque="0"/);
    expect(xml).toMatch(/<Extent [^>]*nearestValue="1"/);
    expect(xml).toMatch(/<UserDefinedSymbolization [^>]*SupportSLD="1"/);
    expect(xml).toContain(`xlink:href="http://example.com/wms?"`);
    // What a server adds is not ours to change.
    expect(xml).toMatch(/<TileSet queryable="true">a<\/TileSet>/);
    expect(parseAnyCapabilities(xml, adapter, { errors: "throw" })).toEqual(result);
  });

  it("writes the version of the result, not that of the capabilities", () => {
    const capabilities = old(oldCapabilitiesXml(""), adapter);
    const xml = buildAnyCapabilities({ version: "1.1.0", capabilities }, adapter);
    expect(parseAnyCapabilities(xml, adapter).version).toBe("1.1.0");
  });

  it("writes 1.3.0", () => {
    const result = parseAnyCapabilities(capabilitiesXml(""), adapter);
    const xml = buildAnyCapabilities(result, adapter);
    expect(xml).toMatch(/^<WMS_Capabilities /);
    expect(parseAnyCapabilities(xml, adapter)).toEqual(result);
  });
});

describe.each(ADAPTERS)("capabilities of 1.1.1 read with %s", (_name, adapter) => {
  it.each(["geoserver-1.1.1.xml", "mapserver-1.1.1.xml"])("%s is kept whole", (file) => {
    const url = new URL(`./fixtures/third-party/owslib/${file}`, import.meta.url);
    const xml = readFileSync(url, "utf8");
    const reports: XmlReadReport[] = [];
    const onReport = (report: XmlReadReport): void => void reports.push(report);
    const result = parseAnyCapabilities(xml, adapter, { errors: "throw", onReport });
    expect(reports).toEqual([]);
    expect(result.version).toBe("1.1.1");
    expect(result).toEqual(parseAnyCapabilities(xml, xmldomAdapter));
    expect(result.capabilities.Capability.Layer?.Layer?.length).toBeGreaterThan(0);
    expect(parseAnyCapabilities(buildAnyCapabilities(result, adapter), adapter)).toEqual(result);
  });
});

describe.each(ADAPTERS)("capabilities of 1.0.0 with %s", (_name, adapter) => {
  const layers = `<Layer queryable="0"><Name>a</Name><Title>A</Title><Keywords>b c</Keywords>
    <LatLonBoundingBox minx="-180" miny="-90.5" maxx="180" maxy="90"/>
    <BoundingBox SRS="EPSG:4326" minx="-180" miny="-90" maxx="180" maxy="90"/>
    <DataURL>http://example.com/d</DataURL>
    <Style><Name>s</Name><Title>S</Title><StyleURL>http://example.com/s</StyleURL></Style>
    <ScaleHint min="0" max="Infinity"/></Layer>`;
  const reports: XmlReadReport[] = [];
  const onReport = (report: XmlReadReport): void => void reports.push(report);
  const result = parseAnyCapabilities(oldestCapabilitiesXml(layers), adapter, {
    errors: "throw",
    onReport,
  });

  it("are read whole, with what servers add to the DTD", () => {
    expect(result.version).toBe("1.0.0");
    if (result.version !== "1.0.0") {
      return;
    }
    expect(reports).toEqual([]);
    const { Request, Layer, UserDefinedSymbolization } = result.capabilities.Capability;
    expect(Request.items.map(({ kind }) => kind)).toEqual([
      "Map",
      "Capabilities",
      "FeatureInfo",
      "GetStyles",
    ]);
    expect(UserDefinedSymbolization).toMatchObject({ SupportSLD: true, UserLayer: false });
    expect(Layer).toMatchObject({ queryable: true, SRS: "EPSG:4326 EPSG:3857" });
    expect(Layer?.Layer?.[0]).toMatchObject({
      queryable: false,
      Keywords: "b c",
      LatLonBoundingBox: { minx: -180, miny: -90.5, maxx: 180, maxy: 90 },
      BoundingBox: [{ SRS: "EPSG:4326", minx: -180 }],
      DataURL: "http://example.com/d",
      Style: [{ Name: "s", StyleURL: "http://example.com/s" }],
      ScaleHint: { min: "0", max: "Infinity" },
    });
  });

  it("are written as the DTD wants them", () => {
    const xml = buildAnyCapabilities(result, adapter);
    expect(xml).toMatch(/^<WMT_MS_Capabilities [^>]*version="1\.0\.0"/);
    expect(xml).toMatch(/<Layer [^>]*queryable="1"/);
    expect(xml).toMatch(/<Layer [^>]*queryable="0"/);
    expect(xml).toMatch(/<UserDefinedSymbolization [^>]*SupportSLD="1"/);
    expect(xml).toMatch(/<YMD queryable="true">a<\/YMD>/);
    expect(xml).toMatch(/<SGI\s*(?:\/>|><\/SGI>)/);
    expect(parseAnyCapabilities(xml, adapter, { errors: "throw" })).toEqual(result);
  });

  it("report a format that is not known", () => {
    const found: XmlReadReport[] = [];
    const xml = oldestCapabilitiesXml("").replace("<SGI/>", "<Other/>");
    parseAnyCapabilities(xml, adapter, { onReport: (report) => found.push(report) });
    expect(found.map(({ name }) => name)).toEqual(["Other"]);
  });
});
