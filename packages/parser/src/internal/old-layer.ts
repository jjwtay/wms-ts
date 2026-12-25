import type * as Old from "@wms-ts/wms111";
import type { EXGeographicBoundingBox, Layer } from "@wms-ts/wms130";

import type { AnyLayer, ScaleHint } from "../types.js";
import {
  dimensionsIn,
  mergedDimensions,
  NO_DIMENSIONS,
  type OldDimensions,
} from "./old-dimensions.js";
import { attributionOf, styleOf, withLink } from "./old-links.js";
import { picked } from "./picked.js";

/** The codes in `SRS`: one element can have a list of them. */
function codesIn(SRS: readonly string[]): readonly string[] {
  return SRS.flatMap((text) => text.split(/\s+/)).filter((code) => code !== "");
}

function geographicBox(box: Old.LatLonBoundingBox): EXGeographicBoundingBox {
  return {
    kind: "EX_GeographicBoundingBox",
    westBoundLongitude: box.minx,
    eastBoundLongitude: box.maxx,
    southBoundLatitude: box.miny,
    northBoundLatitude: box.maxy,
  };
}

/** The number in `text`, or `NaN`. An empty text has none, though `Number` gives 0. */
function numberOf(text: string): number {
  return text.trim() === "" ? Number.NaN : Number(text);
}

/** The numbers of a `ScaleHint`, without what is not a number. */
function scaleHint(hint: Old.ScaleHint): ScaleHint | undefined {
  const min = numberOf(hint.min);
  const max = numberOf(hint.max);
  return Number.isNaN(min) && Number.isNaN(max)
    ? undefined
    : { ...(!Number.isNaN(min) && { min }), ...(!Number.isNaN(max) && { max }) };
}

/** What is the same in 1.3.0. */
const SAME = [
  "queryable",
  "cascaded",
  "opaque",
  "noSubsets",
  "fixedWidth",
  "fixedHeight",
  "Name",
  "Abstract",
  "Identifier",
] as const satisfies readonly (keyof Layer & keyof Old.Layer)[];

function sameParts(layer: Old.Layer): Layer {
  const { kind, Title } = layer;
  return { kind, Title, ...picked<Pick<Old.Layer, (typeof SAME)[number]>>(layer, SAME) };
}

/** What has another name or form in 1.3.0, apart from the dimensions and layers. */
function changedParts(layer: Old.Layer): Partial<AnyLayer> {
  const { KeywordList, LatLonBoundingBox, BoundingBox, Attribution } = layer;
  const CRS = codesIn(layer.SRS ?? []);
  const ScaleHint = layer.ScaleHint && scaleHint(layer.ScaleHint);
  return {
    ...(KeywordList && {
      KeywordList: {
        kind: "KeywordList",
        Keyword: (KeywordList.Keyword ?? []).map((value) => ({ kind: "Keyword", value })),
      },
    }),
    ...(CRS.length > 0 && { CRS }),
    ...(LatLonBoundingBox && { EX_GeographicBoundingBox: geographicBox(LatLonBoundingBox) }),
    ...(BoundingBox && {
      BoundingBox: BoundingBox.map(({ SRS, ...box }) => ({ ...box, CRS: SRS })),
    }),
    ...(Attribution && { Attribution: attributionOf(Attribution) }),
    ...(ScaleHint && { ScaleHint }),
  };
}

/** The lists whose items have a link. */
function linkedParts(layer: Old.Layer): Partial<Layer> {
  const { AuthorityURL, MetadataURL, DataURL, FeatureListURL, Style } = layer;
  return {
    ...(AuthorityURL && { AuthorityURL: AuthorityURL.map(withLink) }),
    ...(MetadataURL && { MetadataURL: MetadataURL.map(withLink) }),
    ...(DataURL && { DataURL: DataURL.map(withLink) }),
    ...(FeatureListURL && { FeatureListURL: FeatureListURL.map(withLink) }),
    ...(Style && { Style: Style.map(styleOf) }),
  };
}

/**
 * A layer of WMS 1.1.1 or 1.1.0 in the form of 1.3.0. Only its dimensions have what they
 * inherit: a layer can have the values of a dimension that a layer around it declares.
 */
export function layerOfOld(layer: Old.Layer, inherited: OldDimensions = NO_DIMENSIONS): AnyLayer {
  const dimensions = dimensionsIn(inherited, layer);
  const Dimension = mergedDimensions(dimensions);
  return {
    ...sameParts(layer),
    ...changedParts(layer),
    ...linkedParts(layer),
    ...(Dimension.length > 0 && { Dimension }),
    ...(layer.Layer && { Layer: layer.Layer.map((child) => layerOfOld(child, dimensions)) }),
  };
}
