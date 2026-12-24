/// <reference types="vite/client" />
/** Runs in a real browser, with `npm run test:browser`. */
import { toGeoJson } from "@gml-ts/geojson";
import { featuresOf } from "@gml-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";
import { describe, expect, it } from "vitest";

import { parseFeatureInfo } from "../../src/index.js";
import xml from "../fixtures/third-party/openlayers/mapserver.xml?raw";
import { xmldomAdapter } from "../helpers/xmldom-adapter.js";

describe("in a browser", () => {
  it("the answer of a MapServer is read as with the DOMParser of the other tests", () => {
    const document = parseFeatureInfo(xml, domParserAdapter);
    expect([...featuresOf(document)]).toHaveLength(3);
    expect(document).toEqual(parseFeatureInfo(xml, xmldomAdapter));
    expect(toGeoJson(document)).toMatchObject({ features: [{}, {}, {}] });
  });
});
