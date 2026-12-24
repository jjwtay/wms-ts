/** From the newest version of GML to any. The version is after `gml`: `subtype=gml/3.2.1`. */
const PREFERRED: readonly RegExp[] = [/gml\D*3\.2/i, /gml\D*3/i, /gml/i];

/**
 * The format to ask for as `infoFormat`, for an answer that {@link parseFeatureInfo}
 * reads: the newest GML of those that a server has. MapServer gives geometries in
 * GML 3 and leaves them out of `application/vnd.ogc.gml`.
 *
 * @param formats - The formats of GetFeatureInfo that the capabilities list.
 * @returns One of `formats`, or `undefined` when none is GML.
 *
 * @example
 * ```ts
 * import { featureInfoFormat } from "@wms-ts/feature-info";
 *
 * featureInfoFormat(["text/html", "application/vnd.ogc.gml", "text/xml; subtype=gml/3.1.1"]);
 * // "text/xml; subtype=gml/3.1.1"
 * ```
 */
export function featureInfoFormat(formats: readonly string[]): string | undefined {
  return PREFERRED.map((pattern) => formats.find((format) => pattern.test(format))).find(
    (format) => format !== undefined,
  );
}
