import type { Layer } from "@wms-ts/wms130";
import { describe, expect, expectTypeOf, it } from "vitest";

import { resolveLayer } from "../src/index.js";

const layer = (properties: Partial<Layer> = {}): Layer => ({
  kind: "Layer",
  Title: "A layer",
  ...properties,
});

/** The layer `child` in the layer `parent`, resolved. */
function resolvedChild(parent: Partial<Layer>, child: Partial<Layer>): Layer | undefined {
  return resolveLayer(layer({ ...parent, Layer: [layer(child)] })).Layer?.[0];
}

const box = (CRS: string, minx: number) =>
  ({ kind: "BoundingBox", CRS, minx, miny: 0, maxx: 9, maxy: 9 }) as const;
const style = (Name: string, Title = Name) => ({ kind: "Style", Name, Title }) as const;
const dimension = (name: string, value: string) =>
  ({ kind: "Dimension", name, units: "", value }) as const;
const authority = (name: string, href = "http://example.com/") =>
  ({ kind: "AuthorityURL", name, OnlineResource: { kind: "OnlineResource", href } }) as const;
const GEOGRAPHIC = {
  kind: "EX_GeographicBoundingBox",
  westBoundLongitude: -10,
  eastBoundLongitude: 10,
  southBoundLatitude: -5,
  northBoundLatitude: 5,
} as const;

describe("resolveLayer", () => {
  it("adds the CRS of a layer to the inherited ones, each once", () => {
    expectTypeOf(resolveLayer).returns.toEqualTypeOf<Layer>();
    expect(
      resolvedChild({ CRS: ["CRS:84", "EPSG:4326"] }, { CRS: ["EPSG:4326", "EPSG:3857"] })?.CRS,
    ).toEqual(["CRS:84", "EPSG:4326", "EPSG:3857"]);
  });

  it("adds styles and authorities, and uses the layer's own for a name that both have", () => {
    const child = resolvedChild(
      { Style: [style("a"), style("b", "old")], AuthorityURL: [authority("x"), authority("y")] },
      { Style: [style("b", "new"), style("c")], AuthorityURL: [authority("y", "http://new/")] },
    );
    expect(child?.Style).toEqual([style("a"), style("b", "new"), style("c")]);
    expect(child?.AuthorityURL).toEqual([authority("x"), authority("y", "http://new/")]);
  });

  it("replaces the bounding box of the same CRS only", () => {
    expect(
      resolvedChild(
        { BoundingBox: [box("CRS:84", 1), box("EPSG:4326", 1)] },
        { BoundingBox: [box("EPSG:4326", 2), box("EPSG:3857", 2)] },
      )?.BoundingBox,
    ).toEqual([box("CRS:84", 1), box("EPSG:4326", 2), box("EPSG:3857", 2)]);
  });

  it("replaces the dimension of the same name only, whatever its case", () => {
    expect(
      resolvedChild(
        { Dimension: [dimension("time", "2020"), dimension("elevation", "0")] },
        { Dimension: [dimension("TIME", "2021")] },
      )?.Dimension,
    ).toEqual([dimension("TIME", "2021"), dimension("elevation", "0")]);
  });

  it("inherits single values and attributes, unless the layer has its own", () => {
    const parent = {
      EX_GeographicBoundingBox: GEOGRAPHIC,
      Attribution: { kind: "Attribution", Title: "Us" },
      MinScaleDenominator: 100,
      MaxScaleDenominator: 1000,
      queryable: true,
      cascaded: 1,
      opaque: true,
      noSubsets: true,
      fixedWidth: 256,
      fixedHeight: 256,
    } as const;
    expect(resolvedChild(parent, {})).toEqual(layer(parent));
    const own = {
      ...parent,
      Attribution: { kind: "Attribution", Title: "Them" },
      MinScaleDenominator: 0,
      queryable: false,
      fixedWidth: 0,
    } as const;
    expect(resolvedChild(parent, own)).toEqual(layer(own));
  });

  it("does not pass on what belongs to one layer", () => {
    const child = resolvedChild(
      {
        Name: "parent",
        Abstract: "About the parent",
        KeywordList: { kind: "KeywordList" },
        Identifier: [{ kind: "Identifier", authority: "x", value: "1" }],
        MetadataURL: [],
        DataURL: [],
        FeatureListURL: [],
      },
      {},
    );
    expect(child).toStrictEqual(layer());
  });

  it("resolves through every level, and leaves the document alone", () => {
    const root = layer({
      CRS: ["CRS:84"],
      Layer: [layer({ Style: [style("a")], Layer: [layer({ Name: "leaf" })] })],
    });
    const before = structuredClone(root);
    expect(resolveLayer(root).Layer?.[0]?.Layer).toEqual([
      layer({ Name: "leaf", CRS: ["CRS:84"], Style: [style("a")] }),
    ]);
    expect(root).toEqual(before);
  });

  it("gives a resolved layer again", () => {
    const resolved = resolveLayer(
      layer({ CRS: ["CRS:84"], Dimension: [dimension("time", "2020")], Layer: [layer()] }),
    );
    expect(resolveLayer(resolved)).toEqual(resolved);
  });
});
