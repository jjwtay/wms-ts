import type * as Oldest from "@wms-ts/wms100";
import type * as Old from "@wms-ts/wms111";

/** The link in a text, or nothing for an empty one. Version 1.0.0 does not say its format. */
function linkOf(text: string | undefined) {
  const href = text?.trim() ?? "";
  return href === ""
    ? undefined
    : ({ Format: "", OnlineResource: { kind: "OnlineResource", href } } as const);
}

function styleOfOldest({ StyleURL, ...style }: Oldest.Style): Old.Style {
  const link = linkOf(StyleURL);
  return { ...style, ...(link && { StyleURL: { kind: "StyleURL", ...link } }) };
}

/**
 * A layer of WMS 1.0.0 in the form of 1.1.1, which has all that it has. The keywords are
 * one text there, with white space between them.
 */
export function layerOfOldest(layer: Oldest.Layer): Old.Layer {
  const { Keywords = "", SRS, DataURL, Style, Layer, ...same } = layer;
  const Keyword = Keywords.split(/\s+/).filter((word) => word !== "");
  const link = linkOf(DataURL);
  return {
    ...same,
    ...(Keyword.length > 0 && { KeywordList: { kind: "KeywordList", Keyword } }),
    ...(SRS !== undefined && { SRS: [SRS] }),
    ...(link && { DataURL: [{ kind: "DataURL", ...link }] }),
    ...(Style && { Style: Style.map(styleOfOldest) }),
    ...(Layer && { Layer: Layer.map(layerOfOldest) }),
  };
}
