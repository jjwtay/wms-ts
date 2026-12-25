/// <reference types="vite/client" />
/**
 * Runs in a real browser, with `npm run test:browser`: the DOMParser that the
 * other tests use is not the one of a browser.
 */
import { domParserAdapter } from "@xmlez/adapter-domparser";
import { saxAdapter } from "@xmlez/adapter-sax";
import { describe, expect, it } from "vitest";

import {
  buildAnyCapabilities,
  buildCapabilities,
  parseAnyCapabilities,
  parseCapabilities,
  parseException,
  parseLayerDescriptions,
  UnsupportedVersionError,
} from "../../src/index.js";
import { coverage, OLD, SLD } from "../helpers/layer-descriptions-xml.js";
import { oldestCapabilitiesXml } from "../helpers/oldest-capabilities-xml.js";
import { xmldomAdapter } from "../helpers/xmldom-adapter.js";

const FIXTURES = import.meta.glob<string>(["../fixtures/**/*.xml", "!**/*-1.1.1.xml"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const OLD_FIXTURES = import.meta.glob<string>("../fixtures/**/*-1.1.1.xml", {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("in a browser", () => {
  it("has the capabilities of four servers to read", () => {
    expect(Object.keys(FIXTURES)).toHaveLength(4);
    expect(Object.keys(OLD_FIXTURES)).toHaveLength(2);
  });

  it.each(Object.entries(OLD_FIXTURES))(
    "%s is read and written, of version 1.1.1",
    (_file, xml) => {
      const result = parseAnyCapabilities(xml, domParserAdapter, { errors: "throw" });
      expect(result.version).toBe("1.1.1");
      expect(result).toEqual(parseAnyCapabilities(xml, xmldomAdapter));
      expect(result).toEqual(parseAnyCapabilities(xml, saxAdapter));
      const built = buildAnyCapabilities(result, domParserAdapter);
      expect(parseAnyCapabilities(built, domParserAdapter, { errors: "throw" })).toEqual(result);
    },
  );

  it("version 1.0.0 is read and written", () => {
    const xml = oldestCapabilitiesXml("<Layer><Name>a</Name><Title>A</Title></Layer>");
    const result = parseAnyCapabilities(xml, domParserAdapter, { errors: "throw" });
    expect(result.version).toBe("1.0.0");
    expect(result).toEqual(parseAnyCapabilities(xml, xmldomAdapter));
    expect(result).toEqual(parseAnyCapabilities(xml, saxAdapter));
    const built = buildAnyCapabilities(result, domParserAdapter);
    expect(parseAnyCapabilities(built, domParserAdapter, { errors: "throw" })).toEqual(result);
  });

  it.each(Object.entries(FIXTURES))(
    "%s is read as with the DOMParser of the other tests, and written",
    (_file, xml) => {
      const capabilities = parseCapabilities(xml, domParserAdapter, { errors: "throw" });
      expect(capabilities).toEqual(parseCapabilities(xml, xmldomAdapter));
      const built = buildCapabilities(capabilities, domParserAdapter);
      expect(parseCapabilities(built, domParserAdapter, { errors: "throw" })).toEqual(capabilities);
    },
  );

  it.each(Object.entries(FIXTURES))("%s is read the same with sax", (_file, xml) => {
    const capabilities = parseCapabilities(xml, saxAdapter, { errors: "throw" });
    expect(capabilities).toEqual(parseCapabilities(xml, domParserAdapter));
  });

  it("an exception is read, and an older version refused", () => {
    const xml = `<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"><ServiceException code="a">b</ServiceException></ServiceExceptionReport>`;
    expect(parseException(xml, domParserAdapter).ServiceException).toEqual([
      { code: "a", value: "b" },
    ]);
    const old = `<!DOCTYPE WMT_MS_Capabilities SYSTEM "http://example.com/a.dtd"><WMT_MS_Capabilities version="1.1.1"/>`;
    expect(() => parseCapabilities(old, domParserAdapter)).toThrow(UnsupportedVersionError);
  });

  it.each([SLD, OLD, coverage("CoverageTypeName")])("an answer to DescribeLayer is read", (xml) => {
    const descriptions = parseLayerDescriptions(xml, domParserAdapter, { errors: "throw" });
    expect(descriptions).toEqual(parseLayerDescriptions(xml, xmldomAdapter));
    expect(descriptions[0]?.url).toMatch(/^https:/);
  });
});
