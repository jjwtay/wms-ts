import { readFileSync } from "node:fs";

import type { XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { buildCapabilities, parseCapabilities } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { xmldomAdapter } from "./helpers/xmldom-adapter.js";

/** The capabilities of each server, and what of them the types do not know. */
const SERVERS = [
  [
    "GeoServer",
    "third-party/owslib/geoserver.xml",
    ["{http://inspire.ec.europa.eu/schemas/inspire_vs/1.0}ExtendedCapabilities"],
  ],
  [
    "MapServer",
    "third-party/owslib/mapserver.xml",
    ["{http://mapserver.gis.umn.edu/mapserver}GetStyles"],
  ],
  ["ArcGIS Server", "third-party/owslib/arcgis.xml", ["{http://www.esri.com/wms}GetStyles"]],
  ["QGIS Server", "qgis-server.xml", ["{http://www.qgis.org/wms}GetStyles"]],
] as const;

function fixture(file: string): string {
  return readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8");
}

describe.each(ADAPTERS)("capabilities read with %s", (_name, adapter) => {
  it.each(SERVERS)("of %s are kept, and what is dropped is reported", (_server, file, dropped) => {
    const xml = fixture(file);
    const reports: XmlReadReport[] = [];
    const capabilities = parseCapabilities(xml, adapter, {
      errors: "throw",
      onReport: (report) => reports.push(report),
    });
    expect(reports.map(({ reason, name }) => [reason, name])).toEqual(
      dropped.map((name) => ["unknownElement", name]),
    );
    expect(capabilities.Capability.Layer?.Layer?.length).toBeGreaterThan(0);
    expect(parseCapabilities(buildCapabilities(capabilities, adapter), adapter)).toEqual(
      capabilities,
    );
  });
});

it.each(SERVERS)("the adapters give the same capabilities of %s", (_server, file) => {
  const xml = fixture(file);
  expect(parseCapabilities(xml, xmldomAdapter)).toEqual(
    parseCapabilities(xml, fastXmlParserAdapter),
  );
});
