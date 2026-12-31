import { describe, expect, expectTypeOf, it } from "vitest";

import {
  findOperation,
  type Operation,
  type OperationName,
  parseAnyCapabilities,
  parseCapabilities,
} from "../src/index.js";
import { oldCapabilitiesXml } from "./helpers/old-capabilities-xml.js";
import { oldestCapabilitiesXml } from "./helpers/oldest-capabilities-xml.js";
import { xmldomAdapter } from "./helpers/xmldom-adapter.js";

const operation = (name: string, prefix = ""): string =>
  `<${prefix}${name}><Format>text/${name}</Format><Format>b</Format><DCPType><HTTP><Get><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="https://example.com/${name}?"/></Get></HTTP></DCPType></${prefix}${name}>`;

const capabilities = parseCapabilities(
  `<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms" xmlns:sld="http://www.opengis.net/sld"><Service><Name>WMS</Name><Title>T</Title><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="https://example.com"/></Service><Capability><Request>${operation("GetCapabilities")}${operation("GetMap")}${operation("GetLegendGraphic", "sld:")}</Request><Exception><Format>XML</Format></Exception></Capability></WMS_Capabilities>`,
  xmldomAdapter,
);

describe("findOperation", () => {
  it.each(["GetCapabilities", "GetMap", "GetLegendGraphic"] as const)(
    "gives the URL and the formats of %s",
    (name) => {
      expect(findOperation(capabilities, name)).toEqual({
        url: `https://example.com/${name}?`,
        formats: [`text/${name}`, "b"],
      });
    },
  );

  it.each(["GetFeatureInfo", "DescribeLayer", "GetStyles"] as const)(
    "gives nothing without %s",
    (name) => {
      expect(findOperation(capabilities, name)).toBeUndefined();
    },
  );

  it("gives nothing for an operation without a URL", () => {
    const { Capability } = capabilities;
    const GetMap = { ...Capability.Request.GetMap, DCPType: [] };
    const without = {
      ...capabilities,
      Capability: { ...Capability, Request: { ...Capability.Request, GetMap } },
    };
    expect(findOperation(without, "GetMap")).toBeUndefined();
  });

  it("has types", () => {
    expectTypeOf(findOperation).returns.toEqualTypeOf<Operation | undefined>();
    expectTypeOf<OperationName>().toEqualTypeOf<
      | "GetCapabilities"
      | "GetMap"
      | "GetFeatureInfo"
      | "GetLegendGraphic"
      | "DescribeLayer"
      | "GetStyles"
    >();
  });
});

/** The operation in a document of any version. */
const find = (text: string, name: OperationName): Operation | undefined =>
  findOperation(parseAnyCapabilities(text, xmldomAdapter).capabilities, name);

describe("findOperation in WMS 1.1.1", () => {
  const xml = oldCapabilitiesXml("");

  it("gives the URL for GET, wherever it is, and the formats", () => {
    const expected = { url: "http://example.com/wms?", formats: ["image/png", "image/gif"] };
    expect(find(xml, "GetMap")).toEqual(expected);
    const post = /<Post>.*?<\/Post>/gs;
    const swapped = xml.replaceAll(/<HTTP>/g, `<HTTP>${post.exec(xml)?.[0] ?? ""}`);
    expect(find(swapped, "GetMap")).toEqual(expected);
  });

  it.each(["GetLegendGraphic", "GetStyles"] as const)("finds %s", (name) => {
    expect(find(xml.replace("</Request>", `${operation(name)}</Request>`), name)).toEqual({
      url: `https://example.com/${name}?`,
      formats: [`text/${name}`, "b"],
    });
  });

  it("gives nothing without the operation, or with a URL for POST only", () => {
    expect(find(xml, "GetFeatureInfo")).toBeUndefined();
    expect(find(xml.replaceAll(/<Get>.*?<\/Get>/gs, ""), "GetMap")).toBeUndefined();
  });
});

describe("findOperation in WMS 1.0.0", () => {
  const xml = oldestCapabilitiesXml("");
  const url = "http://example.com/wms?";

  it("gives the images as media types, which servers take, and other formats as written", () => {
    expect(find(xml, "GetMap")).toEqual({
      url,
      formats: [
        "SGI",
        "image/gif",
        "image/jpeg",
        "image/png",
        "image/png8",
        "image/png24",
        "image/png32",
        "image/bmp",
        "image/tiff",
        "GeoTIFF",
        "image/svg+xml",
        "image/vnd.wap.wbmp",
        "PPM",
      ],
    });
    expect(find(xml, "GetCapabilities")).toEqual({ url, formats: ["WMS_XML"] });
  });

  it("gives a format once, also when the server repeats it", () => {
    expect(find(xml, "GetFeatureInfo")).toEqual({ url, formats: ["MIME", "GML.1", "XML"] });
  });

  it("finds GetStyles, which ArcGIS Server adds", () => {
    expect(find(xml, "GetStyles")).toEqual({ url, formats: ["XML"] });
  });

  it.each(["GetLegendGraphic", "DescribeLayer"] as const)("has no %s", (name) => {
    expect(find(xml, name)).toBeUndefined();
  });
});
