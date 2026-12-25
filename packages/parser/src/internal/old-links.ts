import type * as Old from "@wms-ts/wms111";
import type { Attribution, OnlineResource, Style } from "@wms-ts/wms130";

/** A link of WMS 1.1.1 in the form of 1.3.0, where its type can only be `simple`. */
function resourceOf({ href, type }: Old.OnlineResource): OnlineResource {
  return { kind: "OnlineResource", ...(type === "simple" && { type }), href };
}

/** `item` with its link in the form of 1.3.0. The rest is the same in both versions. */
export function withLink<T extends { readonly OnlineResource: Old.OnlineResource }>(
  item: T,
): Omit<T, "OnlineResource"> & { readonly OnlineResource: OnlineResource } {
  return { ...item, OnlineResource: resourceOf(item.OnlineResource) };
}

export function attributionOf(attribution: Old.Attribution): Attribution {
  const { OnlineResource: link, LogoURL, ...others } = attribution;
  return {
    ...others,
    ...(link && { OnlineResource: resourceOf(link) }),
    ...(LogoURL && { LogoURL: withLink(LogoURL) }),
  };
}

export function styleOf(style: Old.Style): Style {
  const { LegendURL, StyleSheetURL, StyleURL, ...others } = style;
  return {
    ...others,
    ...(LegendURL && { LegendURL: LegendURL.map(withLink) }),
    ...(StyleSheetURL && { StyleSheetURL: withLink(StyleSheetURL) }),
    ...(StyleURL && { StyleURL: withLink(StyleURL) }),
  };
}
