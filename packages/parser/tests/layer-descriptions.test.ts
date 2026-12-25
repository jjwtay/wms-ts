import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type LayerDescription,
  parseLayerDescriptions,
  ServerExceptionError,
} from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { coverage, OLD, response, SLD } from "./helpers/layer-descriptions-xml.js";

describe.each(ADAPTERS)("parseLayerDescriptions with %s", (_name, adapter) => {
  const read = (xml: string): { result: readonly LayerDescription[]; reports: string[] } => {
    const reports: string[] = [];
    const onReport = ({ reason, path, name }: XmlReadReport): void => {
      reports.push([reason, path, name].join(" "));
    };
    return { result: parseLayerDescriptions(xml, adapter, { onReport }), reports };
  };

  it("reads what MapServer and QGIS Server give for 1.3.0", () => {
    expect(read(SLD)).toEqual({
      result: [
        { service: "wfs", url: "https://example.com/ows?map=a&b=c", typeNames: ["t:roads"] },
        { service: "wfs", typeNames: ["cities"] },
      ],
      reports: [],
    });
    expectTypeOf(parseLayerDescriptions).returns.toEqualTypeOf<readonly LayerDescription[]>();
  });

  it.each(["CoverageName", "CoverageTypeName"])(
    "reads a coverage in <%s>, of the schema or of the servers",
    (name) => {
      expect(read(coverage(name))).toEqual({
        result: [{ service: "wcs", url: "https://example.com/wcs", typeNames: ["dem"] }],
        reports: [],
      });
    },
  );

  it("reads what GeoServer gives for every version, with the names of the layers", () => {
    expect(read(OLD)).toEqual({
      result: [
        {
          name: "topp:states",
          service: "wfs",
          url: "https://example.com/wfs?",
          typeNames: ["topp:states"],
        },
        { name: "nurc:dem", service: "wcs", url: "https://example.com/wcs?", typeNames: ["dem"] },
        { name: "base", typeNames: [] },
      ],
      reports: [],
    });
  });

  it("takes the attribute wfs, where a server has no owsType and owsURL", () => {
    const xml = `<WMS_DescribeLayerResponse version="1.1.1"><LayerDescription name="a" wfs="https://example.com/wfs"><Query typeName="b"/><Query typeName="c"/></LayerDescription></WMS_DescribeLayerResponse>`;
    expect(read(xml).result).toEqual([
      { name: "a", service: "wfs", url: "https://example.com/wfs", typeNames: ["b", "c"] },
    ]);
  });

  it("reads several type names, and leaves out what is empty", () => {
    const xml = response(
      `<LayerDescription><owsType>wfs</owsType><se:OnlineResource/><TypeName><se:FeatureTypeName> a </se:FeatureTypeName></TypeName><TypeName><se:FeatureTypeName>b</se:FeatureTypeName></TypeName></LayerDescription>
       <LayerDescription><owsType/><se:OnlineResource xlink:type="simple"/><TypeName/></LayerDescription>`,
    );
    expect(read(xml)).toEqual({
      result: [{ service: "wfs", typeNames: ["a", "b"] }, { typeNames: [] }],
      reports: [],
    });
  });

  it("finds elements by their namespace, and not by their prefix", () => {
    const xml = `<s:DescribeLayerResponse xmlns:s="http://www.opengis.net/sld"><s:LayerDescription><s:owsType>wfs</s:owsType><OnlineResource xmlns="http://www.opengis.net/se" xmlns:x="http://www.w3.org/1999/xlink" x:href="https://example.com"/><TypeName xmlns="urn:v"/></s:LayerDescription></s:DescribeLayerResponse>`;
    expect(read(xml)).toEqual({
      result: [{ service: "wfs", url: "https://example.com", typeNames: [] }],
      reports: ["unknownElement /DescribeLayerResponse/LayerDescription/TypeName {urn:v}TypeName"],
    });
  });

  it("reports what it does not read", () => {
    const xml = response(
      `<LayerDescription/><LayerDescription a="1"><owsType>wfs</owsType><owsType>wcs</owsType><v:x xmlns:v="urn:v"/><TypeName><se:Other>a</se:Other></TypeName></LayerDescription>`,
    );
    expect(read(xml)).toEqual({
      result: [{ typeNames: [] }, { service: "wfs", typeNames: [] }],
      reports: [
        "unknownAttribute /DescribeLayerResponse/LayerDescription[1]/@a a",
        "unknownElement /DescribeLayerResponse/LayerDescription[1]/x {urn:v}x",
        "tooMany /DescribeLayerResponse/LayerDescription[1]/owsType[1] {http://www.opengis.net/sld}owsType",
        "unknownElement /DescribeLayerResponse/LayerDescription[1]/TypeName/Other {http://www.opengis.net/se}Other",
      ],
    });
  });

  it("reports what is added to a query or a URL", () => {
    const old = `<WMS_DescribeLayerResponse version="1.1.1"><LayerDescription name="a"><Query typeName="b" c="d"/></LayerDescription></WMS_DescribeLayerResponse>`;
    expect(read(old).reports).toEqual([
      "unknownAttribute /WMS_DescribeLayerResponse/LayerDescription/Query/@c c",
    ]);
    const sld = response(
      `<LayerDescription><se:OnlineResource xlink:type="simple" c="d"><e/></se:OnlineResource></LayerDescription>`,
    );
    expect(read(sld).reports).toEqual([
      "unknownAttribute /DescribeLayerResponse/LayerDescription/OnlineResource/@c c",
      "unknownElement /DescribeLayerResponse/LayerDescription/OnlineResource/e {http://www.opengis.net/sld}e",
    ]);
  });

  it("leaves out a service that it does not know, or throws when asked to", () => {
    const xml = response(`<LayerDescription><owsType>wmts</owsType></LayerDescription>`);
    expect(read(xml)).toEqual({
      result: [{ typeNames: [] }],
      reports: [
        "invalid /DescribeLayerResponse/LayerDescription/owsType {http://www.opengis.net/sld}owsType",
      ],
    });
    expect(parseLayerDescriptions(xml, adapter)).toEqual([{ typeNames: [] }]);
    expect(() => parseLayerDescriptions(xml, adapter, { errors: "throw" })).toThrow(
      '/DescribeLayerResponse/LayerDescription/owsType: expected "wfs" or "wcs", got "wmts"',
    );
  });

  it("throws what the server says when it answers with an exception", () => {
    const xml = `<ServiceExceptionReport version="1.1.1"><ServiceException code="LayerNotDefined">No a</ServiceException></ServiceExceptionReport>`;
    expect(() => parseLayerDescriptions(xml, adapter)).toThrow(ServerExceptionError);
    expect(() => parseLayerDescriptions(xml, adapter)).toThrow("LayerNotDefined: No a");
    const oldest = `<WMTException version="1.0.0">No b</WMTException>`;
    expect(() => parseLayerDescriptions(oldest, adapter)).toThrow(/reports an error: No b$/);
  });

  it("throws on another document", () => {
    for (const xml of ["<html/>", "<DescribeLayerResponse/>"]) {
      expect(() => parseLayerDescriptions(xml, adapter)).toThrow(XmlDataError);
    }
    expect(() => parseLayerDescriptions("no XML", adapter)).toThrow();
  });
});
