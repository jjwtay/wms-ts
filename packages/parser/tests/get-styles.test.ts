import { readFileSync } from "node:fs";

import type { XmlReadReport } from "@xmlez/adapter";
import { describe, expect, it } from "vitest";

import { buildCapabilities, findOperation, parseCapabilities } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";

/** What each server has: the kind of its operation, its namespace, its format and its URL. */
const SERVERS = [
  [
    "third-party/owslib/mapserver.xml",
    "ms:GetStyles",
    "http://mapserver.gis.umn.edu/mapserver",
    "text/xml",
    "http://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0r-t.cgi?",
  ],
  [
    "third-party/owslib/arcgis.xml",
    "esri_wms:GetStyles",
    "http://www.esri.com/wms",
    "application/vnd.ogc.sld+xml",
    "http://services.azgs.az.gov/arcgis/services/aasggeothermal/ORWellHeaders/MapServer/WmsServer?",
  ],
  [
    "qgis-server.xml",
    "qgs:GetStyles",
    "http://www.qgis.org/wms",
    "text/xml",
    "http://example.com/qgis?",
  ],
] as const;

const fixture = (file: string): string =>
  readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8");

/** Capabilities with `operation` after those of the standard. */
const withOperation = (operation: string): string =>
  capabilitiesXml("").replace("</Request>", `${operation}</Request>`);

const getStyles = (namespace: string, prefix: string): string =>
  `<${prefix}:GetStyles xmlns:${prefix}="${namespace}"><Format>text/xml</Format><DCPType><HTTP><Get>
    <OnlineResource xlink:type="simple" xlink:href="http://example.com/styles?"/>
  </Get></HTTP></DCPType></${prefix}:GetStyles>`;

/** The namespaces that the root element declares. */
const declared = (xml: string): readonly string[] =>
  [...(/<WMS_Capabilities[^>]*>/.exec(xml)?.[0] ?? "").matchAll(/xmlns(?::\w+)?="([^"]*)"/g)].map(
    ([, namespace = ""]) => namespace,
  );

describe.each(ADAPTERS)("GetStyles in WMS 1.3.0 with %s", (_name, adapter) => {
  it.each(SERVERS)("of %s is read, as %s", (file, kind, _namespace, format, url) => {
    const reports: XmlReadReport[] = [];
    const capabilities = parseCapabilities(fixture(file), adapter, {
      errors: "throw",
      onReport: (report) => reports.push(report),
    });
    expect(reports).toEqual([]);
    const operations = capabilities.Capability.Request._ExtendedOperation ?? [];
    expect(operations.find((operation) => operation.kind === kind)).toMatchObject({
      kind,
      Format: [format],
    });
    expect(findOperation(capabilities, "GetStyles")).toEqual({ url, formats: [format] });
  });

  it.each(SERVERS)("of %s is written back in its own namespace", (file, kind, namespace) => {
    const capabilities = parseCapabilities(fixture(file), adapter);
    const xml = buildCapabilities(capabilities, adapter);
    expect(xml).toContain(`<${kind}>`);
    expect(declared(xml)).toContain(namespace);
    for (const [, , other] of SERVERS) {
      expect(declared(xml).includes(other)).toBe(other === namespace);
    }
    expect(parseCapabilities(xml, adapter, { errors: "throw" })).toEqual(capabilities);
  });

  it("is known by its namespace, whatever its prefix", () => {
    const xml = withOperation(getStyles("http://www.esri.com/wms", "esri"));
    expect(findOperation(parseCapabilities(xml, adapter), "GetStyles")).toEqual({
      url: "http://example.com/styles?",
      formats: ["text/xml"],
    });
  });

  it("declares none of these namespaces in a document that has no such operation", () => {
    const xml = buildCapabilities(parseCapabilities(capabilitiesXml(""), adapter), adapter);
    expect(declared(xml)).not.toHaveLength(0);
    for (const [, , namespace] of SERVERS) {
      expect(xml).not.toContain(namespace);
    }
  });

  it("is left out and reported in another namespace, as every operation that is not known", () => {
    const reports: XmlReadReport[] = [];
    const xml = withOperation(getStyles("urn:v", "v"));
    const capabilities = parseCapabilities(xml, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(reports.map(({ reason, name }) => [reason, name])).toEqual([
      ["unknownElement", "{urn:v}GetStyles"],
    ]);
    expect(findOperation(capabilities, "GetStyles")).toBeUndefined();
  });
});
