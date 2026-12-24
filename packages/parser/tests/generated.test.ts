/**
 * The generated parsers, before the public API has functions that use them:
 * they show that the generation gives parsers that work with each XML adapter.
 */
import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import type { XmlReadReport } from "@xmlez/adapter";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildWMSCapabilities, parseWMSCapabilities } from "../src/generated/capabilities.xml.js";
import {
  buildServiceExceptionReport,
  parseServiceExceptionReport,
} from "../src/generated/exceptions.xml.js";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

const HTTP = `<DCPType><HTTP><Get>
  <OnlineResource xlink:type="simple" xlink:href="http://example.com/wms?"/>
</Get></HTTP></DCPType>`;

const CAPABILITIES = `<?xml version="1.0" encoding="UTF-8"?>
<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms"
    xmlns:sld="http://www.opengis.net/sld" xmlns:xlink="http://www.w3.org/1999/xlink">
  <Service>
    <Name>WMS</Name>
    <Title>Example</Title>
    <OnlineResource xlink:type="simple" xlink:href="http://example.com/"/>
  </Service>
  <Capability>
    <Request>
      <GetCapabilities><Format>text/xml</Format>${HTTP}</GetCapabilities>
      <GetMap><Format>image/png</Format>${HTTP}</GetMap>
      <sld:GetLegendGraphic><Format>image/png</Format>${HTTP}</sld:GetLegendGraphic>
    </Request>
    <Exception><Format>XML</Format></Exception>
    <Layer>
      <Title>World</Title>
      <CRS>EPSG:4326</CRS>
      <BoundingBox CRS="EPSG:4326" minx="-90" miny="-180" maxx="90" maxy="180"/>
      <Layer queryable="1"><Name>roads</Name><Title>Roads</Title></Layer>
    </Layer>
  </Capability>
</WMS_Capabilities>`;

const EXCEPTIONS = `<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc">
  <ServiceException code="LayerNotDefined" locator="roads"><![CDATA[No layer <roads>]]></ServiceException>
</ServiceExceptionReport>`;

describe.each([
  ["fast-xml-parser", fastXmlParserAdapter],
  ["a DOMParser", createDomParserAdapter({ DOMParser: StrictDOMParser })],
])("the generated parsers with %s", (_name, adapter) => {
  it("read capabilities, and drop nothing", () => {
    const reports: XmlReadReport[] = [];
    const { Capability } = parseWMSCapabilities(CAPABILITIES, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(reports).toEqual([]);
    expect(Capability.Request._ExtendedOperation).toMatchObject([
      { kind: "GetLegendGraphic", Format: ["image/png"] },
    ]);
    expect(Capability.Layer).toMatchObject({
      CRS: ["EPSG:4326"],
      BoundingBox: [{ minx: -90, miny: -180, maxx: 90, maxy: 180 }],
      Layer: [{ Name: "roads", queryable: true }],
    });
  });

  it("write capabilities that are read back unchanged", () => {
    const capabilities = parseWMSCapabilities(CAPABILITIES, adapter);
    const xml = buildWMSCapabilities(capabilities, adapter);
    expect(parseWMSCapabilities(xml, adapter)).toEqual(capabilities);
  });

  it("read and write service exceptions", () => {
    const report = parseServiceExceptionReport(EXCEPTIONS, adapter);
    expect(report.ServiceException).toEqual([
      { code: "LayerNotDefined", locator: "roads", value: "No layer <roads>" },
    ]);
    const xml = buildServiceExceptionReport(report, adapter);
    expect(parseServiceExceptionReport(xml, adapter)).toEqual(report);
  });
});
