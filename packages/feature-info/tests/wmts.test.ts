import { toGeoJson } from "@gml-ts/geojson";
import { featuresOf, type GmlReadReport } from "@gml-ts/parser";
import { describe, expect, it } from "vitest";

import * as gml31 from "../src/gml31.js";
import { parseFeatureInfo, UnsupportedFeatureInfoError } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const WMTS = "http://www.opengis.net/wmts/1.0";
const ROAD = `<a:road gml:id="r.1"><a:lanes>2</a:lanes><a:at><gml:Point srsName="CRS:84"><gml:pos>13.4 52.5</gml:pos></gml:Point></a:at></a:road>`;
const NAMESPACES = `xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" xmlns:a="urn:a"`;
const collection = (attributes = "", content = ROAD): string =>
  `<wfs:FeatureCollection ${attributes}><gml:featureMember>${content}</gml:featureMember></wfs:FeatureCollection>`;

const ROADS = { features: [{ id: "r.1", properties: { lanes: "2" } }] };

describe.each(ADAPTERS)(
  "parseFeatureInfo of the FeatureInfoResponse of WMTS with %s",
  (_name, adapter) => {
    it.each([
      [
        "a default namespace",
        `<FeatureInfoResponse xmlns="${WMTS}">\n${collection(NAMESPACES)}\n</FeatureInfoResponse>`,
      ],
      [
        "a prefix, and all namespaces on the root",
        `<?xml version="1.0"?><wmts:FeatureInfoResponse xmlns:wmts="${WMTS}" ${NAMESPACES}>${collection()}</wmts:FeatureInfoResponse>`,
      ],
    ])("reads the GML in it, with %s", (_form, xml) => {
      const reports: GmlReadReport[] = [];
      const document = parseFeatureInfo(xml, adapter, { onReport: (one) => reports.push(one) });
      expect(document.content).toMatchObject({ name: "FeatureCollection" });
      expect(toGeoJson(document)).toMatchObject(ROADS);
      expect(toGeoJson(document).features[0]?.geometry).toEqual({
        type: "Point",
        coordinates: [13.4, 52.5],
      });
      expect(reports).toEqual([]);
      expect(toGeoJson(gml31.parseFeatureInfo(xml, adapter))).toMatchObject(ROADS);
    });

    it("has no features when nothing is in it", () => {
      const document = parseFeatureInfo(`<FeatureInfoResponse xmlns="${WMTS}"/>`, adapter);
      expect([...featuresOf(document)]).toEqual([]);
    });

    it("says what is in it when that is not GML", () => {
      const xml = `<FeatureInfoResponse xmlns="${WMTS}"><TextPayload><Format>text/html</Format><TextContent>hi</TextContent></TextPayload></FeatureInfoResponse>`;
      expect(() => parseFeatureInfo(xml, adapter)).toThrow(UnsupportedFeatureInfoError);
      expect(() => parseFeatureInfo(xml, adapter)).toThrow(/<TextPayload>/);
    });
  },
);
