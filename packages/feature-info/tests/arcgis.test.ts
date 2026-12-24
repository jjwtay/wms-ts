import { toGeoJson } from "@gml-ts/geojson";
import { featuresOf, type GmlDocument, type GmlReadReport } from "@gml-ts/parser";
import { describe, expect, it } from "vitest";

import * as gml2 from "../src/gml2.js";
import * as gml32 from "../src/gml32.js";
import { parseFeatureInfo } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const ESRI = `xmlns="http://www.esri.com/wms" xmlns:esri_wms="http://www.esri.com/wms"`;
const response = (content: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<FeatureInfoResponse ${ESRI}>\n${content}\n</FeatureInfoResponse>`;

/** What ArcGIS Server gives as `text/xml` and as `application/vnd.ogc.wms_xml`. */
const FIELDS = response(
  `<FIELDS OBJECTID="3146" NAME="District 10" Raster.Value="3" GNIS_ID="Null" NOTE=""/>\n<FIELDS OBJECTID="42" CITY="A &amp; B"></FIELDS>`,
);

const field = (name: string, value: string): string =>
  `<Field>\n<FieldName>${name}</FieldName>\n<FieldValue>${value}</FieldValue>\n</Field>`;
/** What it gives as `application/vnd.esri.wms_featureinfo_xml`. */
const COLLECTIONS = response(
  `<FeatureInfoCollection layername="Districts of 2025">
  <FeatureInfo>${field("OBJECTID", "3146")}${field("Pixel Value", "3")}</FeatureInfo>
  <FeatureInfo>${field("OBJECTID", "42")}${field("NOTE", "")}</FeatureInfo>
</FeatureInfoCollection>
<FeatureInfoCollection layername="States"><FeatureInfo>${field("name", "Pennsylvania")}</FeatureInfo></FeatureInfoCollection>
<FeatureInfoCollection layername="Nothing here"></FeatureInfoCollection>`,
);

/** What it gives as `application/vnd.esri.wms_raw_xml`, with a prefix and geometries. */
const RAW = `<?xml version="1.0" encoding="UTF-8"?>
<esri_wms:FeatureInfoResponse version="1.3.0" ${ESRI}>
  <esri_wms:FeatureInfoCollection layername="Districts">
    <esri_wms:FeatureInfo>
<esri_wms:CRS>3857</esri_wms:CRS>
      <esri_wms:Field><esri_wms:FieldName><![CDATA[Pixel Value]]></esri_wms:FieldName><esri_wms:FieldValue><![CDATA[a < b]]></esri_wms:FieldValue></esri_wms:Field>
      <esri_wms:Field>
        <esri_wms:FieldName>Shape</esri_wms:FieldName>
        <esri_wms:FieldValue><![CDATA[Polygon]]></esri_wms:FieldValue>
        <esri_wms:FieldGeometry><esri_wms:Polygon><esri_wms:Ring><esri_wms:Point>1.5,2.5</esri_wms:Point></esri_wms:Ring></esri_wms:Polygon></esri_wms:FieldGeometry>
      </esri_wms:Field>
    </esri_wms:FeatureInfo>
  </esri_wms:FeatureInfoCollection>
</esri_wms:FeatureInfoResponse>`;

/** The layer, and the names and texts, of every feature. */
const rowsOf = (document: GmlDocument): readonly unknown[] =>
  [...featuresOf(document)].map(({ feature, parents }) => [
    parents.at(-1)?.attributes?.["layername"],
    Object.fromEntries(
      feature.properties.map((property) => [
        property.name,
        property.kind === "text" ? property.text : property.kind,
      ]),
    ),
  ]);

describe.each(ADAPTERS)("parseFeatureInfo of ArcGIS Server with %s", (_name, adapter) => {
  it("reads the attributes of FIELDS as properties", () => {
    const reports: GmlReadReport[] = [];
    const document = parseFeatureInfo(FIELDS, adapter, { onReport: (one) => reports.push(one) });
    expect(rowsOf(document)).toEqual([
      [
        undefined,
        { OBJECTID: "3146", NAME: "District 10", "Raster.Value": "3", GNIS_ID: "Null", NOTE: "" },
      ],
      [undefined, { OBJECTID: "42", CITY: "A & B" }],
    ]);
    expect(reports).toEqual([]);
  });

  it("reads each Field as a property, in the layer that it is of", () => {
    const reports: GmlReadReport[] = [];
    const document = parseFeatureInfo(COLLECTIONS, adapter, {
      onReport: (one) => reports.push(one),
    });
    expect(rowsOf(document)).toEqual([
      ["Districts of 2025", { OBJECTID: "3146", "Pixel Value": "3" }],
      ["Districts of 2025", { OBJECTID: "42", NOTE: "" }],
      ["States", { name: "Pennsylvania" }],
    ]);
    expect(reports).toEqual([]);
  });

  it("keeps the CRS and the geometry of the raw format as they are", () => {
    const document = parseFeatureInfo(RAW, adapter);
    expect(rowsOf(document)).toEqual([
      ["Districts", { CRS: "3857", "Pixel Value": "a < b", Shape: "xml" }],
    ]);
    const text = JSON.stringify([...featuresOf(document)][0]?.feature.properties.at(-1));
    expect(text).toContain("1.5,2.5");
    expect(text).toContain("Polygon");
  });

  it("has no features when nothing is there", () => {
    expect(rowsOf(parseFeatureInfo(response(""), adapter))).toEqual([]);
    expect(rowsOf(parseFeatureInfo(`<FeatureInfoResponse ${ESRI}/>`, adapter))).toEqual([]);
  });

  it("gives features that @gml-ts/geojson converts", () => {
    expect(toGeoJson(parseFeatureInfo(FIELDS, adapter)).features[1]).toMatchObject({
      geometry: null,
      properties: { OBJECTID: "42", CITY: "A & B" },
    });
  });

  it("is read by the entry points of one version as well", () => {
    const rows = rowsOf(parseFeatureInfo(COLLECTIONS, adapter));
    expect(rowsOf(gml2.parseFeatureInfo(COLLECTIONS, adapter))).toEqual(rows);
    expect(rowsOf(gml32.parseFeatureInfo(COLLECTIONS, adapter))).toEqual(rows);
  });
});
