import type { WMSCapabilities } from "@wms-ts/wms130";
import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { buildCapabilities, parseCapabilities, UnsupportedVersionError } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";

const ROADS = `<Layer queryable="1"><Name>roads</Name><Title>Roads</Title></Layer>`;
const BAD_WIDTH = `<Layer fixedWidth="wide"><Name>a</Name><Title>A</Title></Layer>`;
const UNTITLED = `<Layer><Name>b</Name></Layer>`;

/** The error that `run` throws. */
function thrownBy(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("nothing was thrown");
}

describe.each(ADAPTERS)("parseCapabilities with %s", (_name, adapter) => {
  it("reads the document, with the operations of SLD", () => {
    const capabilities = parseCapabilities(capabilitiesXml(ROADS), adapter);
    expectTypeOf(capabilities).toEqualTypeOf<WMSCapabilities>();
    expect(capabilities.Capability.Request._ExtendedOperation).toMatchObject([
      { kind: "GetLegendGraphic", Format: ["image/png"] },
    ]);
    expect(capabilities.Capability.Layer?.Layer).toEqual([
      { kind: "Layer", Name: "roads", Title: "Roads", queryable: true },
    ]);
  });

  it("does not fill in what a layer inherits", () => {
    const { Capability } = parseCapabilities(capabilitiesXml(ROADS), adapter);
    expect(Capability.Layer?.CRS).toEqual(["EPSG:4326"]);
    expect(Capability.Layer?.Layer?.[0]).not.toHaveProperty("CRS");
  });

  it("leaves out what it cannot read, and reports it", () => {
    const reports: XmlReadReport[] = [];
    const xml = capabilitiesXml(
      `${BAD_WIDTH}${UNTITLED}${ROADS}<x:Extra xmlns:x="http://example.com/x"/>`,
    );
    const { Capability } = parseCapabilities(xml, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(Capability.Layer?.Layer?.map(({ Name }) => Name)).toEqual(["a", "roads"]);
    expect(reports.map(({ reason, name }) => [reason, name])).toEqual(
      expect.arrayContaining([
        ["invalid", "fixedWidth"],
        ["invalid", "{http://www.opengis.net/wms}Layer"],
        ["unknownElement", "{http://example.com/x}Extra"],
      ]),
    );
    expect(reports).toHaveLength(3);
    expect(() => parseCapabilities(xml, adapter)).not.toThrow();
  });

  it("reads an empty number as absent, unless errors throw", () => {
    const xml = capabilitiesXml("<MinScaleDenominator/>");
    expect(parseCapabilities(xml, adapter).Capability.Layer).not.toHaveProperty(
      "MinScaleDenominator",
    );
    expect(() => parseCapabilities(xml, adapter, { errors: "throw" })).toThrow(XmlDataError);
  });

  it("throws at the first error when asked to", () => {
    expect(() =>
      parseCapabilities(capabilitiesXml(UNTITLED), adapter, { errors: "throw" }),
    ).toThrow(/missing required value/);
  });

  it.each([
    ["1.1.1", `<!DOCTYPE WMT_MS_Capabilities SYSTEM "http://example.com/a.dtd">`],
    ["1.0.0", ""],
  ])("says that WMS %s is not supported", (version, doctype) => {
    const xml = `<?xml version="1.0"?>${doctype}<WMT_MS_Capabilities version="${version}"><Service/></WMT_MS_Capabilities>`;
    const error = thrownBy(() => parseCapabilities(xml, adapter));
    expect(error).toBeInstanceOf(UnsupportedVersionError);
    expect(error).toMatchObject({
      name: "UnsupportedVersionError",
      version,
      message: `WMS ${version} is not supported, only WMS 1.3.0`,
    });
  });

  it("goes by the version of a document in the namespace of WMS 1.3.0 too", () => {
    expect(
      thrownBy(() => parseCapabilities(capabilitiesXml("", `version="1.4.0"`), adapter)),
    ).toMatchObject({ name: "UnsupportedVersionError", version: "1.4.0" });
    expect(() => parseCapabilities(capabilitiesXml("", ""), adapter)).not.toThrow();
  });

  it("does not need the version of an old document to refuse it", () => {
    expect(thrownBy(() => parseCapabilities("<WMT_MS_Capabilities/>", adapter))).toMatchObject({
      name: "UnsupportedVersionError",
      version: undefined,
      message: "This version of WMS is not supported, only WMS 1.3.0",
    });
  });

  it("throws on another document, such as an exception", () => {
    const xml = `<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"/>`;
    expect(() => parseCapabilities(xml, adapter)).toThrow(XmlDataError);
  });
});

describe.each(ADAPTERS)("buildCapabilities with %s", (_name, adapter) => {
  const capabilities = parseCapabilities(capabilitiesXml(ROADS), adapter);

  it("writes a document that is read back unchanged", () => {
    const xml = buildCapabilities(capabilities, adapter);
    expect(parseCapabilities(xml, adapter, { errors: "throw" })).toEqual(capabilities);
  });

  it("writes the elements of WMS without a prefix", () => {
    const xml = buildCapabilities(capabilities, adapter);
    expect(xml).toMatch(/^<WMS_Capabilities /);
    expect(xml).toContain(`<Layer queryable="true"><Name>roads</Name>`);
    expect(xml).toContain("<sld:GetLegendGraphic>");
  });

  it("writes version 1.3.0, also when the object has none", () => {
    const { version: _version, ...unversioned } = capabilities;
    expect(buildCapabilities(unversioned, adapter)).toContain(`version="1.3.0"`);
  });
});
