/** Web Mercator, by the codes of Google and Esri, which EPSG does not have. */
const WEB_MERCATOR: ReadonlySet<string> = new Set(["900913", "102100"]);

/**
 * The URN and the URL that OGC has for a system: its authority, version and code. Some
 * servers have a colon in the version: `6.18:3`.
 */
const OF_OGC =
  /^(?:urn:(?:x-)?ogc:def:crs:([a-z]+):(?:[^:]*:){0,2}|https?:\/\/www\.opengis\.net\/def\/crs\/([a-z]+)\/[^/]+\/)([a-z0-9]+)$/i;

/** A name that is short already. */
const SHORT = /^(EPSG|CRS):([0-9]+)$/i;

/** The authority and the code in `crs`, or `undefined` when it has neither form. */
function partsOf(crs: string): readonly [authority: string, code: string] | undefined {
  const [, name, number = ""] = SHORT.exec(crs) ?? [];
  if (name !== undefined) {
    return [name.toUpperCase(), number];
  }
  const [, inUrn, inUrl, code = ""] = OF_OGC.exec(crs) ?? [];
  const authority = (inUrn ?? inUrl)?.toUpperCase();
  if (authority !== "OGC") {
    return authority === undefined ? undefined : [authority, code];
  }
  const ofWms = /^(?:CRS)?([0-9]+)$/i.exec(code)?.[1];
  return ofWms === undefined ? undefined : ["CRS", ofWms];
}

/**
 * The short name of a coordinate reference system, such as `EPSG:3857` or `CRS:84`, so that
 * systems can be compared however a server writes them. The URN and the URL that OGC has for a
 * system are shortened, and the codes 900913 and 102100 of Google and Esri for web
 * mercator become `EPSG:3857`.
 *
 * Servers can refuse another name than the one in their capabilities, so do not put the short one
 * in a request.
 *
 * @param crs - The coordinate reference system, as the capabilities have it.
 * @returns The short name, or `crs` itself when it has none.
 *
 * @example
 * ```ts
 * import { crsNameOf } from "@wms-ts/epsg";
 *
 * crsNameOf("urn:ogc:def:crs:EPSG:6.18:3:3857"); // "EPSG:3857"
 * crsNameOf("urn:ogc:def:crs:OGC:1.3:CRS84"); // "CRS:84"
 * ```
 */
export function crsNameOf(crs: string): string {
  const parts = partsOf(crs);
  if (parts === undefined) {
    return crs;
  }
  const [authority, code] = parts;
  return authority === "EPSG" && WEB_MERCATOR.has(code) ? "EPSG:3857" : `${authority}:${code}`;
}

/** The code of EPSG in a name of {@link crsNameOf}, or `undefined` when it is of another. */
export function epsgCodeOf(name: string): number | undefined {
  const code = /^EPSG:([0-9]+)$/.exec(name)?.[1];
  return code === undefined ? undefined : Number(code);
}
