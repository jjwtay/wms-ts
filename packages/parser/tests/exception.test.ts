import type { ServiceExceptionReport } from "@wms-ts/wms130";
import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseException } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";

const EXCEPTIONS = `<ServiceException code="LayerNotDefined" locator="roads"><![CDATA[No layer <roads>]]></ServiceException>
  <ServiceException>Something else</ServiceException>`;

describe.each(ADAPTERS)("parseException with %s", (_name, adapter) => {
  it("reads every exception, with its code and locator", () => {
    const report = parseException(
      `<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc">${EXCEPTIONS}</ServiceExceptionReport>`,
      adapter,
    );
    expectTypeOf(report).toEqualTypeOf<ServiceExceptionReport>();
    expect(report.ServiceException).toEqual([
      { code: "LayerNotDefined", locator: "roads", value: "No layer <roads>" },
      { value: "Something else" },
    ]);
  });

  it("reads one of version 1.3.0 that has no namespace", () => {
    const report = parseException(
      `<ServiceExceptionReport version="1.3.0">${EXCEPTIONS}</ServiceExceptionReport>`,
      adapter,
    );
    expect(report.ServiceException).toHaveLength(2);
  });

  // ArcGIS Server answers requests of version 1.3.0 with these.
  it.each(["1.1.0", "1.1.1"])("reads one of version %s, which has the same elements", (version) => {
    const report = parseException(
      `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<!DOCTYPE ServiceExceptionReport SYSTEM "http://schemas.opengis.net/wms/1.1.1/exception_1_1_1.dtd">
<ServiceExceptionReport version="${version}">${EXCEPTIONS}</ServiceExceptionReport>`,
      adapter,
      { errors: "throw" },
    );
    expect(report.version).toBe(version);
    expect(report.ServiceException).toEqual([
      { code: "LayerNotDefined", locator: "roads", value: "No layer <roads>" },
      { value: "Something else" },
    ]);
  });

  it("reads the one of WMS 1.0.0, which only has a text", () => {
    const xml = `<WMTException version="1.0.0">\nNo layer <![CDATA[<x>]]>\n</WMTException>`;
    expect(parseException(xml, adapter, { errors: "throw" })).toEqual({
      kind: "ServiceExceptionReport",
      version: "1.0.0",
      ServiceException: [{ value: "No layer <x>" }],
    });
  });

  it("throws on another document", () => {
    expect(() => parseException(capabilitiesXml(""), adapter)).toThrow(XmlDataError);
  });
});
