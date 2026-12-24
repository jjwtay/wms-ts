import { describe, expect, expectTypeOf, it } from "vitest";

import {
  findOperation,
  type Operation,
  type OperationName,
  parseCapabilities,
} from "../src/index.js";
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

  it.each(["GetFeatureInfo", "DescribeLayer"] as const)("gives nothing without %s", (name) => {
    expect(findOperation(capabilities, name)).toBeUndefined();
  });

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
      "GetCapabilities" | "GetMap" | "GetFeatureInfo" | "GetLegendGraphic" | "DescribeLayer"
    >();
  });
});
