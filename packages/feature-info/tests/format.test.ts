import { describe, expect, expectTypeOf, it } from "vitest";

import { featureInfoFormat } from "../src/index.js";

/** What ArcGIS Server lists. */
const ARCGIS = [
  "application/vnd.esri.wms_raw_xml",
  "application/vnd.esri.wms_featureinfo_xml",
  "application/vnd.ogc.wms_xml",
  "application/geo+json",
  "text/xml",
  "text/html",
  "text/plain",
];

describe("featureInfoFormat", () => {
  it("takes the format of ArcGIS that has the names of the layers, when there is no GML", () => {
    expect(featureInfoFormat(ARCGIS)).toBe("application/vnd.esri.wms_featureinfo_xml");
    expect(featureInfoFormat([...ARCGIS, "application/vnd.ogc.gml"])).toBe(
      "application/vnd.ogc.gml",
    );
  });

  it.each([
    [
      "GeoServer",
      [
        "text/plain",
        "application/vnd.ogc.gml",
        "text/xml",
        "application/vnd.ogc.gml/3.1.1",
        "text/xml; subtype=gml/3.1.1",
        "text/html",
      ],
      "application/vnd.ogc.gml/3.1.1",
    ],
    [
      "MapServer with OGR",
      [
        "application/vnd.ogc.gml",
        "text/xml",
        "text/xml; subtype=gml/3.1.1",
        "text/xml; subtype=gml/3.2.1",
      ],
      "text/xml; subtype=gml/3.2.1",
    ],
    [
      "MapServer",
      ["text/html", "application/vnd.ogc.gml", "text/plain"],
      "application/vnd.ogc.gml",
    ],
    [
      "a media type of GML itself",
      ["application/gml+xml; version=3.1", "application/gml+xml; version=3.2"],
      "application/gml+xml; version=3.2",
    ],
    [
      "other cases",
      ["TEXT/XML; SUBTYPE=GML/3.1.1", "application/vnd.ogc.gml"],
      "TEXT/XML; SUBTYPE=GML/3.1.1",
    ],
  ])("takes the newest GML of %s", (_server, formats, expected) => {
    expect(featureInfoFormat(formats)).toBe(expected);
  });

  it.each([
    [[]],
    [["text/xml", "text/html", "application/geo+json", "application/vnd.ogc.wms_xml"]],
  ])("gives nothing when there is no GML in %j", (formats) => {
    expect(featureInfoFormat(formats)).toBeUndefined();
  });

  it("has a type", () => {
    expectTypeOf(featureInfoFormat).toEqualTypeOf<
      (formats: readonly string[]) => string | undefined
    >();
  });
});
