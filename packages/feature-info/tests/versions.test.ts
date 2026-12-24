import {
  type Gml2Document,
  type Gml31Document,
  type Gml32Document,
  ServiceExceptionError,
} from "@gml-ts/parser";
import { featuresOf } from "@gml-ts/parser/gml2";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as gml2 from "../src/gml2.js";
import * as gml31 from "../src/gml31.js";
import * as gml32 from "../src/gml32.js";
import * as main from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const MAPSERVER = `<msGMLOutput xmlns:gml="http://www.opengis.net/gml"><a_layer><a_feature><id>1</id></a_feature><a_feature><id>2</id></a_feature></a_layer></msGMLOutput>`;

/** A collection as GeoServer and MapServer give it, with a position. */
const collection = (namespace: string): string =>
  `<c:FeatureCollection xmlns:c="http://example.com/" xmlns:gml="${namespace}"><gml:featureMember><c:town gml:id="t.1"><c:geom><gml:Point gml:id="p.1" srsName="EPSG:3857"><gml:pos>1 2</gml:pos></gml:Point></c:geom></c:town></gml:featureMember></c:FeatureCollection>`;

describe.each(ADAPTERS)("the entry points of one version, with %s", (_name, adapter) => {
  it.each([
    ["2", gml2],
    ["3.1", gml31],
    ["3.2", gml32],
  ] as const)("GML %s reads MapServer and refuses what the main one does", (version, entry) => {
    const document = entry.parseFeatureInfo(MAPSERVER, adapter);
    expect(document.version).toBe(version);
    expect([...featuresOf(document)]).toHaveLength(2);
    expect(() => entry.parseFeatureInfo("<a/>", adapter)).toThrow(main.UnsupportedFeatureInfoError);
    expect(() =>
      entry.parseFeatureInfo(
        "<ServiceExceptionReport><ServiceException>No</ServiceException></ServiceExceptionReport>",
        adapter,
      ),
    ).toThrow(ServiceExceptionError);
    expect(
      entry.parseFeatureInfo(MAPSERVER.replaceAll("msGMLOutput", "x"), adapter, {
        mapServerRoot: "x",
      }).content.kind,
    ).toBe("FeatureCollection");
  });

  it("read the geometries of their version as the main one does", () => {
    const xml31 = collection("http://www.opengis.net/gml");
    expect(gml31.parseFeatureInfo(xml31, adapter)).toEqual(main.parseFeatureInfo(xml31, adapter));
    const xml32 = collection("http://www.opengis.net/gml/3.2");
    expect(gml32.parseFeatureInfo(xml32, adapter)).toEqual(main.parseFeatureInfo(xml32, adapter));
  });

  it("have the types of their version, and the other exports of the main one", () => {
    expectTypeOf(gml2.parseFeatureInfo).returns.toEqualTypeOf<Gml2Document>();
    expectTypeOf(gml31.parseFeatureInfo).returns.toEqualTypeOf<Gml31Document>();
    expectTypeOf(gml32.parseFeatureInfo).returns.toEqualTypeOf<Gml32Document>();
    for (const entry of [gml2, gml31, gml32]) {
      expect(Object.keys(entry).toSorted()).toEqual(Object.keys(main).toSorted());
    }
  });
});
